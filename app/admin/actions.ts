"use server";

// Admin server actions (Requirements 1.4, 5.3). Each one is a public POST
// endpoint, so each re-checks the owner, validates its input and writes as the
// signed-in owner (row-level security applies). After a change the catalog cache
// is expired at once, so customers see it on their next page view.

import { createHash } from "node:crypto";
import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkOwner } from "@/lib/admin-auth";
import { PRODUCTS_TAG, productTag } from "@/lib/catalog";
import { detectPhotoType, MAX_PHOTO_BYTES, PHOTO_URL_PREFIX, photoKey, thumbKey } from "@/lib/photo-rules";
import { putPhoto } from "@/lib/photo-store";
import { productFieldErrors, productFormSchema, slugify, type ProductField } from "@/lib/product-schema";

export type ProductFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Partial<Record<ProductField, string>>;
  values?: Record<string, string>;
};

const uuid = z.uuid();

function refreshCatalog(...slugs: string[]) {
  revalidateTag(PRODUCTS_TAG, { expire: 0 });
  for (const slug of new Set(slugs.filter(Boolean))) revalidateTag(productTag(slug), { expire: 0 });
}

async function ownerOrError() {
  const result = await checkOwner();
  if (!result.ok) {
    return {
      owner: null,
      error:
        result.reason === "unavailable"
          ? "The shop database could not be reached. Please try again."
          : "Your session has ended or you are not signed in as the owner. Please sign in again.",
    } as const;
  }
  return { owner: result.owner, error: null } as const;
}

export async function saveProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    price: String(formData.get("price") ?? ""),
    category: String(formData.get("category") ?? ""),
  };
  const echo = { ...values, active: formData.get("active") === "on" ? "on" : "" };

  const { owner, error } = await ownerOrError();
  if (!owner) return { status: "error", message: error, values: echo };

  const rawId = String(formData.get("id") ?? "");
  const id = rawId === "" ? null : uuid.safeParse(rawId).success ? rawId : undefined;
  if (id === undefined) return { status: "error", message: "This product could not be found.", values: echo };

  const parsed = productFormSchema.safeParse({ ...values, active: formData.get("active") === "on" });
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: productFieldErrors(parsed.error), values: echo };
  }
  const p = parsed.data;
  const slug = p.slug || slugify(p.name);
  if (!slug) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { slug: "Please enter a web address." }, values: echo };
  }
  const row = { name: p.name, slug, description: p.description, price_sgd: p.price, active: p.active, category: p.category };

  const { data: clash } = await owner.db.from("products").select("id").eq("slug", slug).maybeSingle();
  if (clash && (clash as { id: string }).id !== id) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { slug: SLUG_TAKEN }, values: echo };
  }

  if (id === null) {
    const { data: last } = await owner.db
      .from("products")
      .select("display_order")
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const display_order = ((last as { display_order?: number } | null)?.display_order ?? 0) + 10;
    const { error: insertError } = await owner.db.from("products").insert({ ...row, display_order });
    if (insertError) return dbError(insertError, echo);
    refreshCatalog(slug);
    redirect(`/admin?saved=${encodeURIComponent(slug)}`);
  }

  const { data: before } = await owner.db.from("products").select("slug").eq("id", id).maybeSingle();
  const { data: updated, error: updateError } = await owner.db.from("products").update(row).eq("id", id).select("id");
  if (updateError) return dbError(updateError, echo);
  if (!updated || updated.length === 0) return { status: "error", message: "This product could not be found.", values: echo };
  refreshCatalog(slug, (before as { slug?: string } | null)?.slug ?? "");
  return { status: "saved", message: "Saved. The shop shows the change on the next page view.", values: { ...echo, slug } };
}

const SLUG_TAKEN = "Another product already uses this web address.";

function dbError(error: { code?: string; message?: string }, values: Record<string, string>): ProductFormState {
  // The data API reports a unique-key clash as WRITE_CONFLICT (PostgreSQL 23505
  // locally); slug is the only unique column a save can hit.
  if (error.code === "WRITE_CONFLICT" || error.code === "23505") {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { slug: SLUG_TAKEN }, values };
  }
  console.error(JSON.stringify({ event: "admin_save_failed", code: error.code ?? "unknown" }));
  return { status: "error", message: "The product could not be saved. Please try again.", values };
}

