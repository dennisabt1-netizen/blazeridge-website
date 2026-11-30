/* ============================================================================
 * BLAZERIDGE – Shop-Absicherung
 * ----------------------------------------------------------------------------
 * Die bezahlten Dateien liefert die Function "deliver" aus. Ist sie nicht
 * erreichbar (z. B. pausiertes Supabase-Projekt) oder noch nicht eingerichtet,
 * würde ein Kunde bezahlen und keinen Download bekommen. Deshalb fragt die
 * Shop-Seite beim Öffnen kurz an und pausiert die Kauf-Buttons, wenn die
 * Auslieferung nicht antwortet. Antwortet sie später doch (langsame Verbindung,
 * kurzer Aussetzer), wird die Pause wieder aufgehoben.
 * Ohne JavaScript bleiben die Links unverändert.
 * Es werden keine Bestell- oder Kontodaten gesendet.
 * ========================================================================== */
(function () {
  var cfg = window.BLAZERIDGE_SHOP || {};
  var url = String(cfg.deliverUrl || "").trim();
  var links = Array.prototype.slice.call(document.querySelectorAll('a[href^="https://buy.stripe.com/"]'));
  if (!links.length) return;
  var MAIL = "einkaufnow@outlook.de";
  var configured = url.indexOf("https://") === 0 && url.indexOf("supabase.co/functions/") !== -1;
  var RETRY_AFTER = [8000, 30000];   // weitere Versuche nach einem Fehlschlag (ms)
  var state = "pending";             // pending | ok | paused
  var tries = 0;

  // Eine Anfrage: antwortet die Auslieferung und ist sie eingerichtet?
  function probe() {
    if (!configured) return Promise.resolve(false);
    return new Promise(function (resolve) {
      var done = false;
      var timer = 0;
      function finish(ok) { if (!done) { done = true; clearTimeout(timer); resolve(ok); } }
      var controller = window.AbortController ? new AbortController() : null;
      timer = setTimeout(function () { if (controller) controller.abort(); finish(false); }, 6000);
      fetch(url + "?health=1", { method: "GET", cache: "no-store", signal: controller ? controller.signal : undefined })
        .then(function (res) {
          // Ältere Function ohne ?health=1 antwortet mit 400 (Sitzungsnummer fehlt): sie ist erreichbar.
          if (res.status === 400) { finish(true); return; }
          if (!res.ok) { finish(false); return; }
          // Neue Function: { ok: true, ready: true|false }. Alles andere stammt nicht von ihr.
          return res.json().then(function (data) { finish(!!data && data.ready === true); }, function () { finish(false); });
        })
        .catch(function () { finish(false); });
    });
  }

  function pause() {
    state = "paused";
    links.forEach(function (a) {
      if (a.classList.contains("is-paused")) return;
      var name = "";
      var card = a.closest ? a.closest(".sku") : null;
      var h = card ? card.querySelector("h2") : null;
      if (h) name = h.textContent.replace(/\s+/g, " ").trim();
      a.setAttribute("data-buy-href", a.getAttribute("href"));
      a.setAttribute("data-buy-label", a.textContent);
      a.setAttribute("href", "mailto:" + MAIL + "?subject=" + encodeURIComponent("Bestellung " + name) +
        "&body=" + encodeURIComponent("Hallo BlazeRidge,\n\nich möchte " + (name || "ein Paket") + " kaufen. Bitte melde dich, sobald der Download wieder verfügbar ist.\n\nViele Grüße"));
      a.textContent = "Per E-Mail anfragen";
      a.classList.add("is-paused");
    });
    if (document.getElementById("shop-paused")) return;
    var note = document.createElement("div");
    note.id = "shop-paused";
    note.className = "notice shop-paused";
    note.setAttribute("role", "status");
    var strong = document.createElement("strong");
    strong.textContent = "Sofort-Kauf gerade pausiert";
    var p = document.createElement("p");
    p.textContent = "Der Download-Dienst antwortet im Moment nicht. Damit niemand bezahlt, ohne seine Datei zu bekommen, ist der Sofort-Kauf pausiert. Du kannst jedes Paket per E-Mail anfragen; das Gratis-Muster und die Anfragen funktionieren wie gewohnt.";
    note.appendChild(strong); note.appendChild(p);
    var grid = document.querySelector(".sku-grid");
    if (grid && grid.parentNode) grid.parentNode.insertBefore(note, grid);
  }

  function resume() {
    state = "ok";
    links.forEach(function (a) {
      if (!a.classList.contains("is-paused")) return;
      a.setAttribute("href", a.getAttribute("data-buy-href"));
      a.textContent = a.getAttribute("data-buy-label") || "Kaufen";
      a.removeAttribute("data-buy-href");
      a.removeAttribute("data-buy-label");
      a.classList.remove("is-paused");
    });
    var note = document.getElementById("shop-paused");
    if (note && note.parentNode) note.parentNode.removeChild(note);
  }

  // Erste Prüfung entscheidet; nach einem Fehlschlag folgen noch zwei Versuche.
  function check() {
    return probe().then(function (ok) {
      if (ok) { resume(); return true; }
      pause();
      var wait = RETRY_AFTER[tries];
      tries += 1;
      if (wait) setTimeout(check, wait);
      return false;
    });
  }
  var first = check();

  // Nur solange die erste Prüfung läuft, wird ein Klick aufgehalten. Danach ist es ein normaler Link.
  links.forEach(function (a) {
    a.addEventListener("click", function (event) {
      if (state !== "pending") return;
      var href = a.getAttribute("href");
      event.preventDefault();
      a.setAttribute("aria-busy", "true");
      first.then(function (ok) {
        a.removeAttribute("aria-busy");
        if (ok) window.location.href = href;
      });
    });
  });
})();
