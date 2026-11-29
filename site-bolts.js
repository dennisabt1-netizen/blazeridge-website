// Neon-green lightning across the page while scrolling (fixed overlay, never blocks clicks).
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;mix-blend-mode:screen';
  document.body.appendChild(c);
  const x = c.getContext('2d'), skip = document.querySelector('.intro');
  let W = 0, H = 0, bolts = [], running = false, lastY = scrollY, acc = 0, lastT = 0;
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  size(); addEventListener('resize', size);
  function path(x1, y1, x2, y2, d, out, n) {
    if (n <= 0 || d < 2) { out.push([x2, y2]); return; }
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * d, my = (y1 + y2) / 2 + (Math.random() - 0.5) * d * 0.3;
    path(x1, y1, mx, my, d / 2, out, n - 1); path(mx, my, x2, y2, d / 2, out, n - 1);
  }
  function spawn(dir, power) {
    // mostly along the outer thirds, so the text in the middle stays readable
    const side = Math.random() < 0.5 ? 0 : 1, band = W * (W < 700 ? 0.22 : 0.3);
    const x1 = side ? W - Math.random() * band : Math.random() * band;
    const y1 = dir > 0 ? -10 : H + 10, y2 = dir > 0 ? H * (0.45 + Math.random() * 0.55) : H * (Math.random() * 0.55);
    const x2 = x1 + (Math.random() - 0.5) * W * 0.22, len = Math.hypot(x2 - x1, y2 - y1);
    const pts = [[x1, y1]]; path(x1, y1, x2, y2, len * 0.3, pts, 7);
    const br = [];
    for (let k = 0; k < 1 + Math.random() * 3; k++) {
      const p = pts[Math.floor(pts.length * (0.2 + Math.random() * 0.6))], b = [p];
      const a = Math.atan2(y2 - y1, x2 - x1) + (Math.random() - 0.5) * 1.5, d = len * (0.12 + Math.random() * 0.22);
      path(p[0], p[1], p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, d * 0.35, b, 5); br.push(b);
    }
    bolts.push({ pts, br, life: 0, max: 16 + Math.random() * 18, w: power });
    if (!running) { running = true; requestAnimationFrame(draw); }
  }
  const stroke = (p) => { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]); x.stroke(); };
  function draw() {
    x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    for (let n = bolts.length - 1; n >= 0; n--) {
      const b = bolts[n]; if (++b.life > b.max) { bolts.splice(n, 1); continue; }
      const t = b.life / b.max, a = (1 - t) * (1 - t) * (Math.random() < 0.25 ? 0.35 : 1);
      x.shadowColor = '#39FF7A'; x.shadowBlur = 30;
      x.strokeStyle = `rgba(57,255,122,${0.5 * a})`; x.lineWidth = 9 * b.w; stroke(b.pts);
      x.strokeStyle = `rgba(57,255,122,${0.28 * a})`; x.lineWidth = 4 * b.w; b.br.forEach(stroke);
      x.shadowBlur = 0; x.strokeStyle = `rgba(225,255,235,${0.9 * a})`; x.lineWidth = 2 * b.w; stroke(b.pts);
      x.lineWidth = 1; b.br.forEach(stroke);
    }
    if (bolts.length) requestAnimationFrame(draw); else { running = false; x.clearRect(0, 0, W, H); }
  }
  addEventListener('scroll', () => {
    const y = scrollY, dy = y - lastY; lastY = y;
    if (skip) { const r = skip.getBoundingClientRect(); if (r.bottom > innerHeight * 0.5) return; }  // the laptop scene has its own storm
    acc += Math.abs(dy);
    const now = performance.now();
    if (acc > 420 && now - lastT > 180 && bolts.length < 4) {
      acc = 0; lastT = now;
      spawn(dy >= 0 ? 1 : -1, 0.7 + Math.min(0.6, Math.abs(dy) / 120));
      if (Math.abs(dy) > 90) spawn(dy >= 0 ? 1 : -1, 0.7);
    }
  }, { passive: true });
})();
