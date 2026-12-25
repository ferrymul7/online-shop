import type { Metadata } from "next";
import Link from "next/link";
import { ContactDetails } from "@/components/ContactDetails";
import { contact } from "@/lib/site-content";
import { DELIVERY_SUMMARY, OPENING_HOURS, SELF_COLLECTION_TEXT, whatsappUrl } from "@/lib/shop";
import styles from "../content.module.css";

export const metadata: Metadata = {
  title: "Contact Seven Petals Florist, East Singapore",
  description:
    "Contact Seven Petals, an online-only boutique florist in east Singapore. WhatsApp us for bespoke bouquets, flower delivery, weddings, church flowers and condolences.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>Online only · East Singapore</p>
      <h1>{contact.heading}</h1>
      <p className={styles.lead}>{contact.body}</p>
      <ContactDetails />
      <h2>Office hours</h2>
      <p>{OPENING_HOURS}. During these hours, we reply as soon as we can. WhatsApp is fastest for urgent requests.</p>
      <h2>Delivery and self-collection</h2>
      <p>{DELIVERY_SUMMARY}</p>
      <p>{SELF_COLLECTION_TEXT}</p>
      <h2>For a faster quote</h2>
      <p>WhatsApp us with the occasion, date needed, delivery area or self-collection, budget, colours or flowers you like, and your card message.</p>
      <div className={styles.ctaRow}>
        <a
          href={whatsappUrl("Hi Seven Petals, I would like to order flowers from Seven Petals.\nOccasion:\nDate needed:\nDelivery area / self-collection:\nBudget:\nColours or flowers I like:\nCard message:")}
          className={styles.button}
          target="_blank"
          rel="noopener noreferrer"
        >
          Start a WhatsApp enquiry
        </a>
      </div>
      <h2>Order support</h2>
      <p>
        Questions about an order? Message us with your order reference (it starts with SP-). Common answers are in our{" "}
        <Link href="/faq" className={styles.linkish}>FAQ</Link>.
      </p>
    </main>
  );
}
