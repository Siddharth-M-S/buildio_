import { createHash } from "node:crypto";

import { cookies } from "next/headers";

import {
  defaultVoiceSettings,
  parseVoiceSettings,
  type VoiceSettings,
} from "./voice-settings";

function preferenceKey(userId: string) {
  const account = createHash("sha256")
    .update(userId)
    .digest("hex")
    .slice(0, 24);
  return `pms_voice_${account}`;
}

export async function getVoiceSettings(userId: string): Promise<VoiceSettings> {
  const saved = (await cookies()).get(preferenceKey(userId))?.value;
  if (saved) {
    try {
      return parseVoiceSettings(JSON.parse(saved)) ?? defaultVoiceSettings;
    } catch {
      // Treat a malformed preference cookie as missing.
    }
  }
  return defaultVoiceSettings;
}

export async function writeVoiceSettings(
  userId: string,
  settings: VoiceSettings,
) {
  (await cookies()).set(preferenceKey(userId), JSON.stringify(settings), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 365 * 24 * 60 * 60,
  });
}
