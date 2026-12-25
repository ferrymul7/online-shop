import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { isBucketPhoto, thumbUrl } from "@/lib/photo-rules";
import styles from "./grid.module.css";

// Product cards. Bucket photos use the 600 px grid copy (about 30 KB).
export function ProductGrid({
  products,
  eager = 0,
  headingLevel = 3,
}: {
  products: Product[];
  eager?: number;
  headingLevel?: 2 | 3 | 4;
}) {
  const Name = `h${headingLevel}` as "h2" | "h3" | "h4";
  return (
    <ul className={styles.grid}>
      {products.map((product, index) => {
        const src = thumbUrl(product.photo_url);
        return (
          <li key={product.id}>
            <Link href={`/products/${product.slug}`} className={styles.card}>
              <div className={styles.photo}>
                {src && (
                  <Image
                    src={src}
                    unoptimized={isBucketPhoto(src)}
                    alt={`${product.name}, handcrafted by Seven Petals in east Singapore`}
                    fill
                    sizes="(max-width: 600px) 50vw, (max-width: 1100px) 33vw, 260px"
                    loading={index < eager ? "eager" : "lazy"}
                  />
                )}
              </div>
              <Name className={styles.name}>{product.name}</Name>
              <p className={styles.price}>{formatPrice(product.price_sgd)}</p>
              <p className={styles.deliveryNote}>Free delivery in selected east-side areas</p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
