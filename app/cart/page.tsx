import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { getActiveProducts } from "@/lib/catalog";
import styles from "../catalog.module.css";

export const metadata: Metadata = { title: "Your cart" };

// The page carries the active catalog (names, prices, photos); the cart itself
// stays in the browser (Requirement 2.4). Refreshed like the catalog pages.
export const revalidate = 3600;

export default async function CartPage() {
  const products = (await getActiveProducts()).map(({ id, slug, name, price_sgd, photo_url }) => ({
    id,
    slug,
    name,
    price_sgd,
    photo_url,
  }));

  return (
    <main className={styles.main}>
      <h1>Your cart</h1>
      <CartView products={products} />
    </main>
  );
}
