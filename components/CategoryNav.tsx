import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import styles from "./grid.module.css";
import { ScrollActiveChip } from "./ScrollActiveChip";

// Category buttons; on a phone they scroll sideways in one row.
export function CategoryNav({ counts, current }: { counts: Record<string, number>; current?: string }) {
  const shown = CATEGORIES.filter((c) => (counts[c.slug] ?? 0) > 0);
  return (
    <nav id="category-nav" className={styles.chips} aria-label="Categories">
      {current && <ScrollActiveChip containerId="category-nav" />}
      <Link href="/#bouquets" className={current ? styles.chip : `${styles.chip} ${styles.chipActive}`} aria-current={current ? undefined : "page"}>
        All
      </Link>
      {shown.map((c) => (
        <Link
          key={c.slug}
          href={`/collections/${c.slug}`}
          className={c.slug === current ? `${styles.chip} ${styles.chipActive}` : styles.chip}
          aria-current={c.slug === current ? "page" : undefined}
        >
          {c.name} <span className={styles.count}>{counts[c.slug]}</span>
        </Link>
      ))}
    </nav>
  );
}
