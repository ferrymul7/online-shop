"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import styles from "./cart.module.css";

export function CartBadge() {
  const { count, ready } = useCart();
  const label = ready && count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart";

  return (
    <Link href="/cart" className={styles.badgeLink} aria-label={label}>
      Cart
      {ready && count > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {count}
        </span>
      )}
    </Link>
  );
}
