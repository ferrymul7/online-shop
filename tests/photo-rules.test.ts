import { describe, expect, it } from "vitest";
import { contentTypeForKey, detectPhotoType, fullKeyCandidates, PHOTO_KEY, photoKey, thumbKey, thumbUrl } from "../lib/photo-rules";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe("detectPhotoType", () => {
  it("recognises JPEG, PNG and WebP by content", () => {
    expect(detectPhotoType(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe("jpg");
    expect(detectPhotoType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe("png");
    expect(detectPhotoType(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBP")))?.ext).toBe("webp");
  });

  it("rejects anything else, whatever its name", () => {
    expect(detectPhotoType(bytes(...ascii("<svg")))).toBeNull();
    expect(detectPhotoType(bytes(...ascii("GIF89a")))).toBeNull();
    expect(detectPhotoType(bytes(...ascii("<html>")))).toBeNull();
    expect(detectPhotoType(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });
});

describe("photo keys", () => {
  it("builds keys the photo route accepts", () => {
    const key = photoKey("pink-halo", "0123456789abcdef", "webp");
    expect(key).toBe("products/pink-halo-0123456789.webp");
    expect(PHOTO_KEY.test(key)).toBe(true);
    expect(contentTypeForKey(key)).toBe("image/webp");
  });

  it("refuses keys outside products/ or with odd characters", () => {
    for (const k of [
      "products/../secret.webp",
      "products/a-0123456789.svg",
      "other/a-0123456789.webp",
      "products/a/b-0123456789.webp",
      "products/A-0123456789.webp",
      "products/a-01234.webp",
      "products/a-0123456789.webp?x=1",
    ]) {
      expect(PHOTO_KEY.test(k), k).toBe(false);
    }
  });
});

describe("grid copies", () => {
  it("names the 600 px copy next to the full photo and accepts it in the route", () => {
    expect(thumbKey("products/pink-halo-0123456789.jpg")).toBe("products/pink-halo-0123456789.w600.webp");
    expect(PHOTO_KEY.test("products/pink-halo-0123456789.w600.webp")).toBe(true);
    expect(PHOTO_KEY.test("products/pink-halo-0123456789.w600.w600.webp")).toBe(false);
    expect(fullKeyCandidates("products/pink-halo-0123456789.w600.webp")).toEqual([
      "products/pink-halo-0123456789.webp",
      "products/pink-halo-0123456789.jpg",
      "products/pink-halo-0123456789.png",
    ]);
    expect(fullKeyCandidates("products/pink-halo-0123456789.webp")).toEqual([]);
  });

  it("uses the copy only for bucket photos", () => {
    expect(thumbUrl("/photos/products/a-0123456789.webp")).toBe("/photos/products/a-0123456789.w600.webp");
    expect(thumbUrl("https://static.wixstatic.com/media/x.jpg")).toBe("https://static.wixstatic.com/media/x.jpg");
    expect(thumbUrl(null)).toBeNull();
  });
});
