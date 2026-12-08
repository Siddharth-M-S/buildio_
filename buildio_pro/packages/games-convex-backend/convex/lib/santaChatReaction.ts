import { v } from "convex/values";

export const SANTA_CHAT_MESSAGE_LIMIT = 500;
export const santaChatReactions = [
  "👍",
  "❤️",
  "👀",
  "🎁",
  "😂",
  "😊",
  "😍",
  "😮",
  "🙌",
  "👏",
  "🙏",
  "🤔",
  "🎉",
  "✨",
  "🎄",
  "🎅",
] as const;

export const santaChatReaction = v.union(
  ...santaChatReactions.map((emoji) => v.literal(emoji)),
);
