import { INSTAGRAM_HANDLE, INSTAGRAM_URL, SHOP_LOCATION } from "@/lib/site-content";
import { SHOP_EMAIL, SHOP_PHONE, SHOP_PHONE_TEL } from "@/lib/shop";
import styles from "./site.module.css";

export function ContactDetails() {
  return (
    <ul className={styles.contactList}>
      <li>
        <span className={styles.contactLabel}>Email</span>
        <a href={`mailto:${SHOP_EMAIL}`}>{SHOP_EMAIL}</a>
      </li>
      <li>
        <span className={styles.contactLabel}>Phone</span>
        <a href={`tel:${SHOP_PHONE_TEL}`}>{SHOP_PHONE}</a>
      </li>
      <li>
        <span className={styles.contactLabel}>Instagram</span>
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
          {INSTAGRAM_HANDLE}
        </a>
      </li>
      <li>
        <span className={styles.contactLabel}>Find us</span>
        <span>{SHOP_LOCATION}</span>
      </li>
    </ul>
  );
}
