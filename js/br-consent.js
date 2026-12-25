/* BlazeRidge – browser preferences. No external dependencies or network calls. */
(() => {
  'use strict';
  if (window.BRConsent) return;
  const key = 'blazeridge.consent.v1';
  const lifetime = 180 * 86400000;
  const packages = 'blazeridge.package-selection.v1';
  const hint = 'br.visit.bounds';
  let temporary = false;
  function read() {
    try {
      const c = JSON.parse(localStorage.getItem(key));
      if (c && typeof c.list === 'boolean' && typeof c.transition === 'boolean' &&
          Number.isSafeInteger(c.at) && c.at <= Date.now() && Date.now() - c.at < lifetime) return c;
    } catch {}
    return null;
  }
  let choice = read();
  function clearOptional() {
    if (!choice?.list) try { localStorage.removeItem(packages); } catch {}
    if (!choice?.transition) try { sessionStorage.removeItem(hint); } catch {}
  }
  function allowed(name) {
    return (name === 'list' || name === 'transition') && choice?.[name] === true &&
           Date.now() - choice.at < lifetime;
  }
  function notify() {
    clearOptional();
    dispatchEvent(new CustomEvent('br:consent-change'));
  }
  // Old entries must never be restored without permission.
  if (choice) clearOptional();
  else {
    try {
      if (localStorage.getItem(key) !== null) {
        localStorage.removeItem(key);
        clearOptional();
      }
    } catch {}
  }
  const api = Object.freeze({allowed, open: () => show(true)});
  window.BRConsent = api;
  let panel, host, ui, opener, notice, timer;
  const infoPage = /^\/(?:datenschutz|impressum|agb|widerruf|widerrufsbelehrung)\.html$/.test(location.pathname);
  const automatic = !infoPage && window.self === window.top && !/^\/webdesign\/anfrage\/?$/.test(location.pathname);
  const get = id => ui.getElementById(id);
  function close() {
    if (!panel) return;
    panel.hidden = true;
    if (opener?.isConnected) opener.focus({preventScroll:true});
    opener = null;
  }
  function show(details = false) {
    if (!panel) return;
    notice.hidden = true;
    if (details) opener = document.activeElement;
    get('list').checked = allowed('list');
    get('transition').checked = allowed('transition');
    get('prefs').open = details;
    panel.hidden = false;
    panel.scrollTop = 0;
    if (details) get('title').focus({preventScroll:true});
  }
  function save(list, transition) {
    choice = {list, transition, at:Date.now()};
    temporary = false;
    try {
      localStorage.setItem(key, JSON.stringify(choice));
    } catch {
      temporary = true;
      try { localStorage.removeItem(key); } catch {}
    }
    notify();
    close();
    clearTimeout(timer);
    notice.textContent = temporary ? 'Browserspeicher gesperrt. Die Wahl gilt nur auf dieser Seite.' :
      list || transition ? 'Auswahl gespeichert' : 'Nur notwendige Funktionen aktiv';
    notice.hidden = false;
    timer = setTimeout(() => { notice.hidden = true; }, temporary ? 6000 : 2400);
  }
  function sync() {
    if (temporary) return;
    const fresh = read();
    if (choice?.at === fresh?.at && choice?.list === fresh?.list &&
        choice?.transition === fresh?.transition) return;
    choice = fresh;
    notify();
    if (choice) close();
    else {
      try { localStorage.removeItem(key); } catch {}
      if (automatic) show();
    }
  }
  addEventListener('storage', e => { if (!e.key || e.key === key) { temporary = false; sync(); } });
  addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-br-settings]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(true);
  }, true);
  function mount() {
    host = document.createElement('br-privacy');
    host.style.cssText = 'display:block!important;position:static!important;height:0!important;width:0!important';
    ui = host.attachShadow({mode:'open'});
    ui.innerHTML = `
      <style>
        :host {all:initial;color-scheme:dark}
        * {box-sizing:border-box} [hidden]{display:none!important}
        section,output {position:fixed;z-index:2147483645;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));width:min(468px,calc(100vw - 32px));font:400 15px/1.48 Inter,system-ui,sans-serif;letter-spacing:normal;color:#faf8fa;background:#131116;border:1px solid #49424b;border-radius:20px;box-shadow:0 12px 58px #0008;text-align:left;overflow-wrap:anywhere}
        section {padding:22px;max-height:calc(100vh - 40px);max-height:calc(100dvh - 42px - env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain}
        header,.links,.actions,label {display:flex;align-items:center;gap:10px}
        header {color:#ff945a;font-size:12px;letter-spacing:1.55px;font-weight:800;text-transform:uppercase}
        svg {display:block;flex-shrink:0}
        button,summary,input,a {cursor:pointer;touch-action:manipulation}
        h2 {font:750 25px/1.16 Inter,system-ui,sans-serif;letter-spacing:-.7px;margin:12px 0 8px;outline:none}
        p {color:#dbd7de;margin:0 0 14px}
        button {border:1px solid #ff985f;background:#ff8641;color:#1b0d06;min-height:46px;padding:10px 6px;font:700 14px/1.25 Inter,system-ui,sans-serif;border-radius:11px;flex:1}
        button:hover {background:#ffa571}
        #close {display:grid;place-items:center;flex:none;margin:-8px -8px -8px auto;padding:0;width:40px;min-height:40px;background:transparent;color:#e0dbe2;border:0}
        #close:hover {background:#ffffff16}
        :is(a,button,summary,input):focus-visible {outline:3px solid #ffe394;outline-offset:3px}
        summary {font-weight:650;line-height:2;color:#fff}
        details {border-top:1px solid #ffffff24;padding:6px 0;margin:0 0 10px}
        label {align-items:flex-start;padding:11px 1px;border-top:1px solid #ffffff16;cursor:pointer}
        label small {display:block;font-size:13px;font-weight:400;color:#d1cbd4;margin-top:3px}
        input {width:20px;height:20px;flex:none;accent-color:#ff8d4c;margin:2px 3px 0 0}
        #save {background:#302c34;color:white;border-color:#857d89;width:100%;margin:4px 0}
        .links {margin:13px 0 0;justify-content:center;flex-wrap:wrap;gap:4px 16px;font-size:13px}
        a {color:#ded9e2;text-underline-offset:3px}
        output {padding:14px 18px;font-size:14px;width:auto;max-width:calc(100vw - 32px);pointer-events:none}
        @media(max-width:520px){section,output{bottom:max(10px,env(safe-area-inset-bottom));left:10px;width:calc(100vw - 20px);padding:17px;font-size:14px}h2{font-size:23px}button{font-size:13px}.actions{gap:8px}}
        @media(max-width:348px){.actions{flex-direction:column}button{width:100%}}
        @media(prefers-reduced-motion:no-preference){section{animation:appear .24s ease-out}@keyframes appear{from{opacity:0;transform:translateY(12px)}}}
      </style>
      <section role="dialog" aria-labelledby="title" aria-describedby="description" hidden>
        <header><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21.7 12.2a9.7 9.7 0 1 1-10-9.9 5 5 0 0 0 5 5 5 5 0 0 0 5 4.9Z"/><path stroke-width="3" stroke-linecap="round" d="M7.5 10h.01M10 16.3h.01M15.5 14h.01"/></svg>BlazeRidge
          <button id="close" type="button" aria-label="Schließen, ohne die Auswahl zu ändern"><svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg></button>
        </header>
        <h2 tabindex="-1" id="title">Cookies &amp; Browserspeicher</h2>
        <p id="description">Dürfen wir deine Paketauswahl und kurze Hinweise für animierte Seitenwechsel in diesem Browser speichern? Wir nutzen keine Werbe- oder Analyse-Cookies.</p>
        <details id="prefs"><summary>Einzeln auswählen</summary>
          <p>Notwendige Funktionen wie Anmeldung und Anfragen bleiben aktiv. Wir merken uns deine Entscheidung für 180 Tage. Du kannst sie unten auf jeder Seite ändern.</p>
          <label><input id="list" type="checkbox"><span><strong>Merkliste und Vergleich</strong><small>Ausgewählte Webdesign-Pakete beim nächsten Besuch wieder anzeigen. Beim Ausschalten löschen wir die gespeicherte Auswahl.</small></span></label>
          <label><input id="transition" type="checkbox"><span><strong>Animierte Seitenwechsel</strong><small>Für den Übergang merken wir uns kurz den Seitenpfad und die Position der angeklickten Kachel in diesem Tab.</small></span></label>
          <button type="button" id="save">Auswahl speichern</button>
        </details>
        <div class="actions"><button type="button" id="deny">Alle ablehnen</button><button type="button" id="accept">Alle akzeptieren</button></div>
        <div class="links"><a href="/datenschutz.html#browser-speicher">Datenschutz</a><a href="/impressum.html">Impressum</a></div>
      </section>
      <output hidden role="status"></output>`;
    panel = ui.querySelector('section');
    notice = ui.querySelector('output');
    get('deny').onclick = () => save(false,false);
    get('accept').onclick = () => save(true,true);
    get('save').onclick = () => save(get('list').checked,get('transition').checked);
    get('close').onclick = close;
    addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
    document.body.append(host);
    if (!choice && automatic) show();
    if (location.pathname.startsWith('/webdesign/')) {
      new MutationObserver(() => { if (!host.isConnected) document.body.append(host); })
        .observe(document.body,{childList:true});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
