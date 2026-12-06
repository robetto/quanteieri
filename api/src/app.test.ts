import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildApp } from "./app.js";
import { cleanup } from "./cleanup.js";
import { AWARDS, goalOf, streaks } from "./awards.js";
import { signAccessToken, verifyAccessToken } from "./auth.js";
import { openDatabase } from "./db.js";
import { isWritableDate } from "./routes/entries.js";
import { longestStreak } from "./routes/stats.js";

const SECRET = "segreto-di-test-lungo-almeno-32-caratteri";
// "Oggi" nei test: le date usate qui sotto (2026 e inizio 2027) sono tutte passate.
const NOW = new Date("2027-06-15T12:00:00Z");

function setup() {
  const db = openDatabase(":memory:");
  const app = buildApp(db, { jwtSecret: SECRET, rateLimit: false, now: () => NOW });
  const call = async (method: string, url: string, opts: { token?: string; body?: unknown } = {}) => {
    const res = await app.inject({
      method: method as "GET",
      url: `/api/v1${url}`,
      headers: opts.token ? { authorization: `Bearer ${opts.token}` } : {},
      ...(opts.body !== undefined ? { payload: opts.body as object } : {}),
    });
    return { status: res.statusCode, body: res.body ? res.json() : null };
  };
  return { db, app, call };
}

async function register(call: ReturnType<typeof setup>["call"], email = "mario@example.com", token?: string) {
  const r = await call("POST", "/auth/register", { body: { email, password: "password123" }, token });
  assert.equal(r.status, 201);
  return r.body as { user: { id: string }; accessToken: string; refreshToken: string };
}

describe("base", () => {
  test("health risponde ok", async () => {
    const { call } = setup();
    assert.deepEqual((await call("GET", "/health")).body, { ok: true });
  });

  test("icons restituisce 10 icone con chiavi uniche", async () => {
    const { call } = setup();
    const { icons } = (await call("GET", "/icons")).body as { icons: { key: string }[] };
    assert.equal(icons.length, 10);
    assert.equal(new Set(icons.map((i) => i.key)).size, 10);
  });

  test("le migrazioni creano le tabelle", () => {
    const { db } = setup();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all()
      .map((r) => (r as { name: string }).name);
    assert.deepEqual(tables, ["awards", "entries", "sessions", "settings", "users", "visits"]);
  });
});

describe("token", () => {
  test("token valido, scaduto, firmato con altro segreto", () => {
    const t = signAccessToken(SECRET, "u1");
    assert.equal(verifyAccessToken(SECRET, t), "u1");
    assert.equal(verifyAccessToken("altro", t), null);
    assert.equal(verifyAccessToken(SECRET, t, Date.now() + 16 * 60 * 1000), null);
    assert.equal(verifyAccessToken(SECRET, "spazzatura"), null);
  });
});

