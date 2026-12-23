# BlazeRidge – Website

Statische Website von BlazeRidge (TikTok [@blazeridge](https://www.tiktok.com/@blazeridge)), ausgeliefert über GitHub Pages unter https://blazeridge.de. Kein Build-Schritt: Dateien im Branch `main` sind live.

## Seiten

- `index.html` – Startseite: Laptop-Scrollszene (Bilder 1 bis 26 in `media/laptop/`), direkter Angebotslink, Videos und Serien.
- `shop.html` – „Sichtbar in 14 Tagen“ und Webdesign auf Anfrage. Der Paketlink öffnet eine E-Mail. Die Seite verschickt nichts und enthält keinen Checkout.
- `danke.html`, `js/shop-guard.js`, `js/shop-media.js` und die Auslieferungsfunktion bleiben für bisherige digitale Produkte erhalten. Die Angebotsseite lädt die Shop-Skripte nicht mehr.
- `design-test/` – Design-Test: iMac-Scrollszene und interaktiver Motion-Test. Eingaben bleiben im Browser.
- `webdesign/` – Webdesign-Showcase (gebautes Bundle, Quellprojekt liegt nicht in diesem Repo). `webdesign/legal.js` hängt die Rechtslinks an.
- `was-koennen-wir/` – Scroll-Effekte mit GSAP und Lenis.
- `login.html`, `registrieren.html`, `passwort.html`, `konto.html` – Anmeldung über Supabase Auth (`SETUP-LOGIN.md`).
- `impressum.html`, `datenschutz.html`, `agb.html`, `widerrufsbelehrung.html`, `widerruf.html` – Rechtliches. `widerruf.html` ist die Online-Widerrufsfunktion nach § 356a BGB; `withdrawalUrl` in `js/shop-config.js` schaltet den Online-Versand ein.
- `404.html`, `robots.txt`, `sitemap.xml`, `LIZENZEN.txt`.

## Gemeinsame Bausteine

- `site-menu.css`, `site-menu.js` – Drei-Striche-Menü. Die Link-Liste steht nur in `site-menu.js`.
- `site-bolts.js` – neongrüne Blitze beim Scrollen. `site-bg.css`, `auth.css`, `shop.css` – Stile der Unterseiten.
- `media/fonts/` – selbst gehostete Schriften, keine Abrufe bei Dritten.

## Wichtig für den Betrieb

- Supabase-Free-Projekte pausieren nach etwa einer Woche ohne Zugriffe. Dann funktionieren Login und Auslieferung nicht, bis das Projekt im Supabase-Dashboard wiederhergestellt ist.
- Neue Seite angelegt? In `sitemap.xml` und in der Link-Liste in `site-menu.js` eintragen.
- Bei Preisänderungen auch die Vorschautexte im Kopf von `shop.html` prüfen. Die drei Referenzplätze werden manuell bestätigt. Sobald sie belegt sind, den Hinweis und die Preisangaben aktualisieren.
- Bei einem neuen Webdesign-Export die Direktanfrage per E-Mail und den Verweis auf „Sichtbar in 14 Tagen“ im Quellprojekt übernehmen. Sowohl einen direkten Einstieg mit `/webdesign/anfrage/?paket=shop-experience` als auch die Paketauswahl nach einem Seitenwechsel testen.
- Vor einem erneuten Verkauf digitaler Produkte die Angebotsseite, Zahlungslinks, Bedingungen und die Auslieferung gemeinsam prüfen.
