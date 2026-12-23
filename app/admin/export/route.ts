// GET /admin/export: products table as CSV for the owner (Requirement 6.4).
import { checkOwner } from "@/lib/admin-auth";
import { toCsv } from "@/lib/product-schema";
import { todayInSingapore } from "@/lib/order-schema";

export const dynamic = "force-dynamic";

const COLUMNS = ["id", "slug", "name", "category", "description", "price_sgd", "photo_url", "active", "display_order", "updated_at"];

export async function GET() {
  const result = await checkOwner();
  if (!result.ok) {
    return new Response(result.reason === "unavailable" ? "Service unavailable" : "Sign in as the owner first.", {
      status: result.reason === "unavailable" ? 503 : 401,
      headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" },
    });
  }
  const { data, error } = await result.owner.db.from("products").select(COLUMNS.join(", ")).order("display_order");
  if (error) return new Response("Export failed", { status: 503, headers: { "cache-control": "no-store" } });

  const rows = ((data ?? []) as unknown as Record<string, unknown>[]).map((r) => COLUMNS.map((c) => r[c]));
  return new Response("\uFEFF" + toCsv(COLUMNS, rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="sevenpetals-products-${todayInSingapore()}.csv"`,
      "cache-control": "no-store",
    },
  });
}
