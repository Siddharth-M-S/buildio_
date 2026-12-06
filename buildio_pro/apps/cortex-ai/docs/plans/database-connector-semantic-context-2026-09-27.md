---
model: gpt-6.2-sol
last-updated: 06-12-2026
user: varunteja
---

# Database Connector Semantic Context and Query Tools Plan - cortex-ai

**Date:** 2026-09-27
**Status:** In progress
**Depends on:** `database-connectors-2026-09-15.md` Postgres connection and
table-browsing flow
**Scope:** Postgres schema synchronization, human-reviewed semantic metadata,
connector access policy, and safe AI query tools

## Goal

Turn a connected Postgres database into a governed data source that an AI agent
can understand and query reliably. The feature must combine discovered database
metadata with human-authored business context while preventing the model from
issuing arbitrary SQL or reading unapproved data.

## First release: internal chat with saved database tools

A workspace owner connects PostgreSQL, describes what staff need to look up,
reviews the tool in a form, tests it, and attaches it to an agent. Signed-in
members of that back-office workspace open the published agent and ask
questions in their own chat threads. The broader architecture below remains the
roadmap for a general-purpose connector query service.

### 1. Validate and run a saved tool

- [x] Reuse the existing schema browser and persisted connector metadata. Show
  discovered foreign keys as suggested joins. Require the owner to confirm
  mappings, including explicit column pairs when the schema lacks a foreign key.
- [x] Store a workspace-scoped tool definition and immutable revisions. Each
  definition includes one connector, a name and description, typed inputs,
  approved columns and joins, fixed filters and sort order, bounded result
  sections, and optional guidance for interpreting results. Mark which columns
  are used for lookups or joins and which values may be returned to the model.
- [x] Compile approved mappings to parameterized PostgreSQL reads. Recheck the
  connector, referenced schema objects, and allowed operations at runtime.
  Validate arguments, enforce read-only transactions and row, byte, and time
  limits, and return fresh JSON. Tool arguments supply input values only.
- [x] Use named result sections for customer recommendations and recent orders.
  Select the 10 newest distinct orders before expanding line items. Return order
  status and the available recommendation, click, and purchase timestamps.
- [x] Generate and apply the Drizzle migration to the development app database.
  Extend the existing connector fixture with deterministic recommendations,
  click events, and more than 10 orders for one synthetic customer.

The first runner supports ordinary PostgreSQL tables with primary keys and
supported scalar columns. Each named result section can follow an earlier
section through owner-approved column pairs. The runner resolves tables from
persisted connector metadata and verifies column identities against PostgreSQL.
Lookup and join keys can stay out of the returned fields. Email is supported as
a lookup input. Saved revisions remain immutable when edited or when the
connector is permanently deleted.

Migrations `0024_connector-tool-revisions.sql` and
`0025_preserve-revisions-on-connector-delete.sql` are applied to the local
development database. The server integration test uses two disposable local
databases. Migrate a database named `cortex_tool_test*` and seed a PostgreSQL
database named `connector_tool_test*` using both connector SQL fixture files.
Set `DATABASE_URL`, `ENCRYPTION_KEY`, and `CONNECTOR_TOOL_TEST_SOURCE_URL` for
the test. Set `CONNECTOR_TOOL_TEST_READER_URL` to exercise a dedicated read-only
database login.

```bash
pnpm --filter=cortex-ai exec tsx --test lib/connectors/query/saved-tools.integration.test.ts
```

### 2. Build one editor with two starting points

- [x] Add **Create tool** to the connector detail page. Offer **Describe with AI**
  and **Start manually**. Both open the same form for input fields, table and
  column mappings, relationships, results, and interpretation guidance.
- [x] Generate a structured draft from the owner's description and selected
  schema metadata. Show unresolved mappings for the owner to complete. Validate
  AI and manual drafts against the same server-side contract.
- [x] Test with sample input through the production executor. Show the returned
  fields, row counts, truncation, and errors before the owner confirms a revision.
  Store the definition, and keep preview data out of the tool configuration.

