import { notFound } from "next/navigation";

import { RfqDraftEditor } from "@/components/organisms/rfq-draft-editor";
import { blankDraft, isDraftId } from "@/lib/rfq-draft";
import { readStoredDraft } from "@/lib/rfq-draft-store";
import { requireSession } from "@/lib/session";

export default async function RfqDraftPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ user }, { id }, query] = await Promise.all([
    requireSession(),
    params,
    searchParams,
  ]);
  if (!isDraftId(id)) notFound();
  const stored = await readStoredDraft(user.id, id);
  if (!stored && query.new !== "1") notFound();

  return <RfqDraftEditor key={id} initial={stored?.draft ?? blankDraft(id)} />;
}
