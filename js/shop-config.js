/* ============================================================================
 * BLAZERIDGE – Shop-Lieferung
 * ----------------------------------------------------------------------------
 * Öffentliche URL der Edge Function. Kein Stripe-Geheimnis hier.
 * Anleitung: SETUP-SHOP.md
 * deliverUrl ist die öffentliche URL des Cloudflare Workers "blazeridge-deliver"
 * (cloudflare/deliver), z. B. https://blazeridge-deliver.<konto>.workers.dev
 * Solange sie leer ist, pausiert js/shop-guard.js die Kauf-Buttons.
 * withdrawalUrl ist die öffentliche URL der Function für den Online-Widerruf
 * (z. B. .../functions/v1/shop-withdrawal). Solange sie leer ist, erzeugt
 * widerruf.html eine fertige E-Mail statt eines Online-Versands.
 * ========================================================================== */
window.BLAZERIDGE_SHOP = {
  deliverUrl: "https://blazeridge-deliver.dennisabt1.workers.dev",
  withdrawalUrl: ""
};
