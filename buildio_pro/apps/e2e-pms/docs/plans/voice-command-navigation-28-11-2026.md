---
model: gpt-6.2-sol
last-updated: 29-11-2026
user: varunteja
---

# E2E PMS voice command navigation

The workspace has a floating voice control with a scrolling live transcript. **Okay** finalizes the text for review. **Cancel** discards it. The RFQ list supports plant, status, and category filters through its own controls.

The original discussion established the voice-to-UI goal and prioritized the SQLite scaffold first. The milestones below propose how to build on it. [Voice Commands for Filtered Navigation](t3-thread://v2/def6981b-f33a-47ae-bde0-af4dddcc9668/9d711cd6-0d21-4893-8ead-eb600317bf12)

## Current scaffold

- The dashboard highlights open RFQs, upcoming deadlines, missing responses, and contract renewals. Its priority queue links to RFQ details. [Dashboard source](<../../app/(workspace)/dashboard/page.tsx>)
- The RFQ list reads plant, status, and part category from the URL. It paginates results and shows the number of distinct suppliers that responded to each RFQ. [RFQ page source](<../../app/(workspace)/rfqs/page.tsx>)
- SQLite seeds 800 requests for quotes across 40 plants. The RFQs link to part lines, invited suppliers, and quotes. [Seed source](../../lib/sourcing-seed.ts)

## Milestone 1 — Voice capture and filtered navigation

- [x] Add a floating microphone control with a live transcript, Cancel, Okay, and shortcuts for starting, cancelling, and confirming.
- [x] Parse `Show RFQs` with an optional status and plant. Match case-insensitively and validate filter values against the seeded dataset.
- [ ] Connect confirmed transcripts to the RFQ parser and filtered list. Show a visible error for unsupported commands.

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
- [ ] Verify navigation from a confirmed command after integrating the parser.

## Milestone 2 — AI tool calling

Once the first milestone works, evaluate whether a model improves requests outside the supported phrases, such as “Which RFQs have already been awarded in Pune?” The first model integration would expose only `showRfqs({ plant?, status? })`. Validate its structured result against the same allowed values and use the same navigation path. Choose a model provider at that point and keep credentials server-side.

The scope of this demo is read-only navigation on seeded data.

## What I need from you

Open `http://localhost:3026/`, sign in with the credentials shown, and grant microphone access to test the floating control.

## What’s next

Test the floating control with live speech before connecting it to RFQ navigation.
