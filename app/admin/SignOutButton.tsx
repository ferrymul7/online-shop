"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserBackend } from "@/lib/backend-browser";
import styles from "./admin.module.css";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await browserBackend().auth.signOut();
    } finally {
      router.replace("/admin/sign-in");
      router.refresh();
    }
  }

  return (
    <button type="button" className={styles.secondary} onClick={signOut} disabled={pending}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
