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
  images: {
    // Product photos still live on Wix until they move to S3 (Task 7.3).
    remotePatterns: [
      { protocol: "https", hostname: "static.wixstatic.com", pathname: "/media/**", search: "" },
    ],
  },
};

export default nextConfig;
