---
model: gpt-6.2-sol
last-updated: 06-12-2026
user: varunteja
---

# Integrate voice transcription in another app

Start with one microphone button and an editable transcript. In AI mode, the
browser records a clip, converts it to WAV, and sends it to a server route.
The route returns text that the target app can put into its input.

## Find the existing pieces

| Piece                                                      | E2E PMS reference                                                                                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Record, stop, cancel, and upload                           | [`useVoiceRecording`](../../hooks/use-voice-recording.ts)                                                                                                                                                                            |
| Convert audio, skip clearly silent clips, and validate WAV | [`voice-wav.ts`](../../lib/voice-wav.ts)                                                                                                                                                                                             |
| Send the upload using Axios                                | [API functions](../../api/voice/api.ts), [response types](../../api/voice/types.ts), [endpoint registry](../../api/endpoints.ts), [Axios instance](../../lib/axios.ts)                                                               |
| Authenticate and validate the upload, then call AI Gateway | [Transcription route](../../app/api/voice/transcribe/route.ts), [bounded request reader](../../lib/voice-request.ts)                                                                                                                 |
| Add live browser speech or compare both engines            | [Speech hook](../../hooks/use-speech-command.ts), [browser API helpers](../../lib/browser-speech.ts), [mode orchestration](../../hooks/use-voice-transcript.ts)                                                                      |
| Wire up controls and a live mic display                    | [Floating transcript](../../components/molecules/floating-voice-transcript.tsx), [transcript panel](../../components/molecules/voice-transcript-panel.tsx), [mic visualizer usage](../../components/molecules/voice-agent-panel.tsx) |

## Wire it into the target app

1. Use the target app's Axios instance and session check. Keep the same-origin
   and bounded body checks from the reference route. The client sends one
   multipart file in the `audio` field. E2E PMS accepts up to 5 seconds of
   16 kHz mono 16-bit PCM WAV, caps the file at 1 MiB, and returns
   `{ text, modelLabel }` on success. The Gateway call times out after 10 seconds.
2. Use the workspace `ai` dependency and set `AI_GATEWAY_API_KEY` in the target
   app's server environment. See the [default model](../../lib/voice-settings.ts)
   and how the [workspace layout](<../../app/(workspace)/layout.tsx>) passes a
   boolean to the client. E2E PMS also has [cookie preferences](../../lib/voice-settings-cookie.ts),
   a [SQLite-backed model catalog](../../lib/voice-model-catalog.ts), and
   [AI audit logging](../../lib/ai-audit.ts). A single server-configured model
   is enough for basic dictation.
3. Put the returned text in the target app's input for review. The
   [command review component](../../components/molecules/voice-command-review.tsx)
   is where E2E PMS turns text into RFQ actions. Keep that behavior in E2E PMS.

AI mode sends audio to Gateway. Live browser mode uses the browser's speech
service. E2E PMS also offers an on-device setting for supported browsers with
the English (US) speech pack. Compare requires support for recognizing speech
from the same audio track as the recorder.

## Verify the integration

Run the existing audio and browser speech checks from the repo root with
Node.js 22.18 or newer.

```sh
node --test apps/e2e-pms/lib/voice-wav.check.mjs apps/e2e-pms/hooks/use-speech-command.check.mjs
```

On localhost or HTTPS, grant microphone access, record a short phrase, and
check that Stop puts editable text in the target input. Check permission
denial, silence, cancellation, and provider timeout. If you add Compare, test
both transcript results on a supported desktop browser.
