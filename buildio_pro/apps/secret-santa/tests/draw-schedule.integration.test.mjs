import assert from "node:assert/strict";
import process from "node:process";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;
const options = {
  skip: !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
  timeout: 15_000,
};

async function setupRoom() {
  const target = new URL(url);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
  const client = new ConvexHttpClient(target.origin);
  const [host, guest, third, lateGuest] = await Promise.all(
    ["Host", "Guest", "Third", "Late guest"].map((name) =>
      client.mutation(api.user.createUser, { app: "santa", name }),
    ),
  );
  const { roomCode } = await client.mutation(api.rooms.createRoom, {
    app: "santa",
    userToken: host.token,
    roomName: "Secret Santa scheduled draw test",
  });
  assert.ok(roomCode);

  const args = (user) => ({ roomCode, userToken: user.token });
  await client.mutation(api.secretSanta.initializeGame, args(host));

  return {
    host,
    guest,
    third,
    lateGuest,
    join: async (user) => {
      const joined = await client.mutation(api.rooms.joinRoom, {
        ...args(user),
        app: "santa",
      });
      assert.equal(joined.success, true);
    },
    state: (user) => client.query(api.secretSanta.getGameState, args(user)),
    save: (user, scheduledAt, timeZone = "UTC") =>
      client.mutation(api.secretSanta.scheduleDraw, {
        ...args(user),
        scheduledAt,
        timeZone,
      }),
    cancel: (user) =>
      client.mutation(api.secretSanta.cancelDrawSchedule, args(user)),
    draw: (user, intent) =>
      client.mutation(api.secretSanta.runDraw, { ...args(user), intent }),
    transfer: (to) =>
      client.mutation(api.secretSanta.transferHost, {
        ...args(host),
        targetUserId: to.userId,
      }),
    consent: (user, { assignmentId, version }) =>
      client.mutation(api.secretSanta.setRevealConsent, {
        ...args(user),
        assignmentId,
        version,
        approved: true,
      }),
  };
}

async function eventuallyState(state, predicate) {
  const deadline = Date.now() + 8_000;
  for (
    let snapshot = await state();
    Date.now() < deadline;
    snapshot = await state()
  ) {
    if (predicate(snapshot)) return snapshot;
    await sleep(100);
  }
  assert.fail("Scheduled draw state did not update before the deadline");
}

test(
  "Secret Santa scheduled draw uses the live roster and protects assignments from stale manual clicks",
  options,
  async () => {
    const {
      host,
      guest,
      third,
      lateGuest,
      join,
      state,
      save,
      cancel,
      draw,
      transfer,
      consent,
    } = await setupRoom();
    await join(guest);
    const scheduledAt = Date.now() + 3_000;
    await assert.rejects(save(guest, scheduledAt), /Only the host/);
    await save(host, scheduledAt);
    assert.deepEqual((await state(guest)).drawSchedule, {
      scheduledAt,
      timeZone: "UTC",
    });
    await transfer(guest);
    await assert.rejects(cancel(host), /Only the host/);
    await cancel(guest);
    assert.equal((await state(host)).drawSchedule, undefined);
    await save(guest, scheduledAt);
    await join(third);

    const drawn = await eventuallyState(
      () => state(guest),
      ({ status }) => status === "drawn",
    );
    assert.equal(drawn.drawSchedule, undefined);
    assert.equal(drawn.reveal.pairings, undefined);
    const players = [host, guest, third];
    const before = await Promise.all(players.map(state));
    const assigned = before.map(({ my_recipient }) => my_recipient?.user_id);
    assert.deepEqual(
      new Set(assigned),
      new Set(players.map(({ userId }) => userId)),
    );
    for (const [index, user] of players.entries()) {
      assert.notEqual(assigned[index], user.userId);
    }
    await consent(guest, drawn.reveal);
    await consent(host, before[0].reveal);
    assert.equal((await state(guest)).reveal.pairings, undefined);
    await consent(third, before[2].reveal);
    assert.equal((await state(guest)).reveal.pairings.length, 3);
    assert.equal((await state(host)).reveal.pairings, undefined);

    await join(lateGuest);
    assert.equal((await draw(guest, "initial")).success, false);
    assert.equal((await draw(guest)).success, false);
    assert.equal(
      (await state(guest)).reveal.assignmentId,
      drawn.reveal.assignmentId,
    );
    assert.equal((await state(lateGuest)).my_recipient, undefined);
    assert.equal((await draw(guest, "redraw")).success, true);
    const redrawn = await Promise.all([...players, lateGuest].map(state));
    const recipients = redrawn.map(({ my_recipient }) => my_recipient.user_id);
    assert.equal(new Set(recipients).size, 4);
    for (const [index, user] of [...players, lateGuest].entries()) {
      assert.notEqual(recipients[index], user.userId);
    }
  },
);

test(
  "Secret Santa scheduled draw reports a skipped roster to the host and can be recovered",
  options,
  async () => {
    const { host, guest, join, state, save, draw } = await setupRoom();
    await save(host, Date.now() + 500);
    const skipped = await eventuallyState(
      () => state(host),
      ({ drawScheduleError }) => drawScheduleError,
    );
    assert.equal(skipped.status, "lobby");
    assert.match(skipped.drawScheduleError, /at least 2/);
    assert.equal(skipped.drawSchedule, undefined);

    await join(guest);
    assert.equal((await state(guest)).drawScheduleError, undefined);
    await save(host, Date.now() + 1_000);
    assert.equal((await state(host)).drawScheduleError, undefined);
    assert.equal((await draw(host, "initial")).success, true);
    const drawn = await state(host);
    assert.equal(drawn.drawSchedule, undefined);
    await sleep(1_100);
    assert.equal(
      (await state(host)).reveal.assignmentId,
      drawn.reveal.assignmentId,
    );
  },
);

test(
  "Secret Santa schedule cutoff follows the host time zone",
  options,
  async (t) => {
    const { host, save, cancel } = await setupRoom();
    const year = new Date().getUTCFullYear();
    const now = Date.now();
    let christmasEve = Date.UTC(year, 11, 24, 23);
    if (now >= Date.UTC(year, 11, 25, 8))
      christmasEve = Date.UTC(year + 1, 11, 24, 23);
    if (
      now >= christmasEve - 4.5 * 60 * 60 * 1000 &&
      now < Date.UTC(year, 11, 25, 8)
    ) {
      t.skip(
        "The tested time zones currently disagree on which Christmas is upcoming",
      );
      return;
    }

    await assert.rejects(save(host, now - 10), /future/);
    await assert.rejects(
      save(host, christmasEve, "Fake/Zone"),
      /valid time zone/,
    );
    await assert.rejects(
      save(host, christmasEve, "Asia/Kolkata"),
      /before Christmas/,
    );
    await save(host, christmasEve, "America/Los_Angeles");
    await cancel(host);
  },
);
