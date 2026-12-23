// One-off: copy the shop's own photos from the Wix site pages into public/site/
// (static files, optimised by the image service). Wix stock images are not copied.
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const photos = {
  "at-work": "https://static.wixstatic.com/media/f08d7b_9d0e9a8e86f34492b6580d5440f7222d~mv2.jpeg",
  "testimonial-1": "https://static.wixstatic.com/media/f08d7b_4a2cb9cab65044b3978c27fd07016b3e~mv2.jpg",
  "testimonial-2": "https://static.wixstatic.com/media/f08d7b_709c7a9273d54c52969f420ed502ba0d~mv2.jpg",
  "testimonial-3": "https://static.wixstatic.com/media/f08d7b_3edc21b44f2846568f54e813fb31940d~mv2.jpg",
  "testimonial-4": "https://static.wixstatic.com/media/f08d7b_dd1e90518d4f4e04b3022a283c93bde8~mv2.jpeg",
};
for (const [name, url] of Object.entries(photos)) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const input = Buffer.from(await res.arrayBuffer());
  const out = await sharp(input).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const meta = await sharp(out).metadata();
  writeFileSync(`public/site/${name}.webp`, out);
  console.log(`${name}: ${meta.width}x${meta.height}, ${Math.round(out.length / 1024)} KB`);
}
