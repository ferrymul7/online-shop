import Link from "next/link";
import { ContactDetails } from "./ContactDetails";
import styles from "./site.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <section>
          <h2>Seven Petals</h2>
          <p>Personalized blooms, handcrafted in Singapore.</p>
        </section>
        <section>
          <h2>Get in touch</h2>
          <ContactDetails />
        </section>
        <section>
          <h2>Help</h2>
          <ul className={styles.footerLinks}>
            <li>
              <Link href="/faq">FAQ</Link>
            </li>
            <li>
              <Link href="/store-policies">Store policies</Link>
            </li>
            <li>
              <Link href="/contact">Contact &amp; support</Link>
            </li>
            <li>
              <Link href="/testimonials">Testimonials</Link>
            </li>
          </ul>
        </section>
      </div>
      <p className={styles.copyright}>© {new Date().getFullYear()} Seven Petals, Singapore</p>
    </footer>
  );
}
