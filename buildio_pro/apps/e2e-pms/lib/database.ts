import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { seedSourcing } from "./sourcing-seed.ts";

const path =
  process.env.E2E_PMS_DATABASE_PATH ?? join(process.cwd(), ".data/pms.sqlite");
if (path !== ":memory:") {
  mkdirSync(dirname(path), { recursive: true });
}

export const db = new DatabaseSync(path);
db.exec("PRAGMA busy_timeout = 5000;");
seedSourcing(db);
