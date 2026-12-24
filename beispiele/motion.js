(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width:770px)');
  const network = navigator.connection;
  const cards = [...document.querySelectorAll('.sample-list > a, .hubcopy .examples > a, .showroom .window')];
  const figure = document.querySelector('.salonintro figure, .joinhero figure, .food figure, .bikeintro figure, .bakeintro figure');
  const host = figure || document.querySelector('#beispiele > .kicker, .hubcopy > .kicker');
  if (!host || !('IntersectionObserver' in window) || new URLSearchParams(location.search).has('static')) return;

  const switcher = document.createElement('button');
  switcher.type = 'button';
  switcher.className = 'scene-switch';
  host.append(switcher);
  if (figure) {
    figure.classList.add('scene-host');
    cards.push(figure);
  }

  // The fragment opts in to the animation inside the SVG. The unqualified URL stays static.
  const visible = new Set();
  let paused = false;
  function refresh() {
    const disabled = reduced.matches || network?.saveData || root.classList.contains('motion-off') || root.dataset.motion === 'reduced';
    const enabled = !paused && !disabled && !document.hidden;
    switcher.hidden = !!disabled;
    switcher.classList.toggle('play', paused);
    switcher.title = paused ? 'Animationen abspielen' : 'Animationen anhalten';
    switcher.setAttribute('aria-label', switcher.title);
    root.classList.toggle('scenes-on', enabled);
    cards.forEach(card => {
      const active = enabled && visible.has(card) && !card.matches('.window:not(.active)');
      card.classList.toggle('in-scene', active);
      const img = card.querySelector('img');
      if (!img) return;
      const showArt = active && (compact.matches || !card.closest('.hubcopy'));
      const link = img.getAttribute('src').split('#')[0] + (showArt ? '#play' : '');
      if (img.getAttribute('src') !== link) img.setAttribute('src', link);
    });
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target,intersectionRatio}) => {
      if (intersectionRatio >= .12) visible.add(target);
      else if (!intersectionRatio) visible.delete(target);
    });
    refresh();
  }, {threshold:[0,.12]});

  const preview = new MutationObserver(refresh);
  cards.forEach((card, i) => {
    card.style.setProperty('--lag', (i % 5) * 65 + 'ms');
    observer.observe(card);
    if (card.matches('.window')) preview.observe(card, {attributes:true,attributeFilter:['class']});
  });
  switcher.addEventListener('click', () => {paused = !paused; refresh()});
  reduced.addEventListener('change', refresh);
  compact.addEventListener('change', refresh);
  network?.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
