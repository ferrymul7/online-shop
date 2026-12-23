"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { MAX_PHOTO_BYTES } from "@/lib/photo-rules";
import { uploadPhoto, type PhotoFormState } from "./actions";
import styles from "./admin.module.css";

export function PhotoForm({ productId, photoUrl }: { productId: string; photoUrl: string | null }) {
  const [state, formAction, pending] = useActionState(uploadPhoto, { status: "idle", photoUrl } as PhotoFormState);
  const [tooBig, setTooBig] = useState(false);
  const current = state.photoUrl ?? photoUrl;

  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="id" value={productId} />
      <span className={styles.label}>Photo</span>
      <div className={styles.photo}>
        {current ? (
          <Image src={current} alt="Current photo" fill sizes="240px" />
        ) : (
          <span className={styles.hint}>No photo yet.</span>
        )}
      </div>
      <label htmlFor="photo">New photo (JPEG, PNG or WebP, up to 4 MB)</label>
      <input
        id="photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        required
        onChange={(e) => setTooBig((e.target.files?.[0]?.size ?? 0) > MAX_PHOTO_BYTES)}
      />
      {tooBig && <span className={styles.fieldError}>This photo is over 4 MB. Please choose a smaller one.</span>}
      {state.status === "saved" && (
        <p className={styles.notice} role="status">
          {state.message}
        </p>
      )}
      {state.status === "error" && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
      <div className={styles.formActions}>
        <button type="submit" className={styles.button} disabled={pending || tooBig}>
          {pending ? "Uploading…" : "Upload photo"}
        </button>
      </div>
    </form>
  );
}