describe("login", () => {
  test("registrazione, login, rinnovo, logout", async () => {
    const { call } = setup();
    const reg = await register(call);

    assert.equal((await call("POST", "/auth/register", { body: { email: "MARIO@example.com", password: "password123" } })).status, 409);
    assert.equal((await call("POST", "/auth/login", { body: { email: "mario@example.com", password: "sbagliata1" } })).status, 401);
    assert.equal((await call("POST", "/auth/login", { body: { email: "nessuno@example.com", password: "password123" } })).status, 401);

    const login = await call("POST", "/auth/login", { body: { email: "Mario@Example.com", password: "password123" } });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.id, reg.user.id);

    const me = await call("GET", "/me", { token: login.body.accessToken });
    assert.equal(me.body.user.email, "mario@example.com");

    const ref = await call("POST", "/auth/refresh", { body: { refreshToken: reg.refreshToken } });
    assert.equal(ref.status, 200);
    // il vecchio token di rinnovo non vale più
    assert.equal((await call("POST", "/auth/refresh", { body: { refreshToken: reg.refreshToken } })).status, 401);

    assert.equal((await call("POST", "/auth/logout", { body: { refreshToken: ref.body.refreshToken } })).status, 204);
    assert.equal((await call("POST", "/auth/refresh", { body: { refreshToken: ref.body.refreshToken } })).status, 401);
  });

  test("password corta ed email non valida rifiutate", async () => {
    const { call } = setup();
    assert.equal((await call("POST", "/auth/register", { body: { email: "a@b.it", password: "corta" } })).status, 400);
    assert.equal((await call("POST", "/auth/register", { body: { email: "non-email", password: "password123" } })).status, 400);
  });

  test("senza token le rotte protette rispondono 401", async () => {
    const { call } = setup();
    assert.equal((await call("GET", "/entries?from=2026-01-01&to=2026-01-31")).status, 401);
    assert.equal((await call("GET", "/me", { token: "x.y.z" })).status, 401);
  });

  test("un anonimo che si registra conserva i suoi giorni", async () => {
    const { call } = setup();
    const anon = await call("POST", "/auth/anonymous", { body: {} });
    assert.equal(anon.status, 201);
    assert.equal(anon.body.user.isAnonymous, true);
    await call("PUT", "/entries/2026-12-06", { token: anon.body.accessToken, body: { items: [{ icon: "ufo" }] } });

    const reg = await register(call, "anna@example.com", anon.body.accessToken);
    assert.equal(reg.user.id, anon.body.user.id);
    const list = await call("GET", "/entries?from=2026-12-01&to=2026-12-31", { token: reg.accessToken });
    assert.equal(list.body.entries.length, 1);
    const me = await call("GET", "/me", { token: reg.accessToken });
    assert.equal(me.body.user.isAnonymous, false);
  });
});

describe("giorni", () => {
  test("salva, modifica, legge e cancella", async () => {
    const { call } = setup();
    const { accessToken: token } = await register(call);

    const put = await call("PUT", "/entries/2026-12-06", { token, body: { items: [{ icon: "ball", note: "  partita  " }] } });
    assert.equal(put.status, 200);
    assert.equal(put.body.entry.items[0].note, "partita");

    await call("PUT", "/entries/2026-12-06", { token, body: { items: [{ icon: "pizza", note: "margherita" }, { icon: "ball" }, { icon: "pizza" }] } });
    await call("PUT", "/entries/2026-12-07", { token, body: { items: [{ icon: "sun", note: "" }] } });
    await call("PUT", "/entries/2027-01-01", { token, body: { items: [{ icon: "star" }] } });

    const list = await call("GET", "/entries?from=2026-12-01&to=2026-12-31", { token });
    assert.deepEqual(
      list.body.entries.map((e: { date: string; items: unknown[] }) => [e.date, e.items]),
      [
        ["2026-12-06", [{ icon: "pizza", note: "margherita" }, { icon: "ball", note: null }, { icon: "pizza", note: null }]],
        ["2026-12-07", [{ icon: "sun", note: null }]],
      ],
    );

    assert.equal((await call("DELETE", "/entries/2026-12-06", { token })).status, 204);
    const after = await call("GET", "/entries?from=2026-12-01&to=2026-12-31", { token });
    assert.equal(after.body.entries.length, 1);
  });

  test("rifiuta icone sconosciute, date inesistenti e intervalli sbagliati", async () => {
    const { call } = setup();
    const { accessToken: token } = await register(call);
    assert.equal((await call("PUT", "/entries/2026-12-06", { token, body: { items: [{ icon: "drago" }] } })).status, 400);
    assert.equal((await call("PUT", "/entries/2026-12-06", { token, body: { items: [] } })).status, 400);
    assert.equal((await call("PUT", "/entries/2026-12-06", { token, body: { items: Array(11).fill({ icon: "ball" }) } })).status, 400);
    assert.equal((await call("PUT", "/entries/2026-02-30", { token, body: { items: [{ icon: "ball" }] } })).status, 400);
    assert.equal((await call("PUT", "/entries/2026-12-06", { token, body: { items: [{ icon: "ball", note: "x".repeat(501) }] } })).status, 400);
    assert.equal((await call("GET", "/entries?from=2026-12-31&to=2026-12-01", { token })).status, 400);
    assert.equal((await call("GET", "/entries?from=2020-01-01&to=2026-12-01", { token })).status, 400);
  });

  test("non si scrivono i giorni futuri né quelli più vecchi di 5 anni", async () => {
    assert.equal(isWritableDate("2027-06-15", NOW), true);
    assert.equal(isWritableDate("2027-06-16", NOW), true); // margine per i fusi orari
    assert.equal(isWritableDate("2027-06-17", NOW), false);
    assert.equal(isWritableDate("2022-06-14", NOW), true);
    assert.equal(isWritableDate("2022-06-13", NOW), false);

    const { call } = setup();
    const { accessToken: token } = await register(call);
    const future = await call("PUT", "/entries/2027-07-01", { token, body: { items: [{ icon: "ball" }] } });
    assert.equal(future.status, 400);
    assert.equal(future.body.error, "date_not_editable");
    assert.equal((await call("PUT", "/entries/2020-01-01", { token, body: { items: [{ icon: "ball" }] } })).status, 400);
    assert.equal((await call("PUT", "/entries/2027-06-15", { token, body: { items: [{ icon: "ball" }] } })).status, 200);
  });

  test("ogni utente vede solo i propri giorni", async () => {
    const { call } = setup();
    const a = await register(call, "a@example.com");
    const b = await register(call, "b@example.com");
    await call("PUT", "/entries/2026-12-06", { token: a.accessToken, body: { items: [{ icon: "ghost" }] } });
    const list = await call("GET", "/entries?from=2026-12-01&to=2026-12-31", { token: b.accessToken });
    assert.equal(list.body.entries.length, 0);
  });
});

