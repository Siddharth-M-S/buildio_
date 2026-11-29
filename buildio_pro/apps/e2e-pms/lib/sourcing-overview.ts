import { db } from "./database.ts";

export function getWeeklyRfqActivity(asOf: string) {
  return db
    .prepare(
      `
      WITH RECURSIVE weeks(start) AS (
        SELECT date($asOf, 'weekday 0', '-6 days', '-49 days')
        UNION ALL
        SELECT date(start, '+7 days') FROM weeks
        WHERE date(start, '+7 days') <= $asOf
      )
      SELECT weeks.start, COUNT(rfqs.id) AS count
      FROM weeks
      LEFT JOIN rfqs ON rfqs.issued_on >= weeks.start
        AND rfqs.issued_on < date(weeks.start, '+7 days')
        AND rfqs.issued_on <= $asOf
      GROUP BY weeks.start
      ORDER BY weeks.start
    `,
    )
    .all({ asOf }) as { start: string; count: number }[];
}
