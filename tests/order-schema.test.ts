import { describe, expect, it } from "vitest";
import {
  addDays,
  customerFieldErrors,
  isValidPhone,
  makeOrderRequestSchema,
  todayInSingapore,
} from "../lib/order-schema";

// 2026-12-23 10:00 in Singapore
const NOW = new Date("2026-12-23T02:00:00Z");
const A = "11111111-1111-4111-8111-111111111111";

const valid = () => ({
  customer: {
    name: "Tan Mei Ling",
    phone: "9123 4567",
    email: "meiling@example.sg",
    deliveryDate: "2026-12-24",
    address: "363 East Coast Road, #01-01, Singapore 428981",
    giftMessage: "Happy birthday!",
  },
  items: [{ productId: A, qty: 2 }],
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
  company: "",
});

const parse = (body: unknown, now = NOW) => makeOrderRequestSchema(now).safeParse(body);
const errorsFor = (body: unknown, now = NOW) => {
  const r = parse(body, now);
  return r.success ? {} : customerFieldErrors(r.error);
};

describe("dates in Singapore time", () => {
  it("uses the Singapore date, not UTC", () => {
    expect(todayInSingapore(new Date("2026-12-23T15:59:00Z"))).toBe("2026-12-23");
    expect(todayInSingapore(new Date("2026-12-23T16:00:00Z"))).toBe("2026-12-24");
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("order request", () => {
  it("accepts a complete order and trims text", () => {
    const body = valid();
    body.customer.name = "  Tan Mei Ling  ";
    const r = parse(body);
    expect(r.success).toBe(true);
    expect(r.success && r.data.customer.name).toBe("Tan Mei Ling");
  });

  it("allows an empty or missing gift message", () => {
    const body = valid();
    body.customer.giftMessage = "";
    expect(parse(body).success).toBe(true);
    const withoutGift: Record<string, string> = { ...valid().customer };
    delete withoutGift.giftMessage;
    expect(parse({ ...valid(), customer: withoutGift }).success).toBe(true);
  });

  it("requires every customer field except the gift message", () => {
    const body = valid();
    body.customer = { name: "", phone: "", email: "", deliveryDate: "", address: "", giftMessage: "" };
    expect(Object.keys(errorsFor(body)).sort()).toEqual(["address", "deliveryDate", "email", "name", "phone"]);
  });

  it("accepts today but not yesterday, in Singapore time", () => {
    const body = valid();
    body.customer.deliveryDate = "2026-12-23";
    expect(parse(body).success).toBe(true);
    body.customer.deliveryDate = "2026-12-22";
    expect(errorsFor(body).deliveryDate).toMatch(/today or a later date/);
    // 23 Dec 23:30 UTC is already 24 Dec in Singapore
    body.customer.deliveryDate = "2026-12-23";
    expect(errorsFor(body, new Date("2026-12-23T16:30:00Z")).deliveryDate).toMatch(/today or a later date/);
  });

  it("rejects dates more than a year ahead and impossible dates", () => {
    const body = valid();
    body.customer.deliveryDate = "2027-12-24";
    expect(errorsFor(body).deliveryDate).toMatch(/within the next year/);
    body.customer.deliveryDate = "2026-02-30";
    expect(errorsFor(body).deliveryDate).toBeDefined();
  });

  it("checks phone numbers", () => {
    for (const ok of ["91234567", "9123 4567", "+65 9123 4567", "+65-6123-4567", "+44 20 7946 0958"]) {
      expect(isValidPhone(ok), ok).toBe(true);
    }
    for (const bad of ["1234", "phone me", "9123 4567 ext 2", "+65 9123 4567 8901 2345"]) {
      expect(isValidPhone(bad), bad).toBe(false);
    }
  });

  it("needs a valid email and a 6-digit postal code", () => {
    const body = valid();
    body.customer.email = "meiling@";
    body.customer.address = "363 East Coast Road";
    const errors = errorsFor(body);
    expect(errors.email).toMatch(/valid email/);
    expect(errors.address).toMatch(/postal code/);
  });

  it("limits the gift message length", () => {
    const body = valid();
    body.customer.giftMessage = "x".repeat(301);
    expect(errorsFor(body).giftMessage).toMatch(/under 300/);
  });

  it("rejects unknown fields, such as a price sent by the browser", () => {
    const body = { ...valid(), items: [{ productId: A, qty: 1, price: 0.01 }] };
    expect(parse(body).success).toBe(false);
    expect(parse({ ...valid(), total: 1 }).success).toBe(false);
  });

  it("checks items: at least one, valid ids, quantities 1–20, no duplicates", () => {
    expect(parse({ ...valid(), items: [] }).success).toBe(false);
    expect(parse({ ...valid(), items: [{ productId: "x", qty: 1 }] }).success).toBe(false);
    expect(parse({ ...valid(), items: [{ productId: A, qty: 0 }] }).success).toBe(false);
    expect(parse({ ...valid(), items: [{ productId: A, qty: 21 }] }).success).toBe(false);
    expect(parse({ ...valid(), items: [{ productId: A, qty: 1.5 }] }).success).toBe(false);
    expect(parse({ ...valid(), items: [{ productId: A, qty: 1 }, { productId: A, qty: 1 }] }).success).toBe(false);
  });
});
