/* ============================================================================
 * BLAZERIDGE – Design-Test (design-test/index.html)
 * ----------------------------------------------------------------------------
 * 1  Helfer
 * 2  Zeichenflächen in die Bildschirme einpassen
 * 3  Szene 1 „Einschalten“: Scroll-Fortschritt -> Zustand, Blitze hinter dem iMac
 * 4  Szene 2 „Studio“: Eingaben -> Live-Vorschau, Effekte, E-Mail-Link
 * 5  Abschnitte beim Hineinscrollen einblenden
 *
 * Sicherheit: Was Besucher eintippen, landet ausschließlich über textContent,
 * setAttribute und CSS-Variablen in der Seite, nie als HTML. Der Zustand lebt
 * nur im Arbeitsspeicher: keine Cookies, kein Speicher, keine Übertragung.
 * Keine Abhängigkeiten.
 * ========================================================================== */
(() => {
  'use strict';

  /* ---------- 1  Helfer ---------- */
  const doc = document;
  const $ = (sel, root) => (root || doc).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || doc).querySelectorAll(sel));
  const el = (tag, cls) => { const n = doc.createElement(tag); if (cls) n.className = cls; return n; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Teilstück: 0 vor a, 1 nach b, dazwischen gerade. */
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMotionChange = (fn) => {
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', fn);
    else if (reduceMQ.addListener) reduceMQ.addListener(fn);
  };


  /* ---------- 2  Zeichenflächen einpassen ---------- */
  // Jeder Bildschirm (.screen) enthält eine feste Zeichenfläche (.cv, z. B. 1280 × 800).
  // --s = Bildschirmbreite / Flächenbreite; das Layout ist damit auf jedem Gerät gleich.
  const fitScreen = (screen) => {
    const cv = screen.querySelector(':scope > .cv');
    const w = screen.clientWidth;
    if (!cv || !w) return;
    cv.style.setProperty('--s', (w / Number(cv.dataset.w || 1280)).toFixed(5));
    cv.classList.add('is-fit');
    // Mini-Website: auf schmalen Bildschirmen größere Schrift
    if (cv.id === 'dtMini') cv.classList.toggle('is-small', w < 560);
  };
  const screens = $$('.screen');
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver((entries) => entries.forEach((e) => fitScreen(e.target)));
    screens.forEach((s) => ro.observe(s));
  } else {
    window.addEventListener('resize', () => screens.forEach(fitScreen));
  }
  screens.forEach(fitScreen);


  /* ---------- 3  Szene 1 „Einschalten“ ---------- */
  (() => {
    const section = $('#einschalten'), stage = $('#dtStage');
    if (!section || !stage) return;
    const head = $('#dtHead'), rig = $('#dtRig'), imac = $('#dtImac'), screen = $('#dtScreen'), mini = $('#dtMini');
    const halo = $('#dtHalo'), deskGlow = $('#dtDeskGlow'), roomFlash = $('#dtFlash'), canvas = $('#dtBolts');
    const back = $('#mBack'), off = $('#mOff'), white = $('#mWhite'), boot = $('#mBoot'), lg1 = $('#mLg1'), lg2 = $('#mLg2'), lg3 = $('#mLg3');
    const load = $('#mLoad'), bootTxt = $('#mBootTxt'), site = $('#mSite'), scroller = $('#mScroll'), thumb = $('#mThumb');
    const youBg = $('#mYou'), you = $('#dtYou'), go = $('#dtGo');
    // alles, was das Skript mit Inline-Stilen steuert (wird bei „weniger Bewegung“ wieder geleert)
    const styled = [head, rig, halo, deskGlow, back, off, white, boot, lg1, lg2, lg3, load, bootTxt, site, scroller, thumb, youBg, you, go, canvas];

    let active = false;        // Scroll-Szene läuft (nicht bei „weniger Bewegung“)
    let visible = false;       // Bühne ist im Fenster
    let raf = 0, sleep = 0, smooth = 0, primed = false, geo = null;
    let armed = true;          // der große Einschlag ist scharf
    let nextIdle = 0;          // Zeitpunkt des nächsten Leerlauf-Blitzes

    // Stil nur schreiben, wenn sich der Wert geändert hat
    const memo = new WeakMap();
    const put = (node, prop, value) => {
      let m = memo.get(node);
      if (!m) { m = {}; memo.set(node, m); }
      if (m[prop] === value) return;
      m[prop] = value;
      node.style[prop] = value;
    };
    const flag = (node, cls, on) => { if (node.classList.contains(cls) !== on) node.classList.toggle(cls, on); };

    const offsetTo = (node, ancestor) => {
      let x = 0, y = 0;
      while (node && node !== ancestor) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
      return { x, y };
    };

    /** Maße der Bühne und die drei Kamera-Stellungen A (Start), B (Bildschirm an), C (im Bildschirm). */
    function measure() {
      const W = stage.clientWidth, H = stage.clientHeight;
      const rw = rig.offsetWidth, rh = imac.offsetHeight;
      const so = offsetTo(screen, rig), sw = screen.offsetWidth, sh = screen.offsetHeight;
      if (!W || !H || !rw || !sw) return;
      const ox = so.x + sw / 2, oy = so.y + sh / 2;                 // Bildschirmmitte im iMac

      // A: kleiner, unter der Überschrift
      const headBottom = head.offsetTop + head.offsetHeight;
      const gap = Math.max(18, H * 0.03), bottomPad = Math.max(20, H * 0.035);
      const avail = H - bottomPad - headBottom - gap;
      const sA = clamp(avail / rh, 0.45, 1);
      const tyA = headBottom + gap + Math.max(0, avail - sA * rh) * 0.25;
      // B: volle Größe, mittig unter der Kopfzeile
      const tyB = 74 + Math.max(0, H - 74 - 18 - rh) / 2;
      // C: der Bildschirm füllt das Fenster (Rechnung wie im Finale von „Was können wir“)
      const sC = Math.max(W / sw, H / sh) * 1.02;

      geo = {
        W, H, ox, oy, sA, sC,
        cA: { x: W / 2, y: tyA + sA * oy },
        cB: { x: W / 2, y: tyB + oy },
        cC: { x: W / 2, y: H / 2 },
        // Rechteck des iMac in Stellung B (für die Blitze)
        box: { top: tyB, bottom: tyB + rh, left: (W - rw) / 2, right: (W + rw) / 2 }
      };
      canvas.width = W; canvas.height = H;
      rig.classList.add('is-set');
    }

    /** Alle Zustände aus dem Fortschritt p (0..1) berechnen. Läuft vorwärts wie rückwärts gleich. */
    function render(p) {
      const g = geo;
      if (!g) return;

      // 0.00–0.10  Überschrift
      const hA = 1 - seg(p, 0.035, 0.095);
      put(head, 'opacity', hA.toFixed(3));
      put(head, 'transform', 'translate3d(0,' + (-(1 - hA) * 34).toFixed(1) + 'px,0)');
      put(head, 'visibility', hA <= 0 ? 'hidden' : 'visible');

      // Kamera: A -> B beim Einschalten, B -> C als Fahrt in den Bildschirm
      const eA = easeInOut(seg(p, 0.06, 0.2)), eZ = easeInOut(seg(p, 0.64, 0.9));
      let S, cx, cy;
      if (eZ <= 0) {
        S = lerp(g.sA, 1, eA); cx = lerp(g.cA.x, g.cB.x, eA); cy = lerp(g.cA.y, g.cB.y, eA);
      } else {
        S = Math.pow(g.sC, eZ);                                      // gleichmäßig empfundene Vergrößerung
        const f = (S - 1) / (g.sC - 1);
        cx = lerp(g.cB.x, g.cC.x, f); cy = lerp(g.cB.y, g.cC.y, f);
      }
      put(rig, 'transform', 'translate3d(' + (cx - S * g.ox).toFixed(2) + 'px,' + (cy - S * g.oy).toFixed(2) + 'px,0) scale(' + S.toFixed(4) + ')');

      // 0.10–0.20  Einschalten: Linie waagerecht, dann senkrecht, Flackern, Licht blüht auf
      const l1 = seg(p, 0.10, 0.135), l2 = seg(p, 0.135, 0.168), fade = seg(p, 0.168, 0.21);
      let wo = p < 0.10 ? 0 : 1 - fade;
      put(white, 'transform', 'scale(' + easeOut(l1).toFixed(4) + ',' + lerp(0.008, 1, l2 * l2 * l2).toFixed(4) + ')');
      put(white, 'opacity', wo.toFixed(3));
      put(off, 'opacity', (1 - seg(p, 0.15, 0.168)).toFixed(3));
      const lit = seg(p, 0.15, 0.22), haloO = lit * (1 - seg(p, 0.66, 0.8));
      put(halo, 'opacity', haloO.toFixed(3));
      put(halo, 'visibility', haloO <= 0 ? 'hidden' : 'visible');
      put(deskGlow, 'opacity', lit.toFixed(3));
      flag(imac, 'is-on', p >= 0.15);

      // 0.20–0.32  Start-Bild: Zeichen zeichnet sich, Ladebalken läuft
      const bootO = seg(p, 0.17, 0.2) * (1 - seg(p, 0.305, 0.33));
      put(boot, 'opacity', bootO.toFixed(3));
      put(boot, 'visibility', bootO <= 0 ? 'hidden' : 'visible');
      put(lg1, 'transform', 'scaleX(' + seg(p, 0.2, 0.228).toFixed(3) + ')');
      put(lg2, 'transform', 'scaleX(' + seg(p, 0.228, 0.256).toFixed(3) + ')');
      put(lg3, 'transform', 'scaleX(' + seg(p, 0.256, 0.272).toFixed(3) + ')');
      put(load, 'transform', 'scaleX(' + seg(p, 0.215, 0.305).toFixed(3) + ')');
      put(bootTxt, 'opacity', seg(p, 0.205, 0.235).toFixed(3));

      // 0.32–0.62  Mini-Website: Einlauf, dann rollt sie im Bildschirm zu den Paketen
      const siteO = seg(p, 0.31, 0.335);
      put(site, 'opacity', siteO.toFixed(3));
      put(site, 'visibility', siteO <= 0 || p > 0.66 ? 'hidden' : 'visible');
      flag(mini, 'is-site', p >= 0.325);
      flag(mini, 'is-pk', p >= 0.5);
      flag(mini, 'is-live', p > 0.3 && p < 0.66);
      const roll = easeInOut(seg(p, 0.455, 0.55));
      put(scroller, 'transform', 'translate3d(0,' + (-800 * roll).toFixed(1) + 'px,0)');
      put(thumb, 'transform', 'translate3d(0,' + (roll * 100).toFixed(1) + '%,0)');

      // 0.60–0.90  Tafel „Jetzt du.“ schiebt sich auf den Bildschirm, Kamera fährt hinein.
      // Der Text (.dt-you) liegt scharf über dem Bildschirm und wird deckungsgleich mitskaliert.
      put(youBg, 'transform', 'translate3d(0,' + ((1 - easeOut(seg(p, 0.585, 0.645))) * 101).toFixed(2) + '%,0)');
      put(back, 'visibility', p > 0.66 ? 'hidden' : 'visible');            // liegt dann vollständig unter der Tafel
      const youO = seg(p, 0.615, 0.665);
      put(you, 'opacity', youO.toFixed(3));
      put(you, 'visibility', youO <= 0 ? 'hidden' : 'visible');
      put(you, 'transform', 'translate3d(' + (cx - g.W / 2).toFixed(2) + 'px,' + (cy - g.H / 2).toFixed(2) + 'px,0) scale(' + (S / g.sC).toFixed(4) + ')');

      // 0.90–1.00  Knopf „Zum Design-Test“
      const goO = seg(p, 0.88, 0.95);
      put(go, 'opacity', goO.toFixed(3));
      put(go, 'transform', 'translate3d(0,' + ((1 - goO) * 16).toFixed(1) + 'px,0)');
      const live = p > 0.9;
      flag(you, 'is-live', live);
      if (go.tabIndex !== (live ? 0 : -1)) go.tabIndex = live ? 0 : -1;
    }

    /* --- neongrüne Blitze hinter dem iMac (Zeichenlogik wie site-bolts.js) --- */
    const ctx = canvas.getContext('2d');
    let bolts = [], dirty = false;
    function jag(x1, y1, x2, y2, d, out, n) {
      if (n <= 0 || d < 2) { out.push([x2, y2]); return; }
      const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * d, my = (y1 + y2) / 2 + (Math.random() - 0.5) * d * 0.3;
      jag(x1, y1, mx, my, d / 2, out, n - 1); jag(mx, my, x2, y2, d / 2, out, n - 1);
    }
    function spawn(x1, y1, x2, y2, power) {
      const len = Math.hypot(x2 - x1, y2 - y1), pts = [[x1, y1]];
      jag(x1, y1, x2, y2, len * 0.3, pts, 7);
      const br = [];
      for (let k = 0; k < 1 + Math.random() * 3; k++) {
        const p = pts[Math.floor(pts.length * (0.2 + Math.random() * 0.6))], b = [p];
        const a = Math.atan2(y2 - y1, x2 - x1) + (Math.random() - 0.5) * 1.5, d = len * (0.12 + Math.random() * 0.22);
        jag(p[0], p[1], p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, d * 0.35, b, 5); br.push(b);
      }
      bolts.push({ pts, br, life: 0, max: 16 + Math.random() * 18, w: power });
    }
    const line = (p) => { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.stroke(); };
    function drawBolts() {
      if (!bolts.length && !dirty) return;
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H); dirty = bolts.length > 0;
      put(canvas, 'visibility', dirty ? 'visible' : 'hidden');          // leere Fläche gar nicht erst mitzeichnen lassen
      ctx.lineCap = ctx.lineJoin = 'round';
      for (let n = bolts.length - 1; n >= 0; n--) {
        const b = bolts[n];
        if (++b.life > b.max) { bolts.splice(n, 1); continue; }
        const t = b.life / b.max, a = (1 - t) * (1 - t) * (Math.random() < 0.25 ? 0.35 : 1);
        ctx.shadowColor = '#39FF7A'; ctx.shadowBlur = 30;
        ctx.strokeStyle = 'rgba(57,255,122,' + (0.55 * a) + ')'; ctx.lineWidth = 9 * b.w; line(b.pts);
        ctx.strokeStyle = 'rgba(57,255,122,' + (0.28 * a) + ')'; ctx.lineWidth = 4 * b.w; b.br.forEach(line);
        ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(225,255,235,' + (0.9 * a) + ')'; ctx.lineWidth = 2 * b.w; line(b.pts);
        ctx.lineWidth = 1; b.br.forEach(line);
      }
    }
    const glow = (peak, ms) => {
      if (roomFlash.animate) roomFlash.animate([{ opacity: peak }, { opacity: peak * 0.2, offset: 0.18 }, { opacity: peak * 0.7, offset: 0.3 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
    };
    /** Leerlauf: ein einzelner Einschlag irgendwo im Raum. */
    function idleBolt() {
      const g = geo; if (!g) return;
      const x1 = g.W * (0.04 + Math.random() * 0.92), x2 = x1 + (Math.random() - 0.5) * g.W * 0.3;
      spawn(x1, -10, x2, g.H * (0.4 + Math.random() * 0.45), 0.55 + Math.random() * 0.45);
      glow(0.3, 420);
    }
    /** Der Moment des Einschaltens: kräftiger Einschlag von oben hinter das Gerät, der Raum leuchtet grün auf. */
    function strike() {
      const g = geo; if (!g) return;
      const tx = g.W / 2, ty = lerp(g.box.top, g.box.bottom, 0.3);
      spawn(g.W * (0.58 + Math.random() * 0.3), -10, tx + g.W * 0.06, ty, 1.5);
      spawn(g.W * (0.12 + Math.random() * 0.3), -10, tx - g.W * 0.06, ty, 1.2);
      spawn(g.W * 0.98, g.H * 0.12, g.box.right - (g.box.right - g.box.left) * 0.2, ty, 0.9);
      glow(0.95, 760);
    }
    function storm(now, p) {
      if (armed && p >= 0.15) { armed = false; if (p < 0.27) strike(); }
      else if (!armed && p < 0.11) armed = true;
      if (p < 0.6 && now > nextIdle) {
        if (nextIdle && !doc.documentElement.classList.contains('motion-off')) idleBolt();
        nextIdle = now + 2400 + Math.random() * 4200;
      }
      drawBolts();
    }

    function tick(now) {
      raf = 0;
      if (!active || !visible || doc.hidden) return;
      const total = section.offsetHeight - stage.offsetHeight;
      const target = total > 0 ? clamp(-section.getBoundingClientRect().top / total) : 0;
      if (!primed) { primed = true; smooth = target; }        // beim Laden mitten in der Szene: nicht erst hinfahren
      smooth += (target - smooth) * 0.14;
      if (Math.abs(target - smooth) < 0.0004) smooth = target;
      render(smooth);
      storm(now, smooth);
      // Steht alles still, schläft die Schleife bis zum nächsten Scrollen bzw. Leerlauf-Blitz.
      if (smooth === target && !bolts.length && !dirty) {
        if (smooth < 0.6) sleep = setTimeout(kick, Math.max(60, nextIdle - now));
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    function kick() {
      clearTimeout(sleep); sleep = 0;
      if (!raf && active && visible && !doc.hidden) raf = requestAnimationFrame(tick);
    }

    /** Scroll-Szene an oder aus (aus = ruhiger Aufbau aus dem Stylesheet). */
    function setMode() {
      const on = !reduceMQ.matches;
      if (on === active) return;
      active = on;
      if (on) { measure(); kick(); return; }
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      clearTimeout(sleep); sleep = 0;
      bolts = []; dirty = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
      styled.forEach((n) => { n.removeAttribute('style'); memo.delete(n); });
      go.removeAttribute('tabindex');
      rig.classList.remove('is-set');
      mini.classList.remove('is-site', 'is-pk', 'is-live');
      you.classList.remove('is-live');
      imac.classList.remove('is-on');
    }

    // „Zum Design-Test“: weich zum Studio rollen und den Fokus dorthin mitnehmen
    go.addEventListener('click', (e) => {
      const studio = $('#studio'), title = $('#st-title');
      if (!studio) return;
      e.preventDefault();
      studio.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: 'start' });
      if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
      if (window.history && history.replaceState) history.replaceState(null, '', '#studio');
    });

    new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; kick(); }).observe(stage);
    window.addEventListener('scroll', kick, { passive: true });
    doc.addEventListener('visibilitychange', kick);
    let resizeTimer = 0;
    const remeasure = () => { if (active) { measure(); kick(); } };
    // Ändert sich die Fensterhöhe (Drehen, Tastatur), bleibt man an derselben Stelle der Seite.
    let keepP = null, anchor = null, anchorFrac = 0;
    const mark = () => {
      const total = section.offsetHeight - stage.offsetHeight, y = window.scrollY - section.offsetTop;
      if (y <= total) { keepP = total > 0 ? clamp(y / total) : 0; anchor = null; return; }
      keepP = null;
      const pvw = doc.getElementById('dtPreview'), pn = doc.getElementById('dtPanel');
      const a = pvw ? pvw.getBoundingClientRect() : null, b = pn ? pn.getBoundingClientRect() : null;
      const inPanel = b && b.top < window.innerHeight && b.bottom > 0;
      const px = inPanel ? b.left + b.width / 2 : window.innerWidth / 2;
      const stacked = a && b && Math.abs(a.left - b.left) < a.width / 2;
      const py = Math.min(window.innerHeight - 6, Math.max(window.innerHeight * 0.6, stacked && a.top <= 1 ? a.bottom + 20 : 0));
      anchor = doc.elementFromPoint(px, py);
      if (anchor && pvw && pvw.contains(anchor)) anchor = null;
      anchorFrac = anchor ? anchor.getBoundingClientRect().top / window.innerHeight : 0;
    };
    window.addEventListener('scroll', mark, { passive: true });
    mark();
    window.addEventListener('resize', () => {
      if (keepP !== null) window.scrollTo(0, section.offsetTop + keepP * (section.offsetHeight - stage.offsetHeight));
      else if (anchor && anchor.isConnected) window.scrollBy(0, anchor.getBoundingClientRect().top - anchorFrac * window.innerHeight);
      mark();
      clearTimeout(resizeTimer); resizeTimer = setTimeout(remeasure, 80);
    });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(remeasure);
    onMotionChange(setMode);
    setMode();
  })();


  /* ---------- 4  Szene 2 „Studio“ ---------- */
  (() => {
    const pv = $('#pv'), panel = $('#dtPanel');
    if (!pv || !panel) return;

    /* --- Daten --- */
    const MAIL = 'einkaufnow@outlook.de';
    const SUBJECT = 'Anfrage Webdesign (Design-Test)';
    // Branche -> Kicker, drei Navigationspunkte, drei Stichwörter, Wörter fürs Laufband (alles neutral)
    const BRANCHES = {
      handwerk: { label: 'Handwerk', kicker: 'Handwerk', nav: ['Leistungen', 'Projekte', 'Kontakt'], chips: ['Beratung', 'Planung', 'Ausführung'], band: ['Neubau', 'Umbau', 'Reparatur'] },
      gastro: { label: 'Gastronomie', kicker: 'Gastronomie', nav: ['Speisekarte', 'Reservieren', 'Kontakt'], chips: ['Küche', 'Getränke', 'Feiern'], band: ['Mittagstisch', 'Abendkarte', 'Reservierung'] },
      fitness: { label: 'Fitness & Gesundheit', kicker: 'Fitness & Gesundheit', nav: ['Kurse', 'Team', 'Kontakt'], chips: ['Training', 'Beratung', 'Erholung'], band: ['Probetraining', 'Kursplan', 'Mitglied werden'] },
      beauty: { label: 'Beauty & Friseur', kicker: 'Beauty & Friseur', nav: ['Leistungen', 'Termine', 'Kontakt'], chips: ['Schnitt', 'Farbe', 'Pflege'], band: ['Termin buchen', 'Styling', 'Pflege'] },
      immo: { label: 'Immobilien', kicker: 'Immobilien', nav: ['Objekte', 'Bewertung', 'Kontakt'], chips: ['Kaufen', 'Mieten', 'Verkaufen'], band: ['Wohnen', 'Gewerbe', 'Beratung'] },
      tech: { label: 'Software & Tech', kicker: 'Software & Tech', nav: ['Produkt', 'Funktionen', 'Kontakt'], chips: ['Plattform', 'Schnittstellen', 'Support'], band: ['Demo ansehen', 'Funktionen', 'Einstieg'] },
      kreativ: { label: 'Kreativ & Agentur', kicker: 'Kreativ & Agentur', nav: ['Arbeiten', 'Leistungen', 'Kontakt'], chips: ['Konzept', 'Design', 'Film'], band: ['Marke', 'Web', 'Bewegtbild'] },
      handel: { label: 'Handel & Online-Shop', kicker: 'Handel & Online-Shop', nav: ['Sortiment', 'Neuheiten', 'Kontakt'], chips: ['Produkte', 'Versand', 'Service'], band: ['Neu im Shop', 'Bestellen', 'Abholen'] },
      anders: { label: 'Etwas anderes', kicker: 'Willkommen', nav: ['Angebot', 'Über uns', 'Kontakt'], chips: ['Angebot', 'Ablauf', 'Anfrage'], band: ['Idee', 'Angebot', 'Kontakt'] }
    };
    const LOOKS = { dunkel: 'Dunkel', hell: 'Hell', kontrast: 'Kontrast' };
    const EFFECTS = { blitz: 'Blitz', kinetic: 'Kinetic', glitch: 'Glitch', welle: 'Welle', tiefe: 'Tiefe', ticker: 'Ticker' };
    const LIMITS = { name: 28, head: 48, sub: 110, btn: 22 };
    const DEFAULTS = {
      name: 'Deine Firma', head: 'Wir bringen Bewegung rein', sub: 'Ein Satz, der sagt, was du anbietest und für wen.', btn: 'Jetzt anfragen',
      branch: 'handwerk', color: '#39FF7A', colorName: 'Neongrün', own: '#00D1C7', look: 'dunkel', fx: 'blitz', tempo: 1
    };
    const state = Object.assign({ device: 'desktop' }, DEFAULTS);

    /* --- Elemente --- */
    const box = $('#pvBox'), imacEl = $('#pvImac'), phoneEl = $('#pvPhone');
    const scrDesk = $('#pvScreenDesk'), scrPhone = $('#pvScreenPhone'), preview = $('#dtPreview');
    const hwrap = $('#pvHwrap'), h = $('#pvH'), cur = $('#pvCur'), pvBtn = $('#pvBtn');
    const nameEl = $('#pvName'), mono = $('#pvMono'), kick = $('#pvKick'), subEl = $('#pvSub'), btnT = $('#pvBtnT'), navBtn = $('#pvNavBtn');
    const track = $('#pvTrack'), band = $('#pvBand'), dots = $('#pvDots');
    const navEls = $$('[data-nav]', pv), chipEls = $$('[data-chip]', pv);
    const inputs = { name: $('#f-name'), head: $('#f-head'), sub: $('#f-sub'), btn: $('#f-btn') };
    Object.keys(inputs).forEach((k) => inputs[k].removeAttribute('maxlength'));   // Grenze setzt tidy() nach Zeichen, nicht nach UTF-16-Einheiten
    const counts = { name: $('#c-name'), head: $('#c-head'), sub: $('#c-sub'), btn: $('#c-btn') };
    const selBranch = $('#f-branch'), colorInput = $('#f-color'), ownRadio = $('#f-own'), ownDot = $('#swOwn'), ownHex = $('#ownHex');
    const tempo = $('#f-tempo'), tempoOut = $('#o-tempo');
    const colorRadios = $$('input[name="dt-color"]'), lookRadios = $$('input[name="dt-look"]'), fxRadios = $$('input[name="dt-fx"]');
    const segBtns = $$('.seg-b'), status = $('#dtStatus'), recap = $('#dtRecap'), mailLinks = $$('[data-mail]');

    // Glitch braucht zwei farbige Kopien der Hauptzeile
    const ghosts = ['e1', 'e2'].map((c) => { const g = el('div', 'pv-h pv-echo ' + c); hwrap.appendChild(g); return g; });

    // Punkte der Motion-Grafik (feste Lage rund um die Mitte der Grafik)
    [[-300, -210, 10], [-180, -290, 7], [40, -320, 12], [230, -250, 8], [340, -110, 11], [380, 90, 7], [270, 250, 13], [80, 330, 8], [-140, 300, 11], [-330, 170, 7], [-390, -20, 9], [150, -120, 6]]
      .forEach((d, k) => {
        const i = el('i');
        i.style.setProperty('--dx', d[0] + 'px'); i.style.setProperty('--dy', d[1] + 'px');
        i.style.setProperty('--r', d[2] + 'px'); i.style.setProperty('--k', k);
        dots.appendChild(i);
      });

    /* --- Text säubern, Farben rechnen --- */
    const tidy = (v, max) => Array.from(String(v).replace(/\s+/g, ' ')).slice(0, max).join('');
    /** Was die Vorschau zeigt: leere Felder fallen auf die Vorgabe zurück. */
    const shown = (key) => state[key].trim() || DEFAULTS[key];
    const initial = (name) => {
      const m = name.match(/[\p{L}\p{N}]/u);
      return (m ? m[0] : Array.from(name)[0] || 'D').toLocaleUpperCase('de');
    };

    const HEX = /^#[0-9a-f]{6}$/i;
    const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const toHex = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
    const rgba = (c, a) => 'rgba(' + c.map((v) => Math.round(v)).join(', ') + ', ' + a + ')';
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const lum = (c) => {
      const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
    };
    const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
    const INK_DARK = [11, 10, 15], INK_LIGHT = [255, 255, 255];
    /** Textfarbe auf einer Akzentfläche: dunkel oder hell, je nachdem, was besser lesbar ist. */
    const onColor = (c) => (ratio(c, INK_DARK) >= ratio(c, INK_LIGHT) ? INK_DARK : INK_LIGHT);
    /** Akzentfarbe so weit aufhellen oder abdunkeln, bis sie auf dem Grund lesbar ist. */
    const readable = (c, bg, min) => {
      const to = lum(bg) > 0.35 ? [0, 0, 0] : [255, 255, 255];
      let out = c;
      for (let t = 0.04; t <= 1.001 && ratio(out, bg) < min; t += 0.04) out = mix(c, to, t);
      return out;
    };

    /** Farben für Look und Akzent als CSS-Variablen an die Vorschau geben. */
    function applyTheme() {
      const acc = toRgb(state.color), on = onColor(acc);
      let v;
      if (state.look === 'hell') {
        const bg = [244, 241, 234], ink = [20, 18, 26], text = readable(acc, bg, 4.5);
        v = { bgc: toHex(bg), inkc: toHex(ink), mutedc: rgba(ink, 0.74), linec: rgba(ink, 0.18), cardc: rgba(ink, 0.045),
          acc: toHex(acc), 'acc-t': toHex(text), 'btn-bg': toHex(acc), 'btn-ink': toHex(on), fxc: toHex(readable(acc, bg, 1.8)),
          glowc: rgba(acc, 0.34), flashc: '#FFFFFF', corec: toHex(text) };
      } else if (state.look === 'kontrast') {
        v = { bgc: toHex(acc), inkc: toHex(on), mutedc: rgba(on, 0.84), linec: rgba(on, 0.28), cardc: rgba(on, 0.07),
          acc: toHex(acc), 'acc-t': toHex(on), 'btn-bg': toHex(on), 'btn-ink': toHex(acc), fxc: rgba(on, 0.6),
          glowc: on === INK_DARK ? 'rgba(255, 255, 255, 0.26)' : 'rgba(0, 0, 0, 0.28)', flashc: '#FFFFFF', corec: toHex(on) };
      } else {
        const bg = [7, 6, 10], ink = [246, 242, 247];
        v = { bgc: toHex(bg), inkc: toHex(ink), mutedc: rgba(ink, 0.72), linec: rgba(ink, 0.16), cardc: rgba(ink, 0.05),
          acc: toHex(acc), 'acc-t': toHex(readable(acc, bg, 4.5)), 'btn-bg': toHex(acc), 'btn-ink': toHex(on), fxc: toHex(readable(acc, bg, 2.4)),
          glowc: rgba(acc, 0.26), flashc: toHex(mix(acc, [255, 255, 255], 0.8)), corec: '#FFFFFF' };
      }
      Object.keys(v).forEach((k) => pv.style.setProperty('--' + k, v[k]));
      pv.dataset.look = state.look;
      box.style.setProperty('--dev-glow', rgba(acc, 0.22));
      panel.style.setProperty('--pick', toHex(acc));
      panel.style.setProperty('--pick-on', toHex(on));
    }

    /* --- Vorschau füllen --- */
    /** Hauptzeile aus Wörtern und Buchstaben aufbauen; das letzte Wort wird Akzentwort. */
    function buildHeadline() {
      const words = shown('head').split(/\s+/).filter(Boolean);
      const frag = doc.createDocumentFragment();
      let ci = 0;
      words.forEach((word, wi) => {
        const chars = Array.from(word);
        const w = el('span', 'w' + (wi === words.length - 1 ? ' acc' : '') + (chars.length > 14 ? ' long' : ''));
        w.style.setProperty('--wi', wi);
        const inner = el('span', 'wi');
        chars.forEach((ch) => { const c = el('span', 'ch'); c.textContent = ch; c.style.setProperty('--ci', ci++); inner.appendChild(c); });
        w.appendChild(inner); frag.appendChild(w);
        if (wi < words.length - 1) frag.appendChild(doc.createTextNode(' '));
      });
      h.textContent = '';
      h.appendChild(frag);
      fitHeadline();
    }

    /** Schriftgrad der Hauptzeile so wählen, dass sie in ihr Feld passt. */
    function fitHeadline() {
      const phone = state.device === 'phone';
      const max = phone ? 64 : 150, min = phone ? 26 : 56, maxH = phone ? 236 : 292;
      let fs = max, guard = 0;
      h.style.fontSize = fs + 'px';
      while (fs > min && guard++ < 40 && (h.offsetHeight > maxH || h.scrollWidth > hwrap.clientWidth + 1)) {
        fs = Math.max(min, Math.floor(fs * 0.94));
        h.style.fontSize = fs + 'px';
      }
      cur.style.fontSize = fs + 'px';
      // Zeilennummer je Wort (für den Effekt „Welle“)
      let li = -1, top = null;
      $$('.w', h).forEach((w) => {
        if (top === null || Math.abs(w.offsetTop - top) > 6) { li++; top = w.offsetTop; }
        w.style.setProperty('--li', li);
      });
      syncGhosts();
      if (state.fx === 'ticker') placeCursor($$('.ch', h).pop());
    }

    function syncGhosts() {
      const need = state.fx === 'glitch';
      ghosts.forEach((g) => {
        g.textContent = '';
        if (!need) return;
        g.style.fontSize = h.style.fontSize;
        Array.from(h.childNodes).forEach((n) => g.appendChild(n.cloneNode(true)));
      });
    }

    /** Schreibmarke hinter einen Buchstaben setzen (ohne Buchstabe: an den Anfang). */
    function placeCursor(ch) {
      const hr = hwrap.getBoundingClientRect(), s = hr.width / hwrap.offsetWidth || 1;
      const first = ch || $('.ch', h);
      if (!first) return;
      const r = first.getBoundingClientRect();
      const x = ((ch ? r.right : r.left) - hr.left) / s, y = (r.top - hr.top) / s;
      const fs = parseFloat(h.style.fontSize) || 100;
      cur.style.transform = 'translate3d(' + (x + fs * 0.03).toFixed(1) + 'px,' + (y + fs * 0.1).toFixed(1) + 'px,0)';
    }

    /** Laufbänder: Firmenname und Stichwörter, achtmal hintereinander (nahtlose Schleife). */
    function buildBands() {
      const name = shown('name'), words = BRANCHES[state.branch].band;
      track.textContent = ''; band.textContent = '';
      for (let n = 0; n < 8; n++) {
        const a = el('span', 'n'); a.textContent = name; track.appendChild(a); track.appendChild(el('i'));
        words.forEach((w) => { const s = el('span'); s.textContent = w; track.appendChild(s); track.appendChild(el('i')); });
        const b = el('span'); b.textContent = name; band.appendChild(b);
      }
      // gleiche Geschwindigkeit bei kurzen und langen Namen
      const copy = track.offsetWidth / 8;
      if (copy > 0) pv.style.setProperty('--marq-d', Math.max(6, copy / 64).toFixed(1) + 's');
    }

    function renderBranch() {
      const b = BRANCHES[state.branch];
      kick.textContent = b.kicker;
      navEls.forEach((n, i) => { n.textContent = b.nav[i]; });
      chipEls.forEach((n, i) => { n.textContent = b.chips[i]; });
    }

    function renderText(key) {
      if (key === 'name') {
        const name = shown('name');
        nameEl.textContent = name; mono.textContent = initial(name);
        pv.setAttribute('aria-label', 'Live-Vorschau: Startseite von ' + name);
        buildBands();
      } else if (key === 'head') buildHeadline();
      else if (key === 'sub') subEl.textContent = shown('sub');
      else if (key === 'btn') { btnT.textContent = shown('btn'); navBtn.textContent = shown('btn'); }
    }

    function renderCount(key) {
      const len = Array.from(inputs[key].value).length, c = counts[key];
      c.firstElementChild.textContent = len;
      c.classList.toggle('is-full', len >= LIMITS[key]);
    }

    /* --- E-Mail-Link, Zusammenfassung, Statusmeldung --- */
    const colorLabel = () => state.colorName + ' (' + state.color.toUpperCase() + ')';
    const tempoLabel = () => String(state.tempo).replace('.', ',') + '×';
    function renderMail() {
      const body = [
        'Hallo BlazeRidge,', '',
        'ich habe den Design-Test ausprobiert und möchte dieses Design anfragen:', '',
        'Firmenname: ' + shown('name'),
        'Hauptzeile: ' + shown('head'),
        'Unterzeile: ' + shown('sub'),
        'Button-Text: ' + shown('btn'),
        'Branche: ' + BRANCHES[state.branch].label,
        'Farbe: ' + colorLabel(),
        'Look: ' + LOOKS[state.look],
        'Effekt: ' + EFFECTS[state.fx],
        'Tempo: ' + tempoLabel(), '',
        'Das brauche ich:', '', '',
        'Viele Grüße'
      ].join('\r\n');
      const href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(SUBJECT) + '&body=' + encodeURIComponent(body);
      mailLinks.forEach((a) => a.setAttribute('href', href));
      recap.textContent = [shown('name'), BRANCHES[state.branch].label, state.colorName, LOOKS[state.look], EFFECTS[state.fx]].join(' · ');
    }
    let sayTimer = 0;
    const say = (msg) => { status.textContent = ''; clearTimeout(sayTimer); sayTimer = setTimeout(() => { status.textContent = msg; }, 80); };

    /* --- Animation: Einlauf abspielen, danach Leerlauf --- */
    let idleTimer = 0, typeRaf = 0, burstTimer = 0;
    const tMul = () => 1 / state.tempo;
    const chars = () => $$('.ch', h);

    function introMs() {
      const n = chars().length, t = tMul();
      const byFx = { blitz: 1500, kinetic: 900 + n * 30, glitch: 1300, welle: 1900, tiefe: 1800, ticker: 500 + n * 46 };
      return Math.max(byFx[state.fx], 1500) * t + 250;
    }
    function settle() {                                   // Einlauf beenden, alles steht
      clearTimeout(idleTimer);
      if (typeRaf) { cancelAnimationFrame(typeRaf); typeRaf = 0; }
      pv.dataset.state = 'idle';
      if (state.fx === 'ticker') placeCursor(chars().pop());
    }
    /** Ticker: Buchstaben erscheinen nacheinander, die Schreibmarke wandert mit. */
    function type() {
      const list = chars(), step = 46 * tMul(), t0 = performance.now() + 240 * tMul();
      let done = 0;
      list.forEach((c) => c.classList.remove('on'));
      placeCursor(null);
      const frame = (now) => {
        typeRaf = 0;
        if (pv.dataset.state !== 'intro') return;
        const n = clamp(Math.floor((now - t0) / step), 0, list.length);
        if (n > done) {
          while (done < n) list[done++].classList.add('on');
          placeCursor(list[done - 1]);
        }
        if (done < list.length) typeRaf = requestAnimationFrame(frame);
      };
      typeRaf = requestAnimationFrame(frame);
    }
    // Der ganzflächige Blitz darf höchstens alle 1,5 s aufleuchten (WCAG 2.3.1), auch bei schnellem Abspielen.
    let lastFlash = -1e9;
    const flashGuard = () => {
      const now = performance.now(), quiet = now - lastFlash < 1500;
      pv.classList.toggle('no-flash', quiet);
      if (!quiet) lastFlash = now;
    };
    function replay() {
      settle();
      if (reduceMQ.matches || doc.documentElement.classList.contains('motion-off')) return;
      flashGuard();
      pv.classList.remove('is-burst');
      pv.dataset.state = 'off';
      void pv.offsetWidth;                                // Neustart der CSS-Animationen erzwingen
      pv.dataset.state = 'intro';
      if (state.fx === 'ticker') type();
      idleTimer = setTimeout(settle, introMs());
    }
    /** Kurzer Effekt-Stoß, ausgehend vom Knopf in der Vorschau. */
    function burst() {
      if (reduceMQ.matches || pv.dataset.state !== 'idle') return;
      const r = pv.getBoundingClientRect(), s = r.width / pv.offsetWidth || 1, b = pvBtn.getBoundingClientRect();
      pv.style.setProperty('--bx', ((b.left + b.width / 2 - r.left) / s).toFixed(1) + 'px');
      pv.style.setProperty('--by', ((b.top + b.height / 2 - r.top) / s).toFixed(1) + 'px');
      pv.classList.remove('is-burst');
      flashGuard();
      void pv.offsetWidth;
      pv.classList.add('is-burst');
      clearTimeout(burstTimer);
      burstTimer = setTimeout(() => pv.classList.remove('is-burst'), 950);
    }

    /* --- Zustand setzen --- */
    function setFx(fx) {
      state.fx = fx;
      pv.dataset.fx = fx;
      syncGhosts();
      if (fx === 'ticker') placeCursor(chars().pop());
    }
    function setTempo(v) {
      state.tempo = clamp(Number(v) || 1, 0.5, 2);
      pv.style.setProperty('--t', tMul().toFixed(3));
      tempoOut.textContent = tempoLabel();
      tempo.setAttribute('aria-valuetext', String(state.tempo).replace('.', ',') + '-fach');
    }
    function setColor(hex, name) {
      if (!HEX.test(hex)) return false;
      state.color = hex.toUpperCase(); state.colorName = name;
      applyTheme();
      return true;
    }
    function setOwn(hex) {
      if (!HEX.test(hex)) return false;
      state.own = hex.toUpperCase();
      ownDot.style.setProperty('--c', state.own);
      ownDot.parentNode.classList.add('is-used');
      ownHex.textContent = state.own;
      return true;
    }
    function setDevice(device) {
      const phone = device === 'phone';
      state.device = phone ? 'phone' : 'desktop';
      imacEl.hidden = phone; phoneEl.hidden = !phone;
      (phone ? scrPhone : scrDesk).appendChild(pv);
      pv.dataset.device = state.device;
      pv.dataset.w = phone ? 390 : 1280; pv.dataset.h = phone ? 760 : 800;
      fitScreen(phone ? scrPhone : scrDesk);
      segBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.device === state.device)));
      resetParallax();
      fitHeadline(); buildBands();
    }
    /** Bedienfeld auf den Zustand stellen (nach Zufall oder Zurücksetzen). */
    function syncControls() {
      Object.keys(inputs).forEach((k) => { inputs[k].value = state[k]; renderCount(k); });
      selBranch.value = state.branch;
      const preset = colorRadios.find((r) => r.value.toUpperCase() === state.color);
      (preset || ownRadio).checked = true;
      lookRadios.forEach((r) => { r.checked = r.value === state.look; });
      fxRadios.forEach((r) => { r.checked = r.value === state.fx; });
      tempo.value = state.tempo;
    }
    function renderAll() {
      applyTheme(); renderBranch(); setFx(state.fx); setTempo(state.tempo);
      ['name', 'head', 'sub', 'btn'].forEach(renderText);
      renderMail();
    }

    /* --- Ereignisse: Textfelder --- */
    Object.keys(inputs).forEach((key) => {
      const input = inputs[key];
      // jede Eingabe wirkt sofort; die Animation läuft dabei nicht neu an
      input.addEventListener('input', () => {
        const clean = tidy(input.value, LIMITS[key]);
        if (clean !== input.value) {
          // Schreibmarke an ihrer Stelle halten (sonst springt sie ans Ende)
          const pos = tidy(input.value.slice(0, input.selectionStart || 0), LIMITS[key]).length;
          input.value = clean;
          try { input.setSelectionRange(pos, pos); } catch (e) {}
        }
        state[key] = clean;
        if (pv.dataset.state === 'intro') settle();
        renderText(key); renderCount(key); renderMail();
      });
      // erst beim Verlassen des Feldes spielt die Animation neu ab
      input.addEventListener('change', replay);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    });

    selBranch.addEventListener('change', () => {
      if (!BRANCHES[selBranch.value]) return;
      state.branch = selBranch.value;
      renderBranch(); buildBands(); renderMail(); replay();
      say('Branche ' + BRANCHES[state.branch].label + ' gewählt');
    });

    /* --- Ereignisse: Farbe, Look, Effekt, Tempo --- */
    colorRadios.forEach((radio) => radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const own = radio === ownRadio;
      if (own) setOwn(state.own);
      if (!setColor(own ? state.own : radio.value, radio.dataset.name)) return;
      renderMail(); replay();
      say('Farbe ' + (own ? 'Eigene Farbe ' + state.own : radio.dataset.name) + ' gewählt');
    }));
    // eigene Farbe: beim Ziehen im Farbwähler sofort zeigen, beim Loslassen neu abspielen
    colorInput.addEventListener('input', () => {
      if (!setOwn(colorInput.value)) return;
      ownRadio.checked = true;
      setColor(state.own, ownRadio.dataset.name);
      if (pv.dataset.state === 'intro') settle();
      renderMail();
    });
    colorInput.addEventListener('change', () => {
      if (!setOwn(colorInput.value)) return;
      ownRadio.checked = true;
      setColor(state.own, ownRadio.dataset.name);
      renderMail(); replay();
      say('Eigene Farbe ' + state.own + ' gewählt');
    });
    lookRadios.forEach((radio) => radio.addEventListener('change', () => {
      if (!radio.checked || !LOOKS[radio.value]) return;
      state.look = radio.value;
      applyTheme(); renderMail(); replay();
      say('Look ' + LOOKS[state.look] + ' gewählt');
    }));
    fxRadios.forEach((radio) => radio.addEventListener('change', () => {
      if (!radio.checked || !EFFECTS[radio.value]) return;
      setFx(radio.value);
      renderMail(); replay();
      say('Effekt ' + EFFECTS[state.fx] + ' gewählt');
    }));
    tempo.addEventListener('input', () => { setTempo(tempo.value); renderMail(); });
    tempo.addEventListener('change', () => { setTempo(tempo.value); renderMail(); replay(); say('Tempo ' + tempoLabel()); });

    /* --- Ereignisse: Knöpfe --- */
    const play = () => { replay(); say(reduceMQ.matches ? 'Bewegung ist auf deinem Gerät reduziert' : 'Animation läuft: ' + EFFECTS[state.fx]); };
    $('#btnPlay').addEventListener('click', play);
    $('#pvPlay').addEventListener('click', play);
    // Zufall würfelt Farbe, Look und Effekt – die Texte bleiben
    $('#btnRandom').addEventListener('click', () => {
      const pick = (list, not) => { const rest = list.filter((x) => x !== not); return rest[Math.floor(Math.random() * rest.length)]; };
      const presets = colorRadios.filter((r) => r !== ownRadio);
      const radio = pick(presets, presets.find((r) => r.value.toUpperCase() === state.color));
      state.look = pick(Object.keys(LOOKS), state.look);
      setColor(radio.value, radio.dataset.name);
      setFx(pick(Object.keys(EFFECTS), state.fx));
      syncControls(); renderMail(); replay();
      say('Zufall: Farbe ' + state.colorName + ', Look ' + LOOKS[state.look] + ', Effekt ' + EFFECTS[state.fx]);
    });
    $('#btnReset').addEventListener('click', () => {
      Object.assign(state, DEFAULTS);
      colorInput.value = DEFAULTS.own.toLowerCase();
      ownDot.style.setProperty('--c', DEFAULTS.own); ownDot.parentNode.classList.remove('is-used'); ownHex.textContent = DEFAULTS.own;
      syncControls(); renderAll(); replay();
      say('Alles zurückgesetzt');
    });
    segBtns.forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.device === state.device) return;
      setDevice(b.dataset.device);
      replay();
      say('Vorschau: ' + (state.device === 'phone' ? 'Handy' : 'Desktop'));
    }));
    pvBtn.addEventListener('click', burst);

    /* --- Zeiger oder Finger über der Vorschau: leichte Parallaxe der Ebenen --- */
    const layers = $$('.pl', pv).map((node) => ({ node, depth: parseFloat(node.dataset.depth) || 0 }));
    let px = 0, py = 0, tx = 0, ty = 0, pRaf = 0;
    const pTick = () => {
      pRaf = 0;
      px += (tx - px) * 0.12; py += (ty - py) * 0.12;
      const k = (state.fx === 'tiefe' ? 1.8 : 1) * (state.device === 'phone' ? 0.45 : 1);
      layers.forEach((l) => { l.node.style.transform = 'translate3d(' + (-px * l.depth * k).toFixed(2) + 'px,' + (-py * l.depth * k * 0.7).toFixed(2) + 'px,0)'; });
      if (Math.abs(tx - px) > 0.002 || Math.abs(ty - py) > 0.002) pRaf = requestAnimationFrame(pTick);
    };
    const pKick = () => { if (!pRaf) pRaf = requestAnimationFrame(pTick); };
    function resetParallax() { tx = ty = 0; pKick(); }
    box.addEventListener('pointermove', (e) => {
      if (reduceMQ.matches) return;
      const r = pv.getBoundingClientRect();
      if (!r.width) return;
      tx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
      ty = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
      pKick();
    }, { passive: true });
    ['pointerleave', 'pointercancel', 'pointerup'].forEach((type) => box.addEventListener(type, (e) => {
      if (type === 'pointerup' && e.pointerType === 'mouse') return;
      resetParallax();
    }));

    /* --- pausieren, wenn die Vorschau nicht im Bild ist --- */
    let inView = false, played = false;
    const pause = () => pv.classList.toggle('is-paused', !inView || doc.hidden || doc.documentElement.classList.contains('motion-off'));
    // Schalter „Bewegung anhalten“ (WCAG 2.2.2)
    const motionBtn = $('#dtMotion');
    if (motionBtn) motionBtn.addEventListener('click', () => {
      const off = doc.documentElement.classList.toggle('motion-off');
      motionBtn.setAttribute('aria-pressed', String(off));
      motionBtn.textContent = off ? 'Bewegung fortsetzen' : 'Bewegung anhalten';
      settle(); pause();
      say(off ? 'Bewegung angehalten' : 'Bewegung läuft wieder');
    });
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      pause();
      if (inView && !played) { played = true; replay(); }   // erster Blick aufs Studio: einmal abspielen
    }, { threshold: 0.2 }).observe(box);
    doc.addEventListener('visibilitychange', pause);
    onMotionChange(() => { settle(); });

    // Höhe der festen Vorschau (einspaltiges Layout): Felder rollen beim Fokus nicht darunter
    const stickyVar = () => {
      const sticky = getComputedStyle(preview).top === '0px';
      doc.documentElement.style.setProperty('--pv-sticky', (sticky ? preview.offsetHeight + 16 : 120) + 'px');
    };
    if ('ResizeObserver' in window) new ResizeObserver(stickyVar).observe(preview);
    stickyVar();

    /* --- Start --- */
    // Formularwerte, die der Browser nach „Zurück“ wiederherstellt, übernehmen.
    // Radios und Regler stellt er erst nach diesem Skript wieder her, deshalb zusätzlich bei „pageshow“.
    const adopt = () => {
      Object.keys(inputs).forEach((k) => { state[k] = tidy(inputs[k].value, LIMITS[k]); renderCount(k); });
      if (BRANCHES[selBranch.value]) state.branch = selBranch.value;
      const lookNow = lookRadios.find((r) => r.checked), fxNow = fxRadios.find((r) => r.checked), colorNow = colorRadios.find((r) => r.checked);
      if (lookNow && LOOKS[lookNow.value]) state.look = lookNow.value;
      if (fxNow && EFFECTS[fxNow.value]) state.fx = fxNow.value;
      if (HEX.test(colorInput.value)) state.own = colorInput.value.toUpperCase();
      if (colorNow === ownRadio) { setOwn(state.own); state.color = state.own; state.colorName = ownRadio.dataset.name; }
      else if (colorNow && HEX.test(colorNow.value)) { state.color = colorNow.value.toUpperCase(); state.colorName = colorNow.dataset.name; }
      state.tempo = clamp(Number(tempo.value) || 1, 0.5, 2);
      renderAll();
    };
    adopt();
    window.addEventListener('pageshow', adopt);
    pv.dataset.state = 'idle';
    // Schriften verändern die Breiten: danach noch einmal einpassen
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { fitHeadline(); buildBands(); });
  })();


  /* ---------- 5  Abschnitte einblenden ---------- */
  (() => {
    const items = $$('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) { items.forEach((n) => n.classList.add('on')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    items.forEach((n, i) => { n.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(n); });
  })();
})();
