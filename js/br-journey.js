/* Only enhance native navigations. Anchors, form submits, history and scroll
   restoration always stay with the browser or the Webdesign router. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const web = location.pathname.startsWith('/webdesign/');
  const allowed = () => {
    if (reduced.matches || navigator.connection?.saveData ||
        root.dataset.motion === 'reduced' || root.classList.contains('motion-off') ||
        new URLSearchParams(location.search).has('static')) return false;
    try { if (localStorage.getItem('blazeridge.reduceMotion') === '1') return false; } catch {}
    return true;
  };
  const path = url => url.pathname.replace(/\/index\.html$|\/$/, '') || '/';
  function depth(url) {
    const p = path(url);
    if (p === '/') return 0;
    if (p === '/anfrage') return 5;
    if (p === '/webdesign/anfrage') return 4;
    if (p.startsWith('/webdesign/shop/')) return 3;
    if (p === '/webdesign/shop' || p === '/webdesign/studio') return 2;
    return 1;
  }
  const visible = el => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight &&
      r.right > 0 && r.left < innerWidth && !el.closest('[inert],[hidden]') &&
      getComputedStyle(el).visibility === 'visible';
  };

  let clicked;
  addEventListener('click', e => {
    clicked = e.target.closest?.('a[href]');
  }, true);
  function sourceLink(other) {
    function matches(a) {
      if (!a || !a.isConnected || !visible(a)) return false;
      const link = new URL(a.href);
      return link.origin === other.origin && path(link) === path(other) && link.search === other.search;
    }
    if (matches(clicked)) return clicked;
    const links = [...document.querySelectorAll('main a[href]')];
    return links.find(a => matches(a) && a.closest('.route-list,.br-offer')) || links.find(matches);
  }

  // The next page gets only a short-lived route hint and the tile's
  // on-screen bounds. Never record query strings, form data or account URLs.
  const key = 'br.visit.bounds';
  function takeHint() {
    if (!window.BRConsent?.allowed('transition')) return;
    try {
      const value = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      const hint = JSON.parse(value);
      if (hint && Date.now() - hint.time < 8000 && hint.to === path(location) &&
          typeof hint.from === 'string' && /^\/[a-z\d./-]*$/i.test(hint.from)) return hint;
    } catch {}
  }
  function aperture(el) {
    if (!visible(el)) return null;
    const b = el.getBoundingClientRect();
    const clip = n => Math.round(Math.max(0, Math.min(98, n * 100)));
    return [clip(b.top / innerHeight), clip(1 - b.right / innerWidth),
            clip(1 - b.bottom / innerHeight), clip(b.left / innerWidth)];
  }
  function frame(bounds) {
    root.style.removeProperty('--br-bounds');
    if (Array.isArray(bounds) && bounds.length === 4 &&
        bounds.every(v => Number.isInteger(v) && v >= 0 && v <= 98)) {
      root.style.setProperty('--br-bounds', bounds.map(v => v + '%').join(' '));
    }
  }
  function pair(other, outgoing, reverse, hint) {
    const fromCard = outgoing !== reverse;
    const link = fromCard && sourceLink(other);
    const tile = link?.closest?.('.route-list a,.offer-list a,.sales-paths a');
    const offer = link?.closest?.('.br-offer');
    const bounds = aperture(tile || offer || link);
    if (outgoing) {
      if (window.BRConsent?.allowed("transition")) try {
        sessionStorage.setItem(key, JSON.stringify({
          time:Date.now(), from:path(location), to:path(other), bounds
        }));
      } catch {}
    } else {
      frame(reverse ? bounds : hint?.bounds);
    }
    const names = [];
    function mark(el, name) {
      if (!visible(el) || getComputedStyle(el).display === 'inline') return;
      el.style.viewTransitionName = name;
      names.push(el);
    }
    const q = selector => document.querySelector(selector);
    if (fromCard) {
      mark(tile?.querySelector('strong') || offer?.querySelector('h2') || link, 'br-title');
      if (tile?.matches('.route-list a')) mark(tile.querySelector('svg'), 'br-art');
    } else {
      mark(q('main h1'), 'br-title');
      if (path(other) === '/') mark(q('#main nav.coord + div.grid > div:first-child > .laptop-toggle'), 'br-art');
    }
    if (['/', '/shop.html'].includes(path(location)) && ['/', '/shop.html'].includes(path(other))) {
      mark(q('header.nav'), 'br-bar');
      mark(q('.deal-band,.offer-prices'), 'br-prices');
    }
    return () => { for (const el of names) el.style.removeProperty('view-transition-name'); };
  }

  function cross(event, outgoing) {
    const transition = event.viewTransition;
    if (!transition) return;
    // Not every page participates, and a second navigation can supersede
    // this one. Both cases reject ready while the navigation itself succeeds.
    transition.ready.catch(() => {});
    if (!allowed()) { transition.skipTransition(); return; }
    const activation = outgoing ? event.activation : window.navigation?.activation;
    const hint = outgoing ? null : takeHint();
    const url = outgoing ? activation?.entry?.url : activation?.from?.url || hint?.from;
    root.removeAttribute('data-br-route');
    if (!outgoing) root.removeAttribute('data-br-direction');
    root.setAttribute('data-br-arrival', '');
    if (!url) return;
    const other = new URL(url, location.origin);
    // Avoid taking a snapshot for links to non-participating pages such
    // as login or the newsletter. Let them load without an animation.
    const route = path(other);
    if (other.origin !== location.origin || (outgoing &&
        !['/', '/shop.html', '/website-check', '/website-designer', '/was-koennen-wir', '/design-test', '/anfrage', '/beispiele', '/webdesign'].includes(route) &&
        !route.startsWith('/beispiele/') && !route.startsWith('/webdesign/'))) {
      transition.skipTransition();
      return;
    }
    const reverse = outgoing ? depth(other) < depth(location) : depth(other) > depth(location);
    root.dataset.brDirection = reverse ? 'back' : 'forward';
    const clear = pair(other, outgoing, reverse, hint);
    transition.finished.then(clear, clear);
  }
  addEventListener('pageswap', event => cross(event, true));
  addEventListener('pagereveal', event => cross(event, false));
  if (!('onpagereveal' in window) && allowed()) root.setAttribute('data-br-simple', '');

  // Client-side product links never swap documents. Ask the existing router
  // to animate its render, leaving filters, pricing choices and tabs instant.
  if (!web) return;
  let attached = false;
  function connect() {
    const router = window.__TSR_ROUTER__;
    if (attached || !router?.subscribe) return;
    attached = true;
    watcher.disconnect();
    router.subscribe('onBeforeNavigate', ({pathChanged, fromLocation, toLocation}) => {
      // This router exposes paths relative to its /webdesign base. It
      // also normalises a trailing slash on the first filter interaction.
      const route = info => ({pathname:'/webdesign' + (info?.pathname || '/')});
      const before = route(fromLocation), after = route(toLocation);
      const changed = pathChanged && path(before) !== path(after);
      const animate = !!(changed && root.dataset.motion === 'full' &&
                         document.startViewTransition && allowed());
      router.shouldViewTransition = animate;
      if (!changed) return;
      root.toggleAttribute('data-br-route', animate);
      root.toggleAttribute('data-br-arrival', animate);
      if (!animate) return;
      const back = depth(before) > depth(after) ||
        fromLocation?.state?.__TSR_index > toLocation?.state?.__TSR_index;
      root.dataset.brDirection = back ? 'back' : 'forward';
      frame(!back && clicked && path(new URL(clicked.href)) === path(after) ? aperture(clicked) : null);
      clicked = null;
    });
  }
  const watcher = new MutationObserver(connect);
  watcher.observe(root, {attributes:true, attributeFilter:['data-motion']});
  addEventListener('DOMContentLoaded', connect, {once:true});
  addEventListener('load', connect, {once:true});
})();
