// GET /photos/products/<slug>-<hash>.<ext>: public product photos, served from
// the private bucket. Public by design (the shop's own images). Only keys that
// match PHOTO_KEY are read, so nothing else in the bucket can be reached. Keys
// change whenever the photo changes, so responses are cached for a year.

import { contentTypeForKey, fullKeyCandidates, PHOTO_KEY } from "@/lib/photo-rules";
import { getPhoto } from "@/lib/photo-store";

export async function GET(_request: Request, ctx: RouteContext<"/photos/[...key]">) {
  const { key: parts } = await ctx.params;
  const key = parts.join("/");
  if (!PHOTO_KEY.test(key)) return new Response("Not found", { status: 404 });

  let photo: Awaited<ReturnType<typeof getPhoto>>;
  let servedKey = key;
  try {
    photo = await getPhoto(key);
    // A missing 600 px grid copy falls back to the full photo.
    for (const candidate of photo ? [] : fullKeyCandidates(key)) {
      photo = await getPhoto(candidate);
      if (photo) {
        servedKey = candidate;
        break;
      }
    }
  } catch (error) {
    console.error(JSON.stringify({ event: "photo_read_failed", error: (error as Error).name }));
    return new Response("Unavailable", { status: 503, headers: { "cache-control": "no-store" } });
  }
  if (!photo) return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });

  return new Response(Buffer.from(photo.body), {
    headers: {
      "content-type": contentTypeForKey(servedKey), // from the key, never from stored metadata
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
