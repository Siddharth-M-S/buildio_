import presence from "@convex-dev/presence/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: { GAMES_ROOM_MIGRATION_IN_PROGRESS: v.optional(v.string()) },
});
app.use(presence);
export default app;
