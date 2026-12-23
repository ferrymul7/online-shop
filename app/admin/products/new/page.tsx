import type { Metadata } from "next";
import { requireOwnerPage } from "@/lib/admin-auth";
import { ProductForm } from "../../ProductForm";
import styles from "../../admin.module.css";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireOwnerPage();
  return (
    <main className={styles.main}>
      <h1>Add product</h1>
      <ProductForm product={null} />
    </main>
  );
}
