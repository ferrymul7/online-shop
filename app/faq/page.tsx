import type { Metadata } from "next";
import Link from "next/link";
import { faq } from "@/lib/site-content";
import styles from "../content.module.css";

export const metadata: Metadata = { title: "FAQ", description: faq.intro };

export default function FaqPage() {
  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>{faq.heading}</p>
      <h1>{faq.subheading}</h1>
      <p className={styles.lead}>{faq.intro}</p>
      {faq.items.map((item) => (
        <details key={item.q} className={styles.faqItem}>
          <summary>{item.q}</summary>
          <div>
            {item.steps && (
              <ol>
                {item.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
            {item.a.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>
        </details>
      ))}
      <h2>{faq.outro}</h2>
      <p>
        <Link href="/contact" className={styles.linkish}>
          Contact us
        </Link>
      </p>
    </main>
  );
}
