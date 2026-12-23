"use client";

import Image from "next/image";
import { useActionState, useRef, useState, type ChangeEvent } from "react";
import { isBucketPhoto, MAX_PHOTO_BYTES } from "@/lib/photo-rules";
import { uploadPhoto, type PhotoFormState } from "./actions";
import styles from "./admin.module.css";

const MAX_SIDE = 1600;

const THUMB_SIDE = 600;

// Shrink to at most `maxSide` px and re-encode as WebP (JPEG where the browser
// can't encode WebP), so the shop serves small files. Photos are served as stored:
// the full size on product pages, the 600 px copy in the grid.
async function resizePhoto(file: File, maxSide = MAX_SIDE): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await encode("image/webp", 0.8);
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", 0.85);
  if (!blob) throw new Error("encode failed");
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `photo.${ext}`, { type: blob.type });
}

export function PhotoForm({ productId, photoUrl }: { productId: string; photoUrl: string | null }) {
  const [state, formAction, pending] = useActionState(uploadPhoto, { status: "idle", photoUrl } as PhotoFormState);
  const [preparing, setPreparing] = useState(false);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const thumbInput = useRef<HTMLInputElement>(null);
  const current = state.photoUrl ?? photoUrl;

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setNote("");
    setReady(false);
    if (!file) return;
    setPreparing(true);
    try {
      const resized = await resizePhoto(file);
      const list = new DataTransfer();
      list.items.add(resized);
      if (input.current) input.current.files = list.files;
      const thumb = await resizePhoto(file, THUMB_SIDE).catch(() => null);
      const thumbList = new DataTransfer();
      if (thumb && thumb.type === "image/webp") thumbList.items.add(thumb);
      if (thumbInput.current) thumbInput.current.files = thumbList.files;
      setNote(`Ready to upload (${Math.round(resized.size / 1024)} KB).`);
      setReady(resized.size <= MAX_PHOTO_BYTES);
    } catch {
      // Not decodable here (for example HEIC): send as is; the server checks it.
      setReady(file.size <= MAX_PHOTO_BYTES);
      setNote(file.size > MAX_PHOTO_BYTES ? "This photo is over 4 MB. Please choose a smaller one." : "");
    } finally {
      setPreparing(false);
    }
  }

  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="id" value={productId} />
      <span className={styles.label}>Photo</span>
      <div className={styles.photo}>
        {current ? (
          <Image src={current} alt="Current photo" fill sizes="240px" unoptimized={isBucketPhoto(current)} />
        ) : (
          <span className={styles.hint}>No photo yet.</span>
        )}
      </div>
      <label htmlFor="photo">New photo (JPEG, PNG or WebP)</label>
      <input
        ref={input}
        id="photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        required
        onChange={onChange}
      />
      {/* The 600 px grid copy, filled in by onChange; not shown. */}
      <input ref={thumbInput} name="thumb" type="file" hidden tabIndex={-1} aria-hidden="true" />
      {note && <span className={styles.hint}>{note}</span>}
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
        <button type="submit" className={styles.button} disabled={pending || preparing || !ready}>
          {preparing ? "Preparing photo…" : pending ? "Uploading…" : "Upload photo"}
        </button>
      </div>
    </form>
  );
}
