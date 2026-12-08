import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { v } from "convex/values";

import { internalMutation } from "./_generated/server";

export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal("google"), profile: vGoogleProfile }),
  },
  returns: v.id("santa_guests"),
  handler: async (ctx, { method }) => {
    const now = Date.now();
    return await ctx.db.insert("santa_guests", {
      username: method.profile.name?.trim().slice(0, 100) || "Santa",
      // Retained for the existing schema; Google profiles never accept this token.
      user_token: crypto.randomUUID(),
      authProvider: "google",
      created_at: now,
      last_active: now,
    });
  },
});
