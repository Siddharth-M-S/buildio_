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

// Remove only the original fixtures from databases created by the task prototype.
const legacyTasks = db
  .prepare(
    "SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'tasks'",
  )
  .get();
if (legacyTasks) {
  db.exec(`
    DELETE FROM tasks
    WHERE (id, title, project, status, due, owner) IN (VALUES
      (1, 'Map onboarding journey', 'Website refresh', 'In progress', 'Nov 28', 'Maya Chen'),
      (2, 'Review mobile layouts', 'Website refresh', 'Todo', 'Nov 29', 'Jordan Lee'),
      (3, 'Connect analytics events', 'Product launch', 'In review', 'Nov 30', 'Sam Rivera'),
      (4, 'Write launch checklist', 'Product launch', 'Done', 'Nov 25', 'Maya Chen'),
      (5, 'Audit workspace permissions', 'Internal tools', 'Todo', 'Dec 02', 'Alex Morgan'),
      (6, 'Polish empty states', 'Internal tools', 'In progress', 'Dec 03', 'Jordan Lee')
    );
  `);
}
