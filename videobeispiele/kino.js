(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const root = document.documentElement;
  const cinema = $('.cinema'), travel = $('.travel'), wake = $('.wake');
  const reels = $('.reels'), cards = [...reels.querySelectorAll('a')], count = cards.length;
  const controls = $('.transport'), watch = $('.watch');
  const dialog = $('.player'), movie = $('.player video'), error = $('.error');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const network = navigator.connection;
  const preview = document.createElement('video');
  preview.playsInline = preview.muted = preview.defaultMuted = true;
  preview.setAttribute('aria-hidden', 'true');
  preview.preload = 'none';
  preview.addEventListener('timeupdate', () => { if (preview.currentTime >= 5) preview.pause(); });
  preview.addEventListener('error', () => preview.remove());
  let index = 0, on = false, still = false, frame = 0, height = 0, touch, timer;
  const title = card => card.querySelector('img').alt;
  const number = n => String(n).padStart(2,'0');
  const wrap = i => (i + count) % count;

  // Light follows scroll position, without a continuously running render loop.
  const storm = $('.storm');
  function lightning(side) {
    let seed = side ? 7363 : 411;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function fork(x,y,endX,endY,width,depth) {
      function bend(x,y,x2,y2,spread,n) {
        if (!n) return 'L'+Math.round(x2)+' '+Math.round(y2);
        const midX = (x+x2)/2 + (random()-.5)*spread;
        const midY = (y+y2)/2 + (random()-.5)*spread*.32;
        return bend(x,y,midX,midY,spread*.56,n-1)+bend(midX,midY,x2,y2,spread*.56,n-1);
      }
      return 'M'+x+' '+y+bend(x,y,endX,endY,width,depth);
    }
    const points = side ? [[102,0],[214,132],[137,198],[187,258],[93,336],[186,440],[80,600]]
                        : [[225,0],[172,116],[188,184],[98,308],[152,350],[93,469],[202,600]];
    let main = '', twigs = '';
    points.slice(1).forEach(([x,y],i) => {
      main += fork(...points[i],x,y,46,5);
      const dir = i%2 ? 1 : -1;
      const bx = Math.round(x+dir*(15+random()*54)), by = Math.round(y+32+random()*40);
      twigs += fork(x,y,bx,by,38,4) + fork(bx,by,bx+dir*56,by+84,31,4) + fork(bx,by,bx-dir*26,by+66,19,4);
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 400 600');
    svg.setAttribute('preserveAspectRatio','none');
    svg.innerHTML = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path class="glint" stroke="#39ff7a" stroke-width="11" opacity=".85" d="'+main+'"/>' +
      '<path class="fork" stroke="#39ff7a" stroke-width="1" d="'+twigs+'"/>' +
      '<path stroke="#52ff99" stroke-width="2.2" d="'+main+'"/>' +
      '<path stroke="#e0ffeb" stroke-width="1.1" d="'+main+'"/></g>';
    storm.append(svg);
    return svg;
  }
  const bolts = [lightning(0),lightning(1)];

  function stopPreview() {
    clearTimeout(timer);
    preview.pause();
  }
  function showPreview() {
    stopPreview();
    if (still || !on || document.hidden || dialog.open || cinema.getBoundingClientRect().bottom < height*.6) return;
    const current = cards[index];
    if (preview.src !== current.href) {
      preview.poster = current.querySelector('img').src;
      preview.src = current.href;
    }
    if (preview.ended || preview.currentTime >= 5) return;
    current.append(preview);
    // Keep an actionable poster when the browser refuses inline playback.
    preview.play().catch(() => { if (preview.parentNode === current && !preview.currentTime) preview.remove(); });
  }
  function select(next) {
    stopPreview();
    preview.remove();
    index = wrap(next);
    cards.forEach((card,i) => {
      const offset = wrap(i-index);
      const slot = offset > count/2 ? offset-count : offset;
      if (Math.abs(slot) <= 2) card.dataset.slot = slot;
      else delete card.dataset.slot;
      card.tabIndex = slot ? -1 : 0;
      card.setAttribute('aria-hidden',String(!!slot));
      card.setAttribute('aria-label',title(card)+' abspielen');
    });
    const card = cards[index];
    const label = title(card);
    $('.watch .title').textContent = label;
    const position = document.createElement('b');
    position.textContent = number(index+1) + ' / ' + number(count);
    $('.watch .info').replaceChildren(position, '  ·  ' + card.dataset.info);
    watch.setAttribute('aria-label',label + ' abspielen, ' + card.dataset.info);
    $('.sr').textContent = 'Video ' + (index+1) + ' von ' + count + ', ' + label + ', ' + card.dataset.info;
    if (on) timer = setTimeout(showPreview,250);
  }
  function play() {
    const card = cards[index];
    if (!dialog.showModal) { location.href = card.href; return; }
    stopPreview();
    $('#film-title').textContent = title(card);
    $('.bar p').textContent = card.dataset.info;
    error.hidden = true;
    error.querySelector('a').href = card.href;
    movie.poster = card.querySelector('img').src;
    movie.replaceChildren();
    if (card.dataset.track) {
      const track = document.createElement('track');
      Object.assign(track,{kind:'captions',srclang:'de',label:'Deutsch',src:card.dataset.track});
      movie.append(track);
    }
    movie.src = card.href;
    dialog.showModal();
    movie.play().catch(() => { /* Native controls remain usable. */ });
  }
  movie.addEventListener('error', () => { if (dialog.open && movie.hasAttribute('src')) error.hidden = false; });
  $('.bar button').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    movie.pause();
    movie.removeAttribute('src');
    movie.replaceChildren();
    movie.load();
    showPreview();
  });

  // One short swipe moves exactly one place. Vertical gestures scroll naturally.
  let swipedUntil = 0;
  reels.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  reels.addEventListener('touchend', e => {
    if (!touch || !on) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)*1.6) {
      swipedUntil = performance.now() + 350;
      select(index + (dx < 0 ? 1 : -1));
    }
  }, {passive:true});
  cards.forEach((card,i) => card.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (on && performance.now() > swipedUntil) i === index ? play() : select(i);
  }));
  $('.prev').onclick = () => select(index-1);
  $('.next').onclick = () => select(index+1);
  watch.onclick = play;
  cinema.addEventListener('keydown', e => {
    if (!on || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const focused = reels.contains(document.activeElement);
    select(index + (e.key === 'ArrowLeft' ? -1 : 1));
    if (focused) cards[index].focus({preventScroll:true});
  });

  const clamp = x => Math.min(1,Math.max(0,x));
  const ease = x => { x = clamp(x); return x*x*(3-2*x); };
  function render() {
    frame = 0;
    const p = still ? 1 : clamp((scrollY - travel.offsetTop)/(height*.48));
    const glow = ease((p-.12)/.36), fill = ease((p-.36)/.53);
    const set = (name,v) => cinema.style.setProperty('--'+name,v.toFixed(4));
    set('start',1-ease(p/.65));
    set('standby',1-ease(p/.36));
    set('open',glow);
    set('fill',fill);
    set('pulse',glow*(1-fill));
    bolts.forEach((svg,i) => {
      const strike = Math.exp(-Math.pow((p-.35-i*.19)*7,2));
      svg.style.opacity = (.68 - .36*p + strike*.55 + i*.04).toFixed(3);
      svg.style.translate = (i?-1:1)*p*18 + '% ' + (p*9-6) + '%';
    });
    const next = p >= .78;
    if (next !== on) {
      on = next;
      const focus = document.activeElement;
      if (on) {
        controls.inert = reels.inert = false;
        if (focus === wake) watch.focus({preventScroll:true});
        wake.inert = true;
      } else {
        wake.inert = false;
        if (controls.contains(focus) || reels.contains(focus)) wake.focus({preventScroll:true});
        controls.inert = reels.inert = true;
      }
      if (on) showPreview();
      else stopPreview();
    }
  }
  function queue() { if (!frame) frame = requestAnimationFrame(render); }
  function resize() {
    still = reduced.matches || !!network?.saveData || root.classList.contains('motion-off') ||
      root.dataset.motion === 'reduced' || new URLSearchParams(location.search).has('static');
    root.classList.toggle('still', still);
    height = cinema.offsetHeight;
    render();
    showPreview();
  }
  wake.onclick = () => window.scrollTo({top:travel.offsetTop + height*.54,behavior:still?'instant':'smooth'});
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',resize);
  reduced.addEventListener('change',resize);
  network?.addEventListener('change',resize);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) { movie.pause(); stopPreview(); }
    else showPreview();
  });
  window.addEventListener('pagehide',() => { stopPreview(); movie.pause(); });
  window.addEventListener('pageshow',resize);
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .6) stopPreview();
    else showPreview();
  },{threshold:.6}).observe(cinema);
  root.classList.add('enabled');
  controls.inert = reels.inert = true;
  select(0);
  resize();
})();
