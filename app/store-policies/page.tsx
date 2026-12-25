import type { Metadata } from "next";
import Link from "next/link";
import { privacy, storePolicies } from "@/lib/site-content";
import { SHOP_EMAIL, SHOP_PHONE, SHOP_PHONE_TEL } from "@/lib/shop";
import styles from "../content.module.css";

export const metadata: Metadata = {
  title: "Store Policies",
  description: "Store policies and privacy notice of Seven Petals, under Singapore's Personal Data Protection Act (PDPA).",
};

export default function StorePoliciesPage() {
  return (
    <main className={styles.page}>
      <h1>{storePolicies.heading}</h1>
      <p>{storePolicies.body}</p>

      <h2>Returns and refunds</h2>
      <p>
        Because flowers are perishable and made to order, we do not offer refunds for change of mind. If quality is not right, please contact us promptly on WhatsApp with clear photos so we can review what happened fairly. See the{" "}
        <Link href="/faq" className={styles.linkish}>
          FAQ
        </Link>{" "}
        for ordering and payment details.
      </p>

      <h2 id="privacy">{privacy.heading}</h2>
      <p>{privacy.intro}</p>
      {privacy.sections.map((section) => (
        <section key={section.title}>
          <h3 className={styles.subheading}>{section.title}</h3>
          {section.body.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </section>
      ))}

      <h3 className={styles.subheading}>{privacy.contactTitle}</h3>
      <p>{privacy.contactBody}</p>
      <p>
        Email:{" "}
        <a href={`mailto:${SHOP_EMAIL}?subject=Personal%20data%20request`} className={styles.linkish}>
          {SHOP_EMAIL}
        </a>
        <br />
        WhatsApp or Phone:{" "}
        <a href={`tel:${SHOP_PHONE_TEL}`} className={styles.linkish}>
          {SHOP_PHONE}
        </a>
      </p>
    </main>
  );
}
