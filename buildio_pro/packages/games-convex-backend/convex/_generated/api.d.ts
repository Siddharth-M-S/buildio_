/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as billArchive from "../billArchive.js";
import type * as billEdits from "../billEdits.js";
import type * as billHelpers from "../billHelpers.js";
import type * as billPayments from "../billPayments.js";
import type * as billRetention from "../billRetention.js";
import type * as billTrash from "../billTrash.js";
import type * as bills from "../bills.js";
import type * as chat from "../chat.js";
import type * as cleanup from "../cleanup.js";
import type * as crons from "../crons.js";
import type * as lib_billMath from "../lib/billMath.js";
import type * as lib_billRetention from "../lib/billRetention.js";
import type * as lib_roomApp from "../lib/roomApp.js";
import type * as lib_roomMigration from "../lib/roomMigration.js";
import type * as lib_roomMigrationPoker from "../lib/roomMigrationPoker.js";
import type * as lib_roomMigrationSanta from "../lib/roomMigrationSanta.js";
import type * as lib_roomMigrationScribble from "../lib/roomMigrationScribble.js";
import type * as lib_santaChatReaction from "../lib/santaChatReaction.js";
import type * as lib_santaDrawSchedule from "../lib/santaDrawSchedule.js";
import type * as lib_scribbleMatch from "../lib/scribbleMatch.js";
import type * as lib_scribbleRoom from "../lib/scribbleRoom.js";
import type * as linkPreview from "../linkPreview.js";
import type * as presence from "../presence.js";
import type * as roomMigration from "../roomMigration.js";
import type * as rooms from "../rooms.js";
import type * as santaChat from "../santaChat.js";
import type * as scribble from "../scribble.js";
import type * as scribbleMatch from "../scribbleMatch.js";
import type * as scribbleRooms from "../scribbleRooms.js";
import type * as secretSanta from "../secretSanta.js";
import type * as stories from "../stories.js";
import type * as storyPoints from "../storyPoints.js";
import type * as user from "../user.js";
import type * as utils from "../utils.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  billArchive: typeof billArchive;
  billEdits: typeof billEdits;
  billHelpers: typeof billHelpers;
  billPayments: typeof billPayments;
  billRetention: typeof billRetention;
  billTrash: typeof billTrash;
  bills: typeof bills;
  chat: typeof chat;
  cleanup: typeof cleanup;
  crons: typeof crons;
  "lib/billMath": typeof lib_billMath;
  "lib/billRetention": typeof lib_billRetention;
  "lib/roomApp": typeof lib_roomApp;
  "lib/roomMigration": typeof lib_roomMigration;
  "lib/roomMigrationPoker": typeof lib_roomMigrationPoker;
  "lib/roomMigrationSanta": typeof lib_roomMigrationSanta;
  "lib/roomMigrationScribble": typeof lib_roomMigrationScribble;
  "lib/santaChatReaction": typeof lib_santaChatReaction;
  "lib/santaDrawSchedule": typeof lib_santaDrawSchedule;
  "lib/scribbleMatch": typeof lib_scribbleMatch;
  "lib/scribbleRoom": typeof lib_scribbleRoom;
  linkPreview: typeof linkPreview;
  presence: typeof presence;
  roomMigration: typeof roomMigration;
  rooms: typeof rooms;
  santaChat: typeof santaChat;
  scribble: typeof scribble;
  scribbleMatch: typeof scribbleMatch;
  scribbleRooms: typeof scribbleRooms;
  secretSanta: typeof secretSanta;
  stories: typeof stories;
  storyPoints: typeof storyPoints;
  user: typeof user;
  utils: typeof utils;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
};
