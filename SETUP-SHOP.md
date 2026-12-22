# Shop-Lieferung

> **Neu seit 02.12.2026:** Die Lieferung läuft über einen Cloudflare Worker (`cloudflare/deliver/`) mit privatem R2-Bucket statt über die Supabase-Function `deliver`. Grund: Das Supabase-Projekt war pausiert und nicht mehr auflösbar; Käufer hätten bezahlt und nichts bekommen. Die alten Abschnitte weiter unten gelten nur noch für die Geschichte. Login/Konto nutzen weiterhin Supabase (`js/auth-config.js`), das ist davon getrennt.

## Einrichtung (einmalig, Dennis)

Geheimnisse nie committen und nie in einen Chat schreiben.

1. **Cloudflare-Konto** anlegen (kostenloser Tarif reicht). R2 aktivieren (10 GB frei; Cloudflare verlangt dafür ggf. eine Zahlungsmethode, Kosten fallen im Freikontingent nicht an).
2. **Bucket** `blazeridge-shop-downloads` anlegen (privat, kein öffentlicher Zugriff) und die vier ZIPs hochladen: `starter.zip`, `producer.zip`, `studio.zip`, `video-briefing-set.zip`.
3. **Stripe-Schlüssel**: Im Stripe-Dashboard einen *eingeschränkten* Schlüssel anlegen, nur „Checkout Sessions: Read“.
4. **Worker deployen** (im Ordner `cloudflare/deliver`):
   ```
   npx wrangler login
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler deploy
   ```
   Die ausgegebene Adresse (z. B. `https://blazeridge-deliver.<konto>.workers.dev`) in `js/shop-config.js` bei `deliverUrl` eintragen. Solange `deliverUrl` leer ist, pausiert `js/shop-guard.js` die Kauf-Buttons.
5. **Payment Links in Stripe** (je Produkt):
   - Erfolgsseite: `https://blazeridge.de/danke.html?session_id={CHECKOUT_SESSION_ID}`
   - Unter „Zustimmung“ die Annahme der AGB verlangen und im Hinweistext den Verzicht auf das Widerrufsrecht bei sofortigem Download aufnehmen (§ 356 Abs. 6 BGB in der Fassung seit 19.06.2026 für digitale Inhalte: ausdrückliche Zustimmung + Kenntnisbestätigung). Text vorher rechtlich prüfen.
   - Belege per E-Mail an Kunden einschalten.
6. **Auszahlung** in Stripe auf das Revolut-Business-Konto (IBAN) stellen.
7. **Test vor der Freigabe**: `https://<worker>/?health=1` muss `{"ok":true,"ready":true}` liefern (das prüft nur, ob Schlüssel und Bucket gesetzt sind, nicht ob der Schlüssel funktioniert). Deshalb danach **einen echten Live-Kauf** des günstigsten Pakets machen (Starter, 7 €) und danach selbst erstatten → `danke.html` zeigt „Datei laden“ → ZIP kommt an. Der Stripe-Testmodus taugt dafür nicht: Test-Links haben andere `plink_…`-IDs, und ein Live-Schlüssel kann keine `cs_test_…`-Sitzung lesen.
8. **Optional, gegen Missbrauch**: In Cloudflare unter Security → WAF eine Rate-Limiting-Regel für den Worker-Host setzen (z. B. 30 Anfragen pro Minute und IP).

Grenzen: Ein Kauf liefert 30 Tage lang neue Download-Links (danach per Mail). Erstattungen sperrt der Worker nicht automatisch – dafür bräuchte der Schlüssel zusätzlich Leserechte auf Charges.

Rechnungen erst mit Steuernummer bzw. Kleinunternehmer-ID (§ 34a UStDV).

## Wie der Worker prüft

