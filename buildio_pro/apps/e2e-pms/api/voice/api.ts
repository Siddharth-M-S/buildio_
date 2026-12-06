import axios from "axios";

import { endpoints } from "@/api/endpoints";
import type { VoiceCommandResult, VoiceTranscription } from "@/api/voice/types";
import { e2ePmsClient } from "@/lib/axios";
import type { VoiceSource } from "@/lib/voice-command";

export async function transcribeVoice(
  audio: Blob,
  signal: AbortSignal,
  purpose?: "rfq-draft",
): Promise<VoiceTranscription> {
  const body = new FormData();
  body.append("audio", audio, "recording.wav");
  if (purpose) body.append("purpose", purpose);

  try {
    const { data } = await e2ePmsClient.post<VoiceTranscription>(
      endpoints.voice.transcribe,
      body,
      { signal },
    );
    return data;
  } catch (error) {
    if (axios.isAxiosError<{ error?: string }>(error)) {
      if (error.code === "ERR_CANCELED") throw error;
      throw new Error(
        error.response?.data?.error ??
          (error.response
            ? "Audio transcription failed. Please try again."
            : "Could not reach the transcription service. Check your connection."),
        { cause: error },
      );
    }
    throw error;
  }
}

export async function runVoiceCommand(
  input: { text: string; source: VoiceSource; pathname: string },
  signal: AbortSignal,
): Promise<VoiceCommandResult> {
  try {
    const { data } = await e2ePmsClient.post<VoiceCommandResult>(
      endpoints.voice.command,
      {
        ...input,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      { signal },
    );
    return data;
  } catch (error) {
    if (
      axios.isAxiosError<{ error?: string }>(error) &&
      error.response?.data?.error
    ) {
      throw new Error(error.response.data.error, { cause: error });
    }
    throw error;
  }
}
