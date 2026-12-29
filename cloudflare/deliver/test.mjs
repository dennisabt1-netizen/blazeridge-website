// Lokaler Test ohne Cloudflare-Konto und ohne echtes Stripe: node cloudflare/deliver/test.mjs
import assert from "node:assert/strict";
import worker, { makeToken } from "./worker.js";

const SECRET = "rk_test_dummy";
const NOW = Math.floor(Date.now() / 1000);
const SESSIONS = {
  cs_test_paid: { payment_status: "paid", currency: "eur", payment_link: "plink_1Ubs3pJ80ahw41gOYGybJRUC", amount_total: 1900, created: NOW - 60 },
  cs_test_open: { payment_status: "unpaid", currency: "eur", payment_link: "plink_1Ubs3pJ80ahw41gOYGybJRUC", amount_total: 1900, created: NOW - 60 },
  cs_test_wrongamount: { payment_status: "paid", currency: "eur", payment_link: "plink_1Ubs3pJ80ahw41gOYGybJRUC", amount_total: 100, created: NOW - 60 },
  cs_test_service: { payment_status: "paid", currency: "eur", payment_link: "plink_1Ubs3sJ80ahw41gOTuIcW9vP", amount_total: 39000, created: NOW - 60 },
  cs_test_missingfile: { payment_status: "paid", currency: "eur", payment_link: "plink_1Ubs3qJ80ahw41gOkjdxV43Z", amount_total: 3900, created: NOW - 60 },
  cs_test_old: { payment_status: "paid", currency: "eur", payment_link: "plink_1Ubs3pJ80ahw41gOYGybJRUC", amount_total: 1900, created: NOW - 31 * 86400 },
};
let stripeCalls = 0;
globalThis.fetch = async (u, opts) => {
  stripeCalls++;
  assert.equal(opts.headers.Authorization, "Bearer " + SECRET);
  const id = String(u).split("/").pop();
  if (id === "cs_test_keyfehler") return new Response("{}", { status: 401 });
  if (id === "cs_test_ausfall") throw new Error("netz");
  const s = SESSIONS[id];
  return s ? new Response(JSON.stringify(s), { status: 200 }) : new Response("{}", { status: 404 });
};
const files = { "producer.zip": new Uint8Array([80, 75, 3, 4, 1, 2, 3]) };
const SHOP_FILES = {
  async head(k) { return files[k] ? { size: files[k].length } : null; },
  async get(k) { return files[k] ? { body: new Blob([files[k]]).stream(), size: files[k].length } : null; },
};
const env = { STRIPE_SECRET_KEY: SECRET, SHOP_FILES };
const W = "https://blazeridge-deliver.example.workers.dev";
const call = (path, e = env, init = {}) => worker.fetch(new Request(W + path, { headers: { origin: "https://blazeridge.de" }, ...init }), e);

// Health
let r = await call("/?health=1");
assert.deepEqual(await r.json(), { ok: true, ready: true });
r = await call("/?health=1", {});
assert.deepEqual(await r.json(), { ok: true, ready: false });
assert.equal(r.headers.get("access-control-allow-origin"), "https://blazeridge.de");

// Ungültige / fehlende Sitzung
assert.equal((await call("/?session_id=abc")).status, 400);
assert.equal((await call("/?session_id=cs_test_paid", {})).status, 503);
assert.equal((await call("/?session_id=cs_test_unknown")).status, 402);
assert.equal((await call("/?session_id=cs_test_open")).status, 402);
assert.equal((await call("/?session_id=cs_test_wrongamount")).status, 402);
r = await call("/?session_id=cs_test_service");
assert.equal(r.status, 200); assert.ok(!(await r.json()).url);
assert.equal((await call("/?session_id=cs_test_missingfile")).status, 404);

// Dienstfehler klingen nicht wie ungültige Zahlung
r = await call("/?session_id=cs_test_keyfehler");
assert.equal(r.status, 503); assert.match((await r.json()).message, /nicht betroffen/);
assert.equal((await call("/?session_id=cs_test_ausfall")).status, 502);
// Zu alter Kauf
assert.equal((await call("/?session_id=cs_test_old")).status, 410);
// CORS: www erlaubt, fremde Herkunft bekommt die Hauptdomain
r = await worker.fetch(new Request(W + "/?health=1", { headers: { origin: "https://www.blazeridge.de" } }), env);
assert.equal(r.headers.get("access-control-allow-origin"), "https://www.blazeridge.de");
r = await worker.fetch(new Request(W + "/?health=1", { headers: { origin: "https://boese.example" } }), env);
assert.equal(r.headers.get("access-control-allow-origin"), "https://blazeridge.de");

// Gültiger Kauf -> Link -> Datei
r = await call("/?session_id=cs_test_paid");
assert.equal(r.status, 200);
const body = await r.json();
assert.equal(body.name, "producer.zip");
const link = new URL(body.url);
assert.equal(link.origin, W); assert.equal(link.pathname, "/download");
r = await call(link.pathname + link.search);
assert.equal(r.status, 200);
assert.equal(r.headers.get("content-disposition"), 'attachment; filename="producer.zip"');
assert.deepEqual(new Uint8Array(await r.arrayBuffer()), files["producer.zip"]);

// Manipulierter Link: keine Stripe-Abfrage vor der Signaturprüfung
const before = stripeCalls;
const bad = new URL(link); bad.searchParams.set("t", "0".repeat(64));
assert.equal((await call(bad.pathname + bad.search)).status, 403);
assert.equal(stripeCalls, before, "gefälschter Token darf Stripe nicht aufrufen");
const otherFile = new URL(link); otherFile.searchParams.set("p", "studio.zip");
assert.equal((await call(otherFile.pathname + otherFile.search)).status, 403);
const evil = new URL(link); evil.searchParams.set("p", "../geheim.zip");
assert.equal((await call(evil.pathname + evil.search)).status, 400);
const longer = new URL(link); longer.searchParams.set("e", String(Number(link.searchParams.get("e")) + 9999));
assert.equal((await call(longer.pathname + longer.search)).status, 403);
// Token einer anderen Sitzung gilt nicht
const other = new URL(link); other.searchParams.set("s", "cs_test_service");
assert.equal((await call(other.pathname + other.search)).status, 403);
// Abgelaufen -> zurück zur Danke-Seite, die einen frischen Link holt
const past = NOW - 5;
const oldTok = await makeToken(SECRET, "cs_test_paid", "producer.zip", past);
r = await call(`/download?s=cs_test_paid&p=producer.zip&e=${past}&t=${oldTok}`);
assert.equal(r.status, 302);
assert.equal(r.headers.get("location"), "https://blazeridge.de/danke.html?session_id=cs_test_paid");
// Unbekanntes Ziel, falsche Methode
assert.equal((await call("/x")).status, 404);
assert.equal((await call("/", env, { method: "POST" })).status, 405);
assert.equal((await call("/", env, { method: "OPTIONS" })).status, 204);

console.log("Alle Tests bestanden. Stripe-Abrufe (gemockt):", stripeCalls);
