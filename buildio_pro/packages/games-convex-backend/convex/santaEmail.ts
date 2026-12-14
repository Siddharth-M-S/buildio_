import { ConvexError, v } from "convex/values";

import { internal } from "./_generated/api";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { getUserFromToken } from "./utils";

declare const process: { env: { SANTA_EMAIL_BRIDGE_SECRET?: string } };

const minute = 60_000;
const hour = 60 * minute;
const lifetime = 10 * minute;
const fields = {
  bridgeSecret: v.string(),
  challengeId: v.string(),
  email: v.string(),
  digest: v.string(),
  guestToken: v.optional(v.string()),
};

function equalSecret(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) {
    difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return difference === 0;
}

function requireBridge(value: string) {
  const secret = process.env.SANTA_EMAIL_BRIDGE_SECRET;
  if (!secret || secret.length < 32 || !equalSecret(secret, value)) {
    throw new ConvexError("Email sign-in unavailable.");
  }
}

async function resolveGuest(ctx: MutationCtx, guestToken?: string) {
  if (!guestToken) return undefined;
  const guest = await getUserFromToken(ctx, guestToken);
  if (!guest.success) throw new ConvexError("Your guest session has expired.");
  return guest.id;
}

export const isLinked = query({
  args: { userToken: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { userToken }) => {
    const user = await getUserFromToken(ctx, userToken);
    if (!user.success) return false;

    return Boolean(
      await ctx.db
        .query("santa_email_accounts")
        .withIndex("by_user", (q) => q.eq("userId", user.id))
        .unique(),
    );
  },
});

export const requestCode = mutation({
  args: fields,
  returns: v.boolean(),
  handler: async (ctx, args) => {
    requireBridge(args.bridgeSecret);
    const now = Date.now();
    const userId = await resolveGuest(ctx, args.guestToken);
    const recent = await ctx.db
      .query("santa_email_codes")
      .withIndex("by_email", (q) =>
        q.eq("email", args.email).gte("createdAt", now - hour),
      )
      .order("desc")
      .take(3);
    if (
      recent.length >= 3 ||
      (recent[0] && now - recent[0].createdAt < minute)
    ) {
      return false;
    }

    const deliveryBudget = await ctx.db
      .query("santa_email_codes")
      .withIndex("by_created_at", (q) => q.gte("createdAt", now - hour))
      .take(100);
    if (deliveryBudget.length >= 100) return false;

    await ctx.db.insert("santa_email_codes", {
      challengeId: args.challengeId,
      email: args.email,
      digest: args.digest,
      userId,
      createdAt: now,
      attempts: 0,
      used: false,
    });
    return true;
  },
});

export const verifyCode = mutation({
  args: fields,
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    requireBridge(args.bridgeSecret);
    const code = await ctx.db
      .query("santa_email_codes")
      .withIndex("by_challenge", (q) => q.eq("challengeId", args.challengeId))
      .unique();
    if (
      !code ||
      code.email !== args.email ||
      code.used ||
      code.attempts >= 5 ||
      Date.now() - code.createdAt >= lifetime
    )
      return null;

    const userId = await resolveGuest(ctx, args.guestToken);
    if (code.userId !== userId) return null;
    if (!equalSecret(args.digest, code.digest)) {
      await ctx.db.patch(code._id, { attempts: code.attempts + 1 });
      return null;
    }
    await ctx.db.patch(code._id, { used: true, digest: "" });
    const account = await ctx.db
      .query("santa_email_accounts")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();
    if (userId) {
      if (account && account.userId !== userId)
        throw new ConvexError("EMAIL_ALREADY_LINKED");
      const existing = await ctx.db
        .query("santa_email_accounts")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
      if (existing && existing.email !== args.email)
        throw new ConvexError("PROFILE_ALREADY_LINKED");
      if (!account)
        await ctx.db.insert("santa_email_accounts", {
          email: args.email,
          userId,
        });
      return args.guestToken ?? null;
    }
    if (account) {
      const user = await ctx.db.get(account.userId);
      if (user) return user.user_token;
      await ctx.db.delete(account._id);
    }

    const now = Date.now();
    const token = globalThis.crypto.randomUUID();
    const newUserId = await ctx.db.insert("users", {
      username: "Guest",
      user_token: token,
      created_at: now,
      last_active: now,
    });
    await ctx.db.insert("santa_email_accounts", {
      email: args.email,
      userId: newUserId,
    });
    return token;
  },
});

export const pruneCodes = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const stale = await ctx.db
      .query("santa_email_codes")
      .withIndex("by_created_at", (q) => q.lt("createdAt", Date.now() - hour))
      .take(200);
    for (const row of stale) await ctx.db.delete(row._id);
    if (stale.length === 200)
      await ctx.scheduler.runAfter(0, internal.santaEmail.pruneCodes, {});
    return null;
  },
});
