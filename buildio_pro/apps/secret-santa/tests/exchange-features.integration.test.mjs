import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { test } from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;
const bridgeSecret = process.env.SANTA_GOOGLE_BRIDGE_SECRET;

function localClient() {
  const target = new URL(url);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
  return new ConvexHttpClient(target.origin);
}

async function createRoom(client, names) {
  const users = await Promise.all(
    names.map((name) => client.mutation(api.user.createUser, { name })),
  );
  const { roomCode } = await client.mutation(api.rooms.createRoom, {
    userToken: users[0].token,
    roomName: "Exchange features test",
  });
  const args = (user) => ({ roomCode, userToken: user.token });
  await client.mutation(api.secretSanta.initializeGame, args(users[0]));
  for (const user of users.slice(1)) {
    assert.equal(
      (await client.mutation(api.rooms.joinRoom, args(user))).success,
      true,
    );
  }
  return { users, args };
}

test(
  "private conversations follow the assignment and expire with the draw",
  { skip: !url },
  async () => {
    const client = localClient();
    const {
      users: [host, guest],
      args,
    } = await createRoom(client, ["Host", "Guest"]);
    await client.mutation(api.secretSanta.runDraw, args(host));
    const state = await client.query(api.secretSanta.getGameState, args(host));
    const drawnAt = state.drawn_at;
    const sender = { ...args(host), role: "santa", drawnAt };
    const receiver = { ...args(guest), role: "recipient", drawnAt };

    await client.mutation(api.santaChat.send, {
      ...sender,
      text: "What color do you prefer?",
    });
    await client.mutation(api.santaChat.send, {
      ...receiver,
      text: "Green, please!",
    });
    const messages = await client.query(api.santaChat.list, receiver);
    assert.equal(messages.length, 2);
    assert.equal(messages[0].text, "What color do you prefer?");
    assert.equal(messages[0].mine, false);
    assert.equal(messages[1].mine, true);
    assert.deepEqual(Object.keys(messages[0]).sort(), [
      "createdAt",
      "id",
      "mine",
      "text",
    ]);
    assert.deepEqual(
      await client.query(api.santaChat.list, { ...receiver, role: "santa" }),
      [],
    );

    const outsider = await client.mutation(api.user.createUser, {
      name: "Outsider",
    });
    assert.deepEqual(
      await client.query(api.santaChat.list, {
        ...receiver,
        userToken: outsider.token,
      }),
      [],
    );
    await assert.rejects(
      client.mutation(api.santaChat.send, {
        ...receiver,
        userToken: outsider.token,
        text: "Unauthorized",
      }),
      /member/,
    );
    await client.mutation(api.secretSanta.resetDraw, args(host));
    await client.mutation(api.secretSanta.runDraw, args(host));
    const nextDraw = await client.query(
      api.secretSanta.getGameState,
      args(host),
    );
    assert.notEqual(nextDraw.drawn_at, drawnAt);
    assert.deepEqual(await client.query(api.santaChat.list, receiver), []);
    assert.deepEqual(
      await client.query(api.santaChat.list, {
        ...receiver,
        drawnAt: nextDraw.drawn_at,
      }),
      [],
    );
    await assert.rejects(
      client.mutation(api.santaChat.send, { ...sender, text: "Old draft" }),
      /no longer available/,
    );
  },
);

test(
  "host tracks date and progress without exposing assignments",
  { skip: !url },
  async () => {
    const client = localClient();
    const {
      users: [host, guest],
      args,
    } = await createRoom(client, ["Host", "Guest"]);
    const date = "2030-12-20";
    const today = "2030-12-15";
    const read = (user) =>
      client.query(api.santaExchange.get, { ...args(user), today });
    await assert.rejects(
      client.mutation(api.santaExchange.setDate, { ...args(guest), date }),
      /Only the host/,
    );
    await assert.rejects(
      client.mutation(api.santaExchange.setDate, {
        ...args(host),
        date: "2030-02-31",
      }),
      /valid exchange date/,
    );
    await client.mutation(api.santaExchange.setDate, { ...args(host), date });
    await client.mutation(api.secretSanta.runDraw, args(host));
    const state = await client.query(api.secretSanta.getGameState, args(guest));
    assert.equal((await read(guest)).progress, undefined);
    assert.match(
      (await read(guest)).reminder,
      /wishlist item and view your match/,
    );
    await client.mutation(api.santaExchange.markViewed, {
      ...args(host),
      assignmentId: state.reveal.assignmentId,
    });
    assert.equal(
      (await read(host)).progress.find(({ name }) => name === "Guest").viewed,
      false,
    );
    await client.mutation(api.santaExchange.markViewed, {
      ...args(guest),
      assignmentId: state.reveal.assignmentId,
    });
    await client.mutation(api.secretSanta.addWishItem, {
      ...args(guest),
      itemText: "Book",
    });
    assert.equal((await read(guest)).reminder, undefined);
    assert.deepEqual(
      (await read(host)).progress.find(({ name }) => name === "Guest"),
      {
        id: guest.userId,
        name: "Guest",
        viewed: true,
        wishlist: true,
      },
    );
    await client.mutation(api.secretSanta.resetDraw, args(host));
    assert.equal(
      (await read(host)).progress.some(({ viewed }) => viewed),
      false,
    );
    assert.equal((await read(guest)).date, date);
    await client.mutation(api.santaExchange.setDate, args(host));
    assert.equal((await read(guest)).date, undefined);
  },
);

test(
  "Google linking requires the server bridge and preserves the guest host",
  {
    skip: !url || !bridgeSecret,
  },
  async () => {
    const client = localClient();
    const {
      users: [host, guest],
      args,
    } = await createRoom(client, ["Host", "Guest"]);
    const identity = {
      bridgeSecret,
      subject: randomUUID(),
      name: "Google name",
    };
    const complete = (input) =>
      client.mutation(api.santaGoogle.complete, input);
    const isLinked = (userToken) =>
      client.query(api.santaGoogle.isLinked, { userToken });

    assert.equal(await isLinked("invalid"), false);
    assert.equal(await isLinked(host.token), false);

    await assert.rejects(
      complete({ ...identity, bridgeSecret: "wrong" }),
      /Sign-in unavailable/,
    );
    await assert.rejects(
      complete({ ...identity, guestToken: "expired" }),
      /session has expired/,
    );
    assert.equal(
      await complete({ ...identity, guestToken: host.token }),
      host.token,
    );
    assert.equal(await complete(identity), host.token);
    assert.equal(await isLinked(host.token), true);
    assert.equal(await isLinked(guest.token), false);
    await assert.rejects(
      complete({ ...identity, guestToken: guest.token }),
      /another profile/,
    );
    await assert.rejects(
      complete({
        ...identity,
        subject: randomUUID(),
        guestToken: host.token,
      }),
      /another Google account/,
    );
    const recovered = await client.query(api.secretSanta.getGameState, {
      ...args(host),
      userToken: await complete(identity),
    });
    assert.equal(recovered.room.hostId, host.userId);
    const firstSignIn = { ...identity, subject: randomUUID() };
    const newToken = await complete(firstSignIn);
    assert.notEqual(newToken, host.token);
    assert.equal(await complete(firstSignIn), newToken);
    assert.equal(await isLinked(newToken), true);
  },
);
