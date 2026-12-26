import { describe, expect, it } from "vitest";
import { isHolidayNoticeVisible, singaporeDateString } from "../lib/holiday-notice";

describe("holiday notice expiry (Asia/Singapore)", () => {
  it("formats the Singapore date, not the UTC date", () => {
    // 2026-12-31 17:30 UTC is already 2027-01-01 01:30 in Singapore.
    expect(singaporeDateString(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01");
  });

  it("is visible before and on New Year's Day", () => {
    expect(isHolidayNoticeVisible(new Date("2026-12-27T00:00:00Z"))).toBe(true);
    // 2027-01-01 23:59 Singapore time.
    expect(isHolidayNoticeVisible(new Date("2027-01-01T15:59:00Z"))).toBe(true);
  });

  it("hides itself from 2 January Singapore time", () => {
    // 2027-01-02 00:00 Singapore time.
    expect(isHolidayNoticeVisible(new Date("2027-01-01T16:00:00Z"))).toBe(false);
    expect(isHolidayNoticeVisible(new Date("2027-01-15T00:00:00Z"))).toBe(false);
  });
});
