// Rules for the admin product form (Requirement 5.3). They match the database
// checks in migrations/20261223025155_create_products.sql.

import { z } from "zod";
import { CATEGORY_SLUGS } from "./categories";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// "120", "120.5" or "1,234.50" -> 120.00 / 120.50 / 1234.50
const PRICE = /^\d{1,7}(\.\d{1,2})?$/;

export const productFormSchema = z.strictObject({
  name: z.string().trim().min(1, "Please enter a name.").max(200, "Please keep the name under 200 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80, "Please keep the web address under 80 characters.")
    .refine((s) => s === "" || SLUG_PATTERN.test(s), "Use lowercase letters, digits and single hyphens only."),
  description: z.string().trim().max(5000, "Please keep the description under 5,000 characters."),
  price: z
    .string()
    .trim()
    .transform((s) => s.replace(/^S?\$/i, "").replace(/,/g, ""))
    .refine((s) => PRICE.test(s), "Enter a price in S$, for example 120 or 120.50.")
    .transform((s) => Number(s)),
  active: z.boolean(),
  category: z.enum(CATEGORY_SLUGS, "Please choose a category."),
});

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;
export type ProductField = keyof ProductFormValues;

export function productFieldErrors(error: z.ZodError): Partial<Record<ProductField, string>> {
  const out: Partial<Record<ProductField, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in out)) out[key as ProductField] = issue.message;
  }
  return out;
}

// CSV export (Requirement 6.4). Cells that start with = + - @ or a tab are
// prefixed with ' so spreadsheet apps don't run them as formulas.
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
