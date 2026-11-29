import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/organisms/workspace-shell";
import { requireSession } from "@/lib/session";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = await requireSession();
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";

  return (
    <WorkspaceShell name={user.name} sidebarOpen={sidebarOpen}>
      {children}
    </WorkspaceShell>
  );
}
