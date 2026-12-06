import type { FastifyInstance } from "fastify";
import type { DB } from "../db.js";
import { settingsBody } from "../validation.js";

type UserRow = { id: string; email: string | null; is_anonymous: number; created_at: string };

/** Profilo e impostazioni. Rotte protette: l'utente arriva da requireAuth. */
export async function meRoutes(api: FastifyInstance, { db }: { db: DB }) {
  api.get("/me", async (req) => {
    const u = db.prepare("SELECT id, email, is_anonymous, created_at FROM users WHERE id = ?").get(req.userId) as UserRow;
    return { user: { id: u.id, email: u.email, isAnonymous: u.is_anonymous === 1, createdAt: u.created_at } };
  });

  // Cancella account e tutti i dati (giorni, sessioni, impostazioni) a cascata.
  api.delete("/me", async (req, reply) => {
    db.prepare("DELETE FROM users WHERE id = ?").run(req.userId);
    return reply.code(204).send();
  });

  api.get("/settings", async (req) => {
    const row = db.prepare("SELECT data FROM settings WHERE user_id = ?").get(req.userId) as { data: string } | undefined;
    return { settings: row ? JSON.parse(row.data) : {} };
  });

  // Sostituisce le impostazioni intere con quelle inviate.
  api.put("/settings", async (req) => {
    const settings = settingsBody.parse(req.body);
    db.prepare(
      "INSERT INTO settings (user_id, data) VALUES (?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data",
    ).run(req.userId, JSON.stringify(settings));
    return { settings };
  });
}
