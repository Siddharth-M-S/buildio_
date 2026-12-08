import assert from "node:assert/strict";
import test from "node:test";

import { getUserFromToken } from "../../../packages/games-convex-backend/convex/utils.ts";

// Exercise the shared authorization boundary used by rooms, wishlists and chat.
test("guest tokens and Google sessions resolve only their own profiles", async () => {
  const guest = { _id: "guest", username: "Guest", user_token: "guest-token" };
  const google = {
    _id: "google",
    username: "Google user",
    user_token: "unused-google-token",
    authProvider: "google",
  };
  const users = [guest, google];
  const context = (
    sessionUserId = null,
    identity = sessionUserId !== null,
  ) => ({
    auth: {
      getUserIdentity: async () => (identity ? { subject: "session" } : null),
    },
    runQuery: async (_function, { sessionId }) => {
      assert.equal(sessionId, "session");
      return sessionUserId ? { userId: sessionUserId } : null;
    },
    db: {
      get: async (id) => users.find((user) => user._id === id) ?? null,
      query: () => ({
        withIndex: (index, select) => {
          assert.equal(index, "by_user_token");
          let token;
          select({
            eq: (field, value) => {
              assert.equal(field, "user_token");
              token = value;
            },
          });
          return {
            unique: async () =>
              users.find((user) => user.user_token === token) ?? null,
          };
        },
      }),
    },
  });
  const resolve = (ctx, token, table = "santa_guests") =>
    getUserFromToken(ctx, table, token);

  assert.equal((await resolve(context(), guest.user_token)).id, guest._id);
  assert.equal((await resolve(context(), "invalid")).success, false);
  assert.equal((await resolve(context(), google.user_token)).success, false);
  assert.equal(
    (await resolve(context("google"), "convex-auth")).id,
    google._id,
  );
  // A caller cannot impersonate a guest by supplying their token while signed in.
  assert.equal(
    (await resolve(context("google"), guest.user_token)).id,
    google._id,
  );
  // Revoked sessions cannot keep using the Google profile's legacy token.
  assert.equal(
    (await resolve(context(null, true), google.user_token)).success,
    false,
  );
  assert.equal(
    (await resolve(context("deleted"), guest.user_token)).success,
    false,
  );
  // The shared backend continues to use guest tokens for the other games.
  assert.equal(
    (await resolve(context("google"), guest.user_token, "poker_guests")).id,
    guest._id,
  );
});
