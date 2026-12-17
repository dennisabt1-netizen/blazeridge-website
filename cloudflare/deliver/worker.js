/* ============================================================================
 * BLAZERIDGE – Shop-Lieferung (Cloudflare Worker, ersetzt Supabase "deliver")
 * ----------------------------------------------------------------------------
 * Ablauf:
 *   1. Stripe leitet nach der Zahlung auf danke.html?session_id=cs_... weiter.
 *   2. danke.html fragt  GET <worker>/?session_id=cs_...
 *      Der Worker prüft die Sitzung bei Stripe (bezahlt, EUR, Payment Link,
 *      Betrag) und antwortet mit einem Download-Link, der 10 Minuten gilt.
 *   3. GET <worker>/download?s=cs_...&e=<ablauf>&t=<signatur> liefert die
 *      Datei aus dem privaten R2-Bucket.
 *   GET <worker>/?health=1 meldet nur, ob der Dienst eingerichtet ist
 *   (für js/shop-guard.js). Kein Stripe-Aufruf, keine Kundendaten.
 *
 * Geheimnis (nie committen):  wrangler secret put STRIPE_SECRET_KEY
 *   Eingeschränkter Stripe-Schlüssel, nur "Checkout Sessions: Read".
 * Bucket-Bindung SHOP_FILES: siehe wrangler.toml.
 * Anleitung: SETUP-SHOP.md
 * ========================================================================== */

// Zuordnung über die Payment-Link-ID; der Betrag (Cent) wird zusätzlich geprüft.
export const FILES = {
  plink_1Ubs3oJ80ahw41gOkrK4Aab9: { name: "starter.zip", path: "starter.zip", amount: 700 },
  plink_1Ubs3pJ80ahw41gOYGybJRUC: { name: "producer.zip", path: "producer.zip", amount: 1900 },
  plink_1Ubs3qJ80ahw41gOkjdxV43Z: { name: "studio.zip", path: "studio.zip", amount: 3900 },
  plink_1Ubs3rJ80ahw41gO8631kIIh: { name: "video-briefing-set.zip", path: "video-briefing-set.zip", amount: 1200 },
  // Firmenvideo-Pilot (390 €): Dienstleistung, niemals eine Datei.
  plink_1Ubs3sJ80ahw41gOTuIcW9vP: { service: true, amount: 39000 },
};

const ORIGINS = ["https://blazeridge.de", "https://www.blazeridge.de"];
const LINK_SECONDS = 600; // Gültigkeit des Download-Links
const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]+$/;
const MAIL = "einkaufnow@outlook.de";
const MAX_AGE_DAYS = 30; // Danach nur noch per Mail-Support (geteilte Danke-Links laufen aus)
const PATHS = new Set(Object.values(FILES).filter((f) => f.path).map((f) => f.path));

function cors(req) {
  const origin = req.headers.get("origin") || "";
  return {
    "access-control-allow-origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "content-type",
    vary: "origin",
  };
}

function json(req, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(req) },
  });
}

const enc = new TextEncoder();

// Signaturschlüssel wird aus dem Stripe-Geheimnis abgeleitet: kein zweites Secret nötig.
async function signingKey(secret) {
  const base = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const derived = await crypto.subtle.sign("HMAC", base, enc.encode("blazeridge-download-v1"));
  return crypto.subtle.importKey("raw", derived, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex) {
  if (!/^[0-9a-f]{64}$/.test(hex)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function makeToken(secret, sessionId, path, expires) {
  const key = await signingKey(secret);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(sessionId + "|" + path + "|" + expires)));
}

async function checkToken(secret, sessionId, path, expires, token) {
  const sig = fromHex(token);
  if (!sig) return false;
  const key = await signingKey(secret);
  // verify() vergleicht in konstanter Zeit.
  return crypto.subtle.verify("HMAC", key, sig, enc.encode(sessionId + "|" + path + "|" + expires));
}

// Prüft die Stripe-Sitzung. Gibt { item } oder { status, message } zurück.
async function paidItem(env, sessionId) {
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions/" + sessionId, {
    headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY },
  });
  // Nur "Sitzung unbekannt" ist ein Kundenfehler. Falscher Schlüssel, Rate-Limit oder
  // Stripe-Ausfall sind Dienstfehler und dürfen nicht wie eine ungültige Zahlung klingen.
  if (res.status === 404) return { status: 402, message: "Stripe erkennt diese Zahlung nicht." };
  if (!res.ok) return { status: 503, message: "Der Download-Dienst hat gerade ein Problem. Deine Zahlung ist davon nicht betroffen. Lade die Seite in ein paar Minuten neu oder schreib an " + MAIL + "." };
  const session = await res.json();
  if (session.payment_status !== "paid" || session.currency !== "eur") {
    return { status: 402, message: "Diese Zahlung ist nicht abgeschlossen." };
  }
  const created = Number(session.created || 0);
  if (!created || created < Math.floor(Date.now() / 1000) - MAX_AGE_DAYS * 86400) {
    return { status: 410, message: "Dieser Kauf ist älter als " + MAX_AGE_DAYS + " Tage. Schreib an " + MAIL + " mit Kaufdatum und Produkt, du bekommst die Datei per E-Mail." };
  }
  const item = typeof session.payment_link === "string" ? FILES[session.payment_link] : undefined;
  if (!item) return { status: 404, message: "Zu diesem Kauf gibt es keine Datei." };
  if (session.amount_total !== item.amount) {
    return { status: 402, message: "Der bezahlte Betrag passt nicht zum Produkt." };
  }
  return { item };
}