describe("statistiche", () => {
  test("serie più lunga", () => {
    assert.deepEqual(longestStreak([]), { length: 0, from: null, to: null });
    assert.deepEqual(longestStreak(["2026-02-27", "2026-02-28", "2026-03-01", "2026-03-05"]), {
      length: 3,
      from: "2026-02-27",
      to: "2026-03-01",
    });
  });

  test("conteggi per icona e per mese", async () => {
    const { call } = setup();
    const { accessToken: token } = await register(call);
    for (const [date, ...icons] of [
      ["2026-11-30", "ball"],
      ["2026-12-01", "ball"],
      ["2026-12-02", "ufo"],
      ["2026-12-10", "ball", "ball", "ufo"],
    ]) {
      await call("PUT", `/entries/${date}`, { token, body: { items: icons.map((icon) => ({ icon })) } });
    }
    const all = (await call("GET", "/stats", { token })).body;
    assert.equal(all.totalDays, 4);
    assert.deepEqual(all.byIcon.slice(0, 2), [{ icon: "ball", count: 4 }, { icon: "ufo", count: 2 }]);
    assert.equal(all.byIcon.length, 10);
    assert.deepEqual(all.byMonth, [
      { month: "2026-11", total: 1, icons: { ball: 1 } },
      { month: "2026-12", total: 3, icons: { ball: 3, ufo: 2 } },
    ]);
    assert.deepEqual(all.longestStreak, { length: 3, from: "2026-11-30", to: "2026-12-02" });

    const dec = (await call("GET", "/stats?from=2026-12-01&to=2026-12-31", { token })).body;
    assert.equal(dec.totalDays, 3);
  });
});

