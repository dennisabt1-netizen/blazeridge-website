# BlazeRidge – Website

Statische Website von BlazeRidge (TikTok [@blazeridge](https://www.tiktok.com/@blazeridge)), ausgeliefert über GitHub Pages unter https://blazeridge.de. Kein Build-Schritt: Dateien im Branch `main` sind live.

## Seiten

- `index.html` – Startseite: Laptop-Scrollszene (96 Einzelbilder in `media/laptop/`), Videos, aktuelles Video, Serien.
- `shop.html`, `danke.html` – Shop mit Stripe Payment Links; Auslieferung über die Supabase-Function `deliver` (`SETUP-SHOP.md`). `js/shop-guard.js` pausiert den Sofort-Kauf, wenn die Auslieferung nicht antwortet.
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
- Preise oder Leistungen geändert? `shop.html`, `agb.html` und `supabase/functions/deliver/index.ts` gemeinsam anpassen.
