import { createHash } from "node:crypto";

import { cookies } from "next/headers";

export type VoiceSurface = "header" | "floating";

function preferenceKey(userId: string, surface: VoiceSurface) {
  const account = createHash("sha256")
    .update(userId)
    .digest("hex")
    .slice(0, 24);
  return `pms_voice_${surface}_${account}`;
}

export async function getVoiceVisibility(userId: string) {
  const store = await cookies();
  return {
    header: store.get(preferenceKey(userId, "header"))?.value !== "hidden",
    floating: store.get(preferenceKey(userId, "floating"))?.value !== "hidden",
  };
}

export async function writeVoiceVisibility(
  userId: string,
  surface: VoiceSurface,
  visible: boolean,
) {
  (await cookies()).set(
    preferenceKey(userId, surface),
    visible ? "shown" : "hidden",
    {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 365 * 24 * 60 * 60,
    },
  );
}
