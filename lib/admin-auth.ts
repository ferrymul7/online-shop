import "server-only";

// Owner check for every admin page, server action and the CSV export
// (Requirements 5.1, 5.2). The session comes from the browser's session cookie;
// the owner list is checked in the database (public.is_owner()), and all admin
// reads and writes run as the signed-in user, so row-level security enforces the
// same rule a second time.

import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_SESSION_STORAGE_KEY } from "./admin-session";

export type OwnerContext = {
  userId: string;
  email: string;
  db: ReturnType<typeof createClient>;
};

export type OwnerCheck =
  | { ok: true; owner: OwnerContext }
  | { ok: false; reason: "signed_out" | "not_owner" | "unavailable" };

function backendConfig() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY are not set.");
  return { url, key };
}

export async function checkOwner(): Promise<OwnerCheck> {
  const { url, key } = backendConfig();
  let token: string;
  let userId: string;
  let email: string;
  try {
    const auth = createServerAuth({
      baseUrl: `${url}/auth`,
      publishableKey: key,
      cookies: await cookies(),
      storageKey: ADMIN_SESSION_STORAGE_KEY,
      // The local dev server is plain http on localhost, where Chrome and Firefox
      // still accept __Host- cookies; deployed environments are https.
    });
    const { data, error } = await auth.getSession();
    if (error || !data.session) return { ok: false, reason: "signed_out" };
    token = data.session.access_token;
    userId = data.session.user.id;
    email = data.session.user.email ?? "";
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  const db = createClient(url, key, { webTokenProvider: () => token });
  const { data: isOwner, error } = await db.rpc("is_owner");
  if (error) return { ok: false, reason: error.code === "invalid_credential" ? "signed_out" : "unavailable" };
  if (isOwner !== true) return { ok: false, reason: "not_owner" };
  return { ok: true, owner: { userId, email, db } };
}

// For pages: sends anyone who is not the owner to the sign-in page.
export async function requireOwnerPage(): Promise<OwnerContext> {
  const result = await checkOwner();
  if (!result.ok) redirect(`/admin/sign-in${result.reason === "signed_out" ? "" : `?reason=${result.reason}`}`);
  return result.owner;
}
