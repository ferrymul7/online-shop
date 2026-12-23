// Task 6.5: re-pricing, validation, honeypot, Turnstile, unavailable products, SES failure.
import { describe, expect, it, vi } from "vitest";
import { escapeHtml, buildOrderEmail } from "../lib/order-email";
import { errorDetail, handleOrder, makeOrderReference, type OrderDeps, type PricedProduct } from "../lib/order-service";
import { createTurnstileCheck, clientIp } from "../lib/turnstile-verify";

const NOW = new Date("2026-12-23T02:00:00Z"); // 10:00 in Singapore
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const catalog: PricedProduct[] = [
  { id: A, name: "Maison Crimson Blush", price_sgd: "120.00" },
  { id: B, name: "Wildflower Whisper", price_sgd: 198 },
];

const order = (overrides: Record<string, unknown> = {}) => ({
  customer: {
    name: "Tan Mei Ling",
    phone: "9123 4567",
    email: "meiling@example.sg",
    deliveryDate: "2026-12-24",
    address: "363 East Coast Road, Singapore 428981",
    giftMessage: "Happy birthday!",
  },
  items: [
    { productId: A, qty: 2 },
    { productId: B, qty: 1 },
  ],
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
  company: "",
  ...overrides,
});

function deps(overrides: Partial<OrderDeps> = {}) {
  const sent: Parameters<OrderDeps["sendEmail"]>[0][] = [];
  const d: OrderDeps = {
    checkTurnstile: vi.fn(async () => ({ ok: true as const })),
    loadActiveProducts: vi.fn(async (ids: string[]) => catalog.filter((p) => ids.includes(p.id))),
    sendEmail: vi.fn(async (email) => {
      sent.push(email);
    }),
    now: () => NOW,
    makeReference: () => "SP-261223-TEST",
    ...overrides,
  };
  return { d, sent };
}