Owners can open **Database tools → Create tool** on a connected PostgreSQL
connector after refreshing its schema. Both setup modes use the same mapping
form. AI drafting sends only the selected schema metadata. Preview results stay
in the current dialog. Saving reruns the production executor and records the
test timestamp on the new immutable revision. Migration
`0026_tested-connector-tool-revisions.sql` is applied to the local development
database.

The integration test covers manual and AI-drafted mappings with a mocked model
and live PostgreSQL fixture. To check the configured gateway, run the same
`tsx` test file directly with `--live-ai` and a valid `AI_GATEWAY_API_KEY`.

### 3. Attach and publish inside the workspace

- [ ] Attach tested revisions in Agent Builder and reuse the Playground and
  deploy checks. Include tool revisions in deployment readiness. Let a tested
  database tool satisfy the knowledge-source requirement for a tool-only agent.
- [ ] Add a **Published agents** entry point to start an authenticated chat
  with a deployed agent. Resolve pinned revisions server-side and keep draft
  execution in the Playground. Edits require a new test and deploy to reach
  published chats. Undeploy, access revocation, or an invalid connector blocks
  tool execution in existing threads too.
- [ ] Use existing workspace roles. Owners configure and publish. Authenticated
  members can run published tools within their workspace. Centralize per-call
  authorization around the caller, agent, revision, and connector so
  customer-level rules can be added later. Audit execution status, duration, and
  result size without storing raw rows or input values in tool audit logs.

### Release checks

- [ ] Create equivalent tools through AI and manual setup, test both, attach a
  revision, and run the published agent as a workspace member.
- [ ] Check matching purchases, purchases before the recommendation, missing
  click evidence, canceled orders, and multiple line items per order. Report
  observed matches and documented attribution, with uncertainty where evidence
  is missing.
- [ ] Reject cross-workspace access, unauthorized draft calls, disabled schema
  objects, unexpected inputs, and oversized results. Verify an edited revision
  cannot change the behavior of a published agent until redeployed.
- [ ] Run focused typecheck, lint, and build. Verify the complete flow against
  the local PostgreSQL fixture.

## Current baseline

- Postgres connections are workspace-scoped and store encrypted credentials in
  `lib/db/schema/connections.ts`.
- `lib/connectors/schema.ts` opens a temporary `pg.Client` and lists base tables
  from `information_schema`; metadata is not persisted.
- `GET /api/connections/:id/tables` returns only `{ schema, name }`.
- `/dashboard/agent/connectors/[id]` displays a flat table list with no detail or
  configuration UI.
- Connector-level explanation is now editable and persisted on the connection.
  AI-generated explanations and chat-time use of connector context are not yet
  implemented.
- `app/api/chat/route.ts` currently exposes only knowledge-base tools and has no
  connector or thread-to-connector context.
- `chat_audit_logs` stores generic model tool calls/results, but there is no
  connector query audit with table, timing, row-count, or refusal metadata.

## Product decisions

- **Accepted table-explanation implementation slice:** follow
  `connector-table-explanations-2026-10-11.md` for app-owned descriptions, native
  source identity, rename handling, uncertain-identity review, and generation use.
  This slice also covers existing MongoDB collections without adding new drivers;
  this parent's structured query tools remain Postgres-only and read-only.
- **Semantic layer, not descriptions only:** model context includes physical
  schema, descriptions, synonyms, approved relationships, and access policy.
- **Separate data classes:** discovered metadata, user-authored semantic context,
  and execution policy remain separate so refreshes cannot overwrite user work.
- **Review before use:** newly discovered tables are unavailable to AI tools until
  a workspace member explicitly enables them. Removed tables are disabled
  automatically but retain context for review or restoration.
- **Small generic tool surface:** provide schema discovery and structured query
  tools instead of generating one tool per table.
- **No arbitrary SQL in the MVP:** the server compiles a validated query spec to
  parameterized Postgres SQL. Raw model-generated SQL remains out of scope.
- **One connector per thread in the MVP:** this avoids ambiguous table names and
  cross-database joins. The server authorizes the selection on every request.
