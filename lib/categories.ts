// Product categories, in the order the shop shows them. Safe for browser code.
// The database allows only these slugs (migration 20261223083617_product_categories.sql);
// adding one needs a new migration that widens the check constraint.

export const CATEGORIES = [
  {
    slug: "bouquets",
    name: "Bouquets",
    blurb: "Fresh hand-tied bouquets for birthdays, anniversaries and everyday celebrations.",
    intro:
      "Handcrafted personally by our owner-florist in east Singapore, our bouquets are made to order from the heart and with love. Free delivery is available to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace; islandwide delivery is quoted on WhatsApp. Please preorder at least 2 days ahead.",
  },
  {
    slug: "valentines",
    name: "Valentine's Day",
    blurb: "Romantic Valentine’s bouquets, handcrafted to order in Singapore.",
    intro:
      "Say it personally this Valentine’s Day with a bouquet handcrafted by our owner-florist, rather than mass-produced. Choose a design or WhatsApp us with your colours and budget. Please preorder early, as our florist crafts a limited number each day.",
  },
  {
    slug: "seasonal",
    name: "Christmas & seasonal",
    blurb: "Christmas wreaths, festive arrangements and limited seasonal flowers.",
    intro:
      "Seasonal flowers and festive pieces, crafted personally in east Singapore. Designs change with the season and flower availability, so please preorder at least 2 days ahead — earlier for Christmas and other peak occasions.",
  },
  {
    slug: "arrangements",
    name: "Boxes & arrangements",
    blurb: "Flower boxes, baskets and table arrangements for homes, offices and celebrations.",
    intro:
      "Flower boxes, baskets and table arrangements handcrafted by our owner-florist for thank-yous, congratulations, home styling and special events. Tell us the occasion and colours, and we will confirm delivery or East Coast self-collection on WhatsApp.",
  },
  {
    slug: "condolences",
    name: "Condolences",
    blurb: "Condolence bouquets, arrangements and stands, crafted with compassion.",
    intro:
      "Gentle, dignified condolence flowers crafted with compassion in Singapore. Please share the venue, delivery timing, ribbon or card wording and budget. Preorder at least 2 days ahead where possible; for urgent requests, WhatsApp us.",
  },
  {
    slug: "add-ons",
    name: "Gift bags & add-ons",
    blurb: "Gift bags and single stalks to complete your flowers.",
    intro:
      "Complete your gift with a gift bag or single stalks, prepared alongside your handcrafted bouquet. A personalised card message is free with Seven Petals orders.",
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]];

export function categoryBySlug(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug) ?? null;
}
