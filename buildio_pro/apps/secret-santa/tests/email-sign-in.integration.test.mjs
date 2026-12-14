import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import process from "node:process";
import { test } from "node:test";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;
const bridgeSecret = process.env.SANTA_EMAIL_BRIDGE_SECRET;

test(
  "email codes are throttled, bound to the guest, and single use",
  {
    skip: !url || !bridgeSecret,
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const guest = await client.mutation(api.user.createUser, {
      name: "Email guest",
    });
    const request = (args) => client.mutation(api.santaEmail.requestCode, args);
    const verify = (args) => client.mutation(api.santaEmail.verifyCode, args);
    const isLinked = (userToken) =>
      client.query(api.santaEmail.isLinked, { userToken });
    assert.equal(await isLinked("invalid"), false);
    assert.equal(await isLinked(guest.token), false);
    const challenge = () => ({
      bridgeSecret,
      challengeId: randomUUID(),
      email: `${randomUUID()}@example.test`,
      digest: randomUUID(),
      guestToken: guest.token,
    });
    const first = challenge();

    await assert.rejects(
      request({ ...first, bridgeSecret: "bad" }),
      /unavailable/,
    );
    assert.equal(await request(first), true);
    assert.equal(await request({ ...first, challengeId: randomUUID() }), false);
    assert.equal(await verify({ ...first, guestToken: undefined }), null);
    assert.equal(await verify({ ...first, digest: "bad" }), null);
    assert.equal(await verify(first), guest.token);
    assert.equal(await isLinked(guest.token), true);
    assert.equal(await verify(first), null);

    const existingProfile = challenge();
    assert.equal(await request(existingProfile), true);
    await assert.rejects(verify(existingProfile), /PROFILE_ALREADY_LINKED/);

    const exhausted = challenge();
    assert.equal(await request(exhausted), true);
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal(await verify({ ...exhausted, digest: "bad" }), null);
    }
    assert.equal(await verify(exhausted), null);
  },
);
