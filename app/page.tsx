import Image from "next/image";
import Link from "next/link";
import { ContactDetails } from "@/components/ContactDetails";
import { getActiveProducts } from "@/lib/catalog";
import { CategoryNav } from "@/components/CategoryNav";
import { ProductGrid } from "@/components/ProductGrid";
import { CATEGORIES } from "@/lib/categories";
import { about, contact, testimonials, welcome } from "@/lib/site-content";
import styles from "./catalog.module.css";
import content from "./content.module.css";
import grid from "@/components/grid.module.css";

// Products shown per category on the home page; the rest are on /collections/<slug>.
const PREVIEW_COUNT = 4;

// Refresh the cached page at most once an hour (Requirement 1.3).
export const revalidate = 3600;

export default async function Home() {
  const products = await getActiveProducts();
  const featured = testimonials.items[0];
  const counts: Record<string, number> = {};
  for (const p of products) counts[p.category] = (counts[p.category] ?? 0) + 1;
  const sections = CATEGORIES.map((category) => ({
    category,
    items: products.filter((p) => p.category === category.slug),
  })).filter((s) => s.items.length > 0);

  return (
    <>
      <section className={content.hero}>
        <div>
          <h1>
            {welcome.heading}
            <span>{welcome.subheading}</span>
          </h1>
          <p>{welcome.body}</p>
          <p>
            {welcome.cta}{" "}
            <Link href="/contact" className={content.linkish}>
              Contact us
            </Link>
          </p>
          <a href="#bouquets" className={content.button}>
            Shop bouquets
          </a>
        </div>
        <div className={content.heroPhoto}>
          <Image
            src="/site/at-work.webp"
            alt="Seven Petals at work"
            fill
            sizes="(max-width: 760px) 100vw, 420px"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </section>

      <main className={styles.main} id="bouquets">
        <h2 className={styles.sectionTitle}>Our bouquets</h2>
        {products.length === 0 ? (
          <p>New bouquets are on their way. Please check back soon.</p>
        ) : (
          <>
            <CategoryNav counts={counts} />
            {sections.map(({ category, items }, index) => (
              <section key={category.slug} className={grid.section} aria-labelledby={`cat-${category.slug}`}>
                <div className={grid.sectionHead}>
                  <h3 id={`cat-${category.slug}`}>{category.name}</h3>
                  {items.length > PREVIEW_COUNT && (
                    <Link href={`/collections/${category.slug}`} className={grid.seeAll}>
                      See all {items.length}
                    </Link>
                  )}
                </div>
                <ProductGrid products={items.slice(0, PREVIEW_COUNT)} eager={index === 0 ? 4 : 0} headingLevel={4} />
              </section>
            ))}
          </>
        )}
      </main>

      <section className={content.band}>
        <div className={content.bandInner}>
          <div>
            <h2>About</h2>
            <p>{about.home}</p>
            <p style={{ marginTop: "0.75rem" }}>
              <Link href="/about-us" className={content.linkish}>
                More about us
              </Link>
            </p>
          </div>
          <div>
            <h2>What our customers say</h2>
            <blockquote className={content.quote}>
              <p>“{featured.quote}”</p>
              <footer>{featured.name}</footer>
            </blockquote>
            <p style={{ marginTop: "0.75rem" }}>
              <Link href="/testimonials" className={content.linkish}>
                More testimonials
              </Link>
            </p>
          </div>
          <div>
            <h2>{contact.heading}</h2>
            <p style={{ marginBottom: "0.75rem" }}>{contact.body}</p>
            <ContactDetails />
          </div>
        </div>
      </section>
    </>
  );
}
