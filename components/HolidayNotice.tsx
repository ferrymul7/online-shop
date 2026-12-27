"use client";

import { useSyncExternalStore } from "react";
import { holidayNoticeText } from "@/lib/holiday-notice";
import styles from "./site.module.css";

// Date check runs in the browser (Singapore time) so the notice appears
// 7 days before each public holiday and hides itself afterwards, even
// though pages may be prerendered/cached. The server snapshot is empty,
// so hydration has nothing to mismatch.
const subscribe = () => () => {};
const getClientSnapshot = () => holidayNoticeText(new Date());
const getServerSnapshot = () => null;

export function HolidayNotice() {
  const text = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  if (!text) return null;

  return (
    <p className={styles.holidayNotice} role="note">
      {text}
    </p>
  );
}
