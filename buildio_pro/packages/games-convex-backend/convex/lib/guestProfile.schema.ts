import { v } from "convex/values";

export const guestEmoji = v.union(
  v.literal("😊"),
  v.literal("😃"),
  v.literal("😎"),
  v.literal("🤓"),
  v.literal("😇"),
  v.literal("🤖"),
  v.literal("👻"),
  v.literal("🐶"),
  v.literal("🐱"),
  v.literal("🐰"),
  v.literal("🥳"),
  v.literal("🤩"),
  v.literal("🥰"),
  v.literal("😈"),
  v.literal("🥸"),
  v.literal("🤠"),
  v.literal("👽"),
  v.literal("💩"),
  v.literal("🐸"),
  v.literal("🦊"),
  v.literal("🐼"),
  v.literal("🐵"),
  v.literal("🦄"),
  v.literal("🐻"),
  v.literal("🐯"),
  v.literal("🦁"),
  v.literal("🐨"),
  v.literal("🐷"),
  v.literal("🐙"),
  v.literal("🦋"),
);

export const guestProfileFields = {
  emoji: v.optional(guestEmoji),
  role: v.optional(
    v.union(
      v.literal("frontend"),
      v.literal("backend"),
      v.literal("mobile"),
      v.literal("qa"),
      v.literal("ba"),
    ),
  ),
};
