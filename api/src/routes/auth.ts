import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { DB } from "../db.js";
import { findSession, getDummyHash, hashPassword, issueTokens, optionalAuth, verifyPassword } from "../auth.js";
import { anonymousBody, credentials, refreshBody } from "../validation.js";

type UserRow = { id: string; email: string | null; password_hash: string | null; is_anonymous: number };

export async function authRoutes(api: FastifyInstance, { db, secret }: { db: DB; secret: string }) {
  const limited = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };

  // Crea un utente anonimo: i suoi dati restano sul server finché ha il token.
  api.post("/auth/anonymous", limited, async (req, reply) => {
    const body = anonymousBody.parse(req.body);
    const id = randomUUID();
    db.prepare("INSERT INTO users (id, is_anonymous) VALUES (?, 1)").run(id);
    return reply.code(201).send({ user: { id, email: null, isAnonymous: true }, ...issueTokens(db, secret, id, body?.device ?? null) });
  });

  // Registrazione. Se arriva con il token di un utente anonimo, lo stesso utente
  // riceve email e password e conserva tutti i suoi giorni.
  api.post("/auth/register", { ...limited, preHandler: optionalAuth(db, secret) }, async (req, reply) => {
    const { email, password, device } = credentials.parse(req.body);
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) {
      return reply.code(409).send({ error: "email_taken" });
    }
    const hash = await hashPassword(password);
    const current = req.userId
      ? (db.prepare("SELECT * FROM users WHERE id = ?").get(req.userId) as UserRow | undefined)
      : undefined;

    let id: string;
    if (current?.is_anonymous) {
      id = current.id;
      db.prepare("UPDATE users SET email = ?, password_hash = ?, is_anonymous = 0 WHERE id = ?").run(email, hash, id);
    } else {
      id = randomUUID();
      db.prepare("INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)").run(id, email, hash);
    }
    return reply.code(201).send({ user: { id, email, isAnonymous: false }, ...issueTokens(db, secret, id, device ?? null) });
  });

  api.post("/auth/login", limited, async (req, reply) => {
    const { email, password, device } = credentials.parse(req.body);
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
    const ok = await verifyPassword(password, user?.password_hash ?? (await getDummyHash()));
    if (!user || !ok) return reply.code(401).send({ error: "invalid_credentials" });
    return { user: { id: user.id, email: user.email, isAnonymous: false }, ...issueTokens(db, secret, user.id, device ?? null) };
  });

  // Rinnovo: il vecchio token di rinnovo viene sostituito da uno nuovo.
  api.post("/auth/refresh", limited, async (req, reply) => {
    const { refreshToken } = refreshBody.parse(req.body);
    const session = findSession(db, refreshToken);
    if (!session) return reply.code(401).send({ error: "invalid_refresh_token" });
    db.prepare("DELETE FROM sessions WHERE id = ?").run(session.id);
    return issueTokens(db, secret, session.user_id, session.device);
  });

  api.post("/auth/logout", async (req, reply) => {
    const { refreshToken } = refreshBody.parse(req.body);
    const session = findSession(db, refreshToken);
    if (session) db.prepare("DELETE FROM sessions WHERE id = ?").run(session.id);
    return reply.code(204).send();
  });
}
