import { Plus } from "lucide-react";
import Link from "next/link";

import { RfqDraftQueue } from "@/components/organisms/rfq-draft-queue";
import { listStoredDrafts } from "@/lib/rfq-draft-store";
import { requireSession } from "@/lib/session";

export default async function DraftsPage() {
  const { user } = await requireSession();
  const drafts = await listStoredDrafts(user.id);

  return (
    <>
      <header className="page-heading gap-3">
        <h1>RFQ drafts</h1>
        <Link href="/drafts/new" prefetch={false} className="workspace-button">
          <Plus className="size-4" aria-hidden="true" /> New RFQ
        </Link>
      </header>
      <RfqDraftQueue drafts={drafts} />
    </>
  );
}
