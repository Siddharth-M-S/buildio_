# E2E PMS

Sourcing demo with 800 seeded requests for quotes, plus supplier and contract registers.

From `buildio_pro/`, use Node.js 22.13 or newer. Install workspace dependencies
with `pnpm install`, then run `pnpm dev:e2e-pms`. Open
[http://localhost:3026](http://localhost:3026) and sign in with the demo
credentials shown on the page.

## Database and sign-in

The app seeds SQLite at startup. Local development uses
`apps/e2e-pms/.data/pms.sqlite` by default. Set `E2E_PMS_DATABASE_PATH` to use
another file or set it to `:memory:` for a fresh dataset per process.
`BETTER_AUTH_URL` defaults to `http://localhost:3026`. Set it to the app's origin
when serving from another URL.

The Netlify demo uses in-memory SQLite. Configure `BETTER_AUTH_URL` for the
deployed origin and set a shared `BETTER_AUTH_SECRET` in the runtime environment
so demo sign-in works across serverless instances. Follow the
[manual Netlify guide](../../docs/knowledge-base/netlify-manual-deploys-29-11-2026.md).

## Checks

Use Node.js 22.18 or newer for the checks that import TypeScript directly.

```sh
pnpm --filter e2e-pms lint
pnpm --filter e2e-pms typecheck
node --test apps/e2e-pms/lib/*.check.mjs apps/e2e-pms/hooks/*.check.mjs
```

For the microphone check, follow the
[RFQ voice command plan](docs/plans/voice-command-navigation-28-11-2026.md).

To add speech-to-text to another app, start with the
[voice transcription integration guide](docs/knowledge-base/voice-transcription-integration-06-12-2026.md).

Voice controls appear in the workspace header by default. To hide them, open
**Settings** and turn off **Voice command in header** in the **Voice controls**
card. The floating AI voice button can be dragged to any corner. Use the
**Floating Voice agent** switch in that card to control its visibility
independently of the header.
Opening either panel starts the microphone after two seconds. Select the
microphone button or press **Alt+Shift+V** to start sooner. Close the panel or
press **Esc** to cancel. Both panels show live microphone levels while recording
and keep transcription mode, transcript review, and retry controls together.

Set `AI_GATEWAY_API_KEY` in `apps/e2e-pms/.env.local` to enable **AI** and
**Compare** from either set of voice controls. **AI**
is selected by default when Gateway is configured and shows the MAI transcript
after you stop. **Browser** shows live browser recognition. In desktop Chrome, use
**Compare** to see both transcripts for the same utterance. Try “Show open RFQs
for Pune.” Model modes check the clip on **Stop** or after 5 seconds and skip
uploading clearly silent recordings. See the
[model transcription plan](docs/plans/model-transcription-29-11-2026.md).

After transcription, the command runs after three seconds without edits.
Editing or choosing another transcript in **Compare** restarts the timer.
Select **Run** to run it immediately, or **Cancel** or **Esc** to dismiss the
review. After a recording error, select **Try again** or press **Alt+Shift+R**. Voice
commands open Dashboard, RFQs, Suppliers, or Contracts and use the same filter
definitions as the list pages. Try “Show
open RFQs for Chennai” or “Show high-risk suppliers.” Simple page navigation
and standard RFQ commands run locally. Cloud voice actions and RFQ draft edits
use Qwen 3.7 Flash through Vercel AI Gateway by default. Gateway charges may
apply. In **Settings**, use
**Browser transcript**, **AI transcript**, and **Voice actions** to choose a
speech engine and models. Preferences are saved for your account in this
browser. The full Gateway catalog is cached in SQLite and refreshed on the
first Settings visit after an hour. The picker shows compatible models for each
operation.

Open **AI audit** in the sidebar to inspect the account's Gateway calls. The
history includes outcomes, latency, context or audio size, model, actual
provider, generation ID, tokens, and reported USD cost. Audit records contain
filter context and validated actions. The hosted demo stores new audit entries
in Netlify Blobs so audit history is shared across function instances. Local
runs use SQLite.

Open **Command history** in the sidebar to see the account's submitted
commands, including local navigation and cloud command outcomes. Each entry
keeps the final text and the server timestamp, grouped by the browser's local
date at submission. Requests without a valid timezone use UTC. History uses
SQLite locally and Netlify Blobs in the hosted demo. Recordings and drafts
cancelled before submission stay out of storage. Command interpretation uses
the submitted text and workspace filter definitions. AI and Compare send the
clip separately for transcription.

On **RFQs**, select multiple plants, set a due-date range, or enter a maximum
number of responding suppliers. Apply the filters and use **Copy link** to share
the view with anyone signed in to this demo. Voice commands can apply the same
filters. Saved views use SQLite locally and Netlify Blobs in the hosted demo.

## RFQ drafts

On **RFQs** or **RFQ drafts**, select **New RFQ**. Open **Fill by voice** from
the header, floating launcher, or **Alt+Shift+V**. Recording starts after two
seconds. Type a request during that delay to cancel automatic recording, or
select **Record** to start immediately. Stop and edit the transcript, then
use **Apply to draft** to submit.
**Ctrl+Enter** or **⌘+Enter** stops recording or applies the current request,
and **Esc** closes the panel. Hover over or activate **Examples** to see sample
requests in a card beside the button. Press **Esc** to close the card. The
browser reads replies aloud unless muted. AI recordings allow up to 30 seconds.
Both transcription modes use
`AI_GATEWAY_API_KEY` to interpret the request. Manual editing works without it.

Edits autosave. **Version history** shows field changes, submitted transcripts,
and replies. Restoring a version saves it as a new revision. In **RFQ drafts**,
review and approve one draft, selected drafts, or all ready drafts. Approval
signs off on the reviewed version internally. Drafts are stored in SQLite
locally and Netlify Blobs in the hosted demo.
