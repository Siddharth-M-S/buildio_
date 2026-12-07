import { v } from "convex/values";

export const SANTA_CHAT_MESSAGE_LIMIT = 500;
export const santaChatReactions = ["👍", "❤️", "👀", "🎁"] as const;

export const santaChatReaction = v.union(
  v.literal(santaChatReactions[0]),
  v.literal(santaChatReactions[1]),
  v.literal(santaChatReactions[2]),
  v.literal(santaChatReactions[3]),
);
