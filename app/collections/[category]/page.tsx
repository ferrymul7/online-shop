import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryNav } from "@/components/CategoryNav";
import { ProductGrid } from "@/components/ProductGrid";
import { CATEGORIES, categoryBySlug } from "@/lib/categories";
import { getActiveProducts } from "@/lib/catalog";
import { SITE_URL, whatsappUrl } from "@/lib/shop";
import styles from "../../catalog.module.css";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata(props: PageProps<"/collections/[category]">): Promise<Metadata> {
  const category = categoryBySlug((await props.params).category);
  if (!category) return { title: "Not found" };
  return {
    title: `${category.name} in Singapore`,
    description: category.intro,
    alternates: { canonical: `/collections/${category.slug}` },
    openGraph: {
      title: `${category.name} | Seven Petals Florist, East Singapore`,
      description: category.blurb,
      url: `${SITE_URL}/collections/${category.slug}`,
    },
  };
}

export default async function CollectionPage(props: PageProps<"/collections/[category]">) {
  const category = categoryBySlug((await props.params).category);
  if (!category) notFound();

  const all = await getActiveProducts();
  const counts: Record<string, number> = {};
  for (const p of all) counts[p.category] = (counts[p.category] ?? 0) + 1;
  const products = all.filter((p) => p.category === category.slug);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/collections/${category.slug}` },
    ],
  };

  return (
    <main className={styles.main}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link> <span aria-hidden="true">/</span> <span aria-current="page">{category.name}</span>
      </nav>
      <CategoryNav counts={counts} current={category.slug} />
      <h1>{category.name} in Singapore</h1>
      <p className={styles.collectionIntro}>{category.intro}</p>
      {products.length === 0 ? (
        <p>
          Nothing here at the moment. Please check our other bouquets, or{" "}
          <a href={whatsappUrl(`Hi Seven Petals, I am looking for ${category.name.toLowerCase()} from Seven Petals.`)} target="_blank" rel="noopener noreferrer">
            WhatsApp us
          </a>{" "}
          for a bespoke arrangement.
        </p>
      ) : (
        <ProductGrid products={products} eager={4} headingLevel={2} />
      )}
      <section className={styles.infoPanel}>
        <h2>Ordering from Seven Petals</h2>
        <p>Please preorder at least 2 days ahead. Free delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace; islandwide delivery is quoted on WhatsApp. Self-collection in East Coast, by appointment, receives S$5–10 off depending on location. A personalised card message is free.</p>
      </section>
    </main>
  );
}
