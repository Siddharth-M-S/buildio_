import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { test } from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "Secret Santa presence follows room membership and keeps offline guests on the roster",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
    timeout: 10_000,
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const createUser = (app, name) =>
      client.mutation(api.user.createUser, { app, name });
    const [owner, guest, pokerGuest] = await Promise.all([
      createUser("santa", "Santa host"),
      createUser("santa", "Santa guest"),
      createUser("poker", "Poker guest"),
    ]);
    const createRoom = (app, userToken) =>
      client.mutation(api.rooms.createRoom, {
        app,
        userToken,
        roomName: "Presence test",
      });
    const [{ roomCode }, pokerRoom] = await Promise.all([
      createRoom("santa", owner.token),
      createRoom("poker", pokerGuest.token),
    ]);
    assert.ok(roomCode && pokerRoom.roomCode);
    const heartbeat = (app, code, userToken) =>
      client.mutation(api.presence.heartbeat, {
        roomId: `${app}:${code}`,
        userId: userToken,
        sessionId: randomUUID(),
        interval: 10_000,
      });
    const list = (roomToken) => client.query(api.presence.list, { roomToken });
    const hostSession = await heartbeat("santa", roomCode, owner.token);
    await assert.rejects(
      heartbeat("santa", roomCode, guest.token),
      /Join the room/,
    );
    await assert.rejects(
      heartbeat("santa", roomCode, pokerGuest.token),
      /Join the room/,
    );
    const pokerSession = await heartbeat(
      "poker",
      pokerRoom.roomCode,
      pokerGuest.token,
    );
    assert.notEqual(pokerSession.roomToken, hostSession.roomToken);
    assert.deepEqual(
      (await list(pokerSession.roomToken)).map(({ userId }) => userId),
      [pokerGuest.userId],
    );

    const hostArgs = { roomCode, userToken: owner.token };
    await client.mutation(api.secretSanta.initializeGame, hostArgs);
    await client.mutation(api.rooms.joinRoom, {
      app: "santa",
      roomCode,
      userToken: guest.token,
    });
    const guestSession = await heartbeat("santa", roomCode, guest.token);
    assert.equal(guestSession.roomToken, hostSession.roomToken);
    const online = await list(hostSession.roomToken);
    assert.equal(online.length, 2);
    assert.equal(
      online.find(({ userId }) => userId === guest.userId)?.name,
      "Santa guest",
    );
    assert.ok(online.every(({ online }) => online));

    await client.mutation(api.presence.disconnect, {
      sessionToken: guestSession.sessionToken,
    });
    assert.equal(
      (await list(hostSession.roomToken)).find(
        ({ userId }) => userId === guest.userId,
      )?.online,
      false,
    );
    const state = await client.query(api.secretSanta.getGameState, hostArgs);
    assert.ok(
      state.participants.some(({ user_id }) => user_id === guest.userId),
    );
  },
);