async function handleLink(req, env, url) {
  const sessionId = url.searchParams.get("session_id") || "";
  if (!SESSION_RE.test(sessionId)) return json(req, 400, { message: "Die Sitzungsnummer fehlt oder ist ungültig." });
  if (!env.STRIPE_SECRET_KEY) return json(req, 503, { message: "Lieferung ist noch nicht eingerichtet." });
  if (!env.SHOP_FILES) return json(req, 503, { message: "Speicher ist noch nicht verbunden." });

  const check = await paidItem(env, sessionId);
  if (!check.item) return json(req, check.status, { message: check.message });
  const item = check.item;
  if (item.service) return json(req, 200, { message: "Firmenvideo-Pilot: kein Download. Fragen an " + MAIL + "." });

  const head = await env.SHOP_FILES.head(item.path);
  if (!head) return json(req, 404, { message: "Die Datei " + item.name + " liegt noch nicht im privaten Speicher." });

  const expires = Math.floor(Date.now() / 1000) + LINK_SECONDS;
  const token = await makeToken(env.STRIPE_SECRET_KEY, sessionId, item.path, expires);
  const link = new URL("/download", url.origin);
  link.searchParams.set("s", sessionId);
  link.searchParams.set("p", item.path);
  link.searchParams.set("e", String(expires));
  link.searchParams.set("t", token);
  return json(req, 200, { url: link.toString(), name: item.name });
}

async function handleDownload(req, env, url) {
  const sessionId = url.searchParams.get("s") || "";
  const path = url.searchParams.get("p") || "";
  const expires = Number(url.searchParams.get("e") || "0");
  const token = url.searchParams.get("t") || "";
  const plain = (status, text) =>
    new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

  if (!env.STRIPE_SECRET_KEY || !env.SHOP_FILES) return plain(503, "Lieferung ist noch nicht eingerichtet.");
  if (!SESSION_RE.test(sessionId) || !PATHS.has(path) || !Number.isInteger(expires) || expires <= 0) {
    return plain(400, "Ungültiger Download-Link.");
  }
  if (expires < Math.floor(Date.now() / 1000)) {
    const again = new URL("https://blazeridge.de/danke.html");
    again.searchParams.set("session_id", sessionId);
    return Response.redirect(again.toString(), 302); // Danke-Seite holt einen frischen Link
  }
  // Erst die Signatur (ohne Stripe), damit gefälschte Links keine Stripe-Abfragen auslösen.
  if (!(await checkToken(env.STRIPE_SECRET_KEY, sessionId, path, expires, token))) {
    return plain(403, "Ungültiger Download-Link.");
  }
  // Dann erneut bei Stripe: Zahlung, Alter und Produkt müssen weiter passen.
  const check = await paidItem(env, sessionId);
  if (!check.item || check.item.service || check.item.path !== path) {
    return plain(check.status || 404, check.message || "Kein Download für diesen Kauf.");
  }
  const item = check.item;

  const obj = await env.SHOP_FILES.get(item.path);
  if (!obj) return plain(404, "Die Datei " + item.name + " liegt noch nicht im privaten Speicher.");
  const headers = new Headers({
    "content-type": "application/zip",
    "content-disposition": 'attachment; filename="' + item.name + '"',
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  });
  if (obj.size != null) headers.set("content-length", String(obj.size));
  return new Response(obj.body, { status: 200, headers });
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    if (req.method !== "GET") return json(req, 405, { message: "Nur GET." });
    const url = new URL(req.url);
    try {
      if (url.pathname === "/download") return await handleDownload(req, env, url);
      if (url.pathname === "/" || url.pathname === "") {
        if (url.searchParams.get("health") === "1") {
          return json(req, 200, { ok: true, ready: Boolean(env.STRIPE_SECRET_KEY && env.SHOP_FILES) });
        }
        return await handleLink(req, env, url);
      }
      return json(req, 404, { message: "Nicht gefunden." });
    } catch (err) {
      return json(req, 502, { message: "Der Download-Dienst hat gerade ein Problem. Deine Zahlung ist davon nicht betroffen. Schreib an " + MAIL + "." });
    }
  },
};
