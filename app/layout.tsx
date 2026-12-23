import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { CartBadge } from "@/components/CartBadge";
import styles from "./catalog.module.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Seven Petals",
    template: "%s | Seven Petals",
  },
  description: "Fresh bouquets from Seven Petals, Singapore.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <header className={styles.header}>
          <Link href="/" className={styles.brand}>
            Seven Petals
          </Link>
          <CartBadge />
        </header>
        {children}
      </body>
    </html>
  );
}
