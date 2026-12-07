import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isSnowfallSeason,
  millisecondsUntilLocalMidnight,
} from "../src/lib/snowfall-season.ts";

test("snowfall season starts and ends at local midnight", () => {
  for (const startDay of [1, 18]) {
    const beforeStart = new Date(2026, 11, startDay - 1, 23, 59, 59, 999);
    const beforeEnd = new Date(2026, 11, 31, 23, 59, 59, 999);
    const nextMidnight = (date) =>
      new Date(date.getTime() + millisecondsUntilLocalMidnight(date));

    assert.equal(isSnowfallSeason(beforeStart, startDay), false);
    assert.equal(isSnowfallSeason(nextMidnight(beforeStart), startDay), true);
    assert.equal(isSnowfallSeason(beforeEnd, startDay), true);
    assert.equal(isSnowfallSeason(nextMidnight(beforeEnd), startDay), false);
    assert.equal(millisecondsUntilLocalMidnight(beforeStart), 1);
    assert.equal(millisecondsUntilLocalMidnight(beforeEnd), 1);
  }
});
