import type { Metadata } from "next";
import Link from "next/link";
import { ContactDetails } from "@/components/ContactDetails";
import { contact } from "@/lib/site-content";
import styles from "../content.module.css";

export const metadata: Metadata = { title: "Contact & Support", description: contact.body };

export default function ContactPage() {
  return (
    <main className={styles.page}>
      <h1>{contact.heading}</h1>
      <p className={styles.lead}>{contact.body}</p>
      <ContactDetails />

      <h2>Support</h2>
      <p>
        Questions about an order, a special request, or a card message? Email, WhatsApp or call us with your order reference
        (it starts with SP-, and you can find it on your order confirmation). Answers to common questions are in our{" "}
        <Link href="/faq" className={styles.linkish}>
          FAQ
        </Link>
        .
      </p>
    </main>
  );
}
