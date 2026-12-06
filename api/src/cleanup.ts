import type { DB } from "./db.js";

/**
 * Pulizia periodica:
 * - toglie le sessioni scadute;
 * - toglie gli ospiti rimasti senza sessioni: non hanno email né password,
 *   quindi nessuno può più rientrare in quel calendario.
 * I dati dell'ospite (giorni, impostazioni, premi) spariscono a cascata.
 */
export function cleanup(db: DB, now: Date = new Date()): { sessions: number; guests: number } {
  return db.transaction(() => {
    const sessions = db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now.toISOString()).changes;
    const guests = db
      .prepare("DELETE FROM users WHERE is_anonymous = 1 AND id NOT IN (SELECT user_id FROM sessions)")
      .run().changes;
    return { sessions, guests };
  })();
}
