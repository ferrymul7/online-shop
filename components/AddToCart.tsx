"use client";

import Link from "next/link";
import { useState } from "react";
import { trackEvent } from "@/components/Analytics";
import { useCart } from "@/lib/cart";
import { MAX_QTY } from "@/lib/cart-core";
import styles from "./cart.module.css";

export function AddToCart({ productId, productName }: { productId: string; productName: string }) {
  const { items, add, ready } = useCart();
  const [message, setMessage] = useState("");
  const inCart = items.find((i) => i.productId === productId)?.qty ?? 0;
  const atLimit = inCart >= MAX_QTY;

  function handleClick() {
    if (atLimit) {
      setMessage(`You can order up to ${MAX_QTY} of this bouquet.`);
      return;
    }
    add(productId);
    trackEvent("add_to_cart", { item_name: productName });
    setMessage(`${productName} added to your cart.`);
  }

  return (
    <div className={styles.addToCart}>
      <button type="button" className={styles.primary} onClick={handleClick} disabled={!ready}>
        Add to cart
      </button>
      <p role="status" aria-live="polite" className={styles.status}>
        {message}
        {message && !atLimit && (
          <>
            {" "}
            <Link href="/cart">View cart</Link>
          </>
        )}
      </p>
    </div>
  );
}
