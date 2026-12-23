// Product categories, in the order the shop shows them. Safe for browser code.
// The database allows only these slugs (migration 20261223083617_product_categories.sql);
// adding one needs a new migration that widens the check constraint.

export const CATEGORIES = [
  { slug: "bouquets", name: "Bouquets", blurb: "Fresh hand-tied bouquets for every occasion." },
  { slug: "valentines", name: "Valentine's Day", blurb: "Romantic blooms for your Valentine." },
  { slug: "seasonal", name: "Christmas & seasonal", blurb: "Fresh Christmas trees, wreaths and seasonal pieces. Preorder early." },
  { slug: "arrangements", name: "Boxes & arrangements", blurb: "Flower boxes, baskets and table arrangements." },
  { slug: "condolences", name: "Condolences", blurb: "Condolence stands and arrangements." },
  { slug: "add-ons", name: "Gift bags & add-ons", blurb: "Gift bags and single stalks to complete your gift." },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];

export function categoryBySlug(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug) ?? null;
}
