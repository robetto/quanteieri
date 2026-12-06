import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

/**
 * Migrazioni in ordine. Ogni elemento viene eseguito una sola volta;
 * il numero raggiunto è salvato in PRAGMA user_version.
 * Non modificare una migrazione già rilasciata: aggiungerne una nuova.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id            TEXT PRIMARY KEY,
    email         TEXT UNIQUE,
    password_hash TEXT,
    is_anonymous  INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE sessions (
    id                 TEXT PRIMARY KEY,
    user_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash TEXT NOT NULL,
    device             TEXT,
    created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    expires_at         TEXT NOT NULL
  );
  CREATE INDEX sessions_user ON sessions(user_id);

  CREATE TABLE entries (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date       TEXT NOT NULL,
    icon       TEXT NOT NULL,
    note       TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (user_id, date)
  );

  CREATE TABLE settings (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data    TEXT NOT NULL DEFAULT '{}'
  );
  `,
  // Più icone per giorno: la colonna `icon` diventa `icons`, un elenco JSON ordinato di chiavi.
  `
  ALTER TABLE entries ADD COLUMN icons TEXT NOT NULL DEFAULT '[]';
  UPDATE entries SET icons = json_array(icon);
  ALTER TABLE entries DROP COLUMN icon;
  `,
  // Ogni giorno è un elenco di righe, ognuna con la sua icona e la sua nota:
  // `items` è un elenco JSON di { icon, note }. La vecchia nota del giorno va alla prima riga.
  `
  ALTER TABLE entries ADD COLUMN items TEXT NOT NULL DEFAULT '[]';
  UPDATE entries SET items = (
    SELECT json_group_array(json_object('icon', i.value, 'note', CASE WHEN i.key = 0 THEN entries.note END))
    FROM json_each(entries.icons) AS i
  );
  ALTER TABLE entries DROP COLUMN icons;
  ALTER TABLE entries DROP COLUMN note;
  `,
  // Premi: i giorni in cui l'utente ha aperto il sito o l'app, e i premi già ottenuti.
  `
  CREATE TABLE visits (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date    TEXT NOT NULL,
    PRIMARY KEY (user_id, date)
  ) WITHOUT ROWID;

  CREATE TABLE awards (
    user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key       TEXT NOT NULL,
    earned_at TEXT NOT NULL,
    PRIMARY KEY (user_id, key)
  ) WITHOUT ROWID;
  `,
];

export type DB = Database.Database;

export function openDatabase(path: string): DB {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  migrate(db);
  return db;
}

export function migrate(db: DB): void {
  const current = db.pragma("user_version", { simple: true }) as number;
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v]!);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
}
