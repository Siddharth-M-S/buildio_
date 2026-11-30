import { createHash, randomUUID } from "node:crypto";

import { db } from "./database.ts";
import { getSharedStore } from "./shared-storage.ts";

db.exec(`
  CREATE TABLE IF NOT EXISTS voice_command_history (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    text TEXT NOT NULL,
    submitted_at TEXT NOT NULL,
    local_date TEXT NOT NULL,
    time_zone TEXT NOT NULL,
    outcome TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS voice_command_history_user_day
    ON voice_command_history(user_id, local_date DESC, submitted_at DESC, id DESC);
`);

export type VoiceCommandOutcome =
  "success" | "clarification" | "error" | "timeout" | "cancelled";

type VoiceCommandHistoryEntry = {
  id: string;
  text: string;
  submittedAt: string;
  localDate: string;
  timeZone: string;
  outcome: VoiceCommandOutcome;
};

function userPrefix(userId: string) {
  return createHash("sha256").update(userId).digest("hex") + "/";
}

function localSubmissionDate(submittedAt: Date, timeZone: unknown) {
  if (typeof timeZone === "string" && timeZone.length <= 100) {
    try {
      const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      const { year, month, day } = Object.fromEntries(
        formatter
          .formatToParts(submittedAt)
          .map(({ type, value }) => [type, value]),
      );
      return {
        localDate: `${year}-${month}-${day}`,
        timeZone: formatter.resolvedOptions().timeZone,
      };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return { localDate: submittedAt.toISOString().slice(0, 10), timeZone: "UTC" };
}

export async function saveVoiceCommand({
  userId,
  text,
  submittedAt,
  timeZone,
  outcome,
}: {
  userId: string;
  text: string;
  submittedAt: Date;
  timeZone: unknown;
  outcome: VoiceCommandOutcome;
}) {
  const entry: VoiceCommandHistoryEntry = {
    id: randomUUID(),
    text,
    submittedAt: submittedAt.toISOString(),
    ...localSubmissionDate(submittedAt, timeZone),
    outcome,
  };
  const store = getSharedStore("e2e-pms-command-history");
  if (store) {
    const key = `${userPrefix(userId)}${entry.localDate}/${entry.submittedAt}-${entry.id}`;
    await store.setJSON(key, entry);
    return;
  }
  db.prepare(
    `
    INSERT INTO voice_command_history
      (id, user_id, text, submitted_at, local_date, time_zone, outcome)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
  ).run(
    entry.id,
    userId,
    entry.text,
    entry.submittedAt,
    entry.localDate,
    entry.timeZone,
    entry.outcome,
  );
}

export async function getVoiceCommandHistory(
  userId: string,
  requestedPage: number,
) {
  const pageSize = 25;
  const store = getSharedStore("e2e-pms-command-history");
  // ponytail: list account keys for the demo's exact count. Use indexed shared
  // storage if listing keys becomes slow for accounts with long histories.
  const keys = store
    ? (await store.list({ prefix: userPrefix(userId) })).blobs
        .map(({ key }) => key)
        .sort()
        .reverse()
    : [];
  const total = store
    ? keys.length
    : Number(
        db
          .prepare(
            "SELECT COUNT(*) AS count FROM voice_command_history WHERE user_id = ?",
          )
          .get(userId)?.count,
      );
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(pageCount, Math.max(1, requestedPage))
    : 1;
  const offset = (page - 1) * pageSize;
  const rows = store
    ? await Promise.all(
        keys
          .slice(offset, offset + pageSize)
          .map(
            async (key) =>
              (await store.get(key, {
                type: "json",
              })) as VoiceCommandHistoryEntry | null,
          ),
      )
    : (db
        .prepare(
          `
          SELECT id, text, submitted_at AS submittedAt, local_date AS localDate,
            time_zone AS timeZone, outcome
          FROM voice_command_history
          WHERE user_id = ?
          ORDER BY local_date DESC, submitted_at DESC, id DESC LIMIT ? OFFSET ?
          `,
        )
        .all(userId, pageSize, offset) as VoiceCommandHistoryEntry[]);
  return {
    rows: rows.filter((row) => row !== null),
    total,
    page,
    pageSize,
    pageCount,
  };
}
