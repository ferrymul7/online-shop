import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryNav } from "@/components/CategoryNav";
import { ProductGrid } from "@/components/ProductGrid";
import { CATEGORIES, categoryBySlug } from "@/lib/categories";
import { getActiveProducts } from "@/lib/catalog";
import styles from "../../catalog.module.css";
import grid from "@/components/grid.module.css";

// Refresh the cached page at most once an hour (Requirement 1.3).
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata(props: PageProps<"/collections/[category]">): Promise<Metadata> {
  const category = categoryBySlug((await props.params).category);
  return category ? { title: category.name, description: category.blurb } : { title: "Not found" };
}

export default async function CollectionPage(props: PageProps<"/collections/[category]">) {
  const category = categoryBySlug((await props.params).category);
  if (!category) notFound();

  const all = await getActiveProducts();
  const counts: Record<string, number> = {};
  for (const p of all) counts[p.category] = (counts[p.category] ?? 0) + 1;
  const products = all.filter((p) => p.category === category.slug);

  return (
    <main className={styles.main}>
      <CategoryNav counts={counts} current={category.slug} />
      <h1>{category.name}</h1>
      <p className={grid.blurb} style={{ marginTop: "0.25rem" }}>
        {category.blurb}
      </p>
      {products.length === 0 ? (
        <p>Nothing here at the moment. Please check our other bouquets.</p>
      ) : (
        <ProductGrid products={products} eager={4} headingLevel={2} />
      )}
    </main>
  );
}