- **No automatic data sampling:** schema refresh reads metadata only. Future AI
  drafting uses names, comments, types, and relationships by default. Row samples
  require explicit per-generation opt-in, table/column selection, and must be
  disclosed before sending them to the model.
- **Visible AI access:** before generation, show users what context may be sent;
  during generation, show metadata tool calls and requested schema objects; after
  generation, summarize what was actually accessed. Never expose credentials or
  persist sampled values in application logs/audits.
- **Database defense in depth:** recommend a dedicated read-only Postgres user;
  also execute each query in a read-only transaction with server-side limits.
- **No raw result retention:** chat can consume approved query results, but
  connector audit rows store redacted query structure and execution metadata,
  never result rows or plaintext filter values.

## Non-goals

- MySQL, MongoDB, and SQLite schema synchronization in this plan.
- Writes, DDL, stored procedure calls, or multiple SQL statements.
- Free-form SQL entered or generated by the model.
- Cross-connector joins or more than one connector per chat thread.
- Row-level security policy authoring for the external database.
- Automatic semantic descriptions based on unreviewed table contents.
- Saved metrics, dashboards, scheduled queries, ingestion, or embedding database
  rows in the first release.

## Data model

All mutable/readable records must carry `workspaceId` and be authorized through
the authenticated user's active workspace. A connection id by itself is never
sufficient authorization.

### `connector_schema_syncs`

One immutable record per refresh attempt:

- `id`, `workspaceId`, `connectionId`, `status` (`running | succeeded | failed`)
- `schemaHash`, counts for tables/columns/relationships
- `startedAt`, `completedAt`, `errorCode`, sanitized `errorMessage`
- `createdBy`

Use this for refresh state and history. Do not store credentials or raw driver
errors. Only one refresh may run for a connection at a time.

### `connector_tables`

Current discovered identity and physical metadata:

- `id`, `workspaceId`, `connectionId`
- `sourceEpoch`, optional `sourceObjectId`, structural fingerprint, review state
- `schemaName`, `tableName`, `databaseComment`, `estimatedRowCount`
- `lastSeenSyncId`, `lastSeenAt`, `removedAt`, `createdAt`, `updatedAt`
- Active-only unique `(connectionId, sourceEpoch, schemaName, tableName)` and native
  source identity where available; retained removed records do not block name reuse
- Index `(workspaceId, connectionId, removedAt)`

The first release discovers base tables only. Views can be added later after
their read and security behavior is explicitly designed.

Contexts reference the app table ID. Ordinary native-ID-preserving renames update
physical names without changing that ID. Restore/replacement, visibility loss,
and ambiguous identity require review; names/fingerprints alone do not prove a
rename. See the focused slice for epoch handling and explanation-only relinking.

### `connector_columns`

Current discovered column metadata:

- `id`, `workspaceId`, `connectionId`, `tableId`
- `columnName`, `ordinalPosition`, `nativeType`, normalized type category
- `isNullable`, `defaultExpression`, `databaseComment`
- `isPrimaryKey`, `isUnique`
- `lastSeenSyncId`, `lastSeenAt`, `removedAt`, `createdAt`, `updatedAt`
- Unique `(tableId, columnName)`

Default expressions are display-only metadata and are never executed by this
application.

### `connector_relationships`

Discovered foreign keys and workspace-authored join hints:

- `id`, `workspaceId`, `connectionId`
- Source table/column and target table/column ids
- `origin` (`foreign_key | manual`), optional constraint name
- `description`, `enabled`, `lastSeenSyncId`, `removedAt`
- Unique discovered relationship identity per connection/constraint

Only enabled relationships may be used by the query compiler. A manual
relationship must reference active columns in the same connection and declare
cardinality when known (`one_to_one | one_to_many | many_to_one | unknown`).

### `connector_table_contexts`

Human-authored semantics and table-level execution policy:

- `tableId` (one-to-one), `workspaceId`, `connectionId`
- `description`, `synonyms` (JSON string array)
- `aiEnabled` (default false), `joinsEnabled` (default false)
- `maxRows` (default 100, hard application cap 200)
- `reviewedAt`, `reviewedBy`, `createdAt`, `updatedAt`

