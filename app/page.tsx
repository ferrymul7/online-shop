import Image from "next/image";
import Link from "next/link";
import { getActiveProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import styles from "./catalog.module.css";
import { isBucketPhoto } from "@/lib/photo-rules";

// Refresh the cached page at most once an hour (Requirement 1.3).
export const revalidate = 3600;

export default async function Home() {
  const products = await getActiveProducts();

  return (
    <main className={styles.main}>
      <h1>Our bouquets</h1>
      <p className={styles.intro}>Fresh arrangements, made to order in Singapore.</p>
      {products.length === 0 ? (
        <p>New bouquets are on their way. Please check back soon.</p>
      ) : (
        <ul className={styles.grid}>
          {products.map((product, index) => (
            <li key={product.id}>
              <Link href={`/products/${product.slug}`} className={styles.card}>
                <div className={styles.photo}>
                  {product.photo_url && (
                    <Image
                      src={product.photo_url}
                      unoptimized={isBucketPhoto(product.photo_url)}
                      alt={product.name}
                      fill
                      sizes="(max-width: 520px) 100vw, (max-width: 1100px) 33vw, 260px"
                      loading={index < 4 ? "eager" : "lazy"}
                    />
                  )}
                </div>
                <h2 className={styles.name}>{product.name}</h2>
                <p className={styles.price}>{formatPrice(product.price_sgd)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
