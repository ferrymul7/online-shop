import { describe, expect, it } from "vitest";
import { csvCell, productFormSchema, slugify, toCsv } from "../lib/product-schema";

const valid = { name: "Pink Halo", slug: "", description: "", price: "98", active: true, category: "seasonal" };

describe("slugify", () => {
  it("makes web addresses like the seeded ones", () => {
    expect(slugify("Valentine’s Day special")).toBe("valentines-day-special");
    expect(slugify("  Pure & Beauty ")).toBe("pure-beauty");
    expect(slugify("Crème Brûlée")).toBe("creme-brulee");
    expect(slugify("Mini Cinnamon Tree(seasonal)")).toBe("mini-cinnamon-tree-seasonal");
    expect(slugify("!!!")).toBe("");
  });
});

describe("product form", () => {
  it("accepts prices with or without S$, commas and cents", () => {
    for (const [input, out] of [["98", 98], ["120.5", 120.5], ["S$1,234.50", 1234.5], ["$9", 9]] as const) {
      const r = productFormSchema.safeParse({ ...valid, price: input });
      expect(r.success && r.data.price, input).toBe(out);
    }
  });

  it("rejects bad prices, names and web addresses", () => {
    for (const price of ["", "abc", "-5", "1.234", "12345678"]) {
      expect(productFormSchema.safeParse({ ...valid, price }).success, price).toBe(false);
    }
    expect(productFormSchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
    for (const slug of ["Has Space", "double--hyphen", "-start", "end-", "émoji"]) {
      expect(productFormSchema.safeParse({ ...valid, slug }).success, slug).toBe(false);
    }
    expect(productFormSchema.safeParse({ ...valid, slug: "PINK-HALO" }).success).toBe(true); // lowercased
  });

  it("needs a known category", () => {
    expect(productFormSchema.safeParse({ ...valid, category: "condolences" }).success).toBe(true);
    expect(productFormSchema.safeParse({ ...valid, category: "weddings" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...valid, category: "" }).success).toBe(false);
  });

  it("rejects unknown fields", () => {
    expect(productFormSchema.safeParse({ ...valid, display_order: 1 }).success).toBe(false);
  });
});

describe("CSV export", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('Roses, "red"\nand white')).toBe('"Roses, ""red""\nand white"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(true)).toBe("true");
  });

  it("neutralises spreadsheet formulas", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+65 9123")).toBe("'+65 9123");
    expect(csvCell("@sum")).toBe("'@sum");
    expect(csvCell("-1")).toBe("'-1");
  });

  it("builds rows with CRLF line ends", () => {
    expect(toCsv(["a", "b"], [[1, "x"]])).toBe("a,b\r\n1,x\r\n");
  });
});
