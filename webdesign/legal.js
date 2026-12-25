// Rechtliche Links auf allen /webdesign-Seiten (Impressum, Datenschutz, AGB, Widerrufsbelehrung, Vertrag widerrufen).
(() => {
  const add = () => {
    if (document.getElementById('br-legal')) return;
    const n = document.createElement('nav');
    n.id = 'br-legal'; n.setAttribute('aria-label', 'Rechtliches');
    n.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:center;padding:18px 20px 26px;font:500 13px/1.4 system-ui,sans-serif;background:#07060A;color:rgba(246,242,247,.6);border-top:1px solid rgba(246,242,247,.12)';
    n.innerHTML = '<span>\u00a9 BlazeRidge \u00b7 Dennis Abate</span>' + [['Impressum', '/impressum.html'], ['Datenschutz', '/datenschutz.html'], ['AGB', '/agb.html'], ['Widerrufsbelehrung', '/widerrufsbelehrung.html'], ['Vertrag widerrufen', '/widerruf.html']].map(([t, h]) => '<a href="' + h + '" style="' + (h === '/widerruf.html' ? 'color:#F6F2F7;font-weight:700;border:1px solid #FF6A1A;border-radius:999px;padding:4px 12px;text-decoration:none' : 'color:#F6F2F7;text-decoration:underline') + '">' + t + '</a>').join('');
    const settings = document.createElement('a');
    settings.href = '/datenschutz.html#browser-speicher';
    settings.dataset.brSettings = '';
    settings.style.cssText = 'display:inline-flex;min-height:44px;align-items:center;touch-action:manipulation;color:#F6F2F7;text-decoration:underline';
    settings.textContent = 'Cookie-Einstellungen';
    n.appendChild(settings);
    document.body.appendChild(n);
  };
  const start = () => { setTimeout(add, 600); new MutationObserver(add).observe(document.body, { childList: true }); };
  document.readyState === 'complete' ? start() : addEventListener('load', start);
})();
