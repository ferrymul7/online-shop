import { describe, expect, it } from "vitest";
import {
  addItem,
  itemCount,
  MAX_LINES,
  MAX_QTY,
  parseCart,
  priceCart,
  removeItem,
  serializeCart,
  setQty,
  type CartItem,
  type CartProduct,
} from "../lib/cart-core";
import { formatCents, formatPrice } from "../lib/format";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

const product = (id: string, price: number | string): CartProduct => ({
  id,
  slug: id.slice(0, 4),
  name: `Product ${id.slice(0, 1)}`,
  price_sgd: price,
  photo_url: null,
});

describe("parseCart", () => {
  it("returns an empty cart for missing or malformed data", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("")).toEqual([]);
    expect(parseCart("not json")).toEqual([]);
    expect(parseCart('{"productId":"x"}')).toEqual([]);
  });

  it("drops bad entries and keeps good ones", () => {
    const raw = JSON.stringify([
      { productId: A, qty: 2 },
      { productId: "not-a-uuid", qty: 1 },
      { productId: B, qty: 0 },
      { productId: B, qty: 1.5 },
      { productId: B, qty: "3" },
      null,
      { productId: C, qty: 1, price: 0.01 },
    ]);
    expect(parseCart(raw)).toEqual([
      { productId: A, qty: 2 },
      { productId: C, qty: 1 },
    ]);
  });

  it("merges duplicates and caps quantities", () => {
    const raw = JSON.stringify([
      { productId: A, qty: 15 },
      { productId: A, qty: 15 },
      { productId: B, qty: 999 },
    ]);
    expect(parseCart(raw)).toEqual([
      { productId: A, qty: MAX_QTY },
      { productId: B, qty: MAX_QTY },
    ]);
  });

  it("keeps at most MAX_LINES products", () => {
    const many = Array.from({ length: MAX_LINES + 5 }, (_, i) => ({
      productId: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
      qty: 1,
    }));
    expect(parseCart(JSON.stringify(many))).toHaveLength(MAX_LINES);
  });

  it("round-trips through serializeCart without extra fields", () => {
    const items: CartItem[] = [{ productId: A, qty: 3 }];
    const withExtra = [{ ...items[0], name: "x" }] as unknown as CartItem[];
    expect(serializeCart(withExtra)).toBe(JSON.stringify(items));
    expect(parseCart(serializeCart(items))).toEqual(items);
  });
});

describe("cart changes", () => {
  it("adds a new product and increases an existing one", () => {
    let cart = addItem([], A);
    cart = addItem(cart, B, 2);
    cart = addItem(cart, A);
    expect(cart).toEqual([
      { productId: A, qty: 2 },
      { productId: B, qty: 2 },
    ]);
    expect(itemCount(cart)).toBe(4);
  });

  it("never goes above MAX_QTY", () => {
    expect(addItem([{ productId: A, qty: MAX_QTY }], A)).toEqual([{ productId: A, qty: MAX_QTY }]);
    expect(setQty([{ productId: A, qty: 1 }], A, 50)).toEqual([{ productId: A, qty: MAX_QTY }]);
  });

  it("ignores invalid product IDs", () => {
    expect(addItem([], "abc")).toEqual([]);
  });

  it("sets a quantity, and removes the item when it drops below 1", () => {
    const cart = [{ productId: A, qty: 1 }, { productId: B, qty: 1 }];
    expect(setQty(cart, A, 5)).toEqual([{ productId: A, qty: 5 }, { productId: B, qty: 1 }]);
    expect(setQty(cart, A, 0)).toEqual([{ productId: B, qty: 1 }]);
    expect(removeItem(cart, B)).toEqual([{ productId: A, qty: 1 }]);
  });
});

describe("priceCart", () => {
  it("prices lines in cents and leaves out unavailable products", () => {
    const cart = [
      { productId: A, qty: 3 },
      { productId: B, qty: 1 },
      { productId: C, qty: 2 },
    ];
    const { lines, unavailable, subtotalCents } = priceCart(cart, [product(A, "19.90"), product(B, 120)]);
    expect(lines.map((l) => l.lineCents)).toEqual([5970, 12000]);
    expect(subtotalCents).toBe(17970);
    expect(unavailable).toEqual([{ productId: C, qty: 2 }]);
  });
});

describe("formatPrice", () => {
  it("formats Singapore dollars as S$", () => {
    expect(formatPrice(120)).toBe("S$120.00");
    expect(formatPrice("1234.5")).toBe("S$1,234.50");
    expect(formatCents(17970)).toBe("S$179.70");
  });
});
