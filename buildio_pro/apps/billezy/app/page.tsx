import type { Metadata } from "next";

import { CreateGroupForm } from "@/components/create-group-form";
import { RecentGroups } from "@/components/recent-groups";

export const metadata: Metadata = {
  alternates: { canonical: "https://billezy.buildio.pro" },
};

export default function Page() {
  return (
    <main className="flex min-h-screen flex-col items-center px-3 py-6 sm:px-4 sm:py-10">
      <div className="w-full max-w-xl flex flex-col items-center gap-4 sm:gap-6">
        <div className="text-center space-y-2">
          <h1 className="text-heading text-3xl font-bold sm:text-4xl">
            Billezy
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Split bills for shared group expenses. We tell you who owes whom and
            how to settle debts in the group.
          </p>
        </div>

        <CreateGroupForm />

        <RecentGroups />
      </div>
    </main>
  );
}
