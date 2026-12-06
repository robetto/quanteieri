import { buildApp } from "./app.js";
import { cleanup } from "./cleanup.js";
import { openDatabase } from "./db.js";

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";
const dbPath = process.env.DATABASE_PATH ?? "./data/quanteieri.db";
const production = process.env.NODE_ENV === "production";
const jwtSecret = process.env.JWT_SECRET;

if (production && (!jwtSecret || jwtSecret.length < 32)) {
  console.error("JWT_SECRET mancante o troppo corto (almeno 32 caratteri).");
  process.exit(1);
}
if (!jwtSecret) {
  console.warn("JWT_SECRET non impostato: uso un segreto casuale, i login scadono al riavvio.");
}

const db = openDatabase(dbPath);
const app = buildApp(db, { logger: true, jwtSecret, trustProxy: production });

// Pulizia di sessioni scadute e ospiti abbandonati: all'avvio e poi una volta al giorno.
const runCleanup = () => {
  try {
    const { sessions, guests } = cleanup(db);
    if (sessions || guests) app.log.info({ sessions, guests }, "pulizia");
  } catch (err) {
    app.log.error(err, "pulizia non riuscita");
  }
};
runCleanup();
setInterval(runCleanup, 24 * 60 * 60 * 1000).unref();

const shutdown = async () => {
  await app.close();
  db.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await app.listen({ port, host });
