/* BlazeRidge – progressive scroll effects. Leave native scrolling and the existing hero timelines intact. */
(() => {
  'use strict';
  const root = document.documentElement;
  const web = location.pathname.startsWith('/webdesign/');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const network = navigator.connection;
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window) ||
      !window.CSS?.supports('translate', '0 1px') || new URLSearchParams(location.search).has('static')) return;
  if (document.querySelector('.rail + main #heroStage')) return; // independent GSAP scenes & rail

  function markSite(fx) {
    if (web) return markWeb(fx);
    if (document.querySelector('.hubintro,.salonintro,.joinhero,.food,.bikeintro,.bakeintro')) return markDemos(fx);

    if (document.querySelector('#br-heading')) {
      fx('.br-offer, .br-demo, .br-single, .sales-paths, .br-echo, .marquee, .phone', 'custom');
      fx('.br-offer .kicker, .br-sign .kicker, .tk .eyebrow, .reel-head .kicker, .dive-copy .kicker, .block .kicker', 'left');
      fx('#br-heading, #nl-title, .reel-head h2, .dive-copy h2, #s-title', 'mask');
      fx('.br-summary, .br-window, .br-rate, .br-demo figcaption, .br-single > div, .br-sign > p:not(.nl-note), .tk .sub, .dive-copy .lead, .block .lead', 'rise', {distance: 26});
      fx('.br-price, .tk .question', 'scale');
      fx('.sales-paths a', 'rise', {distance: 48, stagger: .045});
      fx('.fmt', 'rise', {distance: 50, stagger: .036});
      fx('.dive-copy .ctas', 'custom');
    }
    if (document.querySelector('.dt-intro')) {
      fx('.dt-studio-head .kicker, .dt-next .kicker', 'left');
      fx('#st-title, #nx-title', 'mask');
      fx('.dt-studio-head .lead, .dt-ask', 'rise', {distance: 24});
      fx('.dt-next li.step', 'rise', {distance: 46, stagger: .038});
    }
    if (document.querySelector('.final')) {
      fx('.final', 'custom');
      fx('.final .kicker, .final p', 'rise');
      fx('.final h2', 'scale', {distance: 54});
      fx('.final .btn, .final .socials', 'custom');
    }
    if (document.querySelector('.offer-main')) {
      fx('.offer-visual', 'custom');
      fx('.offer-copy h1, .offer-section h2', 'mask');
      fx('.offer-section .kicker, .offer-next h3', 'left');
      fx('.offer-intro, .offer-prices, .offer-next p, .offer-fineprint', 'rise', {distance: 28});
      fx('.offer-pair article', 'rise', {distance: 48, stagger: .046});
      fx('.offer-questions details, .offer-list li', 'line');
      fx('.offer-list a > :first-child', 'rise', {distance: 18});
    }
    if (document.querySelector('#method-title')) {
      fx('.hero .art', 'custom');
      fx('#headline, #method-title, #report-title', 'mask');
      fx('.intro .lead, #summary, .next h3, .areas > li, #rows > article', 'rise', {distance: 26});
    }
    if (document.querySelector('#request')) {
      fx('#request h1, #success-title', 'mask');
      fx('.choice .intro, .contact .heading h2, .brief h2', 'rise', {distance: 20});
    }
    if (document.querySelector('.br-player')) {
      fx('.br-player', 'custom');
      fx('.hero h1, .cover-main h1, main > article h2, .section-heading h2', 'mask');
      fx('.hero > div > p, main > article > p, .cover-main .subtitle, .section-heading .kicker, .script, .hook, .prompt, .source, .checklist li', 'rise', {distance: 26});
      fx('.steps .step', 'rise', {stagger: .035});
      fx('.section-number', 'left');
    }
    // Reading pages and utility screens. Keep forms, tables and actions stationary.
    fx('main > h1, .auth-main h1, #gate-title, .topline h1', 'title');
    fx('main > h2, main > h3, .auth-main h2', 'rise', {distance: 18});
  }