Descriptions have a bounded length and synonyms are normalized, deduplicated,
and capped. Enabling a table records who reviewed it and when.

### `connector_column_contexts`

Human-authored semantics and column-level execution policy:

- `columnId` (one-to-one), `workspaceId`, `connectionId`, `tableId`
- `description`, `synonyms` (JSON string array)
- `aiEnabled` (default true while the parent table remains disabled)
- `sensitive` (default false), `allowedOperations` (validated JSON enum array)
- `reviewedAt`, `reviewedBy`, `createdAt`, `updatedAt`

Supported operations are `select`, `filter`, `sort`, `group`, and `aggregate`.
Marking a column sensitive disables AI access until a user explicitly re-enables
it after acknowledging the warning. The UI may flag likely-sensitive names as a
review hint, but heuristics must never claim to classify data reliably.

### `connector_query_audit_logs`

Immutable audit record for attempted tool execution:

- `id`, `workspaceId`, `connectionId`, `threadId`, `userId`
- `toolName`, referenced table/column ids, redacted query shape
- `status` (`succeeded | rejected | failed | timed_out`), refusal/error code
- `durationMs`, `rowCount`, `resultBytes`, `truncated`, `createdAt`

Do not store result rows, generated SQL, credentials, or plaintext filter values.
Store operators and value types only in the redacted query shape.

### Chat thread binding

Add nullable `connectionId` to `chat_threads` with `ON DELETE SET NULL`, plus an
index. Existing threads remain knowledge-base-only. A thread can select only an
active, connected, Postgres connection in its workspace.

## Schema synchronization

Replace live table-name-only browsing with persisted metadata. Keep the driver
boundary under `lib/connectors/` so future database types can implement the same
normalized result contract.

For Postgres, introspect in bounded catalog queries:

- Base tables and database comments.
- Columns, native types, nullability, defaults, ordinal positions, and comments.
- Primary keys and unique constraints.
- Foreign-key constraints and their ordered column mappings.
- Optional planner row estimates, clearly labeled approximate.

Refresh behavior:

1. Authorize `connectionId + workspaceId` and reject deleted/non-Postgres records.
2. Acquire a per-connection refresh lock or reject an overlapping refresh.
3. Decrypt credentials only immediately before opening the external connection.
4. Apply connect, statement, total-duration, object-count, and response-size caps.
5. Build a normalized snapshot and deterministic hash.
6. In one local transaction, upsert seen objects and mark missing objects removed.
7. Preserve all table/column context records across refreshes.
8. Disable removed tables/relationships for AI execution.
9. Record a sanitized sync result and close the external client in `finally`.

Initial limits:

- 3-second connect timeout and 15-second schema refresh timeout.
- 500 tables, 10,000 columns, and 5,000 relationships per connection.
- Reject and report a clear limit error rather than silently storing a partial
  schema.

The existing `Promise.race` timeout does not cancel driver work. Replace it with
Postgres `statement_timeout` plus an abort/cancellation-capable lifecycle where
supported; always close the client.

## API surface

Add typed endpoint builders, fetchers, query keys, and mutations under
`api/connections/`, registered in `api/endpoints.ts`.

- `GET /api/connections/:id/schema` - paginated persisted tables with sync state,
  review state, and enabled counts; filters for active/removed and enabled/disabled
- `POST /api/connections/:id/schema/refresh` - run a bounded metadata refresh;
  return sync summary
- `GET /api/connections/:id/schema/tables/:tableId` - table detail with paginated
  columns, relationships, and contexts
- `PATCH /api/connections/:id/schema/tables/:tableId/context` - update description,
  synonyms, and table policy
- `PATCH /api/connections/:id/schema/columns/:columnId/context` - update column
  description and policy
- `POST /api/connections/:id/schema/relationships` - create a manual relationship
- `PATCH /api/connections/:id/schema/relationships/:relationshipId` - update or
  enable/disable a relationship
- `DELETE /api/connections/:id/schema/relationships/:relationshipId` - delete only
  manual relationships; discovered relationships can only be disabled