- `GET /?health=1` – nur „eingerichtet ja/nein“, kein Stripe-Aufruf.
- `GET /?session_id=cs_...` – fragt die Sitzung bei Stripe ab: bezahlt, EUR, bekannter Payment Link, Betrag passt. Antwort: Download-Link, 10 Minuten gültig, mit HMAC-Signatur (aus dem Stripe-Geheimnis abgeleitet).
- `GET /download?s=&e=&t=` – prüft Ablauf, Signatur und noch einmal Stripe, dann Datei aus R2.
- Firmenvideo-Pilot bekommt nie eine Datei.
- Lokaler Test ohne Konten: `node cloudflare/deliver/test.mjs`

---

## Alter Stand (Supabase, bis 02.12.2026)

Die Seite `shop.html` und `danke.html` sind fertig. Bezahlte Dateien liegen absichtlich nicht im Website-Repo.

## Was im alten Shop war

`blazeridge-shop` liefert Dateien über `get.html`: der Browser lädt `d/<id>.bin`, entschlüsselt sie mit dem Schlüssel `k` aus der Adresse (AES-GCM) und speichert die Datei aus `d/catalog.json`. Das sind Haushalts-, Geld- und Tier-PDFs bzw. deren ZIPs. Dort gibt es kein Gratis-Echo, kein Creator-Kit, kein Video-Briefing und keinen Firmenvideo-Piloten.

## Dateien, die fehlen

Diese Namen müssen in den privaten Supabase-Bucket `shop-downloads` (Projekt `ubykffpdqvlhuijofmcu`), nicht nach GitHub:

- `starter.zip` — Wissensclips-Vorlagen und Szenenplan (7 €)
- `producer.zip` — Starter plus KI-Erklärvideos und Produktionsboard (19 €)
- `studio.zip` — Producer plus 2D-Serienbibel, Folge 1, Storyboard (39 €)
- `video-briefing-set.zip` — Briefing, Module Software/Produkt/Dienstleistung, Abnahmecheckliste, Terminbuch-Beispiel (12 €)

Der Firmenvideo-Pilot (390 €) ist eine Dienstleistung und braucht keine Datei. Das Gratis-Muster liegt öffentlich unter `downloads/warum-gibt-es-ein-echo.html`, weil es 0 € kostet. Im alten Shop gab es diese Datei nicht; sie ist ein kurzes Textbeispiel nur für diesen Button.

## Geheimnis, das du selbst setzt

Nicht committen, nicht in den Chat einer fremden Person:

1. Im Stripe-Dashboard einen eingeschränkten Schlüssel anlegen, der Checkout-Sitzungen lesen darf.
2. `supabase secrets set STRIPE_SECRET_KEY=sk_... --project-ref ubykffpdqvlhuijofmcu`
3. `supabase functions deploy deliver --no-verify-jwt --project-ref ubykffpdqvlhuijofmcu` aus `supabase/functions/deliver`. Ohne `--no-verify-jwt` blockiert das Gateway den Aufruf, weil die Seite den Publishable-Key nutzt und die Function die Zahlung selbst bei Stripe prüft.
4. Bucket `shop-downloads` anlegen, öffentlich aus, die vier ZIPs hochladen.
5. In `js/shop-config.js` nur die Function-URL eintragen: `https://ubykffpdqvlhuijofmcu.supabase.co/functions/v1/deliver`
6. Bei jedem Payment Link als Erfolgsseite setzen: `https://blazeridge.de/danke.html?session_id={CHECKOUT_SESSION_ID}`

`SUPABASE_SERVICE_ROLE_KEY` setzt Supabase in der Function selbst. Der gehört ebenfalls nicht ins Frontend.

## Stand 2026-11-15

- Bucket `shop-downloads` angelegt (privat, nur ZIP, max. 50 MB), die vier ZIPs liegen drin. Anonym weder lesbar noch listbar.
- Function `deliver` deployt (verify_jwt aus). Zuordnung über die Payment-Link-ID der Checkout-Sitzung, Betrag wird zusätzlich geprüft. Der Firmenvideo-Pilot bekommt nie eine Datei.
- `js/shop-config.js` zeigt auf die Function.
- Offen: Secret `STRIPE_SECRET_KEY` (eingeschränkter Schlüssel, nur „Checkout Sessions: Read“). Bis dahin antwortet die Function mit 503 „Lieferung ist noch nicht eingerichtet.“
