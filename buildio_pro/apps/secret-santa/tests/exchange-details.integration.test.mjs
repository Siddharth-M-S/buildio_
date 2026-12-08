import assert from "node:assert/strict";
import process from "node:process";
import { test } from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "exchange date is shared, validated, clearable, and host-only",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
    timeout: 15_000,
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const [host, guest, outsider] = await Promise.all(
      ["Host", "Guest", "Outsider"].map((name) =>
        client.mutation(api.user.createUser, { app: "santa", name }),
      ),
    );
    const { roomCode } = await client.mutation(api.rooms.createRoom, {
      app: "santa",
      userToken: host.token,
      roomName: "Exchange date test",
    });
    const args = (user) => ({ roomCode, userToken: user.token });
    await client.mutation(api.rooms.joinRoom, { ...args(guest), app: "santa" });
    const save = (user, exchangeDate) =>
      client.mutation(api.secretSanta.setExchangeDate, {
        ...args(user),
        exchangeDate,
      });
    const read = async () =>
      (await client.query(api.secretSanta.getGameState, args(guest))).room
        ?.exchangeDate;

    await save(host, "2028-02-29");
    assert.equal(await read(), "2028-02-29");
    for (const date of [
      "2027-02-29",
      "2026-13-01",
      "2026-12-32",
      "12/25/2026",
      "",
    ]) {
      await assert.rejects(save(host, date), /valid exchange date/);
    }
    await assert.rejects(save(guest, "2026-12-25"), /Only the host/);
    await assert.rejects(save(outsider, "2026-12-25"), /not a member/);
    await assert.rejects(save(guest, null), /Only the host/);
    assert.equal(await read(), "2028-02-29");
    await save(host, null);
    assert.equal(await read(), undefined);
  },
);
