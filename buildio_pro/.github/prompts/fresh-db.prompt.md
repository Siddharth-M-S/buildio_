---
description: Wipe the cortex-ai Postgres database and re-apply all Drizzle migrations from scratch
---

# Fresh database for cortex-ai

Perform a full reset of the cortex-ai primary Postgres database: wipe all data and
schema, then replay every Drizzle migration so the result matches a brand-new
environment.

## Context

- App: `apps/cortex-ai` (Next.js + Drizzle + Postgres with pgvector).
- Connection string comes from `apps/cortex-ai/.env` → `DATABASE_URL`
  (local dev runs in Docker container `cortex_ai_postgres`, port 5432).
- Migrations live in `apps/cortex-ai/lib/db/migrations/` and are applied with
  `pnpm db:migrate` from `apps/cortex-ai`.
- The `vector` extension is created by migration `0000` itself, so no manual
  extension setup is needed.

## Safety

This is DESTRUCTIVE and irreversible. Before running anything:

1. Identify the target using only the hostname, port, and database name from
   `apps/cortex-ai/.env`. Keep the connection string, username, password, and
   connection parameters out of chat and logs.
2. Confirm the target with the user unless the request already explicitly
   authorizes resetting that database.

## Steps

1. From `buildio_pro/`, load `apps/cortex-ai/.env` with
   `set -a; . ./apps/cortex-ai/.env; set +a`. Use the same confirmed
   `DATABASE_URL` for every step. Feed the following SQL to
   `psql -v ON_ERROR_STOP=1 --single-transaction -f - "$DATABASE_URL"`:

   ```sql
   DROP SCHEMA public CASCADE;
   DROP SCHEMA IF EXISTS drizzle CASCADE;
   CREATE SCHEMA public;
   ```

2. Apply all migrations from scratch:

   ```bash
   pnpm --filter cortex-ai db:migrate
   ```

   (`drizzle-kit migrate` does not load `.env` itself, hence the export.)

3. From `buildio_pro/`, derive the expected counts from the current migration
   journal and its final schema snapshot:

   ```sh
   node --input-type=commonjs -e '
     const dir = "./apps/cortex-ai/lib/db/migrations/meta";
     const { entries } = require(dir + "/_journal.json");
     const revision = entries.at(-1).tag.split("_")[0];
     const { tables } = require(dir + "/" + revision + "_snapshot.json");
     console.log({ tables: Object.keys(tables).length, migrations: entries.length });
   '
   ```

   Verify with `psql` and compare the counts:

   ```sql
   SELECT extname FROM pg_extension WHERE extname = 'vector';  -- must return vector
   SELECT count(*) FROM pg_tables WHERE schemaname = 'public';
   SELECT count(*) FROM drizzle.__drizzle_migrations;
   ```

4. If any step fails, stop and report the error. Do not attempt manual fixes to
   generated migration files without asking.

## Variations

- If the user asks for only a data wipe, use
  `TRUNCATE TABLE ... RESTART IDENTITY CASCADE` on the `public` tables. Keep the
  schema and the migration journal in the `drizzle` schema.
- If the user asks for a different app (e.g. `expense-tracker`), adapt the env
  file and migrate command from that app instead.
