import type { Metadata } from "next";
import Image from "next/image";
import { testimonials } from "@/lib/site-content";
import styles from "../content.module.css";

export const metadata: Metadata = {
  title: "Customer Testimonials",
  description: "Kind words from Seven Petals customers about our owner-florist’s handcrafted bouquets and arrangements in Singapore.",
  alternates: { canonical: "/testimonials" },
};

export default function TestimonialsPage() {
  return (
    <main className={styles.page} style={{ maxWidth: 1100 }}>
      <p className={styles.eyebrow}>{testimonials.heading}</p>
      <h1>{testimonials.subheading}</h1>
      <ul className={styles.testimonials}>
        {testimonials.items.map((t) => (
          <li key={t.name} className={styles.card}>
            <div className={styles.cardPhoto}>
              <Image src={t.photo} alt={t.photoAlt} fill sizes="(max-width: 600px) 100vw, 260px" />
            </div>
            <blockquote className={styles.quote}>
              <p>{t.quote}</p>
              <footer>{t.name}</footer>
            </blockquote>
          </li>
        ))}
      </ul>
    </main>
  );
}
