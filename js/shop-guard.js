/* ============================================================================
 * BLAZERIDGE – Shop-Absicherung
 * ----------------------------------------------------------------------------
 * Die bezahlten Dateien liefert die Function "deliver" aus. Ist sie nicht
 * erreichbar (z. B. pausiertes Supabase-Projekt) oder noch nicht eingerichtet,
 * würde ein Kunde bezahlen und keinen Download bekommen. Deshalb fragt die
 * Shop-Seite beim Öffnen kurz an und pausiert die Kauf-Buttons, wenn die
 * Auslieferung nicht antwortet. Ohne JavaScript bleiben die Links unverändert.
 * Es werden keine Bestell- oder Kontodaten gesendet.
 * ========================================================================== */
(function () {
  var cfg = window.BLAZERIDGE_SHOP || {};
  var url = String(cfg.deliverUrl || "").trim();
  var links = Array.prototype.slice.call(document.querySelectorAll('a[href^="https://buy.stripe.com/"]'));
  if (!links.length) return;
  var MAIL = "einkaufnow@outlook.de";
  var configured = url.indexOf("https://") === 0 && url.indexOf("supabase.co/functions/") !== -1;

  // Antwortet die Auslieferung? true = ja, false = nein.
  var ready = !configured ? Promise.resolve(false) : new Promise(function (resolve) {
    var done = false;
    function finish(ok) { if (!done) { done = true; resolve(ok); } }
    var controller = window.AbortController ? new AbortController() : null;
    setTimeout(function () { if (controller) controller.abort(); finish(false); }, 6000);
    fetch(url + "?health=1", { method: "GET", signal: controller ? controller.signal : undefined })
      .then(function (res) {
        // Neue Function: 200 mit { ready: true|false }. Ältere Function: 400 (Sitzungsnummer fehlt) = erreichbar.
        if (res.status === 400) { finish(true); return; }
        if (!res.ok) { finish(false); return; }
        return res.json().then(function (data) { finish(!data || data.ready !== false); }, function () { finish(true); });
      })
      .catch(function () { finish(false); });
  });

  function pause() {
    links.forEach(function (a) {
      var name = "";
      var card = a.closest ? a.closest(".sku") : null;
      var h = card ? card.querySelector("h2") : null;
      if (h) name = h.textContent.replace(/\s+/g, " ").trim();
      a.setAttribute("data-buy-href", a.getAttribute("href"));
      a.setAttribute("href", "mailto:" + MAIL + "?subject=" + encodeURIComponent("Bestellung " + name) +
        "&body=" + encodeURIComponent("Hallo BlazeRidge,\n\nich möchte " + (name || "ein Paket") + " kaufen. Bitte melde dich, sobald der Download wieder verfügbar ist.\n\nViele Grüße"));
      a.removeAttribute("target");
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

  ready.then(function (ok) { if (!ok) pause(); });

  // Klick, bevor die Prüfung fertig ist: Ergebnis abwarten, dann weiterleiten oder pausieren.
  links.forEach(function (a) {
    a.addEventListener("click", function (event) {
      if (a.classList.contains("is-paused")) return;
      var href = a.getAttribute("href");
      event.preventDefault();
      ready.then(function (ok) {
        if (ok) window.location.href = href;
      });
    });
  });
})();
