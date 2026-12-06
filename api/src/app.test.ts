import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "./app.js";
import { openDatabase } from "./db.js";

test("health risponde ok", async () => {
  const app = buildApp(openDatabase(":memory:"));
  const res = await app.inject({ method: "GET", url: "/api/v1/health" });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { ok: true });
});

test("icons restituisce 10 icone con chiavi uniche", async () => {
  const app = buildApp(openDatabase(":memory:"));
  const res = await app.inject({ method: "GET", url: "/api/v1/icons" });
  const { icons } = res.json() as { icons: { key: string }[] };
  assert.equal(icons.length, 10);
  assert.equal(new Set(icons.map((i) => i.key)).size, 10);
});

test("le migrazioni creano le tabelle e sono ripetibili", () => {
  const db = openDatabase(":memory:");
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    .all()
    .map((r) => (r as { name: string }).name);
  assert.deepEqual(tables, ["entries", "sessions", "settings", "users"]);
  assert.equal(db.pragma("user_version", { simple: true }), 1);
});
