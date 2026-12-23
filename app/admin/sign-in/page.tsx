import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { checkOwner } from "@/lib/admin-auth";
import { SignOutButton } from "../SignOutButton";
import styles from "../admin.module.css";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage(props: PageProps<"/admin/sign-in">) {
  const { reason } = await props.searchParams;
  const current = await checkOwner();
  if (current.ok) redirect("/admin");

  return (
    <main className={styles.main}>
      <h1>Owner sign-in</h1>
      {reason === "not_owner" && (
        <div className={styles.error} role="alert">
          <p>This account can&apos;t manage the shop.</p>
          <SignOutButton />
        </div>
      )}
      {reason === "unavailable" && (
        <p className={styles.error} role="alert">
          The shop database could not be reached. Please try again in a moment.
        </p>
      )}
      <SignInForm />
    </main>
  );
}
