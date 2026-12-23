"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { MAX_QTY, priceCart, type CartProduct } from "@/lib/cart-core";
import { formatCents, formatPrice } from "@/lib/format";
import styles from "./cart.module.css";
import { isBucketPhoto, thumbUrl } from "@/lib/photo-rules";

const QUANTITIES = Array.from({ length: MAX_QTY }, (_, i) => i + 1);

export function CartView({ products }: { products: CartProduct[] }) {
  const { ready, items, setQty, remove } = useCart();

  if (!ready) return <p>Loading your cart…</p>;

  if (items.length === 0) {
    return (
      <p>
        Your cart is empty. <Link href="/">Browse our bouquets</Link>
      </p>
    );
  }

  const { lines, unavailable, subtotalCents } = priceCart(items, products);

  return (
    <>
      {lines.length > 0 && (
        <ul className={styles.lines}>
          {lines.map(({ item, product, lineCents }, index) => (
            <li key={item.productId} className={styles.line}>
              <div className={styles.thumb}>
                {product.photo_url && (
                  <Image
                    src={thumbUrl(product.photo_url)!}
                    unoptimized={isBucketPhoto(product.photo_url)}
                    alt=""
                    fill
                    sizes="96px"
                    loading={index < 3 ? "eager" : "lazy"}
                  />
                )}
              </div>
              <div className={styles.lineInfo}>
                <Link href={`/products/${product.slug}`} className={styles.lineName}>
                  {product.name}
                </Link>
                <span className={styles.muted}>{formatPrice(product.price_sgd)} each</span>
              </div>
              <label className={styles.qty}>
                <span className={styles.visuallyHidden}>Quantity of {product.name}</span>
                <select
                  value={item.qty}
                  onChange={(e) => setQty(item.productId, Number(e.target.value))}
                >
                  {QUANTITIES.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <span className={styles.lineTotal}>{formatCents(lineCents)}</span>
              <button
                type="button"
                className={styles.link}
                onClick={() => remove(item.productId)}
                aria-label={`Remove ${product.name}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {unavailable.length > 0 && (
        <div className={styles.notice} role="alert">
          <p>
            {unavailable.length === 1 ? "One item in your cart is" : `${unavailable.length} items in your cart are`}{" "}
            no longer available.
          </p>
          <button
            type="button"
            className={styles.link}
            onClick={() => unavailable.forEach((i) => remove(i.productId))}
          >
            Remove unavailable {unavailable.length === 1 ? "item" : "items"}
          </button>
        </div>
      )}

      {lines.length > 0 && (
        <div className={styles.summary}>
          <p className={styles.subtotal}>
            Subtotal <strong>{formatCents(subtotalCents)}</strong>
          </p>
          <p className={styles.muted}>Prices are confirmed when you place your order.</p>
          {unavailable.length > 0 ? (
            <p className={styles.muted}>Remove the unavailable items to check out.</p>
          ) : (
            <Link href="/checkout" className={styles.primary}>
              Check out
            </Link>
          )}
        </div>
      )}
    </>
  );
}