- `PATCH /api/chat/threads/:id/connection` - select or clear one authorized
  connector for the thread

Every route must:

- Resolve the authenticated user and active workspace.
- Scope the connection and every child id to that workspace and connection.
- Use shared Zod schemas on both client and server where practical.
- Return stable application error codes and sanitized messages.
- Cap pagination and reject unknown fields or operations.
- Invalidate only affected connection schema, detail, and thread query keys.

The old `/tables` endpoint can read from persisted metadata after the first
successful refresh. Remove it once the detail page uses `/schema`; no long-term
compatibility layer is required because there are no external consumers.

## Connector detail UI

Refactor `agent-connector-detail.tsx` before it approaches the 250-line ESLint
limit. Suggested components:

- Connector header with status, last schema refresh, and Refresh schema action.
- Summary cards: discovered, enabled, needs review, removed, last refresh result.
- Searchable/filterable paginated table list.
- Table detail panel/page with physical schema, context, columns, and joins.
- Table context form for description, synonyms, AI access, joins, and row cap.
- Column table with inline policy controls and a focused description editor.
- Relationship list separating discovered keys from manual join hints.
- Removed-object view showing schema drift without offering AI enablement.

UX rules:

- A user must review table and column policy before enabling a table.
- Enabling joins requires at least one enabled relationship.
- Sensitive and likely-sensitive columns show a clear warning.
- Schema refresh never overwrites unsaved context; disable refresh while a context
  mutation is pending or warn before discarding local edits.
- Show database comments as discovered metadata, separate from editable business
  descriptions.
- Long forms use a constrained dialog with fixed header/footer and scrollable body.

### AI-generated connector explanation

Add a **Generate with AI** action beside the editable connector explanation. Use
server-side metadata tools rather than sending credentials or accepting arbitrary
SQL from the model.

Before generation, show a confirmation dialog with:

- Connector type and database name resolved from the authorized connector id.
- Schema metadata available to the model: table/column names, types, comments,
  keys, and relationships, clearly marked as metadata rather than row data.
- Row sampling state and exact selected tables/columns. Sampling is off by default;
  require a separate explicit opt-in for each generation.
- A clear notice that selected sample values will be sent to the model. Exclude
  columns marked sensitive and never include credentials, host, or username.

During generation, show each metadata tool/query, requested schema/table, and
status. Do not show returned sample values in activity logs. On completion, show
which tools ran, which tables/columns were accessed, and sample row counts. Put
the generated text in the editor as an unsaved draft; user reviews and saves it.

Sampling limits and execution rules:

- Sample only explicitly selected tables and columns, using read-only Postgres
  queries with server-resolved identifiers.
- Hard cap of 5 rows per sample query and 5 sample queries per generation (25 rows
  maximum total). Disclose these limits before the user confirms.
- Do not sample automatically during schema refresh or ordinary AI generation.
- Never persist sample values in connector metadata, chat audit, tool audit, or
  application logs. Treat values returned to the model as user-approved context.

## Structured AI tools

Expose a small generic set only when the thread has an authorized connector:

### `listDatabaseTables`

Returns enabled table ids/names, concise descriptions, and synonyms. It must not
return disabled or removed objects.

### `describeDatabaseTable`

Input: enabled table id. Returns enabled columns, types, descriptions, approved
operations, and enabled relationships. It must omit sensitive/disabled columns.

### `queryDatabase`

Accept a structured Zod-validated query specification:

- One required base table id.
- Selected column ids.
- Filters using approved operators and parameter values.
- Sorts and capped limit.
- Optional joins identified by approved relationship ids.
- Optional groupings and aggregates (`count`, `sum`, `avg`, `min`, `max`).

Do not let the model provide schema names, table names, column names, SQL
fragments, functions, casts, or operators outside the validated enums.

## Query compiler and execution policy

Implement a server-only compiler under `lib/connectors/query/`:

1. Resolve all ids from persisted metadata scoped to workspace and connection.
2. Reject removed/disabled tables, columns, relationships, and operations.
3. Validate aggregate compatibility against normalized data types.
4. Permit joins only through an enabled relationship and only when joins are
   enabled for every involved table.
