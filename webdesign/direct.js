// Shared by the static pages and subsequent client-side navigations.
(() => {
  const valid = new Set(['onepager', 'business-website', 'shop-experience']);
  const target = url => {
    const slug = url.searchParams.get('paket') || location.pathname.match(/\/shop\/([^/]+)/)?.[1];
    const dest = new URL('/anfrage/', location.origin);
    dest.searchParams.set('paket', 'website');
    if (valid.has(slug)) dest.searchParams.set('design', slug);
    return dest.href;
  };
  const oldPath = /^\/webdesign\/anfrage(?:\/index\.html|\/)?$/;
  if (oldPath.test(location.pathname)) {
    location.replace(target(new URL(location.href)));
    return;
  }
  // The Webdesign router may insert links after loading or intercept static links.
  document.addEventListener('click', event => {
    const a = event.target.closest?.('a[href]');
    if (!a || a.origin !== location.origin || event.defaultPrevented || a.hasAttribute('download')) return;
    if (oldPath.test(a.pathname)) a.href = target(new URL(a.href));
    else if (a.pathname !== '/anfrage/') return;
    event.stopPropagation(); // Leave default navigation and modifier keys to the browser.
  }, true);
})();

/* The shop's router keeps the document alive when switching packages.
   Mount the shared site menu after hydration and keep the original controls
   available until the replacement header is fully operational. */
(() => {
  const root = document.documentElement;
  const shop = /^\/webdesign\/shop(?:\/(onepager|business-website|shop-experience))?(?:\/index\.html|\/)?$/;
  let header, menu, original, tools, started = false, bound = false;
  const get = selector => original.querySelector(selector);
  const saved = () => get('button[aria-label^="Paket-Auswahl"]');
  const effects = () => get('button[aria-pressed]');
  const resource = (tag, attrs) => new Promise((resolve, reject) => {
    const node = Object.assign(document.createElement(tag), attrs);
    node.onload = resolve;
    node.onerror = reject;
    document.head.appendChild(node);
  });
  const script = src => resource('script', {src});
  const style = href => resource('link', {rel: 'stylesheet', href});

  function updateTools() {
    tools.querySelector('[data-saved]').textContent = 'Paketauswahl (' +
      (saved()?.querySelector('.text-primary')?.textContent.trim() || '0') + ')';
    tools.querySelector('[data-motion-toggle]').setAttribute('aria-pressed',
      effects()?.getAttribute('aria-pressed') || 'false');
  }

  function shopTools() {
    tools = document.createElement('div');
    tools.className = 'br-shop-tools';
    tools.innerHTML = `
      <button type="button" data-saved>Paketauswahl</button>
      <button type="button" data-motion-toggle aria-pressed="false">Effekte reduzieren</button>
      <a href="/webdesign/">Webdesign</a>
      <a href="/webdesign/studio/">Design-Konfigurator</a>
      <a href="/webdesign/faq/">FAQ</a>`;
    menu.querySelector('.site-menu__packages').after(tools);
    tools.querySelector('[data-saved]').addEventListener('click', () => {
      menu.close();
      requestAnimationFrame(() => saved()?.click());
    });
    tools.querySelector('[data-motion-toggle]').addEventListener('click', () => effects()?.click());
    new MutationObserver(updateTools).observe(original, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['aria-pressed', 'aria-label']
    });
    updateTools();
  }

  function sync() {
    if (!bound && window.__TSR_ROUTER__?.subscribe) {
      window.__TSR_ROUTER__.subscribe('onRendered', sync);
      bound = true;
    }
    const match = shop.exec(location.pathname);
    if (!match) {
      if (menu?.open) menu.close();
      root.classList.remove('br-shop-active');
      if (header) header.hidden = true;
      return;
    }
    if (!started) {
      original = document.querySelector('body > header.sticky');
      if (!original || !saved() || !effects()) return;
      started = true;
      setup().catch(() => {
        root.classList.remove('br-shop-active');
        if (header) header.hidden = true;
      });
      return;
    }
    if (!menu || !tools) return;
    const slug = match[1] || '';
    const request = '/anfrage/?paket=website' + (slug ? '&design=' + slug : '');
    const designer = '/website-designer/' + (slug ? '?paket=' + slug : '');
    header.querySelector('.subscribe-jump').href = request;
    header.querySelector('.wd-navlink').href = designer;
    menu.querySelectorAll('.site-menu__link').forEach(link => {
      if (link.pathname === '/anfrage/') link.href = request;
      if (link.pathname === '/website-designer/') link.href = designer;
    });
    header.hidden = false;
    root.classList.add('br-shop-active');
  }

  async function setup() {
    await Promise.all([style('/media/fonts/fonts.css'), style('/site-menu.css?v=dbefbff'),
      style('/webdesign/shop-nav.css?v=1')]);
    header = document.createElement('header');
    header.id = 'br-shop-nav';
    header.className = 'nav';
    header.hidden = true;
    header.innerHTML = `
  <a class="brand" href="/" aria-label="BlazeRidge Startseite">
    <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 50 32 12l18 38" stroke="#FF6A1A" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M24 50h16" stroke="#F6F2F7" stroke-width="6"/></svg>
    BlazeRidge
  </a>
  <nav class="pill" aria-label="Bereiche">
    <a href="/webdesign/shop/" data-shop-nav data-offers>Angebote</a>
    <a href="/#beispiele">Beispiele</a>
    <a class="wd-navlink" href="/website-designer/">Designer</a>
    <a href="/website-check/">Website-Check</a>
  </nav>
  <a class="btn btn-ghost subscribe-jump" href="/anfrage/?paket=website" aria-label="Projekt anfragen"><span>Anfragen</span> ↗</a>`;
    original.classList.add('br-shop-original');
    original.before(header);
    await script('/site-menu.js?v=dbefbff');
    menu = document.getElementById('site-menu');
    if (!menu || !header.querySelector('.menu-btn')) return;
    shopTools();
    sync();
    // Only check an existing account when the browser already has a login.
    try {
      if (localStorage.getItem('blazeridge-auth')) {
        if (!window.BlazeAuth) {
          await script('/js/auth-config.js');
          await script('/js/auth.js?v=20261225-sec1');
        }
        const sb = await window.BlazeAuth.client();
        const account = menu.querySelector('a[href$="/login.html"]');
        if (!account) return;
        function paint(active) {
          account.href = active ? '/konto.html' : '/login.html';
          account.querySelector('span').textContent = active ? 'Konto' : 'Login';
        }
        sb.auth.onAuthStateChange((_, session) => paint(!!session?.user));
        window.addEventListener('br:session-ended', () => paint(false));
      }
    } catch (_) { /* Login remains accessible even if storage is blocked. */ }
  }

  // The app sets data-motion from its first React effect, after hydration.
  const ready = new MutationObserver(() => {
    if (root.dataset.motion) { ready.disconnect(); sync(); }
  });
  if (root.dataset.motion) sync();
  else ready.observe(root, {attributes: true, attributeFilter: ['data-motion']});
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
})();
