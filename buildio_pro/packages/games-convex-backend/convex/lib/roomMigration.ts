import type { WithoutSystemFields } from "convex/server";

import type { Doc, Id, TableNames } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { roomTables, type RoomApp } from "./roomApp";

export const ROOM_MIGRATION_BATCH = 40;
export type Migration = Doc<"room_migrations">;
export type Progress = Partial<
  Pick<Migration, "phase" | "cursor" | "story" | "done">
>;

export function moveToNextPage(
  migration: Migration,
  page: { isDone: boolean; continueCursor: string },
): Progress {
  return page.isDone
    ? { phase: migration.phase + 1, cursor: null }
    : { cursor: page.continueCursor };
}

export function sourceFields<T extends { _id: string; _creationTime: number }>({
  _id,
  _creationTime,
  ...fields
}: T) {
  return fields;
}

export function requireTableId<Table extends TableNames>(
  ctx: QueryCtx,
  table: Table,
  id: string,
): Id<Table> {
  const normalized = ctx.db.normalizeId(table, id);
  if (!normalized) throw new Error(`Expected an ID from ${table}`);
  return normalized;
}

export async function copyGuest<App extends RoomApp>(
  ctx: MutationCtx,
  app: App,
  legacyId: Id<"users">,
): Promise<Id<(typeof roomTables)[App]["guests"]>> {
  const table = roomTables[app].guests;
  const guest = await ctx.db.get(legacyId);
  if (!guest) throw new Error(`Legacy guest ${legacyId} is missing`);

  const existing = await ctx.db
    .query(table)
    .withIndex("by_user_token", (q) => q.eq("user_token", guest.user_token))
    .unique();
  const id = existing?._id ?? (await ctx.db.insert(table, sourceFields(guest)));
  return requireTableId(ctx, table, id);
}

export async function createDestinationRoom(
  ctx: MutationCtx,
  source: Doc<"rooms">,
  app: RoomApp,
) {
  const table = roomTables[app].rooms;
  const roomCode = source.room_code;
  const existing = await ctx.db
    .query(table)
    .withIndex("by_room_code", (q) => q.eq("room_code", roomCode))
    .unique();
  if (existing) {
    throw new Error(`Room code ${roomCode} already exists in ${app}`);
  }

  const fields = {
    room_code: roomCode,
    room_name: source.room_name,
    created_at: source.created_at,
  };
  switch (app) {
    case "poker":
      return ctx.db.insert("poker_rooms", {
        ...fields,
        ownerId: await copyGuest(ctx, app, source.ownerId),
        startCooldownUntil: source.startCooldownUntil,
      });
    case "scribble":
      return ctx.db.insert("scribble_rooms", {
        ...fields,
        ownerId: await copyGuest(ctx, app, source.ownerId),
        scribbleHostId: source.scribbleHostId
          ? await copyGuest(ctx, app, source.scribbleHostId)
          : undefined,
      });
    case "santa":
      return ctx.db.insert("santa_rooms", {
        ...fields,
        ownerId: await copyGuest(ctx, app, source.ownerId),
        santaHostId: source.santaHostId
          ? await copyGuest(ctx, app, source.santaHostId)
          : undefined,
        santaRevealVersion: source.santaRevealVersion,
      });
  }
}

export async function copyMemberships(
  ctx: MutationCtx,
  migration: Migration,
): Promise<Progress> {
  const { app, roomId } = migration;
  const tables = roomTables[app];
  const page = await ctx.db
    .query("teams")
    .withIndex("by_room", (q) => q.eq("roomId", migration.legacyRoomId))
    .paginate({ cursor: migration.cursor, numItems: ROOM_MIGRATION_BATCH });

  for (const member of page.page) {
    const userId = await copyGuest(ctx, app, member.userId);
    // The progress row's app and room were paired by createDestinationRoom.
    await ctx.db.insert(tables.members, {
      roomId,
      userId,
      created_at: member.created_at,
      ...(app === "scribble" ? { scribbleSeenAt: member.scribbleSeenAt } : {}),
    } as WithoutSystemFields<Doc<typeof tables.members>>);
  }
  return moveToNextPage(migration, page);
}
