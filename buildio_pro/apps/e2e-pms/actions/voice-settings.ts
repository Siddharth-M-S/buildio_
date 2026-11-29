"use server";

import { getSession } from "@/lib/session";
import { getVoiceModelOptions } from "@/lib/voice-model-catalog";
import { parseVoiceSettings } from "@/lib/voice-settings";
import {
  getVoiceSettings,
  writeVoiceSettings,
} from "@/lib/voice-settings-cookie";

export async function saveVoiceSettings(input: unknown): Promise<boolean> {
  const session = await getSession();
  const settings = parseVoiceSettings(input);
  if (!session || !settings) return false;

  const current = await getVoiceSettings(session.user.id);
  const changedModels = (["transcription", "command"] as const).filter(
    (operation) => current[operation] !== settings[operation],
  );
  if (changedModels.length) {
    const { options } = await getVoiceModelOptions();
    if (
      changedModels.some(
        (operation) =>
          !options[operation].some(
            ({ value }) => value === settings[operation],
          ),
      )
    )
      return false;
  }

  await writeVoiceSettings(session.user.id, settings);
  return true;
}
