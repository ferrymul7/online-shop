import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireOwnerPage } from "@/lib/admin-auth";
import { PhotoForm } from "../../PhotoForm";
import { ProductForm } from "../../ProductForm";
import styles from "../../admin.module.css";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  const owner = await requireOwnerPage();
  const { id } = await props.params;
  if (!z.uuid().safeParse(id).success) notFound();

  const { data } = await owner.db
    .from("products")
    .select("id, name, slug, description, price_sgd, active, photo_url, category")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const p = data as {
    id: string;
    name: string;
    slug: string;
    description: string;
    price_sgd: string | number;
    active: boolean;
    photo_url: string | null;
    category: string;
  };

  return (
    <main className={styles.main}>
      <h1>Edit {p.name}</h1>
      <PhotoForm productId={p.id} photoUrl={p.photo_url} />
      <ProductForm
        product={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description,
          price: Number(p.price_sgd).toFixed(2),
          active: p.active,
          photo_url: p.photo_url,
          category: p.category,
        }}
      />
    </main>
  );
}
