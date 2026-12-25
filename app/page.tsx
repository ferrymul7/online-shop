import Image from "next/image";
import Link from "next/link";
import { ContactDetails } from "@/components/ContactDetails";
import { getActiveProducts } from "@/lib/catalog";
import { CategoryNav } from "@/components/CategoryNav";
import { ProductGrid } from "@/components/ProductGrid";
import { CATEGORIES } from "@/lib/categories";
import { about, contact, occasions, orderingSteps, testimonials, trustPoints, welcome } from "@/lib/site-content";
import { DELIVERY_SUMMARY, OPENING_HOURS, SELF_COLLECTION_TEXT, whatsappUrl } from "@/lib/shop";
import styles from "./catalog.module.css";
import content from "./content.module.css";
import grid from "@/components/grid.module.css";

const PREVIEW_COUNT = 4;
export const revalidate = 3600;

function orderedCategories() {
  const month = new Date().getMonth() + 1;
  const priority =
    month === 12
      ? ["seasonal", "bouquets", "arrangements", "condolences", "add-ons", "valentines"]
      : month === 1 || month === 2
        ? ["valentines", "bouquets", "arrangements", "condolences", "seasonal", "add-ons"]
        : CATEGORIES.map((c) => c.slug);
  return [...CATEGORIES].sort((a, b) => priority.indexOf(a.slug) - priority.indexOf(b.slug));
}

export default async function Home() {
  const products = await getActiveProducts();
  const counts: Record<string, number> = {};
  for (const p of products) counts[p.category] = (counts[p.category] ?? 0) + 1;
  const sections = orderedCategories()
    .map((category) => ({ category, items: products.filter((p) => p.category === category.slug) }))
    .filter((s) => s.items.length > 0);

  return (
    <>
      <section className={content.hero}>
        <div>
          <p className={content.eyebrow}>{welcome.eyebrow}</p>
          <h1>{welcome.heading}</h1>
          <p>{welcome.body}</p>
          <p className={content.reassurance}>{welcome.reassurance}</p>
          <div className={content.ctaRow}>
            <a href="#bouquets" className={content.button}>Shop bouquets</a>
            <a
              href={whatsappUrl("Hi Seven Petals, I would like to order a bespoke bouquet from Seven Petals.")}
              className={content.secondaryButton}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp us
            </a>
          </div>
          <p className={content.smallNote}>Please preorder at least 2 days ahead. For urgent requests, WhatsApp us; we may be able to help if flowers are available.</p>
        </div>
        <div className={content.heroPhoto}>
          <Image
            src="/site/flower-cart.webp"
            alt="Handcrafted bouquets by Seven Petals, a boutique florist in east Singapore"
            fill
            sizes="(max-width: 760px) 100vw, 420px"
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </section>

      <section className={content.trustStrip} aria-label="Why order from Seven Petals">
        <ul>
          {trustPoints.map((point) => <li key={point}>{point}</li>)}
        </ul>
      </section>

      <main className={styles.main} id="bouquets">
        <h2 className={styles.sectionTitle}>Our bouquets, handcrafted to order</h2>
        <p className={styles.sectionIntro}>
          Choose a design you love, tell us the occasion and your card message, and our florist will recreate it personally with the freshest seasonal flowers available.
        </p>
        {products.length === 0 ? (
          <p>New bouquets are on their way. Please check back soon.</p>
        ) : (
          <>
            <CategoryNav counts={counts} />
            {sections.map(({ category, items }, index) => (
              <section key={category.slug} className={grid.section} aria-labelledby={`cat-${category.slug}`}>
                <div className={grid.sectionHead}>
                  <div>
                    <h3 id={`cat-${category.slug}`}>{category.name}</h3>
                    <p className={grid.blurb}>{category.blurb}</p>
                  </div>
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

      <section className={content.section}>
        <h2>Flowers for the moments that matter</h2>
        <div className={content.occasionGrid}>
          {occasions.map((o) => (
            <Link key={o.title} href={o.href} className={content.occasionCard}>
              <h3>{o.title}</h3>
              <p>{o.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className={content.band}>
        <div className={content.bandInner}>
          <div>
            <p className={content.eyebrow}>Meet your florist</p>
            <h2>Meet the hands and heart behind Seven Petals</h2>
            <p>{about.home}</p>
            <p style={{ marginTop: "0.75rem" }}>
              <Link href="/about-us" className={content.linkish}>Read our story</Link>
            </p>
          </div>
          <div>
            <h2>Ordering is personal and simple</h2>
            <ol className={content.steps}>
              {orderingSteps.map((step) => (
                <li key={step.title}><strong>{step.title}.</strong> {step.body}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className={content.section}>
        <h2>Free flower delivery in selected east-side areas</h2>
        <p>{DELIVERY_SUMMARY}</p>
        <p>{SELF_COLLECTION_TEXT}</p>
        <p>
          <Link href="/faq" className={content.linkish}>See delivery and ordering FAQ</Link>
        </p>
      </section>

      <section className={content.section}>
        <h2>Kind words from our customers</h2>
        <div className={content.quoteGrid}>
          {testimonials.items.slice(0, 2).map((t) => (
            <blockquote key={t.name} className={content.quoteCard}>
              <p>“{t.quote}”</p>
              <footer>{t.name}</footer>
            </blockquote>
          ))}
        </div>
        <p><Link href="/testimonials" className={content.linkish}>Read more testimonials</Link></p>
      </section>

      <section className={content.band}>
        <div className={content.bandInner}>
          <div>
            <h2>Tell us who the flowers are for</h2>
            <p>{welcome.cta} Office hours: {OPENING_HOURS}. During these hours, we reply as soon as we can.</p>
            <div className={content.ctaRow}>
              <a href="#bouquets" className={content.button}>Shop bouquets</a>
              <a href={whatsappUrl()} className={content.secondaryButton} target="_blank" rel="noopener noreferrer">WhatsApp +65 8879 7768</a>
            </div>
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
