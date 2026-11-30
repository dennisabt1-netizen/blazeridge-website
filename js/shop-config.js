/* ============================================================================
 * BLAZERIDGE – Shop-Lieferung
 * ----------------------------------------------------------------------------
 * Öffentliche URL der Edge Function. Kein Stripe-Geheimnis hier.
 * Anleitung: SETUP-SHOP.md
 * deliverUrl ist die öffentliche URL der Function deliver, z. B.
 * https://ubykffpdqvlhuijofmcu.supabase.co/functions/v1/deliver
 * withdrawalUrl ist die öffentliche URL der Function für den Online-Widerruf
 * (z. B. .../functions/v1/shop-withdrawal). Solange sie leer ist, erzeugt
 * widerruf.html eine fertige E-Mail statt eines Online-Versands.
 * ========================================================================== */
window.BLAZERIDGE_SHOP = {
  deliverUrl: "https://ubykffpdqvlhuijofmcu.supabase.co/functions/v1/deliver",
  withdrawalUrl: ""
};
