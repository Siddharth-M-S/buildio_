import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { getUserFromToken } from "./utils";

// Convex provides process.env in its default runtime without the Node types.
declare const process: { env: { SANTA_GOOGLE_BRIDGE_SECRET?: string } };

function validBridgeSecret(value: string) {
  const secret = process.env.SANTA_GOOGLE_BRIDGE_SECRET;
  if (!secret || secret.length < 32 || secret.length !== value.length)
    return false;

  let difference = 0;
  for (let i = 0; i < secret.length; i++) {
    difference |= secret.charCodeAt(i) ^ value.charCodeAt(i);
  }
  return difference === 0;
}

export const isLinked = query({
  args: { userToken: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { userToken }) => {
    const user = await getUserFromToken(ctx, userToken);
    if (!user.success) return false;

    return Boolean(
      await ctx.db
        .query("santa_google_accounts")
        .withIndex("by_user", (q) => q.eq("userId", user.id))
        .unique(),
    );
  },
});

export const complete = mutation({
  args: {
    bridgeSecret: v.string(),
    subject: v.string(),
    name: v.string(),
    guestToken: v.optional(v.string()),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    if (!validBridgeSecret(args.bridgeSecret))
      throw new ConvexError("Sign-in unavailable.");
    if (!args.subject || args.subject.length > 255)
      throw new ConvexError("Invalid Google account.");

    const account = await ctx.db
      .query("santa_google_accounts")
      .withIndex("by_subject", (q) => q.eq("subject", args.subject))
      .unique();

    if (args.guestToken) {
      const guest = await getUserFromToken(ctx, args.guestToken);
      if (!guest.success)
        throw new ConvexError("Your guest session has expired.");
      if (account && account.userId !== guest.id) {
        throw new ConvexError(
          "This Google account is already linked to another profile.",
        );
      }
      const existing = await ctx.db
        .query("santa_google_accounts")
        .withIndex("by_user", (q) => q.eq("userId", guest.id))
        .unique();
      if (existing && existing.subject !== args.subject) {
        throw new ConvexError(
          "This guest profile is already linked to another Google account.",
        );
      }
      if (!account) {
        await ctx.db.insert("santa_google_accounts", {
          subject: args.subject,
          userId: guest.id,
        });
      }
      return args.guestToken;
    }

    if (account) {
      const user = await ctx.db.get(account.userId);
      if (user) return user.user_token;
      await ctx.db.delete(account._id);
    }

    const now = Date.now();
    const token = globalThis.crypto.randomUUID();
    const userId = await ctx.db.insert("users", {
      username: args.name.trim().slice(0, 100) || "Guest",
      user_token: token,
      created_at: now,
      last_active: now,
    });
    await ctx.db.insert("santa_google_accounts", {
      subject: args.subject,
      userId,
    });
    return token;
  },
});