5. Quote resolved Postgres identifiers with the driver utility; never interpolate
   model-supplied identifiers.
6. Bind every filter value as a Postgres parameter.
7. Append a server-controlled limit no higher than the strictest table policy and
   global cap.
8. Execute `BEGIN READ ONLY`, set local statement/lock/idle timeouts, run the
   statement, then `COMMIT`; use `ROLLBACK` on all errors.
9. Enforce row and serialized-byte caps before returning a structured result.
10. Return columns, normalized values, row count, truncation, duration, and
    warnings; never return raw driver errors.

Initial execution limits:

- 5-second statement timeout and 8-second total tool timeout.
- Default 50 rows, maximum 200 rows.
- Maximum 256 KB serialized result returned to the model.
- Maximum 3 joined tables, 20 selected columns, 10 filters, 5 sorts, and 5
  aggregate expressions.
- No offset-based unbounded scans; add cursor pagination later if needed.

Postgres read-only transactions are an application safeguard, not a substitute
for database permissions. The connection UI should recommend and detect, where
practical, a read-only login and display a warning when that cannot be confirmed.

## Chat integration

- Extend thread APIs/UI to select or clear one connector.
- Authorize the thread and connector together before constructing tools.
- Keep knowledge-base tools available; update the system prompt to distinguish
  sourced database answers from knowledge-base answers.
- Build compact tool descriptions from enabled semantic context instead of
  injecting the full schema into every system prompt.
- Require the model to call a connector tool before making factual claims about
  database contents and to mention truncation or query warnings.
- Keep the existing tool-step cap initially; observe whether database questions
  need a narrowly increased cap.
- Record connector tool execution in `connector_query_audit_logs`; generic chat
  audit may retain tool metadata but must not duplicate raw result rows.
- If the selected connector becomes deleted, disconnected, or has no enabled
  tables, omit query tools and return an actionable unavailable state.

## Security and privacy checklist

- [ ] Authorize workspace membership for every schema/context/query operation.
- [ ] Verify every nested table/column/relationship belongs to the same connection.
- [ ] Decrypt credentials only server-side and only for refresh/query execution.
- [ ] Harden host resolution against metadata hosts, private-range policy bypass,
      DNS rebinding, and IPv6 variants before expanding production access.
- [ ] Use a dedicated external read-only database role in setup guidance.
- [ ] Reject writes, DDL, functions, raw expressions, comments, and multi-statements
      by construction rather than keyword filtering.
- [ ] Parameterize all values and quote only server-resolved identifiers.
- [ ] Enforce external statement timeout plus application total timeout.
- [ ] Cap schema objects, joins, filters, rows, bytes, and tool steps.
- [ ] Sanitize all external driver errors before API/model/UI exposure.
- [ ] Never audit credentials, raw SQL, result rows, or plaintext filter values.
- [ ] Omit disabled/sensitive metadata from model-visible tool results.
- [ ] Automatically disable missing schema objects after refresh.
- [ ] Ensure connection soft delete makes schema and query APIs unavailable.

## Implementation phases and todos

### Phase 1 - Persistence and introspection

- [x] Complete Steps 1-3 of `connector-table-explanations-2026-10-11.md` for source
      identity, migrations, rename reconciliation, and historical context retention.
- [ ] Define shared normalized Postgres schema metadata types and limits.
- [ ] Add schema sync, discovered metadata, context, relationship, and query-audit
      Drizzle tables with workspace/connection indexes and cascades.
- [ ] Add nullable connector binding to chat threads.
- [x] Export new schema modules from `lib/db/schema/index.ts`.
- [x] Generate a Drizzle migration with `db:generate`.
- [x] Review generated SQL for constraints, indexes, and delete behavior.
- [x] Apply the migration with `db:migrate` to the target development database.
- [ ] Expand Postgres introspection for columns, comments, keys, and relationships.
- [x] Introspect table triggers (name, events, timing, enabled state, and function).
- [ ] Add deterministic snapshot hashing and normalized type categories.
- [x] Add bounded transactional upsert/removed-object reconciliation.
- [x] Add sync locking, timeout enforcement, sanitized errors, and sync history.

