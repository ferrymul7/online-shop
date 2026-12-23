import type { Metadata } from "next";
import Link from "next/link";
import { about } from "@/lib/site-content";
import styles from "../content.module.css";

export const metadata: Metadata = { title: "About Us", description: about.page };

export default function AboutPage() {
  return (
    <main className={styles.page}>
      <h1>About</h1>
      <p className={styles.lead}>{about.page}</p>
      <p>{about.home}</p>
      <Link href="/" className={styles.button}>
        See our bouquets
      </Link>
    </main>
  );
}