describe("handleOrder", () => {
  it("re-prices from the database and sends one email", async () => {
    const { d, sent } = deps();
    const result = await handleOrder(order(), "203.0.113.5", d);
    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      ok: true,
      summary: {
        reference: "SP-261223-TEST",
        customerName: "Tan Mei Ling",
        deliveryDate: "2026-12-24",
        lines: [
          { name: "Maison Crimson Blush", qty: 2, unitCents: 12000, lineCents: 24000 },
          { name: "Wildflower Whisper", qty: 1, unitCents: 19800, lineCents: 19800 },
        ],
        totalCents: 43800,
      },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0].replyTo).toBe("meiling@example.sg");
    expect(sent[0].text).toContain("Total: S$438.00");
    expect(d.checkTurnstile).toHaveBeenCalledWith("XXXX.DUMMY.TOKEN.XXXX", "203.0.113.5");
  });

  it("rejects a price sent by the browser instead of using it", async () => {
    const { d, sent } = deps();
    const body = order({ items: [{ productId: A, qty: 1, price_sgd: 0.01 }] });
    const result = await handleOrder(body, null, d);
    expect(result.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("silently accepts and drops an order with the honeypot filled", async () => {
    const { d, sent } = deps();
    const result = await handleOrder(order({ company: "Acme Bots" }), null, d);
    expect(result.status).toBe(200);
    expect(result.body.ok).toBe(true);
    expect(sent).toHaveLength(0);
    expect(d.checkTurnstile).not.toHaveBeenCalled();
    expect(d.loadActiveProducts).not.toHaveBeenCalled();
  });

  it("returns 400 when Turnstile rejects the token, before reading the order", async () => {
    const { d, sent } = deps({ checkTurnstile: vi.fn(async () => ({ ok: false as const, reason: "rejected" as const })) });
    const result = await handleOrder(order(), null, d);
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ ok: false, error: "bot_check_failed" });
    expect(d.loadActiveProducts).not.toHaveBeenCalled();
    expect(sent).toHaveLength(0);
  });

  it("returns 400 for a missing token and for a hostname mismatch", async () => {
    for (const reason of ["missing_token", "hostname_mismatch"] as const) {
      const { d } = deps({ checkTurnstile: vi.fn(async () => ({ ok: false as const, reason })) });
      expect((await handleOrder(order({ turnstileToken: "" }), null, d)).status).toBe(400);
    }
  });

  it("returns 503 when Cloudflare cannot be reached", async () => {
    const { d, sent } = deps({ checkTurnstile: vi.fn(async () => ({ ok: false as const, reason: "unavailable" as const })) });
    const result = await handleOrder(order(), null, d);
    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ ok: false, error: "server_error" });
    expect(sent).toHaveLength(0);
  });

  it("returns field errors for invalid input", async () => {
    const { d, sent } = deps();
    const body = order();
    (body.customer as Record<string, string>).deliveryDate = "2026-12-22";
    (body.customer as Record<string, string>).email = "nope";
    const result = await handleOrder(body, null, d);
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ ok: false, error: "invalid_input" });
    expect(Object.keys((result.body as { fieldErrors: object }).fieldErrors).sort()).toEqual(["deliveryDate", "email"]);
    expect(sent).toHaveLength(0);
  });

  it("returns 409 when a product is missing or hidden", async () => {
    const { d, sent } = deps({ loadActiveProducts: vi.fn(async () => [catalog[0]]) });
    const result = await handleOrder(order(), null, d);
    expect(result.status).toBe(409);
    expect(result.body).toMatchObject({ ok: false, error: "product_unavailable" });
    expect(sent).toHaveLength(0);
  });

  it("returns 503 when the database lookup fails", async () => {
    const { d } = deps({ loadActiveProducts: vi.fn(async () => Promise.reject(new Error("db down"))) });
    expect((await handleOrder(order(), null, d)).status).toBe(503);
  });

  it("returns 502 when SES fails, so the browser keeps the cart", async () => {
    const { d } = deps({ sendEmail: vi.fn(async () => Promise.reject(new Error("SES down"))) });
    const result = await handleOrder(order(), null, d);
    expect(result.status).toBe(502);
    expect(result.body).toMatchObject({ ok: false, error: "send_failed" });
    expect((result.body as { message: string }).message).toContain("seven_petals@outlook.com");
  });

  it("never logs customer details", async () => {
    const lines: string[] = [];
    const { d } = deps({ log: (event, detail) => lines.push(JSON.stringify({ event, ...detail })) });
    await handleOrder(order(), null, d);
    const all = lines.join("\n");
    for (const secret of ["Tan Mei Ling", "9123", "meiling@", "East Coast", "birthday"]) expect(all).not.toContain(secret);
  });
});

describe("order reference", () => {
  it("uses the Singapore date and an unambiguous suffix", () => {
    const ref = makeOrderReference(new Date("2026-12-23T16:30:00Z"), (a: Uint8Array) => a.fill(0));
    expect(ref).toBe("SP-261224-2222");
    expect(makeOrderReference(NOW)).toMatch(/^SP-261223-[2-9A-HJ-NP-Z]{4}$/);
  });
});