### Phase 2 - Schema and context APIs

- [x] Complete Step 4 of the table-explanations slice, including revision conflicts
      and authorized explanation-only relinking without policy transfer.
- [ ] Add shared Zod schemas for context, policy, manual relationships, and lists.
- [ ] Add persisted schema list/detail/refresh routes with workspace authorization.
- [ ] Add table and column context update routes.
- [ ] Add manual relationship create/update/delete routes.
- [ ] Prevent deletion of discovered relationships and allow disabling instead.
- [ ] Add typed endpoints, fetchers, query-key factories, and invalidation handlers.
- [ ] Switch or retire the live `/tables` endpoint after UI migration.
- [ ] Verify nested ids cannot cross workspaces or connections.

### Phase 3 - Connector context UI

- [ ] Complete Steps 5-6 of the table-explanations slice for editing, drift review,
      relinking, and confirmed use of saved context in connector generation.
- [ ] Split the connector detail page into focused components.
- [x] Remove the redundant back arrow; use the existing breadcrumbs for navigation.
- [x] Use the available page width for schema/object browsing.
- [ ] Add refresh status, counts, drift state, and refresh action.
- [x] Add searchable/filterable/paginated browsing for tables, partitioned tables,
      views, materialized views, and foreign tables.
- [x] Add schema, object-type, search, and system-schema filters;
      hide system schemas by default and omit a database selector (one database per
      connection).
- [ ] Add a selected-only filter once table selection is persisted.
- [x] Show trigger metadata in the selected table's details.
- [x] Show table storage, column definitions, indexes, and constraints using
      metadata queries only.
- [x] Do not query or display table row counts; consider approximate catalog
      estimates only if users later need them.
- [ ] Add table description, synonyms, enablement, joins, and row-limit form.
- [ ] Add column descriptions and operation/sensitive controls.
- [ ] Add discovered and manual relationship management.
- [ ] Add review-before-enable validation and sensitive-data warnings.
- [ ] Add removed schema object/drift view.
- [x] Add **Generate with AI** action beside connector explanation editor.
- [x] Add pre-generation dialog showing authorized connector type/database name,
      metadata categories, selected tables/columns, and exactly what will be shared.
- [x] Add explicit row-sampling opt-in and table/column selection; sampling is off
      by default and sensitive columns cannot be selected.
- [x] Require confirmation before sending metadata or opted-in samples to the model.
- [x] Show live metadata tool/query activity with requested schema objects and
      progress, without displaying or logging returned sample values.
- [x] Show post-generation access summary: tools run, tables/columns accessed,
      sample row counts, and any query failures or limits.
- [x] Keep generated description in dialog as a reviewable draft; user explicitly
      applies it to editor, then saves it.
- [x] Handle cancellation, timeout, empty schema, disconnected connector, and
      generation failure without losing existing unsaved editor text.
- [x] Handle loading, empty, error, stale, disconnected, and cancellation states.
- [ ] Manually verify UI on desktop and mobile.

### Phase 4 - Safe query service

- [ ] Define structured query and structured result Zod schemas.
- [ ] Implement metadata resolution and complete authorization checks.
- [ ] Implement type-aware filters, sorting, grouping, and aggregate validation.
- [ ] Implement relationship-id-only joins.
- [ ] Implement parameterized Postgres compiler with quoted resolved identifiers.
- [ ] Execute through read-only transactions with statement and total timeouts.
- [ ] Enforce query complexity, row-count, and serialized-byte caps.
- [ ] Normalize supported Postgres result values for JSON/model consumption.
- [ ] Add stable rejection/error codes and sanitized user-facing messages.
- [ ] Record redacted query audit events for success, refusal, timeout, and failure.
- [x] Add a narrowly scoped `sampleDatabaseRows` metadata tool for description
      generation only; require explicit opt-in, selected tables/columns, read-only
      execution, and per-run/per-query caps.
