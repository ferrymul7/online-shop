"use client";

import { useEffect } from "react";

// Scrolls the selected category button into view in its sideways-scrolling row.
export function ScrollActiveChip({ containerId }: { containerId: string }) {
  useEffect(() => {
    const active = document.querySelector<HTMLElement>(`#${containerId} [aria-current="page"]`);
    active?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [containerId]);
  return null;
}