// Hide or show one product on the shop (Requirement 5.3).
export async function setActive(formData: FormData): Promise<void> {
  const { owner } = await ownerOrError();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  if (!owner || !uuid.safeParse(id).success) redirect("/admin?error=save");
  const { data, error } = await owner.db.from("products").update({ active }).eq("id", id).select("slug");
  if (error || !data?.length) redirect("/admin?error=save");
  refreshCatalog((data[0] as { slug: string }).slug);
  redirect("/admin");
}

// Swap a product with its neighbour in the shop order (Requirement 5.3).
export async function moveProduct(formData: FormData): Promise<void> {
  const { owner } = await ownerOrError();
  const id = String(formData.get("id") ?? "");
  const direction = formData.get("direction");
  if (!owner || !uuid.safeParse(id).success || (direction !== "up" && direction !== "down")) redirect("/admin?error=save");

  const { data: rows, error } = await owner.db
    .from("products")
    .select("id, slug, display_order")
    .order("display_order")
    .order("name");
  if (error || !rows) redirect("/admin?error=save");
  const list = rows as { id: string; slug: string; display_order: number }[];
  const i = list.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) redirect("/admin");

  // Renumber in steps of 10 with the two rows swapped, so ties can't block a move.
  [list[i], list[j]] = [list[j], list[i]];
  const changes = list
    .map((r, index) => ({ ...r, next: (index + 1) * 10 }))
    .filter((r) => r.display_order !== r.next);
  for (const r of changes) {
    const { error: updateError } = await owner.db.from("products").update({ display_order: r.next }).eq("id", r.id);
    if (updateError) redirect("/admin?error=save");
  }
  refreshCatalog(...changes.map((r) => r.slug));
  redirect(`/admin#p-${id}`);
}

export type PhotoFormState = { status: "idle" | "saved" | "error"; message?: string; photoUrl?: string | null };

// Upload a new photo for one product (Requirement 5.4). The file is checked by
// its content, stored under a key made from its hash, and linked on the product.
export async function uploadPhoto(_prev: PhotoFormState, formData: FormData): Promise<PhotoFormState> {
  const { owner, error } = await ownerOrError();
  if (!owner) return { status: "error", message: error };

  const id = String(formData.get("id") ?? "");
  if (!uuid.safeParse(id).success) return { status: "error", message: "This product could not be found." };
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "Please choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { status: "error", message: "Please choose a photo under 4 MB." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectPhotoType(bytes);
  if (!type) return { status: "error", message: "Please choose a JPEG, PNG or WebP photo." };

  const { data: product } = await owner.db.from("products").select("slug").eq("id", id).maybeSingle();
  if (!product) return { status: "error", message: "This product could not be found." };
  const slug = (product as { slug: string }).slug;
  const key = photoKey(slug, createHash("sha256").update(bytes).digest("hex"), type.ext);

  // Optional 600 px grid copy made by the browser: WebP only, at most 1 MB.
  const thumbFile = formData.get("thumb");
  let thumb: Uint8Array | null = null;
  if (thumbFile instanceof File && thumbFile.size > 0 && thumbFile.size <= 1024 * 1024) {
    const thumbBytes = new Uint8Array(await thumbFile.arrayBuffer());
    if (detectPhotoType(thumbBytes)?.ext === "webp") thumb = thumbBytes;
  }

  try {
    await putPhoto(key, bytes, type.contentType);
    // Without a copy, the photo route serves the full photo in the grid.
    if (thumb) await putPhoto(thumbKey(key), thumb, "image/webp");
  } catch (e) {
    console.error(JSON.stringify({ event: "admin_photo_upload_failed", error: (e as Error).name }));
    return { status: "error", message: "The photo could not be uploaded. Please try again." };
  }
  const photoUrl = PHOTO_URL_PREFIX + key;
  const { error: updateError } = await owner.db.from("products").update({ photo_url: photoUrl }).eq("id", id);
  if (updateError) return { status: "error", message: "The photo was uploaded but could not be linked. Please try again." };
  refreshCatalog(slug);
  return { status: "saved", message: "Photo saved.", photoUrl };
}
