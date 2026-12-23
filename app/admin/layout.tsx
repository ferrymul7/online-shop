import type { Metadata } from "next";

// Owner-only pages. They read the session cookie, so they are rendered on every
// request and never cached; search engines are asked not to index them.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Seven Petals admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
