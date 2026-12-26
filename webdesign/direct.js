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
  const section = /^\/webdesign(?:\/(?:faq|studio|shop(?:\/(onepager|business-website|shop-experience))?))?(?:\/index\.html|\/)?$/;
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


  // Fine, offset elevation lines. Only composited layers move during scroll.
  function backdrop() {
    const field = document.createElement('div');
    field.id = 'br-ridge';
    field.setAttribute('aria-hidden', 'true');
    const lines = Array.from({length: 21}, (_, i) => {
      const t = i / 20;
      const d = 'M-60 ' + (510 + i*11) +
        ' C165 ' + (455 + i*10) + ' 210 ' + (195 + i*17) + ' 430 ' + (230 + i*14) +
        ' S705 ' + (445 + i*8) + ' 905 ' + (300 + i*5) +
        ' S1140 ' + (50 + i*15) + ' 1500 ' + (10 + i*7);
      return '<path d="' + d + '" opacity="' + (.19 + .56 * Math.sin(t*Math.PI)).toFixed(2) + '"/>' +
        (i === 6 || i === 14 ? '<path class="br-current" d="' + d + '" pathLength="100" />' : '');
    }).join('');
    field.innerHTML = `
      <div class="br-atmosphere"></div>
      <svg class="br-contours" viewBox="0 0 1440 800" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="br-contour-color">
            <stop stop-color="#ff7737" stop-opacity=".85"/>
            <stop offset=".31" stop-color="#ff6321" stop-opacity=".17"/>
            <stop offset=".52" stop-color="#ff7941" stop-opacity=".04"/>
            <stop offset=".84" stop-color="#ff7635" stop-opacity=".5"/>
            <stop offset="1" stop-color="#baff48" stop-opacity=".6"/>
          </linearGradient>
        </defs>
        <g stroke="url(#br-contour-color)" stroke-width=".92">${lines}</g>
      </svg><div class="br-embers"></div>`;
    document.body.appendChild(field);
    const sparks = field.querySelector('.br-embers');
    for (let i=0; i<24; i++) {
      const dot = document.createElement('i');
      dot.style.cssText = 'left:' + ((i*47+5)%100) + '%;top:' + ((i*31+12)%100) +
        '%;animation-delay:-' + (i*3.71) + 's;animation-duration:' + (10+i%8) + 's';
      sparks.appendChild(dot);
    }
    const contours = field.querySelector('.br-contours');
    const glow = field.querySelector('.br-atmosphere');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function draw() {
      frame = 0;
      const quiet = reduce.matches || root.dataset.motion === 'reduced' ||
        navigator.connection?.saveData || document.hidden;
      field.classList.toggle('br-quiet', !!quiet);
      if (quiet) {
        contours.style.transform = glow.style.transform = '';
        return;
      }
      const y = Math.max(0, window.scrollY);
      const phase = y / Math.max(480, window.innerHeight);
      const offset = Math.sin(phase * 1.15);
      contours.style.transform = 'translate3d(' + (offset * -4) + '%, ' + (-10 * Math.sin(phase * .88)) + '%, 0)';
      glow.style.transform = 'translate3d(' + (offset * 6) + '%, ' + (8 * Math.sin(phase)) + '%, 0)';
    }
    function schedule() { if (!frame && !field.classList.contains('br-quiet')) frame = requestAnimationFrame(draw); }
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule, {passive:true});
    document.addEventListener('visibilitychange', draw);
    reduce.addEventListener('change', draw);
    new MutationObserver(draw).observe(root, {attributes:true, attributeFilter:['data-motion']});
    draw();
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
    const match = section.exec(location.pathname);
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
    root.classList.toggle('br-ridge-home', /^\/webdesign\/(index\.html)?$/.test(location.pathname));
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
    await Promise.all([style('/media/fonts/fonts.css'), style('/site-menu.css?v=20261226a'),
      style('/webdesign/shop-nav.css?v=ridge2')]);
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
    <a href="/videobeispiele/">Videobeispiele</a>
    <a class="wd-navlink" href="/website-designer/">Designer</a>
    <a href="/website-check/">Website-Check</a>
  </nav>
  <a class="btn btn-ghost subscribe-jump" href="/anfrage/?paket=website" aria-label="Projekt anfragen"><span>Anfragen</span> ↗</a>`;
    original.classList.add('br-shop-original');
    original.before(header);
    await script('/site-menu.js?v=20261226a');
    menu = document.getElementById('site-menu');
    if (!menu || !header.querySelector('.menu-btn')) return;
    shopTools();
    sync();
    try { backdrop(); } catch (_) { /* Navigation works without the decorative layer. */ }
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
