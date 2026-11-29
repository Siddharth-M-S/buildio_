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

Set `AI_GATEWAY_API_KEY` in `apps/e2e-pms/.env.local` to enable **AI** and
**Compare** from the voice controls in the sticky workspace header. **Browser**
shows live browser recognition. **AI** shows only the MAI transcript after you
stop. In desktop Chrome, use
**Compare** to see both transcripts for the same utterance. Try “Show open RFQs
for Pune.” Model modes send one clip on **Stop** or after 15 seconds. See the
[model transcription plan](docs/plans/model-transcription-29-11-2026.md).

After transcription, edit the text and select **Run command**. In **Compare**,
choose which transcript to send. Voice commands open Dashboard, RFQs, Suppliers,
or Contracts and use the same filter definitions as the list pages. Try “Show
open RFQs for Chennai” or “Show high-risk suppliers.” Simple page navigation
and standard RFQ commands run locally. Other commands use `reflection/beam-free`
by default while the Vercel AI Gateway promotion lasts. Use **AI audit → Config**
to choose a browser speech engine, an AI transcription model, and a voice action
model. Preferences are saved for your account in this browser. The full Gateway
catalog is cached in SQLite and refreshed on the first configuration visit after
an hour. The picker shows compatible models for each operation.

Open **AI audit** in the sidebar to inspect the account's Gateway calls. The
history includes outcomes, latency, context or audio size, model, actual
provider, generation ID, tokens, and reported USD cost. Audit records contain
filter context and validated actions. Recordings and transcript text stay out
of app storage. The hosted Netlify demo uses instance-local in-memory SQLite.
Use a durable shared database for audit history across serverless instances.