- [x] Resolve connector id to workspace-authorized type/database/schema server-side;
      never accept credentials or database identifiers from the client as authority.
- [x] Emit structured, value-free tool activity events for the generation UI and
      final access summary.
- [x] Enforce 5 rows per sample query and 5 sample queries per generation on the
      server, regardless of client input.
- [x] Ensure sampled values appear only in the confirmed model request/response;
      exclude them from logs, persisted audits, error messages, and saved context.

### Phase 5 - Chat tools and connector selection

- [ ] Add authorized connector selection to thread API and chat UI.
- [ ] Build connector tool factories outside `app/api/chat/route.ts`.
- [ ] Add `listDatabaseTables`, `describeDatabaseTable`, and `queryDatabase`.
- [ ] Update the system prompt for connector provenance, warnings, and uncertainty.
- [ ] Ensure connector tools are omitted for unavailable or unauthorized sources.
- [ ] Prevent generic chat audit data from retaining raw connector results.
- [ ] Show connector/tool activity and truncated-result warnings in chat.

### Phase 6 - Verification and rollout

- [ ] Complete Step 7 of the table-explanations slice, including native rename,
      replacement, read-only annotation, and partial-discovery safety checks.
- [ ] Seed the compose Postgres fixture with comments, keys, nullable fields, and a
      likely-sensitive column for manual verification.
- [ ] Verify schema refresh is idempotent and preserves edited context.
- [ ] Verify additions, removals, and relationship changes produce correct drift.
- [ ] Verify disabled tables/columns cannot be discovered or queried by tools.
- [ ] Verify cross-workspace and cross-connection ids are rejected.
- [ ] Verify write-shaped, raw-expression, unknown-operator, and excessive queries
      are rejected before reaching Postgres.
- [ ] Verify statement timeout, result truncation, byte cap, and client cleanup.
- [ ] Verify audit records are useful but contain no row/filter-value data.
- [x] Verify generation dialog matches data actually sent and tool activity lists
      every metadata query without exposing sampled values.
- [x] Verify sampling is off by default, requires fresh consent, excludes sensitive
      columns, and cannot exceed 5 rows/query or 25 rows/generation.
- [x] Verify sampled values never enter logs, persisted audits, or connector state.
- [x] Run focused Cortex AI typecheck and lint.
- [x] Run the Cortex AI production build.
- [ ] Perform manual browser checks on desktop and mobile.
- [ ] Roll out behind a server-side feature flag until query audit behavior and
      production limits are reviewed.

## Acceptance criteria

- A Postgres connector can refresh and persist tables, columns, constraints, and
  foreign-key relationships without overwriting semantic context.
- Schema additions/removals are visible, and removed objects cannot be queried.
- A user can describe and govern each table/column and explicitly enable it.
- A user can generate a connector explanation only after seeing and confirming
  the proposed context; generation reports metadata actually queried.
- Row samples are off by default, explicitly selected/consented, limited to 5 rows
  per query and 25 rows per generation, and never persisted in logs/audits.
- A chat thread can use one workspace-authorized connector.
- The model sees only enabled, active, non-sensitive metadata.
- Database questions execute only through the structured query schema.
- All query values are bound parameters; all identifiers come from authorized
  persisted metadata.
- Writes and arbitrary SQL are impossible through the exposed tool contract.
- Query duration, rows, bytes, joins, filters, and tool steps are bounded.
- Every attempt has a redacted connector audit record, with no raw results.
- Existing knowledge-base-only chat and connector CRUD continue to work.

## Follow-up plan candidates

- Richer AI-drafted descriptions or semantic suggestions beyond the connector-level
  explanation, with mandatory human review.
- Verified example questions and structured query specs for few-shot guidance and
  regression evaluation.
- Saved business metrics and dimensions with versioned definitions.
- Masked sampling for enum/value discovery beyond the narrowly scoped description
  generation sample tool.
- Cursor pagination and asynchronous exports outside the model context.
- Read-only views after view security semantics are designed.
- Additional database drivers implementing the normalized metadata/query adapter.
- Agent-level connector assignment once persisted agent configuration exists.
