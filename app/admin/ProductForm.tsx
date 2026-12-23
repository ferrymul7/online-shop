"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveProduct, type ProductFormState } from "./actions";
import styles from "./admin.module.css";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  active: boolean;
  photo_url: string | null;
};

export function ProductForm({ product }: { product: Product | null }) {
  const initial: ProductFormState = {
    status: "idle",
    values: product
      ? {
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          active: product.active ? "on" : "",
        }
      : { name: "", slug: "", description: "", price: "", active: "on" },
  };
  const [state, formAction, pending] = useActionState(saveProduct, initial);
  const v = state.values ?? initial.values!;
  const err = state.fieldErrors ?? {};
  const field = (name: keyof typeof err) => ({
    id: name,
    name,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: keyof typeof err) =>
    err[name] ? (
      <span id={`${name}-error`} className={styles.fieldError}>
        {err[name]}
      </span>
    ) : null;

  return (
    <form action={formAction} className={styles.form} key={state.status === "saved" ? v.slug : undefined}>
      {product && <input type="hidden" name="id" value={product.id} />}

      {state.status === "saved" && (
        <p className={styles.notice} role="status">
          {state.message}
        </p>
      )}
      {state.status === "error" && state.message && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}

      <label htmlFor="name">Name</label>
      <input {...field("name")} type="text" required maxLength={200} defaultValue={v.name} />
      {fieldError("name")}

      <label htmlFor="price">Price (S$)</label>
      <input {...field("price")} type="text" inputMode="decimal" required placeholder="120.00" defaultValue={v.price} />
      {fieldError("price")}

      <label htmlFor="description">Description</label>
      <textarea {...field("description")} rows={5} maxLength={5000} defaultValue={v.description} />
      {fieldError("description")}

      <label htmlFor="slug">Web address</label>
      <input {...field("slug")} type="text" maxLength={80} placeholder="made from the name" defaultValue={v.slug} />
      <span className={styles.hint}>
        sevenpetals.shop/products/<strong>{v.slug || "…"}</strong>. Changing it breaks links that customers already
        saved.
      </span>
      {fieldError("slug")}

      <div className={styles.check}>
        <input id="active" name="active" type="checkbox" defaultChecked={v.active === "on"} />
        <label htmlFor="active" style={{ marginTop: 0 }}>
          Show on the shop
        </label>
      </div>

      <p className={styles.hint}>
        Photo: {product?.photo_url ? "kept as it is." : "none yet."} Photo upload comes with the photo storage
        (Task 7.3).
      </p>

      <div className={styles.formActions}>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Add product"}
        </button>
        <Link href="/admin">Back to products</Link>
      </div>
    </form>
  );
}
