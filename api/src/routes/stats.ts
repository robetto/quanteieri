import type { FastifyInstance } from "fastify";
import type { DB } from "../db.js";
import { ICONS } from "../icons.js";
import { optionalRange } from "../validation.js";

const DAY = 864e5;

/** Serie più lunga di giorni consecutivi, date già ordinate e uniche. */
export function longestStreak(dates: string[]): { length: number; from: string | null; to: string | null } {
  let best = { length: 0, from: null as string | null, to: null as string | null };
  let start = 0;
  for (let i = 0; i < dates.length; i++) {
    if (i > 0 && Date.parse(dates[i]!) - Date.parse(dates[i - 1]!) !== DAY) start = i;
    const length = i - start + 1;
    if (length > best.length) best = { length, from: dates[start]!, to: dates[i]! };
  }
  return best;
}

export async function statsRoutes(api: FastifyInstance, { db }: { db: DB }) {
  // Statistiche su un intervallo; senza from/to considera tutti i giorni.
  api.get("/stats", async (req) => {
    const { from = "0000-01-01", to = "9999-12-31" } = optionalRange.parse(req.query);
    const args = [req.userId, from, to];
    const where = "WHERE user_id = ? AND date BETWEEN ? AND ?";
    // Una riga per ogni icona di ogni giorno: la stessa icona due volte in un giorno conta due.
    const perIcon = `FROM entries, json_each(entries.items) AS i ${where}`;
    const icon = "json_extract(i.value, '$.icon')";

    const counts = new Map(
      (db.prepare(`SELECT ${icon} AS icon, COUNT(*) AS n ${perIcon} GROUP BY 1`).all(...args) as {
        icon: string;
        n: number;
      }[]).map((r) => [r.icon, r.n]),
    );
    const byIcon = ICONS.map(({ key }) => ({ icon: key, count: counts.get(key) ?? 0 })).sort(
      (a, b) => b.count - a.count,
    );

    const monthRows = db
      .prepare(
        `SELECT substr(date, 1, 7) AS month, ${icon} AS icon, COUNT(*) AS n ${perIcon} GROUP BY 1, 2 ORDER BY month`,
      )
      .all(...args) as { month: string; icon: string; n: number }[];
    const months = new Map<string, Record<string, number>>();
    for (const r of monthRows) {
      const m = months.get(r.month) ?? {};
      m[r.icon] = r.n;
      months.set(r.month, m);
    }
    const dates = (db.prepare(`SELECT date FROM entries ${where} ORDER BY date`).all(...args) as { date: string }[]).map(
      (r) => r.date,
    );
    // `total` conta i giorni del mese, non le icone: un giorno può averne più di una.
    const byMonth = [...months].map(([month, icons]) => ({
      month,
      total: dates.filter((d) => d.startsWith(month)).length,
      icons,
    }));

    return {
      totalDays: dates.length,
      firstDate: dates[0] ?? null,
      lastDate: dates.at(-1) ?? null,
      byIcon,
      byMonth,
      longestStreak: longestStreak(dates),
    };
  });
}
