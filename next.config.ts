import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components stays off. With it on, Amplify kept serving the build-time
  // copy of the product pages after their cache tags were revalidated (checked
  // on preview, Dec 2026). The catalog uses classic ISR instead: `revalidate`
  // on each page and `unstable_cache` tags on the data (see lib/catalog.ts).
  cacheComponents: false,
  images: {
    // Product photos still live on Wix until they move to S3 (Task 7.3).
    remotePatterns: [
      { protocol: "https", hostname: "static.wixstatic.com", pathname: "/media/**", search: "" },
    ],
  },
};

export default nextConfig;
