import Fastify, { type FastifyInstance } from "fastify";
import type { DB } from "./db.js";
import { ICONS } from "./icons.js";

export function buildApp(db: DB, opts: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({ logger: opts.logger ?? false });

  app.register(
    async (api) => {
      api.get("/health", async () => {
        db.prepare("SELECT 1").get();
        return { ok: true };
      });

      api.get("/icons", async () => ({
        icons: ICONS.map(({ key, label }) => ({ key, label })),
      }));
    },
    { prefix: "/api/v1" },
  );

  return app;
}
