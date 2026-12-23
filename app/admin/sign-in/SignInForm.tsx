"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { browserBackend } from "@/lib/backend-browser";
import styles from "../admin.module.css";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const { error: signInError } = await browserBackend().auth.signIn.email({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });
      if (signInError) {
        setError(
          signInError.code === "over_request_rate_limit"
            ? "Too many attempts. Please wait a minute and try again."
            : "Wrong email or password.",
        );
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("The shop could not be reached. Please check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {error && (
        <p role="alert" className={styles.fieldError}>
          {error}
        </p>
      )}
      <div className={styles.formActions}>
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </form>
  );
}
