import { describe, expect, it } from "vitest";
import {
  holidayClosures,
  holidayNoticeText,
  isHolidayNoticeVisible,
  singaporeDateString,
} from "../lib/holiday-notice";

// Helper: a moment at midday Singapore time on the given date.
const sg = (date: string) => new Date(`${date}T04:00:00Z`);

describe("holiday notice (Asia/Singapore)", () => {
  it("formats the Singapore date, not the UTC date", () => {
    // 2026-12-31 17:30 UTC is already 2027-01-01 01:30 in Singapore.
    expect(singaporeDateString(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
  });

  it("groups consecutive holidays and skips Sundays/holidays for resume", () => {
    const closures = holidayClosures();
    const byStart = new Map(closures.map((c) => [c.start, c]));

    // Chinese New Year Sat 6 – Mon 8 Feb (incl. in-lieu Monday) is one
    // closure, resuming Tue 9 Feb.
    expect(byStart.get("2027-02-06")).toMatchObject({
      names: ["Chinese New Year"],
      end: "2027-02-08",
      resume: "2027-02-09",
    });
    // Labour Day Sat 1 May: Sunday closed as usual, resume Mon 3 May.
    expect(byStart.get("2027-05-01")?.resume).toBe("2027-05-03");
    // Christmas Day Sat 25 Dec: resume Mon 27 Dec.
    expect(byStart.get("2027-12-25")?.resume).toBe("2027-12-27");
    // 12 holiday dates group into 10 closures.
    expect(closures).toHaveLength(10);
  });

  it("shows the New Year notice 7 days ahead and hides it after", () => {
    // 8 days before: not yet.
    expect(holidayNoticeText(sg("2026-12-24"))).toBeNull();
    // 7 days before (25 Dec 2026) through the day itself.
    expect(holidayNoticeText(sg("2026-12-25"))).toContain("New Year’s Day");
    expect(holidayNoticeText(sg("2027-01-01"))).toBe(
      "New Year’s Day: we’re closed on Friday, 1 January. We’ll reply to " +
        "messages and resume deliveries on Saturday, 2 January — please " +
        "preorder at least 2 days ahead. Happy New Year!",
    );
    // Hidden from 2 January Singapore time.
    expect(isHolidayNoticeVisible(new Date("2027-01-01T16:00:00Z"))).toBe(false);
    expect(holidayNoticeText(sg("2027-01-15"))).toBeNull();
  });

  it("announces Chinese New Year as one Sat–Mon closure", () => {
    expect(holidayNoticeText(sg("2027-02-01"))).toBe(
      "Chinese New Year: we’re closed on Saturday, 6 February – Monday, " +
        "8 February. We’ll reply to messages and resume deliveries on " +
        "Tuesday, 9 February — please preorder at least 2 days ahead. " +
        "Gong Xi Fa Cai!",
    );
    expect(holidayNoticeText(sg("2027-02-09"))).toBeNull();
  });

  it("mentions both May holidays when their windows overlap", () => {
    // 14 May is within 7 days of both Hari Raya Haji (17th) and Vesak (20th).
    expect(holidayNoticeText(sg("2027-05-14"))).toBe(
      "Public holidays: we’re closed on Monday, 17 May (Hari Raya Haji) " +
        "and Thursday, 20 May (Vesak Day). We’re open as usual on the days " +
        "in between — please preorder at least 2 days ahead.",
    );
    // After Haji, only Vesak remains, resuming Fri 21 May.
    expect(holidayNoticeText(sg("2027-05-18"))).toContain(
      "Vesak Day: we’re closed on Thursday, 20 May",
    );
    expect(holidayNoticeText(sg("2027-05-18"))).toContain("Friday, 21 May");
  });

  it("announces Christmas with a Monday resume", () => {
    expect(holidayNoticeText(sg("2027-12-25"))).toBe(
      "Christmas Day: we’re closed on Saturday, 25 December. We’ll reply " +
        "to messages and resume deliveries on Monday, 27 December — please " +
        "preorder at least 2 days ahead. Merry Christmas!",
    );
    expect(holidayNoticeText(sg("2027-12-26"))).toBeNull();
  });
});