function markDemos(fx) {
  // Animate stable ancestors. Menu items, time slots and drawings can rebuild at any point.
  if (document.querySelector('.hubintro')) {
    fx('.hubintro', 'custom');
    fx('.examples > a', 'custom');
  }
  if (document.querySelector('.salonintro')) {
    fx('.salonintro figure', 'custom');
    fx('.salonpick h2', 'left', {distance: 34});
    fx('.salonpick h2 + p', 'rise', {distance: 18});
    fx('.appointment h3', 'rise', {distance: 22});
  }
  if (document.querySelector('.joinhero')) {
    fx('.joinhero figure', 'custom');
    fx('.measure h2', 'mask');
    fx('.measure h2 + p', 'rise', {distance: 26});
    fx('.craft > div', 'rise', {distance: 40, stagger: .045});
  }
  if (document.querySelector('.food')) {
    fx('.food figure', 'custom');
    fx('.checks', 'custom');
    fx('.menu > h2', 'scale');
    fx('.hours > *', 'rise', {distance: 32, stagger: .035});
  }
  if (document.querySelector('.bikeintro')) {
    fx('.bikeintro .frame', 'custom');
    fx('.repair h2', 'left', {distance: 45});
    fx('.repair #care', 'rise', {distance: 26});
    fx('.movie > div > *', 'rise', {distance: 34, stagger: .03});
  }
  if (document.querySelector('.bakeintro')) {
    fx('.bakeintro figure', 'custom');
    fx('.bakeintro h2', 'rise', {distance: 26});
    fx('.bakeplan > div:first-child > *', 'rise', {distance: 38, stagger: .035});
  }
  fx('footer.close .end h2, footer.close .end p', 'rise', {distance: 28, stagger: .025});
}