describe("premi", () => {
  type AwardView = { key: string; progress: number; target: number; earnedAt: string | null };
  const byKey = (awards: AwardView[]) => Object.fromEntries(awards.map((a) => [a.key, a]));

  test("serie più lunga e serie in corso", () => {
    const dates = ["2027-06-01", "2027-06-02", "2027-06-03", "2027-06-10", "2027-06-11"];
    assert.deepEqual(streaks(dates, "2027-06-10"), { longest: 3, current: 2 });
    assert.deepEqual(streaks(dates, "2027-06-12"), { longest: 3, current: 0 });
    assert.deepEqual(streaks([], "2027-06-12"), { longest: 0, current: 0 });
  });

  test("chiavi uniche e traguardo scritto per ogni premio", () => {
    assert.equal(new Set(AWARDS.map((a) => a.key)).size, AWARDS.length);
    for (const award of AWARDS) assert.doesNotMatch(goalOf(award), /^Hai /, award.key);
    assert.equal(goalOf(AWARDS[0]!), "Apri Quanteieri 3 giorni di fila.");
  });

  test("le aperture di fila fanno ottenere il premio, una volta sola", async () => {
    const { call } = setup();
    const { accessToken: token } = (await call("POST", "/auth/anonymous")).body;
    const visit = (date: string) => call("POST", "/visits", { token, body: { date } });

    assert.equal((await visit("2027-06-10")).status, 400);
    assert.equal((await visit("2027-06-15")).status, 204);
    assert.equal((await visit("2027-06-15")).status, 204);
    let res = (await call("GET", "/awards", { token })).body;
    assert.deepEqual(res.fresh, []);
    assert.equal(byKey(res.awards)["aperture-3"].progress, 1);

    // I due giorni precedenti arrivano direttamente nel database: il server accetta solo "oggi".
    res = await (async () => {
      const { db, call } = setup();
      const { accessToken: token, user } = (await call("POST", "/auth/anonymous")).body;
      for (const date of ["2027-06-13", "2027-06-14"]) db.prepare("INSERT INTO visits (user_id, date) VALUES (?, ?)").run(user.id, date);
      await call("POST", "/visits", { token, body: { date: "2027-06-15" } });
      const first = (await call("GET", "/awards", { token })).body;
      assert.deepEqual(first.fresh, ["aperture-3"]);
      return (await call("GET", "/awards", { token })).body;
    })();
    assert.deepEqual(res.fresh, []);
    assert.ok(byKey(res.awards)["aperture-3"].earnedAt);
    assert.equal(byKey(res.awards)["aperture-7"].progress, 3);
  });

  test("giorni, note, account: i premi ottenuti restano anche cancellando i giorni", async () => {
    const { call } = setup();
    const { accessToken: token } = (await call("POST", "/auth/anonymous")).body;
    const dates = ["2027-06-11", "2027-06-12", "2027-06-13", "2027-06-14", "2027-06-15"];
    for (const date of dates) {
      await call("PUT", `/entries/${date}`, { token, body: { items: [{ icon: "ball", note: "x" }, { icon: "ufo" }] } });
    }
    let res = (await call("GET", "/awards", { token })).body;
    assert.deepEqual(res.fresh.sort(), ["giorni-1", "giorni-5", "serie-3"]);
    const a = byKey(res.awards);
    assert.equal(a["giorni-25"].progress, 5);
    assert.equal(a["serie-7"].progress, 5);
    assert.equal(a["icone-tutte"].progress, 2);
    assert.equal(a["note-10"].progress, 5);
    assert.equal(a["giorno-pieno"].progress, 2);
    assert.equal(a["account"].earnedAt, null);

    for (const date of dates) await call("DELETE", `/entries/${date}`, { token });
    await register(call, "mario@example.com", token);
    res = (await call("GET", "/awards", { token })).body;
    assert.deepEqual(res.fresh, ["account"]);
    assert.ok(byKey(res.awards)["giorni-5"].earnedAt);
    assert.equal(byKey(res.awards)["giorni-25"].progress, 0);
  });
});

