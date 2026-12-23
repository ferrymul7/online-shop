import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getActiveProducts } from "@/lib/catalog";
import styles from "../catalog.module.css";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

// Like the cart page: the page carries the active catalog, the cart stays in the
// browser. The Turnstile site key is public and set per environment at build time.
export const revalidate = 3600;

export default async function CheckoutPage() {
  const products = (await getActiveProducts()).map(({ id, slug, name, price_sgd, photo_url }) => ({
    id,
    slug,
    name,
    price_sgd,
    photo_url,
  }));

  return (
    <main className={styles.main}>
      <h1>Checkout</h1>
      <CheckoutForm products={products} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
    </main>
  );
}
