type Recognition = {
  start(track?: MediaStreamTrack): void;
  stop(): void;
  abort(): void;
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  processLocally?: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecognitionConstructor = {
  new (): Recognition;
  install?(options: { langs: string[] }): Promise<boolean>;
};

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

export const onDeviceSpeechLanguage = "en-US";

export function getSpeechRecognition() {
  const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
  return SpeechRecognition ?? webkitSpeechRecognition;
}

export async function installOnDeviceSpeech() {
  const Recognition = getSpeechRecognition();
  return (
    (await Recognition?.install?.({ langs: [onDeviceSpeechLanguage] })) ?? false
  );
}
