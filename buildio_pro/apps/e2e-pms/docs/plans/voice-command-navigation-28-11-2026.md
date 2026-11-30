---
model: gpt-6.2-sol
last-updated: 30-11-2026
user: varunteja
---

# E2E PMS voice command navigation

The header and floating voice controls support Browser, AI, and Compare. Review the transcript before it runs automatically after three seconds without changes. Editing or switching transcript sources restarts the timer. **Run** submits immediately. **Cancel** or **Esc** dismisses the review. **Alt+Shift+R** retries after a recording error.

The original discussion established the voice-to-UI goal and prioritized the SQLite scaffold first. The milestones below propose how to build on it. [Voice Commands for Filtered Navigation](t3-thread://v2/def6981b-f33a-47ae-bde0-af4dddcc9668/9d711cd6-0d21-4893-8ead-eb600317bf12)

## Current scaffold

- The dashboard highlights open RFQs, upcoming deadlines, missing responses, and contract renewals. Its priority queue links to RFQ details. [Dashboard source](<../../app/(workspace)/dashboard/page.tsx>)
- The RFQ list reads plant, status, and part category from the URL. It paginates results and shows the number of distinct suppliers that responded to each RFQ. [RFQ page source](<../../app/(workspace)/rfqs/page.tsx>)
- SQLite seeds 800 requests for quotes across 40 plants. The RFQs link to part lines, invited suppliers, and quotes. [Seed source](../../lib/sourcing-seed.ts)

## Milestone 1 — Voice capture and filtered navigation

- [x] Add a floating microphone control with a live transcript, Cancel, Okay, and shortcuts for starting, cancelling, and confirming.
- [x] Use the same panel in the header and floating launcher, with delayed microphone start, live audio levels, and in-place retry.
- [x] Keep the original RFQ parser as a baseline for transcription comparisons.
- [x] Pass the reviewed transcript to a text model for Dashboard, RFQ, Supplier, and Contract commands. Return a clarification for ambiguous or unsupported requests.
- [x] Reuse the list pages' filter definitions for the form, model context, and output validation.
- [x] Add an account-scoped AI audit page for transcription and command calls. Capture latency, usage, context size, cost, provider, and safe diagnostic metadata.
- [x] Store each submitted command's final text, timestamp, and outcome for the signed-in account. Group the history by local submission date and keep it out of the command model's context.

| Command                      | Expected result                                                        |
| ---------------------------- | ---------------------------------------------------------------------- |
| `Show RFQs`                  | 800 RFQs across all pages.                                             |
| `Show RFQs for Pune`         | RFQs for the Pune plant across all statuses.                           |
| `Show closed RFQs`           | Closed RFQs across all plants.                                         |
| `Show open RFQs for Chennai` | Chennai and Open selected, including Brake caliper capacity expansion. |
| `Show RFQs for London`       | Stay on the current page and show an unknown-plant message.            |

## Verification

- [x] Check parser examples, mixed case, extra whitespace, sentence-ending punctuation, and unsupported actions.
- [x] Verify that simulated recognition results across pauses reach the confirmation callback once. Verify that cancelling during finalization discards the transcript.
- [x] Verify three-line transcript scrolling and keyboard controls in Chromium with mocked speech.
- [ ] Check transcription with a live microphone.
- [x] Check the authenticated production endpoint with a live Gateway call that filters RFQs to Chennai and Open.
- [x] Check the clarification path with a plant outside the catalog.
- [x] Check that a synthetic audio clip creates a transcription audit row and that the audit page requires sign-in.
- [x] Check command history account isolation, date grouping across midnight, and UTC fallback.
- [x] Verify that the authenticated command route saves local successes and cloud-unavailable errors, and that the history page requires sign-in.
- [ ] Exercise Browser, AI, and Compare end to end with a live microphone.
- [ ] Check that the header starts after two seconds, supports Start now and Esc, shows live audio levels, and retries in place after an error.

## What I need from you

Open `http://localhost:3026/`, sign in with the credentials shown, and grant microphone access to test both controls.

## What’s next

Test both controls with live speech. Use a durable database for shared audit history if deploying on Netlify.
