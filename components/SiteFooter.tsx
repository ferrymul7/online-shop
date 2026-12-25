import Link from "next/link";
import { ContactDetails } from "./ContactDetails";
import { DELIVERY_SUMMARY, SELF_COLLECTION_TEXT } from "@/lib/shop";
import styles from "./site.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <section>
          <h2>Seven Petals</h2>
          <p>Boutique florist in east Singapore. Every bouquet is handcrafted personally by our owner-florist, from the heart and with love.</p>
          <p>Online only; self-collection in East Coast by appointment.</p>
        </section>
        <section>
          <h2>Delivery</h2>
          <p>{DELIVERY_SUMMARY}</p>
          <p>{SELF_COLLECTION_TEXT}</p>
        </section>
        <section>
          <h2>Contact</h2>
          <ContactDetails />
        </section>
        <section>
          <h2>Help</h2>
          <ul className={styles.footerLinks}>
            <li><Link href="/about-us">About our florist</Link></li>
            <li><Link href="/faq">Delivery &amp; ordering FAQ</Link></li>
            <li><Link href="/testimonials">Testimonials</Link></li>
            <li><Link href="/store-policies">Store policies</Link></li>
            <li><Link href="/contact">Contact &amp; support</Link></li>
          </ul>
        </section>
      </div>
      <p className={styles.copyright}>© {new Date().getFullYear()} Seven Petals, Singapore</p>
    </footer>
  );
}
