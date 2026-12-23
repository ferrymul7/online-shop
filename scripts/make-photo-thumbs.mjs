// Make the 600 px grid copy (<photo>.w600.webp) for every photo in photos/products/
// that doesn't have one yet. Then run scripts/photos-sync.sh push.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

let made = 0;
for (const name of readdirSync("photos/products")) {
  if (name.includes(".w600.") || !/\.(webp|jpg|png)$/.test(name)) continue;
  const thumb = name.replace(/\.(webp|jpg|png)$/, ".w600.webp");
  if (existsSync(`photos/products/${thumb}`)) continue;
  const out = await sharp(`photos/products/${name}`)
    .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();
  writeFileSync(`photos/products/${thumb}`, out);
  made++;
}
console.log(`${made} grid copies made`);
