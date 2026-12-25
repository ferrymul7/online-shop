import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { ProductGrid } from "@/components/ProductGrid";
import { categoryBySlug } from "@/lib/categories";
import { getActiveProducts, getProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { SITE_URL, whatsappUrl } from "@/lib/shop";
import styles from "../../catalog.module.css";
import { isBucketPhoto } from "@/lib/photo-rules";

export const revalidate = 3600;

export async function generateStaticParams() {
  const products = await getActiveProducts();
  return products.map((product) => ({ slug: product.slug }));
}

function fallbackDescription(name: string, categoryName?: string) {
  return `${name} is handcrafted personally by our owner-florist at Seven Petals, a boutique florist in east Singapore${categoryName ? `, in our ${categoryName} collection` : ""}. Made to order from the heart and with love, with a free personalised card message.`;
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProduct(slug);
  if (!product) return { title: "Bouquet not found" };
  const category = categoryBySlug(product.category);
  const description = product.description || fallbackDescription(product.name, category?.name);
  return {
    title: `${product.name} | Handcrafted in East Singapore`,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} | Seven Petals Florist`,
      description,
      url: `${SITE_URL}/products/${product.slug}`,
      images: product.photo_url ? [{ url: product.photo_url, alt: product.name }] : undefined,
    },
  };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const category = categoryBySlug(product.category);
  const description = product.description || fallbackDescription(product.name, category?.name);
  const all = await getActiveProducts();
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const price = Number(product.price_sgd);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    image: product.photo_url ? [product.photo_url] : undefined,
    category: category?.name,
    brand: { "@type": "Brand", name: "Seven Petals" },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: "SGD",
      price: Number.isFinite(price) ? price.toFixed(2) : undefined,
      availability: "https://schema.org/InStock",
      seller: { "@type": "Florist", name: "Seven Petals" },
    },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      ...(category
        ? [{ "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/collections/${category.slug}` }]
        : []),
      { "@type": "ListItem", position: category ? 3 : 2, name: product.name, item: `${SITE_URL}/products/${product.slug}` },
    ],
  };

  return (
    <main className={styles.main}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
        <Link href="/">Home</Link> <span aria-hidden="true">/</span>{" "}
        {category && (<><Link href={`/collections/${category.slug}`}>{category.name}</Link> <span aria-hidden="true">/</span>{" "}</>)}
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className={styles.detail}>
        <div className={styles.photo}>
          {product.photo_url && (
            <Image
              src={product.photo_url}
              unoptimized={isBucketPhoto(product.photo_url)}
              alt={`${product.name}, handcrafted by Seven Petals in east Singapore`}
              fill
              sizes="(max-width: 720px) 100vw, 540px"
              loading="eager"
              fetchPriority="high"
            />
          )}
        </div>
        <div>
          {category && <p className={styles.eyebrow}>{category.name}</p>}
          <h1>{product.name}</h1>
          <p className={styles.price}>{formatPrice(product.price_sgd)}</p>
          <p className={styles.description}>{description}</p>
          <AddToCart productId={product.id} productName={product.name} />
          <p className={styles.whatsappLine}>
            Prefer something bespoke?{" "}
            <a href={whatsappUrl(`Hi Seven Petals, I like ${product.name} and would like to enquire about a bespoke version.`)} target="_blank" rel="noopener noreferrer">
              WhatsApp us
            </a>
          </p>
          <section className={styles.infoPanel} aria-label="Delivery and ordering information">
            <h2>Delivery &amp; ordering</h2>
            <ul>
              <li>Please preorder at least 2 days ahead; urgent requests by WhatsApp if flowers are available.</li>
              <li>Free delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace.</li>
              <li>Islandwide delivery outside these areas is quoted on WhatsApp; delivery time is arranged individually.</li>
              <li>Self-collection in East Coast, by appointment, receives S$5–10 off depending on location.</li>
              <li>A personalised card message is free.</li>
              <li>Seasonal blooms may vary slightly from the photo; the colour palette, style and feeling will be honoured.</li>
              <li>PayNow, PayLah and PayPal accepted after we confirm your details and before delivery.</li>
            </ul>
          </section>
        </div>
      </div>
      {related.length > 0 && (
        <section className={styles.related}>
          <h2>You may also like</h2>
          <ProductGrid products={related} headingLevel={3} />
        </section>
      )}
    </main>
  );
}
