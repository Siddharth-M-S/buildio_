import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const DAY_MS = 24 * 60 * 60 * 1000;

export function validateDrawTime(
  scheduledAt: number,
  timeZone: string,
  now: number,
) {
  if (!Number.isSafeInteger(scheduledAt) || scheduledAt <= now) {
    throw new Error("Choose a future date and time");
  }

  let calendar: Intl.DateTimeFormat;
  try {
    if (!/^[a-z][a-z0-9_+/-]{0,99}$/i.test(timeZone)) {
      throw new Error("Invalid time zone");
    }
    calendar = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    throw new Error("Choose a valid time zone");
  }

  const [month, day, year] = calendar.format(now).split("/").map(Number);
  const christmasYear = year! + Number(month === 12 && day! >= 25);
  const utcChristmas = Date.UTC(christmasYear, 11, 25);

  // The start of Dec 25 in this zone falls within a day of UTC midnight.
  let before = utcChristmas - DAY_MS;
  let after = utcChristmas + DAY_MS;
  while (after - before > 1) {
    const instant = Math.floor((before + after) / 2);
    const day = Number(calendar.format(instant).split("/")[1]);
    if (day < 25) before = instant;
    else after = instant;
  }
  if (scheduledAt >= after) {
    throw new Error("Choose a time before Christmas in your time zone");
  }
  return { cutoffAt: after, timeZone: calendar.resolvedOptions().timeZone };
}

export async function getDrawScheduleState(
  ctx: QueryCtx,
  game: Doc<"santa_room_games"> | null,
) {
  const schedule = game?.drawSchedule;
  if (!schedule) {
    return { drawScheduleError: game?.drawScheduleFailure?.message };
  }

  const job = await ctx.db.system.get("_scheduled_functions", schedule.jobId);
  if (job?.state.kind !== "pending" && job?.state.kind !== "inProgress") {
    return {
      drawScheduleError:
        "The scheduled draw was missed. Run it manually or choose a new time.",
    };
  }

  return {
    drawSchedule: {
      scheduledAt: schedule.scheduledAt,
      timeZone: schedule.timeZone,
    },
  };
}

export async function cancelPendingDraw(
  ctx: MutationCtx,
  game: Doc<"santa_room_games">,
) {
  const schedule = game.drawSchedule;
  if (!schedule) return;

  const job = await ctx.db.system.get("_scheduled_functions", schedule.jobId);
  if (job?.state.kind === "pending" || job?.state.kind === "inProgress") {
    await ctx.scheduler.cancel(schedule.jobId);
  }
}
