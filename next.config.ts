import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components stays off. With it on, Amplify kept serving the build-time
  // copy of the product pages after their cache tags were revalidated (checked
  // on preview, Dec 2026). The catalog uses classic ISR instead: `revalidate`
  // on each page and `unstable_cache` tags on the data (see lib/catalog.ts).
  cacheComponents: false,
  // The owner sign-in page (/admin/sign-in) runs the backend client in the
  // browser. Both values are public: the publishable key only grants the `anon`
  // role, which row-level security limits to reading active products.
  env: {
    NEXT_PUBLIC_AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
  // Old Wix addresses keep working after the domain moves (permanent redirects).
  async redirects() {
    return [
      { source: "/shop", destination: "/", permanent: true },
      { source: "/new-collection", destination: "/", permanent: true },
      { source: "/product-page/:slug", destination: "/products/:slug", permanent: true },
      { source: "/cart-page", destination: "/cart", permanent: true },
      { source: "/support", destination: "/contact", permanent: true },
      { source: "/about", destination: "/about-us", permanent: true },
    ];
  },
  experimental: {
    // Photo uploads from /admin go through a server action (4 MB file limit).
    serverActions: { bodySizeLimit: "5mb" },
  },
  images: {
    // Bucket photos (/photos/products/...) are served unoptimized: Amplify's image
    // service can't load from a server route. See lib/photo-rules.ts isBucketPhoto.
    // Only the static shop photos in public/site/ go through /_next/image locally.
    localPatterns: [{ pathname: "/site/**", search: "" }],
    // Wix links stay allowed until every environment's products point at /photos.
    remotePatterns: [
      { protocol: "https", hostname: "static.wixstatic.com", pathname: "/media/**", search: "" },
    ],
  },
};

export default nextConfig;
