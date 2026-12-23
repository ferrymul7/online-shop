import type { Metadata } from "next";
import Link from "next/link";
import { storePolicies } from "@/lib/site-content";
import styles from "../content.module.css";

export const metadata: Metadata = { title: "Store Policies" };

export default function StorePoliciesPage() {
  return (
    <main className={styles.page}>
      <h1>{storePolicies.heading}</h1>
      <p>{storePolicies.body}</p>
      <h2>Returns and refunds</h2>
      <p>
        All bouquets are made at your request however, they are non returnable and non refundable. See the{" "}
        <Link href="/faq" className={styles.linkish}>
          FAQ
        </Link>{" "}
        for ordering and payment details.
      </p>
    </main>
  );
}
