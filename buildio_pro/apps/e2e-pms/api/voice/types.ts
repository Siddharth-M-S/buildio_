export type VoiceTranscription = {
  text: string;
  modelLabel: string;
};

export type VoiceCommandResult = { href: string } | { clarification: string };
