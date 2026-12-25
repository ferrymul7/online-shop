// Order handling (Requirements 3.2–3.8, 4.2–4.4), kept free of Next.js and AWS
// so it can be unit-tested with fakes. app/api/order/route.ts wires the real
// Turnstile check, database and SES.
//
// Steps, in the order the design gives them:
//   1. honeypot filled -> pretend success, send nothing
//   2. Turnstile token checked with Cloudflare
//   3. input checked (same rules as the form)
//   4. products loaded from the database; missing or hidden -> rejected
//   5. prices and total computed here, never taken from the browser
//   6. email sent; failure -> 502, the browser keeps the cart
// Nothing is stored (Requirement 3.8).

import { toCents } from "./cart-core";
import { buildCustomerOrderEmail, buildOrderEmail, type OrderEmail } from "./order-email";
import {
  customerFieldErrors,
  makeOrderRequestSchema,
  todayInSingapore,
  type OrderResponse,
  type OrderSummaryLine,
} from "./order-schema";
import { CONTACT_SENTENCE } from "./shop";
import type { TurnstileCheck } from "./turnstile-verify";

export type PricedProduct = { id: string; name: string; price_sgd: number | string };

export type OrderDeps = {
  checkTurnstile: TurnstileCheck;
  // Returns the requested products that exist and are active.
  loadActiveProducts: (ids: string[]) => Promise<PricedProduct[]>;
  sendEmail: (email: OrderEmail & { replyTo: string; customerCopy?: OrderEmail & { to: string } }) => Promise<void>;
  now?: () => Date;
  makeReference?: (now: Date) => string;
  log?: (event: string, detail?: Record<string, unknown>) => void;
};

export type OrderResult = { status: number; body: OrderResponse };

const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O, 1/I

export function makeOrderReference(now: Date, random = crypto.getRandomValues.bind(crypto)): string {
  const date = todayInSingapore(now).slice(2).replace(/-/g, ""); // YYMMDD
  const bytes = random(new Uint8Array(4));
  const suffix = Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("");
  return `SP-${date}-${suffix}`;
}

const fail = (
  status: number,
  error: Extract<OrderResponse, { ok: false }>["error"],
  message: string,
  extra: Partial<Extract<OrderResponse, { ok: false }>> = {},
): OrderResult => ({ status, body: { ok: false, error, message, ...extra } });

export async function handleOrder(raw: unknown, remoteIp: string | null, deps: OrderDeps): Promise<OrderResult> {
  const now = (deps.now ?? (() => new Date()))();
  const log = deps.log ?? (() => {});
  const reference = (deps.makeReference ?? makeOrderReference)(now);
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  // 1. Honeypot (Requirement 4.4): answer like a success so bots learn nothing.
  if (typeof body.company === "string" && body.company.trim() !== "") {
    log("order_honeypot", { reference });
    return {
      status: 200,
      body: {
        ok: true,
        summary: { reference, customerName: "", deliveryDate: todayInSingapore(now), lines: [], totalCents: 0 },
      },
    };
  }

  // 2. Turnstile (Requirements 4.2, 4.3)
  const token = typeof body.turnstileToken === "string" ? body.turnstileToken : "";
  const check = await deps.checkTurnstile(token, remoteIp);
  if (!check.ok) {
    log("order_turnstile_failed", { reference, reason: check.reason });
    if (check.reason === "unavailable") {
      return fail(
        503,
        "server_error",
        `We couldn't complete the security check. Please try again in a moment, or ${CONTACT_SENTENCE}.`,
      );
    }
    return fail(400, "bot_check_failed", "The security check failed. Please try again.");
  }

  // 3. Input
  const parsed = makeOrderRequestSchema(now).safeParse(body);
  if (!parsed.success) {
    log("order_invalid_input", { reference, fields: parsed.error.issues.map((i) => i.path.join(".")) });
    const fieldErrors = customerFieldErrors(parsed.error);
    return fail(400, "invalid_input", "Please check the highlighted fields and try again.", { fieldErrors });
  }
  const { customer, items } = parsed.data;

  // 4. Products (Requirement 3.4)
  let products: PricedProduct[];
  try {
    products = await deps.loadActiveProducts(items.map((i) => i.productId));
  } catch (error) {
    log("order_products_failed", { reference, error: errorName(error) });
    return fail(
      503,
      "server_error",
      `We couldn't check your order right now. Please try again in a moment, or ${CONTACT_SENTENCE}.`,
    );
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  const missing = items.filter((i) => !byId.has(i.productId));
  if (missing.length > 0) {
    log("order_product_unavailable", { reference, count: missing.length });
    return fail(
      409,
      "product_unavailable",
      missing.length === 1
        ? "One item in your cart is no longer available. Please review your cart."
        : `${missing.length} items in your cart are no longer available. Please review your cart.`,
    );
  }

  // 5. Prices from the database only (Requirement 3.3)
  const lines: OrderSummaryLine[] = items.map(({ productId, qty }) => {
    const product = byId.get(productId)!;
    const unitCents = toCents(product.price_sgd);
    return { name: product.name, qty, unitCents, lineCents: unitCents * qty };
  });
  const totalCents = lines.reduce((sum, l) => sum + l.lineCents, 0);

  // 6. Email (Requirements 3.5, 3.7)
  const email = buildOrderEmail({ reference, customer, lines, totalCents, receivedAt: now });
  try {
    const customerCopy = buildCustomerOrderEmail({ reference, customer, lines, totalCents, receivedAt: now });
    await deps.sendEmail({ ...email, replyTo: customer.email, customerCopy: { ...customerCopy, to: customer.email } });
  } catch (error) {
    log("order_email_failed", { reference, error: errorName(error), detail: errorDetail(error) });
    return fail(
      502,
      "send_failed",
      `We couldn't send your order. Your cart is saved. Please try again in a moment, or ${CONTACT_SENTENCE}.`,
    );
  }

  log("order_sent", { reference, lines: lines.length, totalCents });
  return {
    status: 200,
    body: {
      ok: true,
      summary: { reference, customerName: customer.name, deliveryDate: customer.deliveryDate, lines, totalCents },
    },
  };
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}

// The AWS error message names the action and resource that failed. Email
// addresses are replaced so customer details never reach the logs.
export function errorDetail(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  return message.replace(/[^\s<>"'@,;:/]+@[^\s<>"',;:/]+/g, "<email>").slice(0, 300);
}
