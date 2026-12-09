import assert from "node:assert/strict";
import process from "node:process";
import { test } from "node:test";

import { ConvexClient, ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;
const listMessages = api.santaChat.listMessages;

function watchThread(client, args) {
  let latest;
  let waiters = [];
  const stop = client.onUpdate(listMessages, args, (page) => {
    latest = page.page;
    waiters = waiters.filter(({ matches, resolve }) => {
      if (!matches(page.page)) return true;
      resolve(page.page);
      return false;
    });
  });
  return {
    stop,
    waitFor(matches) {
      const page = latest && matches(latest) ? latest : undefined;
      if (page) return Promise.resolve(page);
      return new Promise((resolve) => waiters.push({ matches, resolve }));
    },
  };
}

test(
  "Santa chat follows the current draw and keeps text and reactions private",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
    timeout: 15_000,
  },
  async (context) => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const live = new ConvexClient(target.origin, { logger: false });
    context.after(() => live.close());
    const [host, guest, third, late] = await Promise.all(
      ["Host", "Guest", "Third", "Late guest"].map((name) =>
        client.mutation(api.user.createUser, { app: "santa", name }),
      ),
    );
    const createRoom = () =>
      client.mutation(api.rooms.createRoom, {
        app: "santa",
        userToken: host.token,
        roomName: "Private Santa chat integration test",
      });
    const { roomCode } = await createRoom();
    assert.ok(roomCode);

    const args = (user) => ({ roomCode, userToken: user.token });
    const state = (user) =>
      client.query(api.secretSanta.getGameState, args(user));
    const join = (user) =>
      client.mutation(api.rooms.joinRoom, { ...args(user), app: "santa" });
    const draw = (user) => client.mutation(api.secretSanta.runDraw, args(user));
    const send = (credentials, message, view) =>
      client.mutation(api.santaChat.sendMessage, {
        ...credentials,
        message,
        view,
      });
    const react = (credentials, messageId, reaction) =>
      client.mutation(api.santaChat.setReaction, {
        ...credentials,
        messageId,
        reaction,
      });
    const listArgs = (credentials, view, numItems = 20) => ({
      ...credentials,
      view,
      paginationOpts: { cursor: null, numItems },
    });
    const list = (credentials, view) =>
      client.query(listMessages, listArgs(credentials, view));
    const unread = async (credentials, view) =>
      (await client.query(api.santaChat.getUnread, credentials))[view];
    const markRead = (credentials, view, through) => {
      const args = { ...credentials, view, through };
      return client.mutation(api.santaChat.markRead, args);
    };
    const transfer = (from, to) =>
      client.mutation(api.secretSanta.transferHost, {
        ...args(from),
        targetUserId: to.userId,
      });

    await client.mutation(api.secretSanta.initializeGame, args(host));
    assert.equal((await join(guest)).success, true);
    assert.equal((await join(third)).success, true);
    assert.equal((await draw(host)).success, true);

    const players = [host, guest, third];
    const snapshots = new Map(
      await Promise.all(players.map(async (user) => [user, await state(user)])),
    );
    const credentials = (user) => ({
      ...args(user),
      assignmentId: snapshots.get(user).reveal.assignmentId,
    });
    const santa = [guest, third].find(
      (user) => snapshots.get(user).my_recipient.user_id !== host.userId,
    );
    const recipient = [guest, third].find(
      (user) => user.userId === snapshots.get(santa).my_recipient.user_id,
    );
    const recipientChat = credentials(recipient);
    const santaChat = credentials(santa);
    const forged = {
      ...credentials(host),
      assignmentId: santaChat.assignmentId,
    };
    const outsider = { ...santaChat, userToken: late.token };

    for (const user of players) {
      await client.mutation(api.secretSanta.setRevealConsent, {
        ...credentials(user),
        version: snapshots.get(user).reveal.version,
        approved: true,
      });
    }
    assert.equal((await state(host)).reveal.pairings.length, 3);
    await assert.rejects(list(outsider, "myMatch"), /not a member/);
    await assert.rejects(unread(outsider, "myMatch"), /not a member/);
    await assert.rejects(markRead(outsider, "myMatch", 1), /not a member/);
    await assert.rejects(send(outsider, "Outsider"), /not a member/);
    await assert.rejects(send(forged, "Forged by the host"), /unavailable/);
    await assert.rejects(
      send(
        { ...santaChat, assignmentId: recipientChat.assignmentId },
        "Wrong thread",
      ),
      /unavailable/,
    );
    await assert.rejects(send(recipientChat, "  "), /1 to 500 characters/);
    await assert.rejects(
      send(recipientChat, "a".repeat(501)),
      /1 to 500 characters/,
    );

    const inbox = watchThread(live, listArgs(santaChat, "myMatch"));
    const outbox = watchThread(live, listArgs(recipientChat, "mySanta"));
    await Promise.all(
      [inbox, outbox].map((thread) => thread.waitFor((page) => !page.length)),
    );
    await send(recipientChat, "  A small hint  ");
    const [message] = await inbox.waitFor(
      (page) => page[0]?.text === "A small hint",
    );
    assert.deepEqual(await outbox.waitFor((page) => page.length === 1), [
      { ...message, outgoing: true },
    ]);
    assert.deepEqual(Object.keys(message).sort(), [
      "createdAt",
      "id",
      "outgoing",
      "text",
    ]);
    assert.equal(message.outgoing, false);
    const unreadOne = { count: 1, latest: 1 };
    assert.equal((await unread(recipientChat, "mySanta")).count, 0);
    assert.equal((await unread(forged, "myMatch")).count, 0);
    await markRead(forged, "myMatch", 1);
    assert.deepEqual(await unread(santaChat, "myMatch"), unreadOne);
    assert.deepEqual((await list(forged, "myMatch")).page, []);
    assert.deepEqual((await list(credentials(host), "mySanta")).page, []);
    assert.deepEqual((await list(credentials(host), "myMatch")).page, []);

    await assert.rejects(react(recipientChat, message.id, "👍"), /unavailable/);
    await assert.rejects(
      react(santaChat, message.id, "plain text"),
      /ArgumentValidationError/,
    );
    await react(santaChat, message.id, "👍");
    await outbox.waitFor(([row]) => row?.reaction === "👍");
    await react(santaChat, message.id, "👍");
    assert.deepEqual(await unread(recipientChat, "mySanta"), unreadOne);
    await react(santaChat, message.id, "🎄");
    await outbox.waitFor(([row]) => row?.reaction === "🎄");
    await react(santaChat, message.id, null);
    await outbox.waitFor(
      ([row]) => row?.id === message.id && row.reaction === undefined,
    );
    assert.equal((await unread(recipientChat, "mySanta")).count, 2);
    await markRead(recipientChat, "mySanta", 2);
    assert.equal((await unread(recipientChat, "mySanta")).count, 0);
    assert.equal(
      (await list(recipientChat, "mySanta")).page[0].reaction,
      undefined,
    );
    inbox.stop();
    outbox.stop();

    await send(recipientChat, "Second hint");
    await assert.rejects(
      markRead(santaChat, "myMatch", 0.5),
      /Invalid Santa chat read position/,
    );
    await markRead(santaChat, "myMatch", 1);
    await markRead(santaChat, "myMatch", 0);
    assert.equal((await unread(santaChat, "myMatch")).count, 1);
    await markRead(santaChat, "myMatch", 100);
    const newest = await client.query(
      listMessages,
      listArgs(recipientChat, "mySanta", 1),
    );
    assert.equal(newest.page[0].text, "Second hint");
    assert.equal(newest.isDone, false);
    const older = await client.query(listMessages, {
      ...listArgs(recipientChat, "mySanta", 1),
      paginationOpts: { numItems: 1, cursor: newest.continueCursor },
    });
    assert.deepEqual(older.page, [{ ...message, outgoing: true }]);
    for (const text of ["Third", "Fourth", "Fifth"])
      await send(recipientChat, text);
    await assert.rejects(send(recipientChat, "Too fast"), /moment/);
    assert.equal((await unread(santaChat, "myMatch")).count, 3);

    const otherRoom = await createRoom();
    const crossRoom = { ...credentials(host), roomCode: otherRoom.roomCode };
    await assert.rejects(send(crossRoom, "Cross-room"), /unavailable/);
    assert.deepEqual((await list(crossRoom, "mySanta")).page, []);
    await transfer(host, guest);
    assert.equal((await list(recipientChat, "mySanta")).page.length, 5);
    assert.equal((await list(santaChat, "myMatch")).page.length, 5);

    assert.equal((await join(late)).success, true);
    assert.equal((await state(late)).reveal.assignmentId, undefined);
    assert.deepEqual((await list(outsider, "mySanta")).page, []);
    assert.equal((await draw(guest)).success, true);
    await assert.rejects(send(recipientChat, "Old draft"), /unavailable/);
    await assert.rejects(react(santaChat, message.id, "👀"), /unavailable/);
    assert.deepEqual((await list(recipientChat, "mySanta")).page, []);
    const fresh = async (user) => ({
      ...args(user),
      assignmentId: (await state(user)).reveal.assignmentId,
    });
    const newSanta = await fresh(santa);
    assert.deepEqual((await list(newSanta, "myMatch")).page, []);
    assert.equal((await unread(newSanta, "myMatch")).count, 0);
    await assert.rejects(react(newSanta, message.id, "👀"), /unavailable/);

    const lateChat = await fresh(late);
    await send(lateChat, "New draw");
    assert.equal((await list(lateChat, "mySanta")).page[0].text, "New draw");
    const freshSnapshots = new Map(
      await Promise.all(players.map(async (user) => [user, await state(user)])),
    );
    const lateSanta = players.find(
      (user) => freshSnapshots.get(user).my_recipient.user_id === late.userId,
    );
    assert.ok(lateSanta);
    const lateSantaChat = await fresh(lateSanta);
    await send(lateSantaChat, "A reply from your Santa", "myMatch");
    const [reply] = (await list(lateChat, "mySanta")).page;
    assert.equal(reply.text, "A reply from your Santa");
    assert.equal(reply.outgoing, false);
    assert.deepEqual((await list(lateSantaChat, "myMatch")).page[0], {
      ...reply,
      outgoing: true,
    });
    assert.deepEqual(await unread(lateChat, "mySanta"), unreadOne);
    assert.deepEqual((await list(lateChat, "myMatch")).page, []);
    await assert.rejects(send(outsider, "Old reply", "myMatch"), /unavailable/);
    await client.mutation(api.secretSanta.resetDraw, args(guest));
    assert.deepEqual((await list(lateChat, "mySanta")).page, []);
    await assert.rejects(send(lateChat, "After reset"), /unavailable/);
    assert.equal((await draw(guest)).success, true);
    const beforeRemoval = await fresh(late);
    await send(beforeRemoval, "Before removal");
    await client.mutation(api.secretSanta.kickParticipant, {
      ...args(guest),
      targetUserId: late.userId,
    });
    await assert.rejects(list(beforeRemoval, "mySanta"), /not a member/);
    await assert.rejects(send(beforeRemoval, "After removal"), /not a member/);
  },
);
