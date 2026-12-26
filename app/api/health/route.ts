// GET /api/health: public health check for the hourly AWS monitor
// (sevenpetals-health-monitor), which probes this URL and alarms after two
// consecutive failures. Returns 200 only when the app can also read the
// backend database, so a paused/unreachable backend still alarms; 503
// otherwise. The response carries no data beyond the status itself.

import { createClient } from "@aws-amplifygen3/backend-client-js";

// Never prerender or cache: every probe must run the check afresh.
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 5_000;

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

async function checkBackend(): Promise<void> {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Backend URL or publishable key not set");
  // Cheapest read that proves the backend is up: one active product id,
  // via the publishable (`anon`) key, same as lib/catalog.ts. The row
  // itself is discarded and never returned.
  const query = createClient(url, key)
    .from("products")
    .select("id")
    .eq("active", true)
    .limit(1);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { error } = await Promise.race([
      query,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Backend check timed out")),
          TIMEOUT_MS,
        );
      }),
    ]);
    if (error) throw new Error(`Backend check failed: ${error.code ?? "unknown"}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  try {
    await checkBackend();
    return json(200, { status: "ok" });
  } catch (error) {
    // Log the reason server-side only; the public body stays generic.
    console.error(
      JSON.stringify({
        event: "health_check_failed",
        error: error instanceof Error ? error.message : "unknown",
      }),
    );
    return json(503, { status: "error" });
  }
}
