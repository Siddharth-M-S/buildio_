export type SnowfallStartDay = 1 | 18;

export function isSnowfallSeason(date: Date, startDay: SnowfallStartDay) {
  return date.getMonth() === 11 && date.getDate() >= startDay;
}

export function millisecondsUntilLocalMidnight(date: Date) {
  const midnight = new Date(date);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - date.getTime();
}
