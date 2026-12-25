import type { Metadata } from "next";
import Link from "next/link";
import { about } from "@/lib/site-content";
import { whatsappUrl } from "@/lib/shop";
import styles from "../content.module.css";

export const metadata: Metadata = {
  title: "About Heny Ade Wiharti, East Singapore Florist",
  description:
    "Meet Heny Ade Wiharti, the owner-florist behind Seven Petals. She handcrafts every bouquet personally in east Singapore and serves with the OLPS florist team.",
  alternates: { canonical: "/about-us" },
};

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>Seven Petals · Boutique florist, east Singapore</p>
      <h1>Meet Heny, the florist behind Seven Petals</h1>
      <p className={styles.lead}>{about.page}</p>
      {about.sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <p>{section.body}</p>
        </section>
      ))}
      <p>{about.closing}</p>
      <p><strong>With gratitude, Heny Ade Wiharti, Seven Petals</strong></p>
      <div className={styles.ctaRow}>
        <Link href="/#bouquets" className={styles.button}>Shop bouquets</Link>
        <a href={whatsappUrl("Hi Heny, I would like to enquire about flowers from Seven Petals.")} className={styles.secondaryButton} target="_blank" rel="noopener noreferrer">
          WhatsApp Heny
        </a>
      </div>
    </main>
  );
}
