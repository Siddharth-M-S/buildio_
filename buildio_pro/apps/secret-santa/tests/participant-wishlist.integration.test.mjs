import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import process from "node:process";
import { test } from "node:test";

import { ConvexClient, ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "participants can browse room wishlists and edit their own items",
  {
    skip:
      !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local Convex deployment",
    timeout: 10_000,
  },
  async (t) => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const subscriber = new ConvexClient(target.origin);
    t.after(() => subscriber.close());

    const [host, viewer, recipient, lateJoiner] = await Promise.all(
      ["Host", "Viewer", "Recipient", "Late joiner"].map((name) =>
        client.mutation(api.user.createUser, { app: "santa", name }),
      ),
    );
    const { roomCode } = await client.mutation(api.rooms.createRoom, {
      app: "santa",
      userToken: host.token,
      roomName: "Secret Santa wishlist test",
    });
    const { roomCode: otherRoomCode } = await client.mutation(
      api.rooms.createRoom,
      {
        app: "santa",
        userToken: lateJoiner.token,
        roomName: "Other wishlist room",
      },
    );
    assert.ok(roomCode);
    assert.ok(otherRoomCode);

    const args = (user) => ({ roomCode, userToken: user.token });
    const wishlistArgs = (from, owner) => ({
      ...args(from),
      targetUserId: owner.userId,
    });
    const browse = (from, owner) =>
      client.query(
        api.secretSanta.getParticipantWishlist,
        wishlistArgs(from, owner),
      );
    const join = async (user, code = roomCode) => {
      const result = await client.mutation(api.rooms.joinRoom, {
        app: "santa",
        ...args(user),
        roomCode: code,
      });
      assert.equal(result.success, true);
    };

    await client.mutation(api.secretSanta.initializeGame, args(host));
    await join(viewer);
    await join(recipient);
    await join(recipient, otherRoomCode);
    await client.mutation(api.secretSanta.addWishItem, {
      ...args(lateJoiner),
      roomCode: otherRoomCode,
      itemText: "Other participant's wish in another room",
    });
    await client.mutation(api.secretSanta.addWishItem, {
      ...args(recipient),
      roomCode: otherRoomCode,
      itemText: "Same participant's wish in another room",
    });
    assert.deepEqual(await browse(viewer, recipient), []);
    assert.equal(await browse(viewer, lateJoiner), null);
    await assert.rejects(browse(lateJoiner, recipient), /not a member/);
    await assert.rejects(
      client.query(api.secretSanta.getParticipantWishlist, {
        ...wishlistArgs(viewer, recipient),
        userToken: "invalid-token",
      }),
      /Unauthorized/,
    );

    const events = new EventEmitter();
    const nextWishlist = () => once(events, "wishlist", { signal: t.signal });
    const initial = nextWishlist();
    const unsubscribe = subscriber.onUpdate(
      api.secretSanta.getParticipantWishlist,
      wishlistArgs(viewer, recipient),
      (items) => events.emit("wishlist", items),
      (error) => events.emit("error", error),
    );
    t.after(unsubscribe);
    assert.deepEqual(await initial, [[]]);

    const itemText = "Cozy blanket";
    const itemLink = "https://example.com/blanket";
    const [[items]] = await Promise.all([
      nextWishlist(),
      client.mutation(api.secretSanta.addWishItem, {
        ...args(recipient),
        itemText,
        itemLink,
      }),
    ]);
    const [item] = items;
    assert.deepEqual(items, [
      {
        _id: item._id,
        created_at: item.created_at,
        item_text: itemText,
        item_link: itemLink,
      },
    ]);
    await assert.rejects(
      client.mutation(api.secretSanta.removeWishItem, {
        ...args(viewer),
        itemId: item._id,
      }),
      /only remove your own items/,
    );

    assert.equal(
      (await client.mutation(api.secretSanta.runDraw, args(host))).success,
      true,
    );
    for (const user of [host, viewer]) {
      assert.deepEqual(await browse(user, recipient), items);
      const state = await client.query(
        api.secretSanta.getGameState,
        args(user),
      );
      const matchItems = await client.query(
        api.secretSanta.getWishlistOfRecipient,
        args(user),
      );
      assert.deepEqual(
        matchItems,
        state.my_recipient.user_id === recipient.userId ? items : [],
      );
    }
    await join(lateJoiner);
    assert.deepEqual(await browse(lateJoiner, recipient), items);

    const edit = (user, changes = {}) =>
      client.mutation(api.secretSanta.updateWishItem, {
        ...args(user),
        itemId: item._id,
        itemText: "  Wool blanket  ",
        itemLink: "  https://example.com/wool  ",
        ...changes,
      });
    await assert.rejects(edit(host), /only edit your own items/);
    await assert.rejects(
      edit(recipient, { roomCode: otherRoomCode }),
      /Item not found/,
    );
    await assert.rejects(
      edit(recipient, { itemText: " " }),
      /text is required/,
    );
    await assert.rejects(
      edit(recipient, { itemLink: "ftp://example.com/wool" }),
      /valid http\(s\) URL/,
    );
    assert.deepEqual(await browse(viewer, recipient), items);

    const [[editedItems]] = await Promise.all([
      nextWishlist(),
      edit(recipient),
    ]);
    assert.deepEqual(editedItems, [
      {
        ...item,
        item_text: "Wool blanket",
        item_link: "https://example.com/wool",
      },
    ]);
    const [[withoutLink]] = await Promise.all([
      nextWishlist(),
      edit(recipient, { itemLink: undefined }),
    ]);
    assert.deepEqual(withoutLink, [
      {
        _id: item._id,
        created_at: item.created_at,
        item_text: "Wool blanket",
      },
    ]);
    assert.deepEqual(
      await client.query(api.secretSanta.getMyWishlist, args(recipient)),
      withoutLink,
    );

    const [[removedWishlist], kickResult] = await Promise.all([
      nextWishlist(),
      client.mutation(
        api.secretSanta.kickParticipant,
        wishlistArgs(host, recipient),
      ),
    ]);
    assert.equal(kickResult.kicked, true);
    assert.equal(removedWishlist, null);
    await assert.rejects(browse(recipient, host), /not a member/);
    await assert.rejects(edit(recipient), /not a member/);
  },
);
