// Temporary holiday-hours notice. Shown site-wide until the end of the
// closure day (Singapore time), then it hides itself — no removal deploy
// needed. To reuse for a future holiday, update the text and last day.

export const HOLIDAY_NOTICE_TEXT =
  "New Year’s Day: we’re closed on Friday, 1 January. We’ll reply to messages and resume deliveries on Saturday, 2 January — please preorder at least 2 days ahead. Happy New Year!";

// Last day (Asia/Singapore) the notice is shown, inclusive.
export const HOLIDAY_NOTICE_LAST_DAY = "2027-01-01";

export function singaporeDateString(now: Date): string {
  // en-CA formats as YYYY-MM-DD, which compares correctly as a string.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Singapore",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isHolidayNoticeVisible(now: Date): boolean {
  return singaporeDateString(now) <= HOLIDAY_NOTICE_LAST_DAY;
}
