import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { DB } from "../db.js";
import { dateParam, entryBody, range } from "../validation.js";

type EntryRow = { date: string; icons: string; note: string | null; updated_at: string };

const toEntry = (r: EntryRow) => ({
  date: r.date,
  icons: JSON.parse(r.icons) as string[],
  note: r.note,
  updatedAt: r.updated_at,
});

/** Quanti anni indietro si può ancora scrivere un giorno. */
export const EDITABLE_YEARS_BACK = 5;

const DAY_MS = 864e5;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Si possono scrivere solo oggi e i giorni passati, fino a 5 anni indietro.
 * Il server ragiona in UTC e non conosce il fuso dell'utente, quindi lascia
 * un giorno di margine ai due estremi: il controllo preciso lo fa il client.
 */
export function isWritableDate(date: string, now: Date): boolean {
  const latest = iso(new Date(now.getTime() + DAY_MS));
  const oldest = new Date(now.getTime() - DAY_MS);
  oldest.setUTCFullYear(oldest.getUTCFullYear() - EDITABLE_YEARS_BACK);
  return date <= latest && date >= iso(oldest);
}

/** Rotte protette: l'utente arriva da requireAuth. */
export async function entryRoutes(api: FastifyInstance, { db, now }: { db: DB; now: () => Date }) {
  api.get("/entries", async (req) => {
    const { from, to } = range.parse(req.query);
    const rows = db
      .prepare("SELECT date, icons, note, updated_at FROM entries WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date")
      .all(req.userId, from, to) as EntryRow[];
    return { entries: rows.map(toEntry) };
  });

  // Crea o sostituisce la voce di un giorno.
  api.put("/entries/:date", async (req, reply) => {
    const { date } = dateParam.parse(req.params);
    const { icons, note } = entryBody.parse(req.body);
    if (!isWritableDate(date, now())) return reply.code(400).send({ error: "date_not_editable" });
    db.prepare(
      `INSERT INTO entries (id, user_id, date, icons, note) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, date) DO UPDATE SET
         icons = excluded.icons,
         note = excluded.note,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    ).run(randomUUID(), req.userId, date, JSON.stringify(icons), note);
    const row = db
      .prepare("SELECT date, icons, note, updated_at FROM entries WHERE user_id = ? AND date = ?")
      .get(req.userId, date) as EntryRow;
    return { entry: toEntry(row) };
  });

  api.delete("/entries/:date", async (req, reply) => {
    const { date } = dateParam.parse(req.params);
    db.prepare("DELETE FROM entries WHERE user_id = ? AND date = ?").run(req.userId, date);
    return reply.code(204).send();
  });
}
