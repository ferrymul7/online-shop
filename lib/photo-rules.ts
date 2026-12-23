// Photo rules shared by the upload action and the photo route, with no AWS or
// Next.js dependencies so they can be unit-tested.

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024; // 4 MB; the request limit is 6 MB

export type PhotoType = { ext: "jpg" | "png" | "webp"; contentType: string };

// Detect the type from the file's first bytes, not from its name or the browser's claim.
export function detectPhotoType(bytes: Uint8Array): PhotoType | null {
  const b = bytes;
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", contentType: "image/jpeg" };
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) {
    return { ext: "png", contentType: "image/png" };
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", contentType: "image/webp" };
  return null;
}

// products/<slug>-<10 hex>.<ext>: the only keys the photo route serves.
export const PHOTO_KEY = /^products\/[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{10}\.(?:webp|jpg|png)$/;

export function photoKey(slug: string, sha256Hex: string, ext: PhotoType["ext"]): string {
  return `products/${slug}-${sha256Hex.slice(0, 10)}.${ext}`;
}

export const PHOTO_URL_PREFIX = "/photos/";

export function contentTypeForKey(key: string): string {
  return key.endsWith(".png") ? "image/png" : key.endsWith(".jpg") ? "image/jpeg" : "image/webp";
}

// Amplify's image service loads only static files and allowed remote hosts, not
// server routes, so bucket photos are served as stored (WebP, at most 1600 px,
// resized before upload). Pass this to next/image's `unoptimized`.
export function isBucketPhoto(src: string | null | undefined): boolean {
  return typeof src === "string" && src.startsWith(PHOTO_URL_PREFIX);
}
