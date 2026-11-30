---
model: gpt-6.2-sol
last-updated: 30-11-2026
user: varunteja
---

# E2E PMS model transcription

When AI Gateway is configured, the floating microphone defaults to **AI**. Without Gateway, it defaults to **Browser** for live speech recognition. **AI** records a clip and shows the MAI transcript after stopping. **Compare** also runs browser recognition on the same utterance and shows both transcripts side by side. AI and Compare send one clip to AI Gateway on Stop or after 5 seconds. [Existing voice plan](voice-command-navigation-28-11-2026.md)

## Model choice

| Candidate                                                                                       | Per audio hour | 1,000 clips at 10 seconds each | Role                                             |
| ----------------------------------------------------------------------------------------------- | -------------: | -----------------------------: | ------------------------------------------------ |
| [`microsoft/mai-transcribe-2`](https://vercel.com/ai-gateway/models/microsoft/mai-transcribe-2) |          $0.10 |                         ~$0.28 | First choice for cost and multilingual coverage  |
| [`openai/gpt-transcribe`](https://vercel.com/ai-gateway/models/openai/gpt-transcribe)           |          $0.27 |                         ~$0.75 | Compare on noisy audio and difficult plant names |

Estimates use the listed duration rates and assume one request per clip. Check observed charges on short clips in the Gateway dashboard. Microsoft documents mixed-language transcription and keyword biasing, which make it a good candidate for Indian English, plant names, and spoken acronyms. Confirm that Gateway exposes any provider options before using them. [Microsoft transcription docs](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe)

## Implementation

- [x] Call MAI-Transcribe 2 once per clip using the workspace AI SDK 7 catalog dependency through Gateway.
- [x] Add the authenticated `POST /api/voice/transcribe` route and Axios client. Validate the upload as 16 kHz mono PCM WAV, capped at 5 seconds. Use a 10-second Gateway timeout and surface empty transcripts separately. Keep recordings and unsubmitted transcripts out of app storage and logs.
- [x] Add Browser, AI, and Compare to the floating microphone. AI and Compare share the recorder and upload path. Compare also passes the recording's audio track to `SpeechRecognition.start(track)`. Cancel releases the mic, discards the capture, and aborts any pending upload.
- [x] Smoke-test a synthetic RFQ command with the configured key. Gateway rejected WebM and fragmented MP4 in the smoke test, and WAV returned “Show open RFQs for Pune.” The browser records WebM/Opus and converts it to WAV before sending.

## Evaluation

- [ ] Try 30 short, non-sensitive commands from several speakers in quiet and noisy settings. Include “Show RFQs for Pune,” “Show open RFQs for Chennai,” “Show closed RFQs,” acronyms spoken as letters, and an unsupported plant. Compare browser and MAI results from each shared recording. If testing code-switching, score the transcript separately from the current English parser.
- [ ] Compare exact plant and status recognition, the percentage of valid commands that produce the expected URL when passed to `parseRfqCommand`, and whether unsupported commands are rejected. Record median and p95 stop-to-review latency, failures, and observed Gateway cost. Test GPT Transcribe on hard cases only if MAI misses terms important to RFQ navigation. [RFQ parser](../../lib/rfq-command.ts)
- [ ] Test a real microphone in desktop Chrome. Check shared capture, permission denial, silence, cancellation, duplicate Stop, and provider timeout.

## What I need from you

Open the local app in desktop Chrome, select **Compare**, say “Show open RFQs for Pune,” and press **Stop**. Check that both columns show the command. The Gateway key is configured locally.

## What’s next

Run the RFQ comparison with live speakers. Use a dedicated key with a per-key Gateway budget for any shared trial because the demo uses shared sign-in credentials. [Gateway budgets](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets)
