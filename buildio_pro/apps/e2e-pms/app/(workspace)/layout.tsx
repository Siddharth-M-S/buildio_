import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/organisms/workspace-shell";
import { requireSession } from "@/lib/session";
import { getVoiceSettings } from "@/lib/voice-settings-cookie";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = await requireSession();
  const sidebarOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  const { browser } = await getVoiceSettings(user.id);

  return (
    <WorkspaceShell
      name={user.name}
      avatarSrc={user.id === "demo" ? "/demo-user.webp" : undefined}
      sidebarOpen={sidebarOpen}
      gatewayEnabled={Boolean(process.env.AI_GATEWAY_API_KEY?.trim())}
      browserSpeech={browser}
    >
      {children}
    </WorkspaceShell>
  );
}
