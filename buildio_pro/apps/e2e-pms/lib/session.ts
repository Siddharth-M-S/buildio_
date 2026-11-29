import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getAuth } from "./auth";

export const getSession = cache(async () => {
  const requestHeaders = await headers();
  const auth = await getAuth();
  return auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: true },
  });
});

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
