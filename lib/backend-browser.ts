"use client";

// Browser backend client, used only for owner sign-in and sign-out on /admin.
// The session is kept in a first-party cookie on the shop's own host
// (sessionStore: 'cookie'), so server code can read it with createServerAuth.

import { createClient } from "@aws-amplifygen3/backend-client-js";
import { ADMIN_SESSION_STORAGE_KEY } from "./admin-session";

let client: ReturnType<typeof createClient> | undefined;

export function browserBackend() {
  const url = process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL;
  const key = process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("The backend URL and publishable key were not set at build time.");
  client ??= createClient(url, key, {
    auth: { sessionStore: "cookie", storageKey: ADMIN_SESSION_STORAGE_KEY },
  });
  return client;
}
