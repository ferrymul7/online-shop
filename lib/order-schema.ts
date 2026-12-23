// Order request rules, shared by the checkout form (Task 5) and the order route
// (Task 6), so both check the same thing. Requirement 3.1; design "Order route".
// Safe to import from browser code.

import { z } from "zod";
import { MAX_LINES, MAX_QTY } from "./cart-core";

export const SHOP_TIME_ZONE = "Asia/Singapore";
export const MAX_DAYS_AHEAD = 365;
export const GIFT_MESSAGE_MAX = 300;

// Today's date in Singapore as YYYY-MM-DD.
export function todayInSingapore(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TIME_ZONE }).format(now);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Accepts Singapore numbers (8 digits, optional +65) and international numbers
// (+ and 8–15 digits). Spaces, dashes, dots and brackets are allowed.
const PHONE_CHARS = /^\+?[0-9 ().-]+$/;
export function isValidPhone(value: string): boolean {
  if (!PHONE_CHARS.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

const POSTAL_CODE = /(^|\D)\d{6}(\D|$)/; // Singapore postal codes have 6 digits

export function makeCustomerSchema(now: Date = new Date()) {
  const today = todayInSingapore(now);
  const latest = addDays(today, MAX_DAYS_AHEAD);

  return z.strictObject({
    name: z
      .string()
      .trim()
      .min(2, "Please enter your name.")
      .max(100, "Please keep your name under 100 characters."),
    phone: z
      .string()
      .trim()
      .refine(isValidPhone, "Please enter a WhatsApp or phone number, for example 9123 4567."),
    email: z
      .string()
      .trim()
      .max(254, "Please enter a shorter email address.")
      .pipe(z.email("Please enter a valid email address.")),
    deliveryDate: z
      .iso.date("Please choose a delivery date.")
      .refine((d) => d >= today, "Please choose today or a later date.")
      .refine((d) => d <= latest, "Please choose a date within the next year."),
    address: z
      .string()
      .trim()
      .min(10, "Please enter the full delivery address.")
      .max(500, "Please keep the address under 500 characters.")
      .refine((a) => POSTAL_CODE.test(a), "Please include the 6-digit postal code."),
    giftMessage: z
      .string()
      .trim()
      .max(GIFT_MESSAGE_MAX, `Please keep the gift message under ${GIFT_MESSAGE_MAX} characters.`)
      .default(""),
  });
}

export function makeOrderRequestSchema(now: Date = new Date()) {
  return z.strictObject({
    customer: makeCustomerSchema(now),
    items: z
      .array(
        z.strictObject({
          productId: z.uuid(),
          qty: z.number().int().min(1).max(MAX_QTY),
        }),
      )
      .min(1, "Your cart is empty.")
      .max(MAX_LINES)
      .refine(
        (items) => new Set(items.map((i) => i.productId)).size === items.length,
        "Each product may appear only once.",
      ),
    turnstileToken: z.string().max(2048),
    company: z.string().max(200), // honeypot: must stay empty (Requirement 4.4)
  });
}

export type CustomerInput = z.input<ReturnType<typeof makeCustomerSchema>>;
export type Customer = z.output<ReturnType<typeof makeCustomerSchema>>;
export type OrderRequest = z.input<ReturnType<typeof makeOrderRequestSchema>>;

export type CustomerField = keyof Customer;
export type FieldErrors = Partial<Record<CustomerField, string>>;

// First error message per customer field, for showing next to the inputs.
export function customerFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path[0] === "customer" ? issue.path[1] : issue.path[0];
    if (typeof path === "string" && !(path in out)) out[path as CustomerField] = issue.message;
  }
  return out;
}

// Response contract of POST /api/order.
export type OrderSummaryLine = { name: string; qty: number; unitCents: number; lineCents: number };
export type OrderSummary = {
  reference: string; // for example SP-261224-7K3Q, shown to the customer and in the email
  customerName: string;
  deliveryDate: string;
  lines: OrderSummaryLine[];
  totalCents: number;
};
export type OrderErrorCode =
  | "invalid_input"
  | "bot_check_failed"
  | "product_unavailable"
  | "send_failed"
  | "server_error";
export type OrderResponse =
  | { ok: true; summary: OrderSummary }
  | { ok: false; error: OrderErrorCode; message: string; fieldErrors?: FieldErrors };
