import type { Metadata } from "next";
import Link from "next/link";
import { faq } from "@/lib/site-content";
import { whatsappUrl } from "@/lib/shop";
import styles from "../content.module.css";

export const metadata: Metadata = {
  title: "Flower Delivery & Ordering FAQ",
  description:
    "Seven Petals FAQ: free flower delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace, preorder lead times, self-collection discount, free personalised cards and payment by PayNow, PayLah or PayPal.",
  alternates: { canonical: "/faq" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.items.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a.join(" ") },
  })),
};

export default function FaqPage() {
  return (
    <main className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <p className={styles.eyebrow}>{faq.heading}</p>
      <h1>{faq.subheading}</h1>
      <p className={styles.lead}>{faq.intro}</p>
      {faq.items.map((item) => (
        <details key={item.q} className={styles.faqItem}>
          <summary>{item.q}</summary>
          <div>
            {item.a.map((para) => <p key={para}>{para}</p>)}
          </div>
        </details>
      ))}
      <h2>{faq.outro}</h2>
      <p>
        <a href={whatsappUrl()} className={styles.linkish} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
        {" "}or <Link href="/contact" className={styles.linkish}>contact us</Link>.
      </p>
    </main>
  );
}
