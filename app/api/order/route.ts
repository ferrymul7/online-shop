// POST /api/order: public endpoint for anonymous shoppers (no sign-in by design).
// Protection: Cloudflare Turnstile, honeypot, strict input rules, server-side
// prices, a body size limit, and no data stored. See lib/order-service.ts.

import { createClient } from "@aws-amplifygen3/backend-client-js";
import { sendOrderEmail } from "@/lib/order-mailer";
import { handleOrder, type PricedProduct } from "@/lib/order-service";
import { clientIp, createTurnstileCheck } from "@/lib/turnstile-verify";

const MAX_BODY_BYTES = 16 * 1024;

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

const log = (event: string, detail: Record<string, unknown> = {}) =>
  console.info(JSON.stringify({ event, ...detail })); // never customer details

async function loadActiveProducts(ids: string[]): Promise<PricedProduct[]> {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Backend URL or publishable key not set");
  // Publishable key = `anon` role: row-level security returns active products only.
  const { data, error } = await createClient(url, key)
    .from("products")
    .select("id, name, price_sgd")
    .in("id", ids)
    .eq("active", true);
  if (error) throw new Error(`Product lookup failed: ${error.code ?? "unknown"}`);
  return (data ?? []) as PricedProduct[];
}

export async function POST(request: Request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const hostnames = (process.env.TURNSTILE_ALLOWED_HOSTNAMES ?? "").split(",");
  if (!secret || hostnames.every((h) => !h.trim())) {
    log("order_misconfigured", { turnstileSecret: Boolean(secret) });
    return json(503, { ok: false, error: "server_error", message: "Ordering is not available right now." });
  }

  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
    return json(415, { ok: false, error: "invalid_input", message: "Send the order as JSON." });
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: "invalid_input", message: "The order is too large." });
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: "invalid_input", message: "The order is too large." });
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { ok: false, error: "invalid_input", message: "The order could not be read." });
  }

  const result = await handleOrder(body, clientIp(request.headers), {
    checkTurnstile: createTurnstileCheck({
      secret,
      allowedHostnames: hostnames,
      expectedAction: "order",
      allowTestKeys: process.env.TURNSTILE_ALLOW_TEST_KEYS === "true",
    }),
    loadActiveProducts,
    sendEmail: sendOrderEmail,
    log,
  });
  return json(result.status, result.body);
}
