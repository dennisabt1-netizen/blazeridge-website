/* ============================================================================
 * BLAZERIDGE – Vertrag widerrufen (§ 356a BGB)
 * ----------------------------------------------------------------------------
 * Zwei Stufen: Angaben eingeben -> "Widerruf bestätigen".
 * Mit window.BLAZERIDGE_SHOP.withdrawalUrl (Supabase Edge Function) wird der
 * Widerruf online übermittelt und der Eingang sofort bestätigt.
 * Ohne diese Adresse erzeugt die Seite eine fertige E-Mail an den Anbieter.
 * Eingaben werden nur als Text gesetzt, nie als HTML.
 * ========================================================================== */
(function () {
  var MAIL = "einkaufnow@outlook.de";
  var form = document.getElementById("withdrawal-form");
  var review = document.getElementById("withdrawal-review");
  var summary = document.getElementById("withdrawal-summary");
  var status = document.getElementById("withdrawal-status");
  var confirmBtn = document.getElementById("withdrawal-confirm");
  var editBtn = document.getElementById("withdrawal-edit");
  var after = document.getElementById("withdrawal-after");
  var mailLink = document.getElementById("withdrawal-mail");
  var copyBtn = document.getElementById("withdrawal-copy");
  if (!form || !review || !confirmBtn) return;
  // Formular erst zeigen, wenn dieses Skript wirklich läuft.
  var nojs = document.getElementById("withdrawal-nojs");
  if (nojs) nojs.hidden = true;
  form.hidden = false;

  var cfg = window.BLAZERIDGE_SHOP || {};
  var url = String(cfg.withdrawalUrl || "").trim();
  var online = /^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/[a-z0-9-]+$/i.test(url);
  var submission = null;
  var text = "";
  var mailNote = document.getElementById("withdrawal-mailnote");
  if (mailNote) mailNote.hidden = online;
  confirmBtn.textContent = online ? "Widerruf bestätigen" : "E-Mail-Entwurf öffnen";

  function clean(value, max) {
    return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
  }
  function newId() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return "w-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function stamp(date) {
    try {
      return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(date);
    } catch (e) { return date.toISOString(); }
  }
  function declaration(s) {
    return "Hiermit widerrufe ich den von mir abgeschlossenen Vertrag.\n\n" +
      "Vertrag oder Vertragsteil: " + s.order + "\n" +
      "Name: " + s.name + "\n" +
      "E-Mail für die Eingangsbestätigung: " + s.email + "\n" +
      "Erklärt am: " + stamp(new Date(s.declaredAt)) + "\n" +
      "Kennung: " + s.id;
  }
  function say(message, isError) {
    status.textContent = message;
    status.classList.toggle("is-error", !!isError);
  }
  function fail(field, message) {
    ["name", "order", "email"].forEach(function (n) { form.elements[n].removeAttribute("aria-invalid"); });
    field.setAttribute("aria-invalid", "true");
    say(message, true);
    field.focus();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var name = clean(form.elements.name.value, 120);
    var order = clean(form.elements.order.value, 750);
    var email = clean(form.elements.email.value, 254);
    if (!name) { fail(form.elements.name, "Bitte geben Sie Ihren Namen an."); return; }
    if (!order) { fail(form.elements.order, "Bitte nennen Sie den Vertrag, den Sie widerrufen möchten."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fail(form.elements.email, "Bitte geben Sie eine gültige E-Mail-Adresse an."); return; }
    ["name", "order", "email"].forEach(function (n) { form.elements[n].removeAttribute("aria-invalid"); });
    submission = { id: (submission && submission.id) || newId(), name: name, order: order, email: email, declaredAt: new Date().toISOString() };
    text = declaration(submission);
    summary.textContent = text;
    form.hidden = true;
    review.hidden = false;
    after.hidden = true;
    say("");
    document.getElementById("w-review-title").focus();
  });

  editBtn.addEventListener("click", function () {
    review.hidden = true;
    after.hidden = true;
    form.hidden = false;
    say("");
    form.elements.name.focus();
  });

  function mailHref() {
    return "mailto:" + MAIL + "?subject=" + encodeURIComponent("Widerruf – " + submission.name) +
      "&body=" + encodeURIComponent(text + "\n");
  }
  function viaMail(prefix) {
    var href = mailHref();
    var tooLong = href.length > 1900;   // viele Mailprogramme kappen mailto-Adressen bei rund 2.000 Zeichen
    mailLink.setAttribute("href", href);
    mailLink.hidden = tooLong;
    after.hidden = false;
    if (tooLong) {
      say((prefix || "") + "Ihr Text ist für einen automatisch erzeugten E-Mail-Entwurf zu lang. Bitte kopieren Sie die Widerrufserklärung mit „Text kopieren“ und senden Sie sie per E-Mail an " + MAIL + ". Erst damit ist der Widerruf übermittelt. Den Eingang bestätige ich Ihnen unverzüglich per E-Mail.");
      status.focus();
      return;
    }
    say((prefix || "") + "Ihr E-Mail-Programm öffnet sich mit der fertigen Widerrufserklärung. Bitte senden Sie die E-Mail ab – erst damit ist der Widerruf übermittelt. Den Eingang bestätige ich Ihnen unverzüglich per E-Mail. Öffnet sich kein E-Mail-Programm, kopieren Sie den Text und senden Sie ihn an " + MAIL + ".");
    window.location.href = href;
  }

  confirmBtn.addEventListener("click", function () {
    if (!submission) return;
    if (!online) { viaMail(""); return; }
    confirmBtn.disabled = true;
    editBtn.disabled = true;
    say("Ihr Widerruf wird übermittelt …");
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 15000);
    fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: submission.id, name: submission.name, order: submission.order, email: submission.email }),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      return response.json().then(function (data) { return { ok: response.ok, data: data }; });
    }).then(function (result) {
      clearTimeout(timer);
      if (!result.ok || !result.data || !result.data.receivedAt) throw new Error("not confirmed");
      var received = new Date(result.data.receivedAt);
      if (isNaN(received.getTime())) received = new Date();   // Eingang ist bestätigt; ein unlesbares Datum darf die Meldung nicht kippen
      review.hidden = true;
      say("Ihr Widerruf ist eingegangen. Kennung: " + (result.data.id || submission.id) + ". Eingang: " + stamp(received) + ". " +
        (result.data.emailPending ? "Die Eingangsbestätigung per E-Mail folgt." : "Die Eingangsbestätigung wurde an " + submission.email + " gesendet."));
      status.focus();
    }).catch(function () {
      clearTimeout(timer);
      confirmBtn.disabled = false;
      editBtn.disabled = false;
      viaMail("Die Online-Übermittlung hat nicht geklappt. ");
    });
  });

  function copySelection() {
    try {
      var range = document.createRange();
      range.selectNodeContents(summary);
      var sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      return document.execCommand("copy");
    } catch (e) { return false; }
  }

  var copyTimer;
  copyBtn.addEventListener("click", async function () {
    var current = submission;
    var copied = false;
    clearTimeout(copyTimer);
    copyBtn.textContent = "Text kopieren";
    copyBtn.disabled = true;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (e) { /* Bei verweigertem Zugriff die Textauswahl versuchen. */ }
    copyBtn.disabled = false;
    if (after.hidden || current !== submission) return;
    if (!copied && !copySelection()) {
      say("Bitte markieren Sie den Text unter „Widerruf prüfen“ und kopieren Sie ihn von Hand. Senden Sie ihn anschließend per E-Mail an " + MAIL + ". Erst damit ist der Widerruf übermittelt.", true);
      return;
    }
    copyBtn.textContent = "Kopiert";
    copyTimer = setTimeout(function () { copyBtn.textContent = "Text kopieren"; }, 2000);
    say("Text kopiert. Bitte fügen Sie ihn in eine E-Mail ein und senden Sie diese an " + MAIL + ". Erst damit ist der Widerruf übermittelt.");
  });
})();
