import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { HolidayNotice } from "@/components/HolidayNotice";
import { PUBLIC_HOLIDAYS_2027 } from "@/lib/holiday-notice";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  FREE_DELIVERY_AREAS,
  INSTAGRAM_URL,
  SHOP_EMAIL,
  SHOP_PHONE_TEL,
  SITE_URL,
} from "@/lib/shop";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Seven Petals is a boutique florist in east Singapore. Our owner-florist handcrafts every bouquet personally, from the heart and with love. Free delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Seven Petals | Boutique Florist in East Singapore — Handcrafted Bouquets & Flower Delivery",
    template: "%s | Seven Petals",
  },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_SG",
    url: SITE_URL,
    siteName: "Seven Petals",
    title: "Handcrafted bouquets from an east-Singapore boutique florist",
    description: DESCRIPTION,
    images: [{ url: "/site/flower-cart.webp", alt: "Seven Petals handcrafted bouquets in east Singapore" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Seven Petals | Boutique Florist in East Singapore",
    description: DESCRIPTION,
    images: ["/site/flower-cart.webp"],
  },
  robots: { index: true, follow: true },
};

const floristJsonLd = {
  "@context": "https://schema.org",
  "@type": "Florist",
  name: "Seven Petals",
  url: SITE_URL,
  description: DESCRIPTION,
  email: SHOP_EMAIL,
  telephone: SHOP_PHONE_TEL,
  sameAs: [INSTAGRAM_URL],
  areaServed: [
    ...FREE_DELIVERY_AREAS.map((name) => ({ "@type": "Place", name: `${name}, Singapore` })),
    { "@type": "Country", name: "Singapore" },
  ],
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "17:00",
    },
  ],
  // Closed on all Singapore public holidays in 2027 (00:00–00:00 is the
  // closed convention). Date-scoped, so each entry is harmless once the
  // day has passed. Update lib/holiday-notice.ts when MOM gazettes 2028.
  specialOpeningHoursSpecification: PUBLIC_HOLIDAYS_2027.map((holiday) => ({
    "@type": "OpeningHoursSpecification",
    validFrom: holiday.date,
    validThrough: holiday.date,
    opens: "00:00",
    closes: "00:00",
  })),
  makesOffer: [
    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Handcrafted bouquets" } },
    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Flower delivery in east Singapore" } },
    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Wedding and church flowers" } },
    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Condolence flowers" } },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-SG" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(floristJsonLd) }}
        />
        <Analytics />
        <SiteHeader />
        <HolidayNotice />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
