import type { FastifyInstance } from "fastify";
import { AWARDS, goalOf, streaks, type Metric } from "../awards.js";
import type { DB } from "../db.js";
import { visitBody } from "../validation.js";

const DAY_MS = 864e5;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Rotte protette: l'utente arriva da requireAuth. */
export async function awardRoutes(api: FastifyInstance, { db, now }: { db: DB; now: () => Date }) {
  // Il client segnala che oggi (nel suo fuso orario) l'utente ha aperto il sito o l'app.
  // Il server ragiona in UTC, quindi accetta un giorno di scarto in più o in meno.
  api.post("/visits", async (req, reply) => {
    const { date } = visitBody.parse(req.body);
    const t = now().getTime();
    if (date < iso(new Date(t - DAY_MS)) || date > iso(new Date(t + DAY_MS))) {
      return reply.code(400).send({ error: "date_not_today" });
    }
    db.prepare("INSERT OR IGNORE INTO visits (user_id, date) VALUES (?, ?)").run(req.userId, date);
    return reply.code(204).send();
  });

  // Tutti i premi con l'avanzamento. I premi appena raggiunti vengono registrati qui:
  // `fresh` elenca quelli ottenuti con questa chiamata, per poterli annunciare.
  api.get("/awards", async (req) => {
    const dates = (table: string) =>
      (db.prepare(`SELECT date FROM ${table} WHERE user_id = ? ORDER BY date`).all(req.userId) as { date: string }[]).map(
        (r) => r.date,
      );
    // Una serie è ancora in corso se arriva almeno a ieri (con il margine del fuso orario).
    const since = iso(new Date(now().getTime() - 2 * DAY_MS));
    const visits = streaks(dates("visits"), since);
    const days = dates("entries");
    const marked = streaks(days, since);

    const icons = new Set<string>();
    let maxItemsInDay = 0;
    let notes = 0;
    for (const row of db.prepare("SELECT items FROM entries WHERE user_id = ?").all(req.userId) as { items: string }[]) {
      const items = JSON.parse(row.items) as { icon: string; note: string | null }[];
      maxItemsInDay = Math.max(maxItemsInDay, items.length);
      for (const item of items) {
        icons.add(item.icon);
        if (item.note) notes++;
      }
    }
    const user = db.prepare("SELECT is_anonymous FROM users WHERE id = ?").get(req.userId) as { is_anonymous: number };

    // Per le serie: `best` decide se il premio è raggiunto, `shown` è la serie in corso.
    const metrics: Record<Metric, { best: number; shown: number }> = {
      visitStreak: { best: visits.longest, shown: visits.current },
      dayStreak: { best: marked.longest, shown: marked.current },
      days: { best: days.length, shown: days.length },
      distinctIcons: { best: icons.size, shown: icons.size },
      maxItemsInDay: { best: maxItemsInDay, shown: maxItemsInDay },
      notes: { best: notes, shown: notes },
      registered: { best: 1 - user.is_anonymous, shown: 1 - user.is_anonymous },
    };

    const earned = new Map(
      (db.prepare("SELECT key, earned_at FROM awards WHERE user_id = ?").all(req.userId) as { key: string; earned_at: string }[]).map(
        (r) => [r.key, r.earned_at],
      ),
    );
    const fresh: string[] = [];
    const insert = db.prepare("INSERT OR IGNORE INTO awards (user_id, key, earned_at) VALUES (?, ?, ?)");
    for (const award of AWARDS) {
      if (!earned.has(award.key) && metrics[award.metric].best >= award.target) {
        const at = now().toISOString();
        insert.run(req.userId, award.key, at);
        earned.set(award.key, at);
        fresh.push(award.key);
      }
    }

    return {
      awards: AWARDS.map((award) => {
        const earnedAt = earned.get(award.key) ?? null;
        return {
          key: award.key,
          group: award.metric,
          title: award.title,
          description: award.description,
          goal: goalOf(award),
          target: award.target,
          progress: earnedAt ? award.target : Math.min(metrics[award.metric].shown, award.target),
          earnedAt,
        };
      }),
      fresh,
    };
  });
}
