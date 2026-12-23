import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { categoryBySlug } from "@/lib/categories";
import { getActiveProducts, getProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import styles from "../../catalog.module.css";
import { isBucketPhoto } from "@/lib/photo-rules";

// Refresh the cached page at most once an hour (Requirement 1.3).
export const revalidate = 3600;

// Prerender every active product at build time. A product added later renders on
// its first visit and is cached after that.
export async function generateStaticParams() {
  const products = await getActiveProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata(
  props: PageProps<"/products/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProduct(slug);
  if (!product) return { title: "Bouquet not found" };
  return {
    title: product.name,
    description: product.description || `${product.name} from Seven Petals, Singapore.`,
  };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const category = categoryBySlug(product.category);

  return (
    <main className={styles.main}>
      <Link href={category ? `/collections/${category.slug}` : "/"} className={styles.back}>
        &larr; {category ? category.name : "All bouquets"}
      </Link>
      <div className={styles.detail}>
        <div className={styles.photo}>
          {product.photo_url && (
            <Image
              src={product.photo_url}
              unoptimized={isBucketPhoto(product.photo_url)}
              alt={product.name}
              fill
              sizes="(max-width: 720px) 100vw, 540px"
              loading="eager"
              fetchPriority="high"
            />
          )}
        </div>
        <div>
          <h1>{product.name}</h1>
          <p className={styles.price}>{formatPrice(product.price_sgd)}</p>
          {product.description && <p className={styles.description}>{product.description}</p>}
          <AddToCart productId={product.id} productName={product.name} />
        </div>
      </div>
    </main>
  );
}
