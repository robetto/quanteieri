import type { FastifyInstance } from "fastify";
import type { DB } from "../db.js";
import { hashPassword, issueTokens, verifyPassword } from "../auth.js";
import { emailChange, passwordChange, settingsBody } from "../validation.js";

type UserRow = {
  id: string;
  email: string | null;
  password_hash: string | null;
  is_anonymous: number;
  created_at: string;
};

const toUser = (u: UserRow) => ({ id: u.id, email: u.email, isAnonymous: u.is_anonymous === 1, createdAt: u.created_at });

/** Profilo e impostazioni. Rotte protette: l'utente arriva da requireAuth. */
export async function meRoutes(api: FastifyInstance, { db, secret }: { db: DB; secret: string }) {
  const limited = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };
  const findUser = (id?: string) => db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow;
  const readSettings = (id?: string): unknown => {
    const row = db.prepare("SELECT data FROM settings WHERE user_id = ?").get(id) as { data: string } | undefined;
    return row ? JSON.parse(row.data) : {};
  };

  api.get("/me", async (req) => ({ user: toUser(findUser(req.userId)) }));

  // Cambio email, solo per chi ha un account: va confermato con la password.
  api.put("/me/email", limited, async (req, reply) => {
    const { email, password } = emailChange.parse(req.body);
    const user = findUser(req.userId);
    if (!user.password_hash) return reply.code(400).send({ error: "not_registered" });
    if (!(await verifyPassword(password, user.password_hash))) return reply.code(400).send({ error: "wrong_password" });
    if (db.prepare("SELECT 1 FROM users WHERE email = ? AND id <> ?").get(email, user.id)) {
      return reply.code(409).send({ error: "email_taken" });
    }
    db.prepare("UPDATE users SET email = ? WHERE id = ?").run(email, user.id);
    return { user: toUser({ ...user, email }) };
  });

  // Cambio password: chiude tutte le sessioni dell'utente (anche sugli altri dispositivi)
  // e ne apre una nuova per chi ha fatto la richiesta.
  api.put("/me/password", limited, async (req, reply) => {
    const { currentPassword, newPassword, device } = passwordChange.parse(req.body);
    const user = findUser(req.userId);
    if (!user.password_hash) return reply.code(400).send({ error: "not_registered" });
    if (!(await verifyPassword(currentPassword, user.password_hash))) {
      return reply.code(400).send({ error: "wrong_password" });
    }
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(await hashPassword(newPassword), user.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    return { user: toUser(user), ...issueTokens(db, secret, user.id, device ?? null) };
  });

  // Tutti i dati dell'utente in un solo oggetto, da scaricare.
  api.get("/me/export", async (req) => {
    const entries = db
      .prepare("SELECT date, items, updated_at FROM entries WHERE user_id = ? ORDER BY date")
      .all(req.userId) as { date: string; items: string; updated_at: string }[];
    return {
      exportedAt: new Date().toISOString(),
      user: toUser(findUser(req.userId)),
      settings: readSettings(req.userId),
      entries: entries.map((e) => ({ date: e.date, items: JSON.parse(e.items), updatedAt: e.updated_at })),
      visits: (db.prepare("SELECT date FROM visits WHERE user_id = ? ORDER BY date").all(req.userId) as { date: string }[]).map(
        (v) => v.date,
      ),
      awards: db.prepare("SELECT key, earned_at AS earnedAt FROM awards WHERE user_id = ? ORDER BY earned_at").all(req.userId),
    };
  });

  // Cancella account e tutti i dati (giorni, sessioni, impostazioni) a cascata.
  api.delete("/me", async (req, reply) => {
    db.prepare("DELETE FROM users WHERE id = ?").run(req.userId);
    return reply.code(204).send();
  });

  api.get("/settings", async (req) => ({ settings: readSettings(req.userId) }));

  // Sostituisce le impostazioni intere con quelle inviate.
  api.put("/settings", async (req) => {
    const settings = settingsBody.parse(req.body);
    db.prepare(
      "INSERT INTO settings (user_id, data) VALUES (?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data",
    ).run(req.userId, JSON.stringify(settings));
    return { settings };
  });
}
