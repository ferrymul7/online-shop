// Server-side Turnstile check with Cloudflare Siteverify (Requirements 4.2, 4.3).
// Fails closed: any doubt means the order is not accepted.

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_TOKEN_LENGTH = 2048;

export type TurnstileResult =
  | { ok: true }
  | { ok: false; reason: "missing_token" | "rejected" | "hostname_mismatch" | "action_mismatch" }
  | { ok: false; reason: "unavailable" }; // Cloudflare could not be reached or answered oddly

export type TurnstileCheck = (token: string, remoteIp: string | null) => Promise<TurnstileResult>;

type Options = {
  secret: string;
  allowedHostnames: string[];
  expectedAction?: string;
  // Cloudflare's test secrets accept any token. Results from them are refused
  // unless this is set (TURNSTILE_ALLOW_TEST_KEYS=true, preview and local only).
  allowTestKeys?: boolean;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

export function createTurnstileCheck({
  secret,
  allowedHostnames,
  expectedAction,
  allowTestKeys = false,
  timeoutMs = 10_000,
  fetchImpl = fetch,
}: Options): TurnstileCheck {
  const allowed = new Set(allowedHostnames.map((h) => h.trim().toLowerCase()).filter(Boolean));

  return async (token, remoteIp) => {
    if (!token || token.length > MAX_TOKEN_LENGTH) return { ok: false, reason: "missing_token" };

    const form = new URLSearchParams({ secret, response: token });
    if (remoteIp) form.set("remoteip", remoteIp);

    let data: {
      success?: unknown;
      hostname?: unknown;
      action?: unknown;
      "error-codes"?: unknown;
      metadata?: { result_with_testing_key?: unknown };
    };
    try {
      const response = await fetchImpl(SITEVERIFY_URL, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) return { ok: false, reason: "unavailable" };
      data = await response.json();
    } catch {
      return { ok: false, reason: "unavailable" };
    }

    if (data.metadata?.result_with_testing_key === true && !allowTestKeys) {
      return { ok: false, reason: "unavailable" }; // a test secret where a real one belongs
    }
    if (data.success !== true) {
      const codes = Array.isArray(data["error-codes"]) ? data["error-codes"] : [];
      // A bad secret or Cloudflare error is our problem, not the visitor's.
      if (codes.some((c) => c === "internal-error" || c === "invalid-input-secret" || c === "missing-input-secret")) {
        return { ok: false, reason: "unavailable" };
      }
      return { ok: false, reason: "rejected" };
    }
    if (typeof data.hostname !== "string" || !allowed.has(data.hostname.toLowerCase())) {
      return { ok: false, reason: "hostname_mismatch" };
    }
    // Test keys return no action; real widgets always do.
    if (expectedAction && data.action !== undefined && data.action !== expectedAction) {
      return { ok: false, reason: "action_mismatch" };
    }
    return { ok: true };
  };
}

// First address in X-Forwarded-For, if it looks like an IP. Only a hint for Cloudflare.
export function clientIp(headers: Headers): string | null {
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  return /^[0-9a-f:.]{3,45}$/i.test(first) ? first : null;
}
