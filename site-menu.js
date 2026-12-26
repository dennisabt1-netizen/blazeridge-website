/* ============================================================================
 * BLAZERIDGE – Drei-Striche-Menü
 * ----------------------------------------------------------------------------
 * Einbindung, mehr braucht eine Seite nicht:
 *   im <head>:     <link href="site-menu.css" rel="stylesheet">
 *   vor </body>:   <script src="site-menu.js" defer></script>
 * Aus Unterordnern mit ../ davor. Die Wurzel der Website wird aus dem Pfad
 * dieses Skripts berechnet, die Links stimmen deshalb auf jeder Seite.
 *
 * Das Skript setzt den Knopf mit den drei Strichen als erstes Element in
 * header.nav und hängt das Menü als <dialog class="site-menu"> an body.
 * Ohne JavaScript bleibt die Pill-Navigation der Seite, wie sie ist.
 *
 * Menüpunkte ändern: nur in den Listen ITEMS, LEGAL und SOCIAL hier unten.
 * ========================================================================== */
(function () {
  "use strict";

  // Doppelt eingebunden: kein zweites Menü.
  if (window.__blazeSiteMenu) return;
  window.__blazeSiteMenu = true;

  var ROOT = (function () {
    var script = document.currentScript || document.querySelector('script[src*="site-menu.js"]');
    try { return new URL("./", script.src).href; }
    catch (e) { return new URL("./", document.baseURI).href; }
  })();

  var VIDEO = { label: "Videobeispiele", href: "videobeispiele/" };
  var ITEMS = [
    { label: "Start", href: "./" },
    { label: "Angebote", href: "webdesign/shop/", packages: [
      { label: "Onepager", href: "webdesign/shop/onepager/" },
      { label: "Business-Website", href: "webdesign/shop/business-website/" },
      { label: "Shop & Experience", href: "webdesign/shop/shop-experience/" },
      { label: "Sichtbar in 14 Tagen", href: "shop.html" }
    ] },
    { label: "Website-Beispiele", href: "./#beispiele" },
    VIDEO,
    { label: "Website-Designer", href: "website-designer/" },
    { label: "Website-Check", href: "website-check/" },
    { label: "Anfrage", href: "anfrage/" }
  ];
  var LOGIN = { label: "Login", href: "login.html" };
  var ACCOUNT = { label: "Konto", href: "konto.html" };

  var LEGAL = [
    { label: "Impressum", href: "impressum.html" },
    { label: "Datenschutz", href: "datenschutz.html" },
    { label: "AGB", href: "agb.html" },
    { label: "Widerrufsbelehrung", href: "widerrufsbelehrung.html" },
    { label: "Vertrag widerrufen", href: "widerruf.html" }
  ];

  var SOCIAL = [
    { label: "TikTok", name: "TikTok @blazeridge", href: "https://www.tiktok.com/@blazeridge",
      icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .53.04.77.12V9.77a5.7 5.7 0 0 0-.77-.05 5.68 5.68 0 1 0 5.68 5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48Z"/></svg>' },
    { label: "Instagram", name: "Instagram @blazeridge.original", href: "https://www.instagram.com/blazeridge.original/",
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>' },
    { label: "Facebook", name: "Facebook BlazeRidge", href: "https://www.facebook.com/blazeridge.original",
      icon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.46A21 21 0 0 0 14.27 4.3c-2.3 0-3.87 1.4-3.87 3.98v2.22H7.8v3h2.6V21h3.1Z"/></svg>' }
  ];

  var MENU_ID = "site-menu";
  var TITLE_ID = "site-menu-title";
  var FOLLOW_LABEL = "BlazeRidge auf TikTok folgen";

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    for (var name in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, name)) node.setAttribute(name, attrs[name]);
    }
    if (text != null) node.textContent = text;
    return node;
  }

  function resolve(path) { return new URL(path, ROOT).href; }

  // Gleiche Seite, egal ob /shop.html, /shop, /ordner/ oder /ordner/index.html.
  function pageKey(u) {
    return u.host + u.pathname.replace(/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "");
  }

  function bars() {
    var wrap = el("span", { "class": "menu-btn__bars", "aria-hidden": "true" });
    for (var n = 0; n < 3; n++) wrap.appendChild(el("i", {}));
    return wrap;
  }

  function init() {
    var header = document.querySelector("header.nav");
    if (!header || !document.body) return;                       // Seite ohne Kopfzeile: nichts tun
    if (document.getElementById(MENU_ID) || header.querySelector(".menu-btn")) return;
    if (typeof document.createElement("dialog").showModal !== "function") return; // sehr alte Browser: Pill bleibt

    // Auch die älteren Kopfzeilen mit Login bekommen den Reiter.
    var pill = header.querySelector(".pill");
    var login = pill && pill.querySelector("[data-auth-nav]");
    if (login && !pill.querySelector('a[href$="videobeispiele/"]')) {
      pill.insertBefore(el("a", { href: resolve(VIDEO.href) }, VIDEO.label), login);
    }

    // ---------- Knopf in der Kopfzeile ----------
    var btn = el("button", {
      type: "button",
      "class": "menu-btn",
      "aria-label": "Menü öffnen",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      "aria-controls": MENU_ID
    });
    btn.appendChild(bars());
    header.insertBefore(btn, header.firstChild);

    // Unter 460px zeigt der Folgen-Knopf nur noch den Pfeil und braucht einen Namen.
    var follow = header.querySelector(":scope > a.btn");
    if (follow && !follow.hasAttribute("aria-label")) follow.setAttribute("aria-label", FOLLOW_LABEL);

    // ---------- Menü ----------
    var dialog = el("dialog", { "class": "site-menu", id: MENU_ID, "aria-labelledby": TITLE_ID, "data-lenis-prevent": "" });
    var panel = el("div", { "class": "site-menu__panel" });
    panel.appendChild(el("div", { "class": "site-menu__flash", "aria-hidden": "true" }));

    var top = el("div", { "class": "site-menu__top" });
    var closeBtn = el("button", { type: "button", "class": "site-menu__close", "aria-label": "Menü schließen" });
    closeBtn.appendChild(bars());
    top.appendChild(closeBtn);
    top.appendChild(el("p", { "class": "site-menu__title", id: TITLE_ID }, "Menü"));
    panel.appendChild(top);

    var scroller = el("div", { "class": "site-menu__scroll" });
    var nav = el("nav", { "class": "site-menu__nav", "aria-label": "Hauptmenü" });
    var list = el("ul", { "class": "site-menu__list", role: "list" });
    var authLink = null, authLabel = null;

    ITEMS.forEach(function (item, n) {
      var li = el("li", { style: "--i:" + n });
      var a = el("a", { "class": "site-menu__link", href: resolve(item.href) });
      a.appendChild(el("span", { "class": "site-menu__num", "aria-hidden": "true" }, (n < 9 ? "0" : "") + (n + 1)));
      var label = el("span", { "class": "site-menu__label" }, item.label);
      a.appendChild(label);
      if (item.tag) a.appendChild(el("span", { "class": "site-menu__tag" }, item.tag));

      li.appendChild(a);
      if (item.packages) {
        var packages = el("div", { "class": "site-menu__packages", role: "group", "aria-label": "Pakete direkt öffnen" });
        item.packages.forEach(function (product) {
          var link = el("a", { href: resolve(product.href) }, product.label);
          link.appendChild(el("span", { "aria-hidden": "true" }, "↗"));
          packages.appendChild(link);
        });
        li.appendChild(packages);
      }
      list.appendChild(li);
    });
    nav.appendChild(list);
    scroller.appendChild(nav);

    var foot = el("div", { "class": "site-menu__foot", style: "--i:" + ITEMS.length });
    var secondary = el("ul", { "class": "site-menu__legal", role: "list" });
    [LOGIN, { label:"Aktuelle Kurzvideos", href:"./#videos" }, { label:"Newsletter", href:"./#newsletter" }].forEach(function (item) {
      var li = el("li", {});
      var link = el("a", { href: resolve(item.href) });
      var name = el("span", {}, item.label);
      link.appendChild(name);
      if (item === LOGIN) { authLink = link; authLabel = name; }
      li.appendChild(link);
      secondary.appendChild(li);
    });
    foot.appendChild(secondary);
    var legal = el("ul", { "class": "site-menu__legal", role: "list" });
    LEGAL.forEach(function (item) {
      var li = el("li", {});
      li.appendChild(el("a", { href: resolve(item.href) }, item.label));
      legal.appendChild(li);
    });
    foot.appendChild(legal);

    var social = el("ul", { "class": "site-menu__social", role: "list", "aria-label": "BlazeRidge in sozialen Netzwerken" });
    SOCIAL.forEach(function (item) {
      var li = el("li", {});
      var a = el("a", { href: item.href, target: "_blank", rel: "noopener", "aria-label": item.name });
      a.innerHTML = item.icon;                                   // feste Zeichenkette von oben
      a.appendChild(el("span", {}, item.label));
      li.appendChild(a);
      social.appendChild(li);
    });
    foot.appendChild(social);
    scroller.appendChild(foot);
    panel.appendChild(scroller);
    dialog.appendChild(panel);
    document.body.appendChild(dialog);

    // ---------- Zustand ----------
    var root = document.documentElement;
    var closing = false, closeTimer = 0, downOnBackdrop = false;

    function markCurrent() {
      var here = pageKey(location);
      dialog.querySelectorAll(".site-menu__link, .site-menu__packages a, .site-menu__legal a").forEach(function (a) {
        var u = new URL(a.href);
        if (!u.hash && pageKey(u) === here) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    }

    function setAccount(loggedIn) {
      var item = loggedIn ? ACCOUNT : LOGIN;
      if (!authLink || !item) return;
      authLabel.textContent = item.label;
      authLink.setAttribute("href", resolve(item.href));
      markCurrent();
    }

    // Login oder Konto: nur wenn js/auth.js geladen und eingerichtet ist. Einmal je Seitenaufruf.
    function syncAccount() {
      var auth = window.BlazeAuth;
      if (!auth || typeof auth.client !== "function") return;
      try {
        if (typeof auth.readConfig === "function" && !auth.readConfig().configured) return;
        auth.client().then(function (supabase) {
          return supabase.auth.getSession();
        }).then(function (result) {
          var session = result && result.data && result.data.session;
          setAccount(!!(session && session.user));
        }).catch(function () {});
      } catch (e) {}
    }

    // Schließen-Knopf liegt genau über dem Knopf der Kopfzeile.
    function align() {
      var r = btn.getBoundingClientRect();
      if (r.width > 0 && r.left >= 0 && r.left <= 120 && r.top >= 0 && r.top <= 80) {
        dialog.style.setProperty("--menu-x", r.left.toFixed(2) + "px");
        dialog.style.setProperty("--menu-y", r.top.toFixed(2) + "px");
      } else {
        dialog.style.removeProperty("--menu-x");
        dialog.style.removeProperty("--menu-y");
      }
    }

    // Seite dahinter festhalten, ohne dass das Layout springt.
    function lock() {
      var bar = window.innerWidth - root.clientWidth;
      root.style.setProperty("--site-menu-bar", (bar > 0 ? bar : 0) + "px");
      root.classList.toggle("site-menu-bar", bar > 0);
      root.classList.add("site-menu-open");
      var lenis = window.__lenis;
      if (lenis && typeof lenis.stop === "function") lenis.stop();
    }
    function unlock() {
      root.classList.remove("site-menu-open", "site-menu-bar");
      root.style.removeProperty("--site-menu-bar");
      var lenis = window.__lenis;
      if (lenis && typeof lenis.start === "function") lenis.start();
    }

    function open() {
      if (dialog.open) return;
      closing = false;
      dialog.classList.remove("is-closing");
      markCurrent();
      align();
      lock();
      btn.setAttribute("aria-expanded", "true");
      try { dialog.showModal(); }
      catch (e) { tidy(); return; }
      scroller.scrollTop = 0;
      window.addEventListener("resize", align);
    }

    // Aufräumen nach dem Schließen. Läuft auch, wenn der Browser das Menü selbst schließt.
    function tidy() {
      if (dialog.open) return;
      clearTimeout(closeTimer);
      closing = false;
      dialog.classList.remove("is-closing");
      window.removeEventListener("resize", align);
      unlock();
      if (btn.getAttribute("aria-expanded") !== "true") return;
      btn.setAttribute("aria-expanded", "false");
      try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
    }

    function finish() {
      if (dialog.open) dialog.close();
      tidy();
    }

    function close(instant) {
      if (!dialog.open) return;
      if (instant) { finish(); return; }
      if (closing) return;
      closing = true;
      dialog.classList.add("is-closing");
      var name = getComputedStyle(dialog).animationName;
      if (!name || name === "none") { finish(); return; }        // weniger Bewegung gewünscht: sofort zu
      closeTimer = setTimeout(finish, 600);                      // Sicherung, falls animationend ausbleibt
    }

    dialog.addEventListener("animationend", function (e) {
      if (closing && e.target === dialog) finish();
    });

    dialog.addEventListener("close", tidy);

    // Esc: erst die Schließ-Animation, dann zu.
    dialog.addEventListener("cancel", function (e) {
      e.preventDefault();
      close();
    });

    // Klick auf den abgedunkelten Hintergrund trifft das <dialog> selbst.
    dialog.addEventListener("pointerdown", function (e) { downOnBackdrop = e.target === dialog; });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) {
        if (downOnBackdrop) close();
        return;
      }
      var a = e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var u = new URL(a.href);
      if (a.target !== "_blank" && pageKey(u) === pageKey(location)) {
        // Erst den Scrollbereich und Fokus freigeben, dann zum Abschnitt springen.
        if (u.hash) close(true);
        if (!u.hash) {
          // Die Seite ist schon offen: nicht neu laden, nur nach oben.
          e.preventDefault();
          var lenis = window.__lenis;
          if (lenis && typeof lenis.scrollTo === "function") lenis.scrollTo(0, { immediate: true, force: true });
          else window.scrollTo(0, 0);
          if (location.hash) {
            try { history.replaceState(history.state, "", location.pathname + location.search); } catch (err) {}
          }
        } else if (u.pathname !== location.pathname || u.search !== location.search) {
          // Auf der aktuellen Seite bleiben, damit die Newsletter-Quelle in der URL erhalten bleibt.
          e.preventDefault();
          if (location.hash !== u.hash) location.hash = u.hash;
          else {
            var target = document.getElementById(decodeURIComponent(u.hash.slice(1)));
            if (target) target.scrollIntoView();
          }
        }
      }
      close();                                                   // Sprungmarken (#videos …) scrollt sonst der Browser selbst
    });

    // Auf Touch-Geräten darf die Seite hinter dem Menü nicht mitrollen.
    dialog.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches.length > 1) return;
      var box = e.target.closest ? e.target.closest(".site-menu__scroll") : null;
      if (!box || box.scrollHeight <= box.clientHeight) e.preventDefault();
    }, { passive: false });

    btn.addEventListener("click", open);
    closeBtn.addEventListener("click", function () { close(); });

    // Zurück-Taste nach einem Seitenwechsel: Menü nicht offen wiederherstellen.
    window.addEventListener("pageshow", function (e) { if (e.persisted) close(true); });
    window.addEventListener("pagehide", function () { close(true); });

    markCurrent();
    setTimeout(syncAccount, 0);                                  // nach js/auth.js, das beim Laden der Seite selbst prüft
  }

  if (document.querySelector("header.nav") && document.body) init();
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
})();