describe("order email", () => {
  it("escapes customer text in the HTML and keeps the subject on one line", () => {
    const email = buildOrderEmail({
      reference: "SP-261223-TEST",
      customer: {
        name: 'Eve <script>alert("x")</script>\nBcc: x@evil.test',
        phone: "9123 4567",
        email: "eve@example.sg",
        deliveryDate: "2026-12-24",
        address: "1 <b>Road</b>, Singapore 123456",
        giftMessage: "Line 1\nLine 2 & <img src=x>",
      },
      lines: [{ name: "Rose <i>", qty: 1, unitCents: 1000, lineCents: 1000 }],
      totalCents: 1000,
      receivedAt: NOW,
    });
    expect(email.html).not.toMatch(/<script|<img|<b>Road|<i>/);
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).toContain("Line 1<br>Line 2 &amp; &lt;img src=x&gt;");
    expect(email.subject).not.toMatch(/[\r\n]/);
    expect(email.subject).toContain("Thursday, 24 December 2026");
    expect(email.text).toContain("Total: S$10.00");
  });

  it("keeps the address on separate lines in the HTML and text", () => {
    const email = buildOrderEmail({
      reference: "SP-261223-TEST",
      customer: {
        name: "Tan Mei Ling",
        phone: "9123 4567",
        email: "meiling@example.sg",
        deliveryDate: "2026-12-24",
        address: "363 East Coast Road, #01-01\r\nSingapore 428981",
        giftMessage: "",
      },
      lines: [],
      totalCents: 0,
      receivedAt: NOW,
    });
    expect(email.html).toContain("363 East Coast Road, #01-01<br>Singapore 428981");
    expect(email.text).toContain("363 East Coast Road, #01-01\r\nSingapore 428981");
  });

  it("escapes all HTML special characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});

describe("Turnstile check", () => {
  const respond = (body: unknown, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  const check = (fetchImpl: typeof fetch) =>
    createTurnstileCheck({ secret: "s", allowedHostnames: ["sevenpetals.shop", "www.sevenpetals.shop"], expectedAction: "order", fetchImpl });

  it("accepts a valid token from an allowed hostname", async () => {
    const f = respond({ success: true, hostname: "www.sevenpetals.shop", action: "order" });
    expect(await check(f)("t", "203.0.113.5")).toEqual({ ok: true });
    const [, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    const sentBody = new URLSearchParams(String(init.body));
    expect(sentBody.get("secret")).toBe("s");
    expect(sentBody.get("response")).toBe("t");
    expect(sentBody.get("remoteip")).toBe("203.0.113.5");
  });

  it("rejects other hostnames, other actions, failed tokens and missing tokens", async () => {
    expect(await check(respond({ success: true, hostname: "evil.example", action: "order" }))("t", null)).toMatchObject({ reason: "hostname_mismatch" });
    expect(await check(respond({ success: true, hostname: "sevenpetals.shop", action: "login" }))("t", null)).toMatchObject({ reason: "action_mismatch" });
    expect(await check(respond({ success: false, "error-codes": ["timeout-or-duplicate"] }))("t", null)).toMatchObject({ reason: "rejected" });
    expect(await check(respond({ success: true, hostname: "sevenpetals.shop" }))("", null)).toMatchObject({ reason: "missing_token" });
    expect(await check(respond({ success: true, hostname: "sevenpetals.shop" }))("x".repeat(2049), null)).toMatchObject({ reason: "missing_token" });
  });

  it("treats Cloudflare outages and bad secrets as unavailable, not as the visitor's fault", async () => {
    expect(await check(respond({}, 500))("t", null)).toMatchObject({ reason: "unavailable" });
    expect(await check(respond({ success: false, "error-codes": ["invalid-input-secret"] }))("t", null)).toMatchObject({ reason: "unavailable" });
    const boom = vi.fn(async () => Promise.reject(new TypeError("network"))) as unknown as typeof fetch;
    expect(await check(boom)("t", null)).toMatchObject({ reason: "unavailable" });
  });

  it("refuses results from Cloudflare test secrets unless test keys are allowed", async () => {
    const testResult = { success: true, hostname: "example.com", metadata: { result_with_testing_key: true } };
    const strict = createTurnstileCheck({ secret: "1x0000000000000000000000000000000AA", allowedHostnames: ["example.com"], fetchImpl: respond(testResult) });
    expect(await strict("t", null)).toMatchObject({ ok: false, reason: "unavailable" });
    const allowed = createTurnstileCheck({ secret: "1x0000000000000000000000000000000AA", allowedHostnames: ["example.com"], allowTestKeys: true, fetchImpl: respond(testResult) });
    expect(await allowed("t", null)).toEqual({ ok: true });
  });

  it("reads the first forwarded IP only when it looks like an address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
    expect(clientIp(new Headers({ "x-forwarded-for": "<script>" }))).toBeNull();
    expect(clientIp(new Headers())).toBeNull();
  });
});

describe("error detail for logs", () => {
  it("keeps the AWS reason but removes email addresses", () => {
    const e = new Error("User arn:aws:sts::1:assumed-role/r/s is not authorized to perform ses:SendEmail on resource arn:aws:ses:ap-southeast-1:1:identity/meiling@example.sg");
    const d = errorDetail(e);
    expect(d).toContain("ses:SendEmail");
    expect(d).not.toContain("meiling@example.sg");
    expect(d).toContain("identity/<email>");
  });
});
