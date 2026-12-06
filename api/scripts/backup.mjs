// Copia di sicurezza del database, fatta a database acceso.
// Uso: node scripts/backup.mjs <database> <cartella dei backup> [giorni da tenere, 14]
import Database from "better-sqlite3";
import { mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const [source, dir, keep = "14"] = process.argv.slice(2);
if (!source || !dir) {
  console.error("Uso: node scripts/backup.mjs <database> <cartella dei backup> [giorni da tenere]");
  process.exit(1);
}

mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const target = join(dir, `quanteieri-${stamp}.db`);

const db = new Database(source, { readonly: true, fileMustExist: true });
await db.backup(target);
db.close();

// Controllo che la copia si apra e sia integra.
// Si toglie anche la modalità WAL, così la copia è un file solo.
const copy = new Database(target);
copy.pragma("journal_mode = DELETE");
const check = copy.pragma("integrity_check", { simple: true });
copy.close();
if (check !== "ok") {
  console.error(`Backup non integro: ${check}`);
  process.exit(1);
}

// Restano le copie più recenti, una per esecuzione.
const old = readdirSync(dir).filter((f) => /^quanteieri-.*\.db$/.test(f)).sort().slice(0, -Number(keep));
for (const f of old) unlinkSync(join(dir, f));

console.log(`Backup scritto: ${target} (tolte ${old.length} copie vecchie)`);