describe("impostazioni e account", () => {
  test("salva e rilegge le impostazioni", async () => {
    const { call } = setup();
    const { accessToken: token } = await register(call);
    assert.deepEqual((await call("GET", "/settings", { token })).body, { settings: {} });
    await call("PUT", "/settings", { token, body: { theme: "dark", weekStart: 1 } });
    assert.deepEqual((await call("GET", "/settings", { token })).body, { settings: { theme: "dark", weekStart: 1 } });
  });

  test("cambio email: serve la password e l'email non deve essere di un altro", async () => {
    const { call } = setup();
    const { accessToken: token } = await register(call);
    await register(call, "luigi@example.com");
    const put = (body: unknown) => call("PUT", "/me/email", { token, body });

    assert.equal((await put({ email: "nuova@example.com", password: "sbagliata" })).body.error, "wrong_password");
    assert.equal((await put({ email: "luigi@example.com", password: "password123" })).status, 409);
    const ok = await put({ email: " Nuova@Example.com ", password: "password123" });
    assert.equal(ok.body.user.email, "nuova@example.com");
    assert.equal((await call("POST", "/auth/login", { body: { email: "nuova@example.com", password: "password123" } })).status, 200);
    assert.equal((await call("POST", "/auth/login", { body: { email: "mario@example.com", password: "password123" } })).status, 401);

    const anon = (await call("POST", "/auth/anonymous")).body;
    const guest = await call("PUT", "/me/email", { token: anon.accessToken, body: { email: "a@example.com", password: "x" } });
    assert.equal(guest.body.error, "not_registered");
  });

  test("cambio password: chiude le altre sessioni e vale la nuova", async () => {
    const { call } = setup();
    const first = await register(call);
    const put = (body: unknown) => call("PUT", "/me/password", { token: first.accessToken, body });

    assert.equal((await put({ currentPassword: "sbagliata", newPassword: "nuovapassword" })).body.error, "wrong_password");
    assert.equal((await put({ currentPassword: "password123", newPassword: "corta" })).status, 400);
    const ok = await put({ currentPassword: "password123", newPassword: "nuovapassword" });
    assert.equal(ok.status, 200);

    assert.equal((await call("POST", "/auth/refresh", { body: { refreshToken: first.refreshToken } })).status, 401);
    assert.equal((await call("POST", "/auth/refresh", { body: { refreshToken: ok.body.refreshToken } })).status, 200);
    assert.equal((await call("POST", "/auth/login", { body: { email: "mario@example.com", password: "password123" } })).status, 401);
    assert.equal((await call("POST", "/auth/login", { body: { email: "mario@example.com", password: "nuovapassword" } })).status, 200);
  });

  test("esportazione: profilo, impostazioni e tutti i giorni dell'utente", async () => {
    const { call } = setup();
    const { accessToken: token } = await register(call);
    const other = await register(call, "luigi@example.com");
    await call("PUT", "/entries/2026-12-06", { token, body: { items: [{ icon: "heart", note: "ciao" }] } });
    await call("PUT", "/entries/2026-12-07", { token: other.accessToken, body: { items: [{ icon: "ufo" }] } });
    await call("PUT", "/settings", { token, body: { theme: "notte" } });

    const { body } = await call("GET", "/me/export", { token });
    assert.equal(body.user.email, "mario@example.com");
    assert.equal(body.user.password_hash, undefined);
    assert.deepEqual(body.settings, { theme: "notte" });
    assert.deepEqual(
      body.entries.map((e: { date: string; items: unknown }) => [e.date, e.items]),
      [["2026-12-06", [{ icon: "heart", note: "ciao" }]]],
    );
  });

  test("cancellare l'account cancella tutti i dati", async () => {
    const { call, db } = setup();
    const { accessToken: token } = await register(call);
    await call("PUT", "/entries/2026-12-06", { token, body: { items: [{ icon: "heart" }] } });
    await call("PUT", "/settings", { token, body: { theme: "dark" } });
    assert.equal((await call("DELETE", "/me", { token })).status, 204);
    await call("POST", "/visits", { token, body: { date: "2027-06-15" } });
    await call("GET", "/awards", { token });
    for (const t of ["users", "entries", "sessions", "settings", "visits", "awards"]) {
      assert.equal((db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n, 0, t);
    }
    assert.equal((await call("GET", "/me", { token })).status, 401);
  });
});

describe("pulizia", () => {
  test("toglie sessioni scadute e ospiti senza sessioni, non gli account", async () => {
    const { db, call } = setup();
    const guest = (await call("POST", "/auth/anonymous", { body: {} })).body;
    const active = (await call("POST", "/auth/anonymous", { body: {} })).body;
    const user = await register(call);
    await call("PUT", "/entries/2027-06-01", { token: guest.accessToken, body: { items: [{ icon: "ufo" }] } });

    assert.deepEqual(cleanup(db), { sessions: 0, guests: 0 });

    const past = "2020-01-01T00:00:00.000Z";
    db.prepare("UPDATE sessions SET expires_at = ? WHERE user_id IN (?, ?)").run(past, guest.user.id, user.user.id);
    assert.deepEqual(cleanup(db), { sessions: 2, guests: 1 });

    const ids = (db.prepare("SELECT id FROM users").all() as { id: string }[]).map((r) => r.id).sort();
    assert.deepEqual(ids, [active.user.id, user.user.id].sort());
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM entries").get() as { n: number }).n, 0);
  });
});
