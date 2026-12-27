/* ==========================================================================
   SINAN SHEREEF — COVER ATMOSPHERE (hero-vfx.js)
   Ember dust / gold motes floating through the cover light. Canvas 2D.
   - pauses off-screen and in hidden tabs
   - freezes to a single still frame under prefers-reduced-motion
   - shifts toward darker/lighter mix with the day / night edition
   ========================================================================== */
(function () {
  'use strict';
  var canvas = document.getElementById('dust-canvas');
  var cover = document.getElementById('home');
  if (!canvas || !cover || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fineMq = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  var W = 1, H = 1, DPR = 1;
  var particles = [];
  var sprites = {};
  var raf = 0, last = 0;
  var visible = true;
  var px = 0, py = 0, tpx = 0, tpy = 0;
  var resizeRaf = 0;

  function makeSprite(r, g, b) {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var x = c.getContext('2d');
    if (!x) return c;
    var grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
    grad.addColorStop(0.26, 'rgba(' + r + ',' + g + ',' + b + ',.74)');
    grad.addColorStop(0.58, 'rgba(' + r + ',' + g + ',' + b + ',.22)');
    grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = grad;
    x.fillRect(0, 0, 64, 64);
    return c;
  }

  function seed() {
    var target = Math.round(clamp((W * H) / 23000, 18, 64));
    particles = [];
    for (var i = 0; i < target; i++) {
      var depth = Math.random();
      var roll = Math.random();
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        depth: depth,
        r: rand(0.7, 3.6) * (0.55 + depth * 0.75),
        vx: rand(-7, 11) * (0.45 + depth * 0.8),
        vy: rand(-17, -4) * (0.45 + depth * 0.8),
        phase: Math.random() * Math.PI * 2,
        sway: rand(7, 24) * (0.4 + depth * 0.7),
        swaySpeed: rand(0.25, 0.72),
        alpha: rand(0.26, 0.7) * (0.5 + depth * 0.5),
        twinkle: rand(0.7, 1.9),
        kind: roll < 0.16 ? 'gold' : (roll < 0.28 ? 'ash' : 'ember')
      });
    }
  }

  function resize() {
    resizeRaf = 0;
    var rect = cover.getBoundingClientRect();
    var nw = Math.max(1, Math.round(rect.width));
    var nh = Math.max(1, Math.round(rect.height));
    var nd = Math.min(window.devicePixelRatio || 1, 2);
    if (nw === W && nh === H && nd === DPR) return;
    var widthChanged = Math.abs(nw - W) > 2;
    W = nw; H = nh; DPR = nd;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (widthChanged || !particles.length) seed();
    draw(performance.now(), true);
  }

  function requestResize() {
    if (!resizeRaf) resizeRaf = requestAnimationFrame(resize);
  }

  function draw(now, still) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    ctx.clearRect(0, 0, W, H);
    px += (tpx - px) * 0.045;
    py += (tpy - py) * 0.045;
    var t = now / 1000;
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var alphaScale = isDark ? 1 : 0.78;
    ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (!still) {
        p.x += (p.vx + Math.sin(t * p.swaySpeed + p.phase) * p.sway * 0.45) * dt;
        p.y += p.vy * dt;
      }
      if (p.x < -24) p.x = W + 24;
      else if (p.x > W + 24) p.x = -24;
      if (p.y < -24) p.y = H + 24;
      else if (p.y > H + 24) p.y = -24;

      var sway = Math.sin(t * p.swaySpeed + p.phase) * p.sway * 0.16;
      var sx = p.x + sway - px * (6 + p.depth * 20);
      var sy = p.y - py * (5 + p.depth * 13);
      var tw = 0.72 + 0.28 * Math.sin(t * p.twinkle + p.phase * 1.7);
      var size = p.r * (isDark ? 3.3 : 2.8);
      ctx.globalAlpha = clamp(p.alpha * tw * alphaScale, 0, 1);
      var sprite = sprites[p.kind] || sprites.ember;
      ctx.drawImage(sprite, sx - size, sy - size, size * 2, size * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function shouldRun() {
    return !reduceMq.matches && visible && !document.hidden;
  }
  function frame(now) {
    raf = 0;
    draw(now, false);
    if (shouldRun()) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || !shouldRun()) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    last = 0;
  }
  function refresh() {
    if (shouldRun()) start();
    else { stop(); draw(performance.now(), true); }
  }

  sprites.ember = makeSprite(255, 122, 52);
  sprites.gold = makeSprite(255, 192, 112);
  sprites.ash = makeSprite(255, 224, 196);

  resize();
  seed();
  draw(performance.now(), true);

  window.addEventListener('resize', requestResize, { passive: true });
  window.addEventListener('orientationchange', requestResize, { passive: true });
  if (window.ResizeObserver) {
    try { new ResizeObserver(requestResize).observe(cover); } catch (e) {}
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(requestResize).catch(function () {});
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      refresh();
    }, { threshold: 0.02 }).observe(cover);
  }
  document.addEventListener('visibilitychange', refresh);

  cover.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || !fineMq.matches || reduceMq.matches) return;
    var r = cover.getBoundingClientRect();
    if (!r.width || !r.height) return;
    tpx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
    tpy = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  }, { passive: true });
  cover.addEventListener('pointerleave', function () { tpx = 0; tpy = 0; });

  function onReduceChange() {
    refresh();
    if (reduceMq.matches) { tpx = 0; tpy = 0; px = 0; py = 0; }
  }
  if (reduceMq.addEventListener) reduceMq.addEventListener('change', onReduceChange);
  else if (reduceMq.addListener) reduceMq.addListener(onReduceChange);

  if (reduceMq.matches) {
    draw(performance.now(), true);
  } else {
    refresh();
  }
})();
