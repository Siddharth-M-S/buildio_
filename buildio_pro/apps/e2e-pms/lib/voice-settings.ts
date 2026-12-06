export const voiceSettingsOptions = {
  browser: [
    {
      value: "default",
      label: "Browser default",
      description:
        "Use the speech recognition service selected by your browser.",
    },
    {
      value: "on-device",
      label: "On-device recognition",
      description:
        "Process English (US) audio on this device. Requires browser support and an installed speech pack.",
    },
  ],
  transcription: [
    {
      value: "microsoft/mai-transcribe-2",
      label: "MAI-Transcribe 2",
      description:
        "Default cloud transcription model for recorded clips. Gateway charges may apply.",
    },
    {
      value: "openai/gpt-4o-mini-transcribe",
      label: "GPT-4o mini Transcribe",
      description:
        "OpenAI speech-to-text for recorded clips. Gateway charges may apply.",
    },
  ],
  command: [
    {
      value: "alibaba/qwen3.7-flash",
      label: "Qwen 3.7 Flash",
      description:
        "Default model for interpreting voice requests. Gateway charges may apply.",
    },
    {
      value: "openai/gpt-6-luna",
      label: "GPT-6 Luna",
      description:
        "Uses OpenAI to interpret commands that require a model. Gateway charges may apply.",
    },
    {
      value: "openai/gpt-5-mini",
      label: "GPT-5 mini",
      description:
        "Uses OpenAI to interpret commands that require a model. Gateway charges may apply.",
    },
  ],
} as const;

export type VoiceModelOption = {
  value: string;
  label: string;
  description?: string;
  price?: string;
  free?: boolean;
  fast?: boolean;
};

export type VoiceSettings = {
  browser: (typeof voiceSettingsOptions.browser)[number]["value"];
  transcription: string;
  command: string;
};

export type VoiceModelOptions = Record<
  keyof VoiceSettings,
  readonly VoiceModelOption[]
>;

export const defaultVoiceSettings: VoiceSettings = {
  browser: voiceSettingsOptions.browser[0].value,
  transcription: voiceSettingsOptions.transcription[0].value,
  command: voiceSettingsOptions.command[0].value,
};

export function isGatewayModelId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 160 &&
    /^[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*$/i.test(value)
  );
}

export function parseVoiceSettings(input: unknown): VoiceSettings | undefined {
  if (!input || typeof input !== "object") return;
  if (
    "browser" in input &&
    (input.browser === "default" || input.browser === "on-device") &&
    "transcription" in input &&
    isGatewayModelId(input.transcription) &&
    "command" in input &&
    isGatewayModelId(input.command)
  ) {
    return {
      browser: input.browser,
      transcription: input.transcription,
      command:
        input.command === "reflection/beam-free"
          ? defaultVoiceSettings.command
          : input.command,
    };
  }
}
