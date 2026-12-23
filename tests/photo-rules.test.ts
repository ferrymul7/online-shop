import { describe, expect, it } from "vitest";
import { contentTypeForKey, detectPhotoType, PHOTO_KEY, photoKey } from "../lib/photo-rules";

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
