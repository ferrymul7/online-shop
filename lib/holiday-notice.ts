// Singapore public-holiday closure notices. Seven Petals is closed on all
// Singapore public holidays (and Sundays; normal hours Mon–Sat 9am–5pm).
// A banner is shown site-wide from 7 days before each holiday through the
// holiday itself (Asia/Singapore), then hides itself — no removal deploy
// needed.
//
// IMPORTANT: this list is 2027-only (MOM gazetted list, published
// 18 June 2026). When MOM gazettes the 2028 public holidays (usually
// around mid-2027), add them here and to the structured data in
// app/layout.tsx, which reads from PUBLIC_HOLIDAYS_2027 below.

export interface PublicHoliday {
  /** Holiday name shown to customers. */
  name: string;
  /** Date in Asia/Singapore, YYYY-MM-DD. */
  date: string;
  /** Optional festive greeting appended to a single-holiday notice. */
  greeting?: string;
}

export const PUBLIC_HOLIDAYS_2027: PublicHoliday[] = [
  { name: "New Year’s Day", date: "2027-01-01", greeting: "Happy New Year!" },
  { name: "Chinese New Year", date: "2027-02-06", greeting: "Gong Xi Fa Cai!" },
  { name: "Chinese New Year", date: "2027-02-07" },
  // Monday 8 Feb 2027 is a public holiday in lieu (CNY day 2 is a Sunday).
  { name: "Chinese New Year", date: "2027-02-08" },
  { name: "Hari Raya Puasa", date: "2027-03-10" },
  { name: "Good Friday", date: "2027-03-26" },
  { name: "Labour Day", date: "2027-05-01" },
  { name: "Hari Raya Haji", date: "2027-05-17" },
  { name: "Vesak Day", date: "2027-05-20" },
  { name: "National Day", date: "2027-08-09" },
  { name: "Deepavali", date: "2027-10-28" },
  { name: "Christmas Day", date: "2027-12-25", greeting: "Merry Christmas!" },
];

/** Days before a holiday the banner starts showing. */
export const HOLIDAY_NOTICE_LEAD_DAYS = 7;

export interface HolidayClosure {
  /** Unique holiday names in the group, e.g. ["Chinese New Year"]. */
  names: string[];
  /** First closed day, YYYY-MM-DD. */
  start: string;
  /** Last closed day, YYYY-MM-DD. */
  end: string;
  /** Next open day (skips Sundays and further holidays), YYYY-MM-DD. */
  resume: string;
  greeting?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(date: string): number {
  // Treat YYYY-MM-DD as a plain calendar day (UTC noon avoids DST edges;
  // Singapore has no DST, this is purely calendar arithmetic).
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d, 12);
}

function formatDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  return formatDate(parseDate(date) + days * DAY_MS);
}

function isSunday(date: string): boolean {
  return new Date(parseDate(date)).getUTCDay() === 0;
}

/**
 * Group consecutive holiday dates into one closure (e.g. Chinese New Year
 * Sat 6 – Mon 8 Feb 2027) and work out the next open day after each group.
 */
export function holidayClosures(
  holidays: PublicHoliday[] = PUBLIC_HOLIDAYS_2027,
): HolidayClosure[] {
  const sorted = [...holidays].sort((a, b) => a.date.localeCompare(b.date));
  const holidayDates = new Set(sorted.map((h) => h.date));
  const closures: HolidayClosure[] = [];

  for (const holiday of sorted) {
    const last = closures[closures.length - 1];
    if (last && addDays(last.end, 1) === holiday.date) {
      last.end = holiday.date;
      if (!last.names.includes(holiday.name)) last.names.push(holiday.name);
      last.greeting ??= holiday.greeting;
    } else {
      closures.push({
        names: [holiday.name],
        start: holiday.date,
        end: holiday.date,
        resume: "", // filled in below
        greeting: holiday.greeting,
      });
    }
  }

  for (const closure of closures) {
    let resume = addDays(closure.end, 1);
    while (isSunday(resume) || holidayDates.has(resume)) {
      resume = addDays(resume, 1);
    }
    closure.resume = resume;
  }

  return closures;
}

export function singaporeDateString(now: Date): string {
  // en-CA formats as YYYY-MM-DD, which compares correctly as a string.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Singapore",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "Friday, 1 January" */
function friendlyDate(date: string): string {
  const d = new Date(parseDate(date));
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

function closureRange(closure: HolidayClosure): string {
  return closure.start === closure.end
    ? friendlyDate(closure.start)
    : `${friendlyDate(closure.start)} – ${friendlyDate(closure.end)}`;
}

/**
 * Banner text for the given moment, or null when no holiday is within the
 * lead window. When two holidays fall inside one window (e.g. Hari Raya
 * Haji 17 May and Vesak Day 20 May 2027), both are mentioned and the shop
 * is open as usual on the days in between.
 */
export function holidayNoticeText(now: Date): string | null {
  const today = singaporeDateString(now);
  const active = holidayClosures().filter(
    (closure) =>
      today >= addDays(closure.start, -HOLIDAY_NOTICE_LEAD_DAYS) &&
      today <= closure.end,
  );
  if (active.length === 0) return null;

  if (active.length === 1) {
    const closure = active[0];
    const greeting = closure.greeting ? ` ${closure.greeting}` : "";
    return (
      `${closure.names.join(" & ")}: we’re closed on ${closureRange(closure)}. ` +
      `We’ll reply to messages and resume deliveries on ${friendlyDate(closure.resume)} — ` +
      `please preorder at least 2 days ahead.${greeting}`
    );
  }

  const parts = active.map(
    (closure) => `${closureRange(closure)} (${closure.names.join(" & ")})`,
  );
  const list =
    parts.length === 2
      ? parts.join(" and ")
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return (
    `Public holidays: we’re closed on ${list}. ` +
    `We’re open as usual on the days in between — please preorder at least 2 days ahead.`
  );
}

export function isHolidayNoticeVisible(now: Date): boolean {
  return holidayNoticeText(now) !== null;
}
