import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireOwnerPage } from "@/lib/admin-auth";
import { categoryBySlug } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import { moveProduct, setActive } from "./actions";
import styles from "./admin.module.css";
import { SignOutButton } from "./SignOutButton";
import { isBucketPhoto, thumbUrl } from "@/lib/photo-rules";

export const metadata: Metadata = { title: "Products" };

type Row = {
  id: string;
  slug: string;
  name: string;
  price_sgd: string | number;
  photo_url: string | null;
  active: boolean;
  display_order: number;
  category: string;
};

export default async function AdminPage(props: PageProps<"/admin">) {
  const owner = await requireOwnerPage();
  const { saved, error: errorParam } = await props.searchParams;
  const { data, error } = await owner.db
    .from("products")
    .select("id, slug, name, price_sgd, photo_url, active, display_order, category")
    .order("display_order")
    .order("name");
  const rows = (data ?? []) as Row[];
  const shown = rows.filter((r) => r.active).length;

  return (
    <main className={styles.main}>
      <div className={styles.bar}>
        <div>
          <h1>Products</h1>
          <p className={styles.hint}>
            {shown} shown, {rows.length - shown} hidden. Signed in as {owner.email}.
          </p>
        </div>
        <div className={styles.actions}>
          <Link href="/admin/products/new" className={styles.button}>
            Add product
          </Link>
          <a href="/admin/export" className={styles.secondary} download>
            Download CSV
          </a>
          <SignOutButton />
        </div>
      </div>

      {typeof saved === "string" && <p className={styles.notice}>Product saved.</p>}
      {(errorParam || error) && (
        <p className={styles.error} role="alert">
          The change could not be saved, or the list could not be loaded. Please try again.
        </p>
      )}

      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.hideNarrow}>Photo</th>
            <th>Name</th>
            <th className={styles.hideNarrow}>Category</th>
            <th>Price</th>
            <th>On shop</th>
            <th>Order</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, index) => (
            <tr key={r.id} id={`p-${r.id}`} className={r.active ? undefined : styles.hidden}>
              <td className={styles.hideNarrow}>
                <div className={styles.thumb}>
                  {r.photo_url && <Image src={thumbUrl(r.photo_url)!} alt="" fill sizes="56px" unoptimized={isBucketPhoto(r.photo_url)} />}
                </div>
              </td>
              <td>
                {r.name}
                {!r.active && <span className={styles.badge}> hidden</span>}
              </td>
              <td className={styles.hideNarrow}>{categoryBySlug(r.category)?.name ?? r.category}</td>
              <td>{formatPrice(r.price_sgd)}</td>
              <td>
                <form action={setActive} className={styles.inline}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="active" value={r.active ? "false" : "true"} />
                  <button type="submit" className={styles.small} aria-label={`${r.active ? "Hide" : "Show"} ${r.name}`}>
                    {r.active ? "Hide" : "Show"}
                  </button>
                </form>
              </td>
              <td>
                <form action={moveProduct} className={styles.inline}>
                  <input type="hidden" name="id" value={r.id} />
                  <button
                    type="submit"
                    name="direction"
                    value="up"
                    className={styles.small}
                    disabled={index === 0}
                    aria-label={`Move ${r.name} up`}
                  >
                    ↑
                  </button>{" "}
                  <button
                    type="submit"
                    name="direction"
                    value="down"
                    className={styles.small}
                    disabled={index === rows.length - 1}
                    aria-label={`Move ${r.name} down`}
                  >
                    ↓
                  </button>
                </form>
              </td>
              <td>
                <Link href={`/admin/products/${r.id}`} className={styles.small} aria-label={`Edit ${r.name}`}>
                  Edit
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
