import Image from "next/image";
import Link from "next/link";
import { ContactDetails } from "@/components/ContactDetails";
import { getActiveProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { isBucketPhoto } from "@/lib/photo-rules";
import { about, contact, testimonials, welcome } from "@/lib/site-content";
import styles from "./catalog.module.css";
import content from "./content.module.css";

// Refresh the cached page at most once an hour (Requirement 1.3).
export const revalidate = 3600;

export default async function Home() {
  const products = await getActiveProducts();
  const featured = testimonials.items[0];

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
                  <h3 className={styles.name}>{product.name}</h3>
                  <p className={styles.price}>{formatPrice(product.price_sgd)}</p>
                </Link>
              </li>
            ))}
          </ul>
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
