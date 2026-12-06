import { randomBytes } from "node:crypto";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { requireAuth } from "./auth.js";
import type { DB } from "./db.js";
import { ICONS } from "./icons.js";
import { authRoutes } from "./routes/auth.js";
import { awardRoutes } from "./routes/awards.js";
import { entryRoutes } from "./routes/entries.js";
import { meRoutes } from "./routes/me.js";
import { statsRoutes } from "./routes/stats.js";

export type AppOptions = {
  /** Segreto per firmare i token. Obbligatorio in produzione. */
  jwtSecret?: string;
  logger?: boolean;
  /** Dietro Caddy: legge l'IP reale del client per il limite di richieste. */
  trustProxy?: boolean;
  rateLimit?: boolean;
  /** Data e ora attuali: si cambia solo nei test. */
  now?: () => Date;
};

export function buildApp(db: DB, opts: AppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: opts.trustProxy ?? false });
  const secret = opts.jwtSecret ?? randomBytes(32).toString("hex");

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({
        error: "invalid_input",
        issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    const e = err as { statusCode?: number; message?: string };
    if (e.statusCode && e.statusCode < 500) return reply.code(e.statusCode).send({ error: e.message });
    req.log.error(err);
    return reply.code(500).send({ error: "internal_error" });
  });

  if (opts.rateLimit ?? true) app.register(rateLimit, { global: false });

  app.register(
    async (api) => {
      api.get("/health", async () => {
        db.prepare("SELECT 1").get();
        return { ok: true };
      });

      api.get("/icons", async () => ({
        icons: ICONS.map(({ key, label }) => ({ key, label })),
      }));

      await api.register(authRoutes, { db, secret });

      // Tutto quello che segue richiede un token di accesso.
      await api.register(async (priv) => {
        priv.addHook("preHandler", requireAuth(db, secret));
        const now = opts.now ?? (() => new Date());
        await priv.register(entryRoutes, { db, now });
        await priv.register(awardRoutes, { db, now });
        await priv.register(statsRoutes, { db });
        await priv.register(meRoutes, { db, secret });
      });
    },
    { prefix: "/api/v1" },
  );

  return app;
}
