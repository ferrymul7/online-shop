// Cart rules, with no React or browser dependencies so they can be unit-tested.
// The cart holds only product IDs and quantities (Requirement 2.1, design "Cart").
// Names and prices come from the page, and the order route re-prices everything
// from the database (Requirement 3.3).

export type CartItem = { productId: string; qty: number };

export type CartProduct = {
  id: string;
  slug: string;
  name: string;
  price_sgd: number | string;
  photo_url: string | null;
};

export type CartLine = { item: CartItem; product: CartProduct; lineCents: number };

export const CART_STORAGE_KEY = "sevenpetals.cart.v1";
export const MAX_QTY = 20; // same limit as the order route (design: qty 1–20)
export const MAX_LINES = 50;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function clampQty(qty: number): number {
  return Math.min(MAX_QTY, Math.max(1, Math.trunc(qty)));
}

// Reads a stored cart. Anything malformed is dropped, duplicate products are
// merged, and quantities are kept within 1–MAX_QTY.
export function parseCart(raw: string | null | undefined): CartItem[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const merged = new Map<string, number>();
  for (const entry of data) {
    if (!entry || typeof entry !== "object") continue;
    const { productId, qty } = entry as Record<string, unknown>;
    if (typeof productId !== "string" || !UUID.test(productId)) continue;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1) continue;
    if (!merged.has(productId) && merged.size >= MAX_LINES) continue;
    merged.set(productId, clampQty((merged.get(productId) ?? 0) + qty));
  }
  return [...merged].map(([productId, qty]) => ({ productId, qty }));
}

export function serializeCart(items: CartItem[]): string {
  return JSON.stringify(items.map(({ productId, qty }) => ({ productId, qty })));
}

export function addItem(items: CartItem[], productId: string, qty = 1): CartItem[] {
  if (!UUID.test(productId) || qty < 1) return items;
  const existing = items.find((i) => i.productId === productId);
  if (existing) {
    return items.map((i) => (i.productId === productId ? { ...i, qty: clampQty(i.qty + qty) } : i));
  }
  if (items.length >= MAX_LINES) return items;
  return [...items, { productId, qty: clampQty(qty) }];
}

export function setQty(items: CartItem[], productId: string, qty: number): CartItem[] {
  if (!Number.isFinite(qty) || qty < 1) return removeItem(items, productId);
  return items.map((i) => (i.productId === productId ? { ...i, qty: clampQty(qty) } : i));
}

export function removeItem(items: CartItem[], productId: string): CartItem[] {
  return items.filter((i) => i.productId !== productId);
}

export function itemCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.qty, 0);
}

export function toCents(price: number | string): number {
  return Math.round(Number(price) * 100);
}

// Joins the cart with the products shown on the page. Items whose product is no
// longer listed (hidden or deleted) come back in `unavailable` and are left out
// of the subtotal.
export function priceCart(items: CartItem[], products: CartProduct[]) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines: CartLine[] = [];
  const unavailable: CartItem[] = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    if (product) lines.push({ item, product, lineCents: toCents(product.price_sgd) * item.qty });
    else unavailable.push(item);
  }
  const subtotalCents = lines.reduce((sum, l) => sum + l.lineCents, 0);
  return { lines, unavailable, subtotalCents };
}
