"use client";

import { useSyncExternalStore } from "react";
import { HOLIDAY_NOTICE_TEXT, isHolidayNoticeVisible } from "@/lib/holiday-notice";
import styles from "./site.module.css";

// Date check runs in the browser (Singapore time) so the notice hides
// itself after the holiday even though pages may be prerendered/cached.
// The server snapshot is hidden, so hydration has nothing to mismatch.
const subscribe = () => () => {};
const getClientSnapshot = () => isHolidayNoticeVisible(new Date());
const getServerSnapshot = () => false;

export function HolidayNotice() {
  const visible = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  if (!visible) return null;

  return (
    <p className={styles.holidayNotice} role="note">
      {HOLIDAY_NOTICE_TEXT}
    </p>
  );
}
