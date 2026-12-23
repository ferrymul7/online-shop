// One-off: copy the product photos from Wix into photos/products/ as WebP.
// Reads the Wix photo links from seed.sql, writes photos/products/<slug>-<hash>.webp
// (longest side 1600 px, quality 80) and photos/manifest.json (slug -> key).
// Usage: node scripts/import-wix-photos.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const seed = readFileSync("seed.sql", "utf8");
// One VALUES row per line start; a description may span several lines.
const rows = [...seed.matchAll(/^\s*\('([a-z0-9-]+)',.*?'(https:\/\/static\.wixstatic\.com\/media\/[^']+)'/gms)].map((m) => ({
  slug: m[1],
  url: m[2],
}));
if (rows.length === 0) throw new Error("No Wix photo links found in seed.sql");

mkdirSync("photos/products", { recursive: true });
const manifest = {};
let total = 0;
for (const { slug, url } of rows) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${slug}: HTTP ${res.status}`);
  const original = Buffer.from(await res.arrayBuffer());
  const webp = await sharp(original)
    .rotate() // apply EXIF orientation
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  const hash = createHash("sha256").update(webp).digest("hex").slice(0, 10);
  const key = `products/${slug}-${hash}.webp`;
  writeFileSync(`photos/${key}`, webp);
  manifest[slug] = { key, source: url, bytes: webp.length };
  total += webp.length;
  console.log(`${slug}: ${(original.length / 1024).toFixed(0)} KB -> ${(webp.length / 1024).toFixed(0)} KB`);
  await new Promise((r) => setTimeout(r, 300)); // be polite to Wix
}
writeFileSync("photos/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
console.log(`${rows.length} photos, ${(total / 1024 / 1024).toFixed(1)} MB in photos/products/`);
