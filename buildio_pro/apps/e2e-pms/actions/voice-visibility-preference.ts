"use server";

import { getSession } from "@/lib/session";
import { writeVoiceVisibility } from "@/lib/voice-visibility-preference";

export async function saveVoiceVisibility(surface: unknown, value: unknown) {
  if (
    typeof value !== "boolean" ||
    (surface !== "header" && surface !== "floating")
  )
    return false;
  const session = await getSession();
  if (!session) return false;

  await writeVoiceVisibility(session.user.id, surface, value);
  return true;
}