function markWeb(fx) {
  // TanStack renders each route inside #main. Leave its page entrance, .scrolly
  // sequences, 3D laptops, preview internals and interactive controls alone.
  if (document.documentElement.dataset.motion !== 'full') return;

  // Showcase: numbered feature list, package typography and the closing ridge.
  fx('#get-h', 'rise', {distance: 30});
  fx('#get-h + p', 'rise', {distance: 16});
  fx('#main [aria-labelledby="get-h"] > ul > li', 'custom', {stagger: .022});
  fx('#main [aria-labelledby="teaser-h"] > ul h3', 'rise', {distance: 18, stagger: .026});
  fx('#main [aria-labelledby="cta-h"] > img', 'custom');
  fx('#cta-h', 'scale', {distance: 24});

  // Editorial headings on the catalog, configurator, FAQ and inquiry routes.
  // Detail pages have a second, nested title alongside the laptop.
  fx('#main > div > h1.display, #main nav.coord + div h1.display', 'custom');
  fx('#main .kit-card > div:last-child h2', 'rise', {distance: 18, stagger: .02});
  fx('#cmp-h, #other-products', 'rise', {distance: 22});
  fx('#main nav.coord + div + p.eyebrow', 'rise', {distance: 14});
  fx('#main > div > ol > li > h2', 'rise', {distance: 22, stagger: .03});
  fx('#main > div > ol > li > p.coord', 'custom', {stagger: .03});
  fx('#main > div > div[data-orientation="vertical"] > div[data-state]', 'custom');
  fx('#main > div > div.grid > section > div:first-child > p.eyebrow', 'custom');

  // The common signature sits outside both the live preview and the legal nav.
  fx('body > footer.grid-bg > .grid > div > span', 'custom');
  fx('body > footer.grid-bg > .grid > div > p:not(.coord)', 'rise', {distance: 14});
}


  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = n => n * n * (3 - 2 * n);
  const vars = ['--br-in', '--br-out', '--br-p', '--br-mid', '--br-dist'];
  const nodes = new Map(), active = new Set();
  let enabled = false, bound = false, dirty = true, frame = 0, mount = 0;
  let height, end, lap, line;
  const request = () => { if (enabled && !frame) frame = requestAnimationFrame(paint); };
  function measure() { dirty = true; request(); }
  const sizes = new ResizeObserver(measure);
  const visibility = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      const entry = nodes.get(target);
      if (!entry) continue;
      if (isIntersecting) active.add(entry); else active.delete(entry);
    }
    request();
  }, {rootMargin:'140px 0px'});

  function fx(selector, kind, {distance = 36, stagger = 0} = {}) {
    document.querySelectorAll(selector).forEach((el, i) => {
      if (nodes.has(el)) return;
      const item = {el, kind, delay: Math.min(.11, i * stagger), custom: kind === 'custom'};
      nodes.set(el, item);
      el.style.setProperty('--br-dist', distance + 'px');
      el.classList.add('brfx', 'brfx-' + kind);
      sizes.observe(el);
      visibility.observe(el);
    });
  }

  // The shop uses the existing local laptop frames. Decode only requested frames,
  // keep the original visible on errors and never swap in a stale image.
  function laptop() {
    const img = document.querySelector('.offer-visual img');
    if (!img || !img.src.endsWith('/f026.jpg')) return;
    const original = img.src, frames = new Map();
    let wanted = 26;
    function draw(n) {
      if (wanted === n) return;
      wanted = n;
      if (n === 26) { img.src = original; return; }
      if (!frames.has(n)) {
        const part = new Image();
        part.src = original.replace('f026.jpg', 'f' + String(n).padStart(3, '0') + '.jpg');
        frames.set(n, part.decode().then(() => part.src, () => original));
      }
      frames.get(n).then(src => { if (n === wanted && img.isConnected) img.src = src; });
    }
    return {el: img.parentElement, draw};
  }

  function bounds(item, scroll) {
    let n = item.el, top = 0;
    // Layout offsets exclude this layer's scale/translate. SVGs have no offset parent.
    if (n instanceof HTMLElement) {
      item.h = n.offsetHeight;
      while (n) {
        top += n.offsetTop;
        n = n.offsetParent;
        if (n) top += n.clientTop;
      }
    } else {
      const box = n.getBoundingClientRect();
      top = scroll + box.top;
      item.h = box.height;
    }
    item.top = top;
  }

  function paint() {
    frame = 0;
    if (!enabled) return;
    const y = Math.max(0, window.scrollY);
    const group = dirty ? nodes.values() : active;
    if (dirty) {
      height = Math.max(1, root.clientHeight);
      end = Math.max(0, root.scrollHeight - height);
      nodes.forEach(item => bounds(item, y));
      dirty = false;
    }
    const last = 1 - (end - y) / (.30 * height);
    for (const item of group) {
      const {el, top, h, delay, custom} = item;
      if (!h) continue;
      const pos = top - y;
      const p = clamp((height - pos) / (height + h));
      const enter = ease(clamp(Math.max(last, (1 - pos / height - delay) / .31)));
      const leave = ease(clamp(-pos / Math.max(h, height * .32)));
      const style = el.style;
      if (item.enter !== enter) style.setProperty('--br-in', enter.toFixed(4));
      if (item.leave !== leave) style.setProperty('--br-out', leave.toFixed(4));
      if (custom && item.p !== p) {
        style.setProperty('--br-p', p.toFixed(4));
        style.setProperty('--br-mid', (p * 2 - 1).toFixed(4));
      }
      if (lap && el === lap.el && p > 0 && p < 1) {
        const open = Math.min(enter, 1 - ease(clamp((p - .62) / .34)));
        lap.draw(26 - 2 * Math.round(9 * (1 - open)));
      }
      item.enter = enter; item.leave = leave; item.p = p;
    }
    line.style.transform = 'scaleX(' + (end ? clamp(y / end) : 0) + ')';
  }

  function clear() {
    visibility.disconnect();
    sizes.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    active.clear();
    nodes.forEach(({el,kind}) => {
      el.classList.remove('brfx', 'brfx-' + kind);
      for (const key of vars) el.style.removeProperty(key);
    });
    nodes.clear();
    lap?.draw(26);
    lap = null;
    line?.remove();
  }

  function sync() {
    mount = 0;
    if (web && !bound && window.__TSR_ROUTER__?.subscribe) {
      window.__TSR_ROUTER__.subscribe('onRendered', schedule);
      bound = true;
    }
    enabled = !reduced.matches && !network?.saveData && !root.classList.contains('motion-off') &&
      root.dataset.motion !== 'reduced' && (!web || root.dataset.motion === 'full');
    clear();
    if (!enabled) return;
    line = document.createElement('div');
    line.id = 'br-read-line';
    line.setAttribute('aria-hidden', 'true');
    document.body.append(line);
    markSite(fx);
    lap = laptop();
    sizes.observe(document.body);
    sizes.observe(root);
    measure();
  }
  function schedule() { if (!mount) mount = requestAnimationFrame(sync); }
  let off = root.classList.contains('motion-off');
  new MutationObserver(records => {
    const next = root.classList.contains('motion-off');
    if (next !== off || records.some(r => r.attributeName === 'data-motion')) schedule();
    off = next;
  }).observe(root, {attributes:true, attributeFilter:['data-motion','class']});
  const rows = document.querySelector('#rows');
  if (rows) new MutationObserver(schedule).observe(rows, {childList:true});
  reduced.addEventListener('change', schedule);
  network?.addEventListener?.('change', schedule);
  addEventListener('scroll', request, {passive:true});
  addEventListener('resize', measure, {passive:true});
  addEventListener('pageshow', measure);
  document.addEventListener('toggle', measure, true);
  document.fonts?.ready.then(measure);
  sync();
})();
