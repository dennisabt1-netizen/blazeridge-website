/* Shared login state for the static pages. No network until configured. */
(function () {
  var PLACEHOLDER_URL = "https://DEIN-PROJEKT.supabase.co";
  var PLACEHOLDER_KEY = "DEIN-ANON-KEY";

  function jwtPayload(key) {
    var parts = String(key || "").split(".");
    if (parts.length < 2) return null;
    try {
      var b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      return JSON.parse(atob(b64));
    } catch (e) {
      return null;
    }
  }

  function classify(url, key) {
    url = String(url || "").trim().replace(/\/$/, "");
    key = String(key || "").trim();
    if (!url || !key || url === PLACEHOLDER_URL || key === PLACEHOLDER_KEY) return "placeholder";
    if (!/^https:\/\/[a-z0-9][a-z0-9-]{2,}\.supabase\.co$/i.test(url)) return "invalid";
    if (/\s/.test(key) || key.length < 30) return "invalid";
    if (/^sb_secret_/i.test(key) || /service_role/i.test(key)) return "secret";
    var payload = jwtPayload(key);
    if (payload && payload.role && payload.role !== "anon") return "secret";
    if (!payload && key.indexOf("sb_publishable_") !== 0) return "invalid";
    return "";
  }

  function readConfig() {
    var cfg = window.BLAZERIDGE_AUTH || {};
    var url = String(cfg.supabaseUrl || "").trim().replace(/\/$/, "");
    var key = String(cfg.supabaseAnonKey || "").trim();
    var reason = classify(url, key);
    return { url: url, key: key, configured: !reason, reason: reason };
  }

  // Wurzel der Website, berechnet aus dem Pfad dieses Skripts (js/auth.js).
  // So stimmen die Links in der Navigation auch auf Seiten in Unterordnern.
  var SITE_ROOT = (function () {
    try { return new URL("../", document.currentScript.src).href; }
    catch (e) { return new URL("./", document.baseURI).href; }
  })();

  function paintNav(loggedIn) {
    var target = new URL(loggedIn ? "konto.html" : "login.html", SITE_ROOT);
    var label = loggedIn ? "Konto" : "Login";
    document.querySelectorAll("[data-auth-nav]").forEach(function (a) {
      a.textContent = label;
      a.setAttribute("href", target.href);
      if (location.pathname === target.pathname) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function passwordOk(pw) {
    return typeof pw === "string" && Array.from(pw).length >= 12 && new TextEncoder().encode(pw).length <= 72 && /\p{L}/u.test(pw) && /\d/.test(pw);
  }

  function messageFor(error) {
    var code = String((error && (error.code || error.error_code)) || "").toLowerCase();
    var message = String((error && error.message) || "").toLowerCase();
    var status = error && error.status;
    if (code === "email_address_not_authorized" || message.indexOf("email address not authorized") !== -1) {
      return "Wir können an diese Adresse derzeit keine Konto-E-Mail senden. Du kannst dein Projekt auch ohne Konto anfragen.";
    }
    if (code === "invalid_credentials" || message.indexOf("invalid login") !== -1) return "E-Mail oder Passwort stimmt nicht.";
    if (code === "email_not_confirmed" || message.indexOf("email not confirmed") !== -1) return "Bitte bestätige zuerst den Link in deiner E-Mail.";
    if (code === "user_already_exists" || message.indexOf("already registered") !== -1 || message.indexOf("already been registered") !== -1 || message.indexOf("user already") !== -1) {
      return "Bitte prüfe dein Postfach oder nutze die Funktion „Passwort vergessen“.";
    }
    if (code === "weak_password" || message.indexOf("password should be") !== -1 || message.indexOf("at least") !== -1) {
      return "Das Passwort erfüllt die Regeln nicht: mindestens 12 Zeichen, ein Buchstabe und eine Zahl.";
    }
    if (code.indexOf("rate") !== -1 || message.indexOf("rate limit") !== -1 || message.indexOf("too many") !== -1 || status === 429) {
      return "Zu viele Versuche. Bitte warte einen Moment und versuch es noch einmal.";
    }
    if (message.indexOf("unable to validate email") !== -1 || message.indexOf("invalid format") !== -1 || message.indexOf("valid email") !== -1) {
      return "Bitte eine gültige E-Mail-Adresse eingeben.";
    }
    if (message.indexOf("signups not allowed") !== -1 || (message.indexOf("signup") !== -1 && message.indexOf("disabled") !== -1)) {
      return "Neue Konten sind gerade nicht möglich.";
    }
    if (message.indexOf("failed to fetch") !== -1 || message.indexOf("network") !== -1 || message.indexOf("load failed") !== -1 || status === 0) {
      return "Keine Verbindung zum Anmeldedienst. Bitte später noch einmal versuchen.";
    }
    return "Das hat nicht geklappt. Bitte prüfe deine Eingaben oder versuch es später noch einmal.";
  }

  function hidesAccount(error) {
    var message = String((error && error.message) || "").toLowerCase();
    return message.indexOf("user not found") !== -1 || message.indexOf("not registered") !== -1 || message.indexOf("no user") !== -1;
  }

  function formatSince(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("de-DE", { dateStyle: "long" }).format(d);
  }

  // Security timers are shared by tabs. Refreshing a JWT is not user activity.
  var SESSION = "blazeridge-auth";
  var CLOCK = SESSION + "-clock";
  var IDLE = 30 * 60 * 1000;
  var MAX = 24 * 60 * 60 * 1000;
  var deadlineTimer, lastActivity = 0, revoked = new Set();

  function parse(value) {
    try { return JSON.parse(value); } catch (_) { return null; }
  }

  function sessionId(session) {
    var payload = session && jwtPayload(session.access_token);
    return payload && payload.session_id;
  }

  function lockPage() {
    paintNav(false);
    document.querySelectorAll('[data-panel="account"],[data-panel="recovery"],#sales-access').forEach(function (el) {
      el.hidden = true;
    });
    document.querySelectorAll('[data-email],[data-since]').forEach(function (el) { el.textContent = ""; });
    var guest = document.querySelector('[data-panel="guest"]');
    if (guest) guest.hidden = false;
    window.dispatchEvent(new Event("br:session-ended"));
  }

  function checkTime(activity) {
    clearTimeout(deadlineTimer);
    var raw = localStorage.getItem(SESSION);
    if (!raw) return null;
    var session = parse(raw), id = sessionId(session), clock = parse(localStorage.getItem(CLOCK));
    var now = Date.now();
    if (!id || !clock || clock.id !== id || !Number.isFinite(clock.start) ||
        !Number.isFinite(clock.last) || clock.last < clock.start || clock.last > now + 60000 ||
        now >= clock.start + MAX || now >= clock.last + IDLE) {
      if (localStorage.getItem(SESSION) !== raw) return checkTime(false);
      if (id) revoked.add(id);
      localStorage.removeItem(SESSION);
      localStorage.removeItem(CLOCK);
      lockPage();
      // Revoke only this device's refresh token. Offline expiry must still clear the UI.
      var cfg = readConfig();
      if (cfg.configured && session && session.access_token) {
        fetch(cfg.url + "/auth/v1/logout?scope=local", {
          method: "POST", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
          headers: { apikey: cfg.key, Authorization: "Bearer " + session.access_token }
        }).catch(function () {});
      }
      return null;
    }
    if (activity && now - lastActivity >= 1000) {
      lastActivity = clock.last = now;
      localStorage.setItem(CLOCK, JSON.stringify(clock));
    }
    deadlineTimer = setTimeout(function () { checkTime(false); }, Math.max(1, Math.min(clock.last + IDLE, clock.start + MAX) - now));
    return raw;
  }

  var storage = {
    getItem: function (key) {
      return key === SESSION ? checkTime(false) : localStorage.getItem(key);
    },
    setItem: function (key, value) {
      if (key === SESSION) {
        var id = sessionId(parse(value));
        var clock = parse(localStorage.getItem(CLOCK));
        if (!id || revoked.has(id)) throw new Error("Session expired");
        if (!clock || clock.id !== id) {
          var now = Date.now();
          localStorage.setItem(CLOCK, JSON.stringify({ id: id, start: now, last: now }));
        }
      }
      localStorage.setItem(key, value);
      if (key === SESSION) checkTime(false);
    },
    removeItem: function (key) {
      if (key === SESSION) {
        var id = sessionId(parse(localStorage.getItem(SESSION)));
        if (id) revoked.add(id);
        localStorage.removeItem(CLOCK);
      }
      localStorage.removeItem(key);
    }
  };

  function watchSession() {
    checkTime(false);
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (type) {
      window.addEventListener(type, function (e) {
        if (e.isTrusted && !document.hidden && Date.now() - lastActivity >= 1000) checkTime(true);
      }, { capture: true, passive: true });
    });
    window.addEventListener("storage", function (e) {
      if (e.key === SESSION && e.oldValue && !e.newValue) {
        var oldId = sessionId(parse(e.oldValue));
        if (oldId) revoked.add(oldId);
      }
      if (!e.key || e.key === SESSION || e.key === CLOCK) {
        if (!checkTime(false)) lockPage();
      }
    });
    function resume() { if (!checkTime(false)) lockPage(); }
    window.addEventListener("pageshow", function (event) { if (event.persisted) resume(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) resume(); });
  }

  var clientPromise = null;
  function client() {
    var status = readConfig();
    if (!status.configured) return Promise.reject(new Error(status.reason || "unconfigured"));
    if (!clientPromise) {
      clientPromise = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = new URL("js/vendor/supabase.js", SITE_ROOT).href;
        s.async = true;
        s.onload = function () {
          var api = window.supabase;
          if (!api || typeof api.createClient !== "function") {
            clientPromise = null;
            reject(new Error("library"));
            return;
          }
          try {
            watchSession();
            resolve(api.createClient(status.url, status.key, {
              auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: false,
                debug: false,
                flowType: "pkce",
                storage: storage,
                storageKey: "blazeridge-auth"
              }
            }));
          } catch (err) {
            clientPromise = null;
            reject(err);
          }
        };
        s.onerror = function () {
          clientPromise = null;
          reject(new Error("library"));
        };
        document.head.appendChild(s);
      });
    }
    return clientPromise;
  }

  function bootNav() {
    try {
      paintNav(false);
      if (!readConfig().configured) return;
      client().then(function (supabase) {
        supabase.auth.getSession().then(function (result) {
          var session = result && result.data && result.data.session;
          paintNav(!!(session && session.user));
        }).catch(function () {});
      }).catch(function () {});
    } catch (e) {}
  }

  window.BlazeAuth = {
    classify: classify,
    readConfig: readConfig,
    paintNav: paintNav,
    passwordOk: passwordOk,
    sessionId: sessionId,
    messageFor: messageFor,
    hidesAccount: hidesAccount,
    formatSince: formatSince,
    client: client
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootNav);
  else bootNav();
})();
