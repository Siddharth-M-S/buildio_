import assert from "node:assert/strict";
import process from "node:process";

process.env.E2E_PMS_DATABASE_PATH = ":memory:";

const { getVoiceCommandHistory, saveVoiceCommand } =
  await import("./voice-command-history.ts");

const submittedAt = new Date("2026-11-30T00:10:00.000Z");
for (const [userId, timeZone, text, outcome] of [
  ["first", "Asia/Kolkata", "  Show RFQs for Pune  ", "success"],
  ["first", "America/Los_Angeles", "Show RFQs for London", "clarification"],
  ["second", "invalid", "Open suppliers", "error"],
]) {
  await saveVoiceCommand({ userId, timeZone, text, outcome, submittedAt });
}

const first = await getVoiceCommandHistory("first", 1);
assert.equal(first.total, 2);
assert.deepEqual(
  first.rows.map(({ text, submittedAt, localDate, timeZone, outcome }) => [
    text,
    submittedAt,
    localDate,
    timeZone,
    outcome,
  ]),
  [
    [
      "  Show RFQs for Pune  ",
      submittedAt.toISOString(),
      "2026-11-30",
      Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata" }).resolvedOptions()
        .timeZone,
      "success",
    ],
    [
      "Show RFQs for London",
      submittedAt.toISOString(),
      "2026-11-29",
      "America/Los_Angeles",
      "clarification",
    ],
  ],
);
const second = await getVoiceCommandHistory("second", 1);
assert.equal(second.total, 1);
assert.equal(second.rows[0].timeZone, "UTC");
assert.equal(second.rows[0].localDate, "2026-11-30");
assert.equal(second.rows[0].outcome, "error");
assert.equal((await getVoiceCommandHistory("absent", 1)).total, 0);
