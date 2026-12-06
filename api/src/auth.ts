import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { DB } from "./db.js";

// --- Password: scrypt, incluso in Node (nessuna libreria esterna) ---

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function scryptAsync(password: string, salt: Buffer, len: number, opts: typeof SCRYPT): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, len, opts, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, saltB64, keyB64] = stored.split("$");
  if (alg !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64url");
  const key = await scryptAsync(password, Buffer.from(saltB64, "base64url"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: SCRYPT.maxmem,
  });
  return timingSafeEqual(key, expected);
}

/** Hash fittizio per rendere uguali i tempi di risposta quando l'email non esiste. */
let dummyHash: Promise<string> | null = null;
export function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("password-fittizia");
  return dummyHash;
}

// --- Token di accesso: JWT HS256 firmato con JWT_SECRET, durata breve ---

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_DAYS = 90;

const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");

export function signAccessToken(secret: string, userId: string, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: userId, iat, exp: iat + ACCESS_TTL_SECONDS })}`;
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyAccessToken(secret: string, token: string, now = Date.now()): string | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, p, sig] = parts as [string, string, string];
  const expected = createHmac("sha256", secret).update(`${h}.${p}`).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const header = JSON.parse(Buffer.from(h, "base64url").toString());
    const payload = JSON.parse(Buffer.from(p, "base64url").toString());
    if (header.alg !== "HS256" || typeof payload.sub !== "string") return null;
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= now) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

// --- Token di rinnovo: "<idSessione>.<segreto>"; nel database solo l'hash del segreto ---

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export function createSession(db: DB, userId: string, device: string | null): string {
  const id = randomUUID();
  const secret = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + REFRESH_TTL_DAYS * 864e5).toISOString();
  db.prepare(
    "INSERT INTO sessions (id, user_id, refresh_token_hash, device, expires_at) VALUES (?, ?, ?, ?, ?)",
  ).run(id, userId, sha256(secret), device, expires);
  return `${id}.${secret}`;
}

type SessionRow = { id: string; user_id: string; refresh_token_hash: string; device: string | null; expires_at: string };

/** Verifica un token di rinnovo e restituisce la sessione, oppure null. */
export function findSession(db: DB, refreshToken: string): SessionRow | null {
  const [id, secret] = refreshToken.split(".");
  if (!id || !secret) return null;
  const row = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id) as SessionRow | undefined;
  if (!row) return null;
  const a = Buffer.from(row.refresh_token_hash);
  const b = Buffer.from(sha256(secret));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
    return null;
  }
  return row;
}

export function issueTokens(db: DB, secret: string, userId: string, device: string | null) {
  return {
    accessToken: signAccessToken(secret, userId),
    refreshToken: createSession(db, userId, device),
    expiresIn: ACCESS_TTL_SECONDS,
  };
}

// --- Hook per le rotte protette ---

declare module "fastify" {
  interface FastifyRequest {
    userId?: string;
  }
}

function userFromHeader(db: DB, secret: string, req: FastifyRequest): string | null {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const userId = token ? verifyAccessToken(secret, token) : null;
  if (!userId) return null;
  return db.prepare("SELECT 1 FROM users WHERE id = ?").get(userId) ? userId : null;
}

/** Blocca con 401 se manca un token di accesso valido. */
export function requireAuth(db: DB, secret: string) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = userFromHeader(db, secret, req);
    if (!userId) return reply.code(401).send({ error: "unauthorized" });
    req.userId = userId;
  };
}

/** Come requireAuth ma non blocca: imposta userId solo se il token è valido. */
export function optionalAuth(db: DB, secret: string) {
  return async (req: FastifyRequest) => {
    req.userId = userFromHeader(db, secret, req) ?? undefined;
  };
}
