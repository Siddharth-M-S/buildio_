import { randomUUID } from "node:crypto";

import { redirect } from "next/navigation";

import { requireSession } from "@/lib/session";

export default async function NewRfqDraftPage() {
  await requireSession();
  redirect(`/drafts/${randomUUID()}?new=1`);
}
