import { createContext } from "react";

import type { VoiceSettings } from "@/lib/voice-settings";

export const WorkspaceVoiceContext = createContext<{
  header: HTMLDivElement | null;
  gatewayEnabled: boolean;
  browserSpeech: VoiceSettings["browser"];
  showHeader: boolean;
  showFloating: boolean;
} | null>(null);
