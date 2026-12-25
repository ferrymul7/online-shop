import Link from "next/link";
import { CartBadge } from "./CartBadge";
import styles from "./site.module.css";

const LINKS = [
  { href: "/", label: "Shop" },
  { href: "/about-us", label: "About" },
  { href: "/testimonials", label: "Testimonials" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/site/seven-petals-logo.svg" alt="" width={48} height={48} className={styles.brandLogo} />
          Seven Petals
        </Link>
        <nav className={styles.nav} aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className={styles.cart}>
          <CartBadge />
        </div>
      </div>
    </header>
  );
}
