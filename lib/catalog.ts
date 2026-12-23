import { unstable_cache } from "next/cache";
import { createClient } from "@aws-amplifygen3/backend-client-js";

// Catalog reads for the public pages (Requirements 1.1–1.5).
// They use the publishable key, so they run as the `anon` role and row-level
// security returns active products only. The `active` filter below repeats that
// rule so the pages stay correct even if the client changes.
//
// Results are cached for an hour (Requirement 1.3) and tagged, so an admin save
// can refresh them at once with revalidateTag (Requirement 1.4). Each page also
// exports `revalidate = 3600`.

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price_sgd: number | string;
  photo_url: string | null;
};

const PRODUCT_COLUMNS = "id, slug, name, description, price_sgd, photo_url";
const ONE_HOUR = 3600;

export const PRODUCTS_TAG = "products";
export const productTag = (slug: string) => `product:${slug}`;

function backend() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY are not set. " +
        "Run the app with `aws amplifygen3 local run`, or deploy it with Amplify.",
    );
  }
  return createClient(url, key);
}

export const getActiveProducts = unstable_cache(
  async (): Promise<Product[]> => {
    const { data, error } = await backend()
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("active", true)
      .order("display_order")
      .order("name");
    if (error) throw new Error(`Could not load products: ${error.message}`);
    return (data ?? []) as Product[];
  },
  ["catalog:active-products"],
  { tags: [PRODUCTS_TAG], revalidate: ONE_HOUR },
);

export function getProduct(slug: string): Promise<Product | null> {
  return unstable_cache(
    async (): Promise<Product | null> => {
      const { data, error } = await backend()
        .from("products")
        .select(PRODUCT_COLUMNS)
        .eq("slug", slug)
        .eq("active", true)
        .maybeSingle();
      if (error) throw new Error(`Could not load product "${slug}": ${error.message}`);
      return (data as Product | null) ?? null;
    },
    ["catalog:product", slug],
    { tags: [PRODUCTS_TAG, productTag(slug)], revalidate: ONE_HOUR },
  )();
}

const sgd = new Intl.NumberFormat("en-SG", { style: "currency", currency: "SGD" });

export function formatPrice(price: Product["price_sgd"]): string {
  return sgd.format(Number(price));
}
