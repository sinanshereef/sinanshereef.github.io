/* ==========================================================================
   SINAN SHEREEF — PORTFOLIO BEHAVIOUR ("The Human Layer", Issue 01)
   Vanilla JS, zero dependencies.
   Sections: 1 preloader · 2 theme + circular view transition · 3 header
   4 menu dialog · 5 reveals · 6 magnetic buttons · 7 custom cursor
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var fineQuery = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  function isReduced() { return !!reduceQuery.matches; }
  function isFine() { return !!fineQuery.matches; }
  function onMediaChange(mq, fn) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ======================================================================
     1. PRELOADER — short darkroom curtain; never traps the page
     ====================================================================== */
  (function preloader() {
    var bar = $('#preloader-bar');
    var count = $('#preloader-count');
    var pre = $('#preloader');
    if (!pre) { root.classList.add('is-loaded'); return; }
    var done = false;
    var start = performance.now();
    var loadFired = document.readyState === 'complete';
    window.addEventListener('load', function () { loadFired = true; });

    function finish() {
      if (done) return;
      done = true;
      if (bar) bar.style.transform = 'scaleX(1)';
      if (count) count.textContent = '100';
      window.setTimeout(function () {
        root.classList.add('is-loaded');
        pre.setAttribute('aria-hidden', 'true');
        window.setTimeout(function () { pre.style.display = 'none'; }, 1000);
      }, isReduced() ? 0 : 120);
    }

    if (isReduced()) {
      root.classList.add('is-loaded');
      pre.style.display = 'none';
      return;
    }

    function tick(now) {
      if (done) return;
      var elapsed = (now || performance.now()) - start;
      var pct = Math.min(96, Math.round((elapsed / 1000) * 96));
      if (loadFired && elapsed > 780) pct = 100;
      if (elapsed > 1850) pct = 100;
      if (bar) bar.style.transform = 'scaleX(' + (pct / 100).toFixed(3) + ')';
      if (count) count.textContent = pad2(pct);
      if (pct >= 100) { finish(); return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    // Hard safety net: never let the preloader trap the page
    window.setTimeout(finish, 2300);
  })();

  /* ======================================================================
     2. THEME — day / night edition with a circular view-transition wipe
     ====================================================================== */
  var THEME_KEY = 'sinan-theme';
  var themeToggle = $('#theme-toggle');
  var themeLabel = $('#theme-label');
  var metaTheme = $('#meta-theme-color');
  var THEME_COLORS = { light: '#f1e9dc', dark: '#0d0b09' };
  var themeBusy = false;

  function savedTheme() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      return (t === 'light' || t === 'dark') ? t : null;
    } catch (e) { return null; }
  }
  function currentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function syncThemeUI() {
    var t = currentTheme();
    var other = t === 'dark' ? 'light' : 'dark';
    if (themeLabel) themeLabel.textContent = other === 'dark' ? 'Night' : 'Day';
    if (themeToggle) themeToggle.setAttribute('aria-label', 'Switch to ' + (other === 'dark' ? 'Night' : 'Day') + ' edition');
    if (metaTheme) metaTheme.setAttribute('content', THEME_COLORS[t]);
    try { document.dispatchEvent(new CustomEvent('sinan:theme', { detail: { theme: t } })); } catch (e) {}
  }
  function applyTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch (e) {} }
    syncThemeUI();
  }
  syncThemeUI();

  if (themeToggle) {
    themeToggle.addEventListener('click', function (e) {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      if (isReduced() || typeof document.startViewTransition !== 'function' || themeBusy) {
        applyTheme(next, true);
        return;
      }
      // circular reveal from the toggle button
      var rect = themeToggle.getBoundingClientRect();
      var cx = e.clientX || (rect.left + rect.width / 2);
      var cy = e.clientY || (rect.top + rect.height / 2);
      var maxR = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
      themeBusy = true;
      try {
        var vt = document.startViewTransition(function () { applyTheme(next, true); });
        vt.ready.then(function () {
          root.animate(
            { clipPath: ['circle(0px at ' + cx + 'px ' + cy + 'px)', 'circle(' + maxR + 'px at ' + cx + 'px ' + cy + 'px)'] },
            { duration: 680, easing: 'cubic-bezier(.22, 1, .36, 1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(function () {});
        var settle = function () { themeBusy = false; };
        if (vt.finished && vt.finished.then) vt.finished.then(settle, settle);
        else window.setTimeout(settle, 760);
      } catch (err) {
        themeBusy = false;
        applyTheme(next, true);
      }
    });
  }
  // Follow the OS only while the visitor has not made an explicit choice.
  if (window.matchMedia) {
    onMediaChange(window.matchMedia('(prefers-color-scheme: dark)'), function (e) {
      if (savedTheme()) return;
      applyTheme(e.matches ? 'dark' : 'light', false);
    });
  }

  /* ======================================================================
     3. HEADER — scrolled state, active section, progress, soft hide
     ====================================================================== */
  var header = $('#site-header');
  var menuDialog = $('#menu-dialog');
  var menuOpenBtn = $('#menu-open');
  var menuCloseBtn = $('#menu-close');
  var progressBar = $('#scroll-progress-bar');
  var lastScrollY = window.scrollY || 0;
  var lastNavClick = -10000;
  var ticking = false;
  var navLinks = $$('.nav__link');
  var navSections = ['work', 'about', 'lookbook', 'experience', 'contact'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var lastActiveNav = null;

  function updateActiveNav(y) {
    if (!navLinks.length || !navSections.length) return;
    var probe = y + window.innerHeight * 0.42;
    var active = '';
    navSections.forEach(function (sec) {
      var top = sec.getBoundingClientRect().top + y;
      if (probe >= top && probe < top + sec.offsetHeight) active = sec.id;
    });
    if (y + window.innerHeight >= document.documentElement.scrollHeight - 6) active = 'contact';
    if (active !== lastActiveNav) {
      lastActiveNav = active;
      navLinks.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('data-nav') === active); });
      // Section pigments: CSS transitions --accent* on <html> so chrome, tint & labels shift hue per section.
      root.setAttribute('data-section', active || 'cover');
    }
  }

  // Cover exits with depth as it scrolls away (editorial "curtain" feel)
  var coverSection = $('#home');
  function updateCoverExit(y) {
    if (!coverSection || isReduced()) return;
    var h = coverSection.offsetHeight || window.innerHeight || 1;
    var p = clamp(y / h, 0, 1);
    coverSection.style.setProperty('--cvp', p.toFixed(3));
  }

  // Ticker skews with scroll velocity and eases back to rest
  var tickerRail = $('.ticker__rail');
  var tickerSkew = 0, tickerRaf = 0;
  function tickerDecay() {
    tickerRaf = 0;
    tickerSkew *= 0.86;
    if (Math.abs(tickerSkew) < 0.03) {
      tickerSkew = 0;
      if (tickerRail) tickerRail.style.setProperty('--tick-skew', '0deg');
      return;
    }
    if (tickerRail) tickerRail.style.setProperty('--tick-skew', tickerSkew.toFixed(2) + 'deg');
    tickerRaf = requestAnimationFrame(tickerDecay);
  }
  function nudgeTicker(dy) {
    if (!tickerRail || isReduced()) return;
    tickerSkew = clamp(tickerSkew + dy * 0.045, -3.2, 3.2);
    if (!tickerRaf) tickerRaf = requestAnimationFrame(tickerDecay);
  }

  function updateParallax() {
    if (isReduced()) return;
    var vh = window.innerHeight || 1;
    var print = $('.story__print');
    if (print) {
      var pr = print.getBoundingClientRect();
      if (pr.bottom > -80 && pr.top < vh + 80) {
        var off = (pr.top + pr.height / 2 - vh / 2) / vh;
        print.style.setProperty('--py', (-off * 0.7).toFixed(3));
      }
    }
    var main = $('.story__main');
    if (main) {
      var mr = main.getBoundingClientRect();
      if (mr.bottom > -80 && mr.top < vh + 80) {
        var moff = (mr.top + mr.height / 2 - vh / 2) / vh;
        main.style.setProperty('--sy', (-moff * 16).toFixed(2));
      }
    }
    var cwrap = $('.contact__bg');
    if (cwrap) {
      var cr = cwrap.getBoundingClientRect();
      if (cr.bottom > 0 && cr.top < vh) {
        var prog = clamp((vh - cr.top) / (vh + cr.height), 0, 1);
        cwrap.style.setProperty('--cy', ((prog - 0.5) * -28).toFixed(2));
      }
    }
  }

  function onScrollFrame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 20);
      var menuOpen = menuDialog && menuDialog.open;
      var navJump = performance.now() - lastNavClick < 2600;
      if (!menuOpen && !navJump && !header.matches(':focus-within') && y > 620 && y > lastScrollY + 4) {
        header.classList.add('is-hidden');
      } else if (y < lastScrollY - 2 || y < 240 || navJump) {
        header.classList.remove('is-hidden');
      }
    }
    if (progressBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var p = docH > 0 ? clamp(y / docH, 0, 1) : 0;
      progressBar.style.width = (p * 100).toFixed(2) + '%';
    }
    var dyScroll = y - lastScrollY;
    if (Math.abs(dyScroll) > 0) nudgeTicker(dyScroll);
    updateCoverExit(y);
    lastScrollY = y;
    updateActiveNav(y);
    updateParallax();
  }
  function requestScrollFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); }
  }
  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame, { passive: true });
  onScrollFrame();
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (a) lastNavClick = performance.now();
  }, true);

  /* ======================================================================
     4. MENU DIALOG (native <dialog>, full-screen editorial index)
     ====================================================================== */
  if (menuDialog && menuOpenBtn && menuCloseBtn) {
    function openMenu() {
      if (menuDialog.open) return;
      if (typeof menuDialog.showModal === 'function') menuDialog.showModal();
      else menuDialog.setAttribute('open', '');
      root.classList.add('menu-open');
      document.body.classList.add('is-locked');
      if (header) header.classList.remove('is-hidden');
      window.setTimeout(function () { var first = $('.menu-dialog__nav a', menuDialog); if (first) first.focus(); }, 50);
    }
    function closeMenu(restoreFocus) {
      if (!menuDialog.open) return;
      if (typeof menuDialog.close === 'function') menuDialog.close();
      else menuDialog.removeAttribute('open');
      root.classList.remove('menu-open');
      document.body.classList.remove('is-locked');
      if (restoreFocus !== false && menuOpenBtn) {
        // Native <dialog> close restores focus asynchronously; re-assert the opener on the next tick.
        menuOpenBtn.focus();
        window.setTimeout(function () { if (!menuDialog.open && document.activeElement !== menuOpenBtn) menuOpenBtn.focus(); }, 0);
      }
    }
    menuOpenBtn.addEventListener('click', openMenu);
    menuCloseBtn.addEventListener('click', function () { closeMenu(true); });
    menuDialog.addEventListener('cancel', function (e) { e.preventDefault(); closeMenu(true); });
    menuDialog.addEventListener('click', function (e) { if (e.target === menuDialog) closeMenu(true); });
    $$('.menu-dialog__nav a', menuDialog).forEach(function (a) {
      a.addEventListener('click', function () {
        closeMenu(false);
        var href = a.getAttribute('href') || '';
        var target = href.charAt(0) === '#' ? document.querySelector(href) : null;
        if (target) {
          a.blur();
          window.setTimeout(function () {
            target.setAttribute('tabindex', '-1');
            target.focus({ preventScroll: true });
          }, 80);
        }
      });
    });
    onMediaChange(window.matchMedia('(min-width: 961px)'), function (e) { if (e.matches) closeMenu(false); });
  }

  /* ======================================================================
     5. SCROLL REVEALS
     ====================================================================== */
  (function reveals() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (isReduced() || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (en) { return en.isIntersecting; });
      batch.forEach(function (en, i) {
        en.target.style.setProperty('--d', Math.min(i * 85, 340) + 'ms');
        en.target.classList.add('is-visible');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  })();

  /* ======================================================================
     5b. KINETIC HEADLINES — word-by-word editorial rise
     ====================================================================== */
  (function kineticType() {
    var heads = $$('.sec-head__title, .contact__title');
    if (!heads.length) return;

    function splitText(textNode, counter) {
      var parts = textNode.nodeValue.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        var outer = document.createElement('span');
        outer.className = 'k-word';
        var inner = document.createElement('span');
        inner.className = 'k-word__in';
        inner.textContent = part;
        inner.style.setProperty('--kd', (counter.i * 64) + 'ms');
        outer.appendChild(inner);
        counter.i++;
        frag.appendChild(outer);
      });
      textNode.parentNode.replaceChild(frag, textNode);
    }
    function walk(node, counter) {
      if (node.nodeType === 3) { splitText(node, counter); return; }
      if (node.nodeType !== 1) return;
      if (node.classList && (node.classList.contains('k-word') || node.classList.contains('sr-only'))) return;
      if (node.tagName === 'BR') return;
      Array.prototype.slice.call(node.childNodes).forEach(function (ch) { walk(ch, counter); });
    }

    heads.forEach(function (h) {
      var counter = { i: 0 };
      Array.prototype.slice.call(h.childNodes).forEach(function (n) { walk(n, counter); });
      h.classList.add('kinetic');
    });

    if (isReduced() || !('IntersectionObserver' in window)) {
      heads.forEach(function (h) { h.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.12 });
    heads.forEach(function (h) { io.observe(h); });
  })();

  /* ======================================================================
     6. MAGNETIC BUTTONS (fine pointers only)
     ====================================================================== */
  (function magnetic() {
    var els = $$('.magnetic');
    if (!els.length) return;
    els.forEach(function (el) {
      var raf = 0, tx = 0, ty = 0;
      function apply() { raf = 0; el.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)'; }
      el.addEventListener('pointerenter', function () { if (!isFine() || isReduced()) return; el.classList.add('is-magnet'); });
      el.addEventListener('pointermove', function (e) {
        if (!isFine() || isReduced() || e.pointerType === 'touch') return;
        var r = el.getBoundingClientRect();
        tx = ((e.clientX - (r.left + r.width / 2)) / r.width) * 18;
        ty = ((e.clientY - (r.top + r.height / 2)) / r.height) * 12;
        if (!raf) raf = requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-magnet');
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        el.style.transform = '';
      });
    });
  })();

  /* ======================================================================
     7. CUSTOM CURSOR (dot + trailing ring, difference blend)
     ====================================================================== */
  (function cursor() {
    var dot = $('#cursor-dot');
    var ring = $('#cursor-ring');
    if (!dot || !ring) return;
    if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (isReduced()) return;
    root.classList.add('has-cursor');
    var mx = -100, my = -100, rx = -100, ry = -100, visible = false, raf = 0;
    function render() {
      raf = 0;
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      ring.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)';
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      if (visible && (Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15)) raf = requestAnimationFrame(render);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(render); }
    function onMove(e) {
      if (e.pointerType === 'touch') return;
      mx = e.clientX; my = e.clientY;
      if (!visible) {
        visible = true; rx = mx; ry = my;
        dot.classList.add('is-on'); ring.classList.add('is-on');
      }
      var t = e.target && e.target.closest ? e.target.closest('a, button, [role="tab"], .model, .lb, .lb-card, .instrument, .diploma, .route') : null;
      ring.classList.toggle('is-hover', !!t);
      root.classList.toggle('cursor-hover', !!t);
      kick();
    }
    function hide() {
      visible = false;
      dot.classList.remove('is-on'); ring.classList.remove('is-on', 'is-hover');
      root.classList.remove('cursor-hover');
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    onMediaChange(reduceQuery, function (e) { if (e.matches) { hide(); root.classList.remove('has-cursor'); } else { root.classList.add('has-cursor'); } });
  })();

  /* ======================================================================
     8. COVER — thermal machine-view lens, pin, idle sweep, parallax
     ====================================================================== */
  (function thermalLens() {
    var cover = $('#home');
    var model = $('#cover-model');
    var toggle = $('#lens-toggle');
    var lensState = $('#lens-state');
    var stageReadout = $('#stage-readout');
    var hint = $('#reveal-hint');
    var dock = $('.lens-dock');
    if (!cover || !model || !toggle || !stageReadout) return;

    var pinned = false, scanning = false, hovering = false, coverVisible = true;
    var sweepRaf = 0, idleTimer = 0;
    var fine = isFine();
    var hintDefault = fine ? 'Move your cursor through the portrait' : 'Touch and drag through the portrait';
    if (hint) hint.textContent = hintDefault;
    if (isReduced() && hint) hint.textContent = 'Use the button to reveal the machine view';

    function setLens(clientX, clientY) {
      var r = model.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = clamp(((clientX - r.left) / r.width) * 100, 0, 100);
      var y = clamp(((clientY - r.top) / r.height) * 100, 0, 100);
      model.style.setProperty('--lx', x.toFixed(2) + '%');
      model.style.setProperty('--ly', y.toFixed(2) + '%');
    }

    function sync() {
      model.classList.toggle('is-locked', pinned);
      model.classList.toggle('is-scanning', !pinned && scanning);
      model.setAttribute('data-state', pinned ? 'machine' : (scanning ? 'scanning' : 'human'));
      if (dock) {
        dock.classList.toggle('is-locked', pinned);
        dock.classList.toggle('is-scanning', !pinned && scanning);
      }
      toggle.setAttribute('aria-pressed', pinned ? 'true' : 'false');
      if (lensState) lensState.textContent = pinned ? 'Show human view' : 'Reveal machine view';
      var txt = pinned ? 'Machine view' : (scanning ? 'Scanning' : 'Human view');
      if (stageReadout.textContent !== txt) stageReadout.textContent = txt;
      if (hint) hint.textContent = pinned ? 'Machine view pinned — click to return' : (isReduced() ? 'Use the button to reveal the machine view' : hintDefault);
      toggle.setAttribute('aria-label', pinned ? 'Show human view — return to the studio portrait' : 'Reveal machine view — see the portrait as the model does');
    }

    function cancelSweep() {
      if (sweepRaf) { cancelAnimationFrame(sweepRaf); sweepRaf = 0; }
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    }

    function startSweep() {
      cancelSweep();
      if (pinned || hovering || isReduced() || !coverVisible || document.hidden) return;
      var t0 = performance.now();
      var dur = 3600;
      scanning = true;
      sync();
      function step(now) {
        if (pinned || hovering || isReduced() || !coverVisible || document.hidden) {
          sweepRaf = 0;
          if (!pinned && scanning) { scanning = false; sync(); }
          return;
        }
        var p = (now - t0) / dur;
        if (p >= 1) {
          sweepRaf = 0;
          scanning = false;
          sync();
          scheduleSweep(2600);
          return;
        }
        // A slow figure-eight through head, torso and feet
        var x = 50 + 18 * Math.sin(p * Math.PI * 2 + 0.35);
        var y = 21 + 58 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2));
        model.style.setProperty('--lx', x.toFixed(2) + '%');
        model.style.setProperty('--ly', y.toFixed(2) + '%');
        sweepRaf = requestAnimationFrame(step);
      }
      sweepRaf = requestAnimationFrame(step);
    }

    function scheduleSweep(delay) {
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
      if (pinned || hovering || isReduced() || !coverVisible || document.hidden) return;
      idleTimer = window.setTimeout(function () {
        idleTimer = 0;
        if (!pinned && !hovering && coverVisible && !document.hidden) startSweep();
      }, delay);
    }

    model.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'touch' && hint) hint.textContent = 'Touch and drag through the portrait';
      if (pinned) return;
      cancelSweep();
      hovering = true;
      scanning = true;
      setLens(e.clientX, e.clientY);
      sync();
    });
    model.addEventListener('pointerdown', function (e) {
      if (pinned) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelSweep();
      hovering = true;
      scanning = true;
      setLens(e.clientX, e.clientY);
      sync();
    });
    model.addEventListener('pointermove', function (e) {
      if (pinned) return;
      if (e.pointerType === 'touch' && e.buttons === 0) return;
      if (!hovering) { cancelSweep(); hovering = true; }
      if (!scanning) { scanning = true; sync(); }
      setLens(e.clientX, e.clientY);
    });
    function leaveModel() {
      hovering = false;
      if (pinned) return;
      if (scanning) { scanning = false; sync(); }
      scheduleSweep(1700);
    }
    model.addEventListener('pointerleave', leaveModel);
    model.addEventListener('pointercancel', leaveModel);

    toggle.addEventListener('click', function () {
      pinned = !pinned;
      cancelSweep();
      scanning = false;
      hovering = false;
      if (!pinned) {
        model.style.setProperty('--lx', '50%');
        model.style.setProperty('--ly', '34%');
      }
      sync();
      if (!pinned) scheduleSweep(1800);
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        coverVisible = entries[0].isIntersecting;
        if (coverVisible) scheduleSweep(1500);
        else {
          cancelSweep();
          if (!pinned && !hovering && scanning) { scanning = false; sync(); }
        }
      }, { threshold: 0.18 });
      io.observe(cover);
    } else {
      scheduleSweep(1600);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        cancelSweep();
        if (!pinned && !hovering && scanning) { scanning = false; sync(); }
      } else {
        scheduleSweep(1600);
      }
    });
    onMediaChange(reduceQuery, function (e) {
      if (e.matches) {
        cancelSweep();
        if (!pinned) { scanning = false; sync(); }
      } else {
        scheduleSweep(1400);
      }
    });
    onMediaChange(fineQuery, function (e) {
      fine = e.matches;
      hintDefault = fine ? 'Move your cursor through the portrait' : 'Touch and drag through the portrait';
      sync();
    });
    sync();
  })();

  (function heroParallax() {
    var cover = $('#home');
    if (!cover) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function apply() {
      raf = 0;
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      cover.style.setProperty('--px', cx.toFixed(3));
      cover.style.setProperty('--py', cy.toFixed(3));
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(apply);
    }
    cover.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || isReduced() || !isFine()) return;
      var r = cover.getBoundingClientRect();
      if (!r.width || !r.height) return;
      tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      if (!raf) raf = requestAnimationFrame(apply);
    });
    cover.addEventListener('pointerleave', function () {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  })();

  /* ======================================================================
     9. INSTRUMENT PANELS — pointer tilt + glare
     ====================================================================== */
  (function instrumentTilt() {
    $$('[data-tilt]').forEach(function (el) {
      var raf = 0, active = false, rx = 0, ry = 0, mx = 50, my = 30;
      function apply() {
        raf = 0;
        el.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        el.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        el.style.setProperty('--mx', mx.toFixed(1) + '%');
        el.style.setProperty('--my', my.toFixed(1) + '%');
      }
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' || isReduced() || !isFine()) return;
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = clamp((e.clientX - r.left) / r.width, 0, 1);
        var py = clamp((e.clientY - r.top) / r.height, 0, 1);
        ry = (px - 0.5) * 5.2;
        rx = -(py - 0.5) * 4.2;
        mx = px * 100;
        my = py * 100;
        if (!active) { active = true; el.classList.add('is-tilting'); el.style.setProperty('--glare', '1'); }
        if (!raf) raf = requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function () {
        active = false;
        el.classList.remove('is-tilting');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--glare', '0');
      });
    });
  })();

  /* ======================================================================
     10. REFLECTRAG — interactive control-flow explainer
     ====================================================================== */
  (function reflectRAG() {
    var rootEl = $('#project-reflect');
    var btn = $('#rag-run');
    var status = $('#rag-status');
    if (!rootEl || !btn || !status) return;
    var inst = $('.instrument', rootEl);
    var allNodes = $$('.rag-node, .rag-fallback', rootEl);
    var flowEdges = $$('.rag-edge--flow', rootEl);
    var icon = $('.mini-btn__icon', btn);
    var label = $('.mini-btn span:last-child', btn);
    var token = 0, running = false, nextIndex = 0, autoStarted = false;
    var activeFlows = [];

    // Two illustrative traces (not runtime logs)
    var TRACES = [
      {
        name: 'corrected',
        label: 'Trace a corrected path',
        steps: [
          { wait: 0, node: 'q', edge: null, msg: 'Query received — embedding + retrieval request queued.' },
          { wait: 720, node: 'r', edge: 'e-qr', msg: 'Retrieved top-k chunks from ChromaDB (1,000-character chunks, 150 overlap).' },
          { wait: 880, node: 'g', edge: 'e-rg', msg: 'LLM-as-judge grading each chunk for relevance… weak evidence.' },
          { wait: 980, node: 'w', edge: 'e-gw', msg: 'Weak context → rewriting the query · retry 1 of 2.' },
          { wait: 880, node: 'r', edge: 'e-wr', msg: 'Re-retrieving with the rewritten query…' },
          { wait: 880, node: 'g', edge: 'e-rg', msg: 'Grader passes the retrieved evidence ✓' },
          { wait: 960, node: 'gen', edge: 'e-gg', msg: 'Generating an answer from retrieved context only…' },
          { wait: 980, node: 'cite', edge: 'e-gc', msg: 'Answer cites its sources. Retry budget respected · loop closed.' }
        ]
      },
      {
        name: 'abstain',
        label: 'Trace an abstain',
        steps: [
          { wait: 0, node: 'q', edge: null, msg: 'Query received — embedding + retrieval request queued.' },
          { wait: 720, node: 'r', edge: 'e-qr', msg: 'Retrieved top-k chunks from ChromaDB.' },
          { wait: 860, node: 'g', edge: 'e-rg', msg: 'LLM-as-judge grading each chunk for relevance… weak evidence.' },
          { wait: 950, node: 'w', edge: 'e-gw', msg: 'Weak context → rewriting the query · retry 1 of 2.' },
          { wait: 860, node: 'r', edge: 'e-wr', msg: 'Re-retrieving with the rewritten query…' },
          { wait: 880, node: 'g', edge: 'e-rg', msg: 'Grader still finds no supporting chunks after the retry budget.' },
          { wait: 980, node: 'fallback', edge: 'e-ghost', msg: 'No grounded evidence → answering “I don’t know” instead of guessing.' }
        ]
      }
    ];

    function clearFlows() {
      activeFlows.forEach(function (item) {
        if (item.anim) { try { item.anim.cancel(); } catch (e) {} }
        item.el.classList.remove('is-active');
        item.el.style.opacity = '0';
      });
      activeFlows = [];
    }

    function flowEdge(el, duration) {
      var len = 320;
      try { len = el.getTotalLength ? el.getTotalLength() : 320; } catch (e) { len = 320; }
      el.style.strokeDasharray = len + ' ' + len;
      el.style.strokeDashoffset = duration > 0 ? len + '' : '0';
      el.style.opacity = '1';
      el.classList.add('is-active');
      if (duration > 0 && el.animate) {
        var anim = el.animate(
          [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
          { duration: duration, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' }
        );
        activeFlows.push({ el: el, anim: anim });
      } else {
        activeFlows.push({ el: el, anim: null });
      }
    }

    function applyStep(step, duration) {
      allNodes.forEach(function (n) {
        var on = n.getAttribute('data-node') === step.node;
        if (on) {
          n.classList.remove('is-done');
          n.classList.add('is-active');
        } else if (n.classList.contains('is-active')) {
          n.classList.remove('is-active');
          n.classList.add('is-done');
        }
      });
      clearFlows();
      if (step.edge) {
        flowEdges.forEach(function (ed) {
          if (ed.getAttribute('data-edge') === step.edge) flowEdge(ed, duration);
        });
      }
      status.textContent = step.msg;
    }

    function resetNodes() {
      clearFlows();
      allNodes.forEach(function (n) { n.classList.remove('is-active', 'is-done'); });
    }

    function finish() {
      running = false;
      btn.classList.remove('is-running');
      btn.removeAttribute('aria-busy');
      if (inst) inst.classList.remove('is-running');
      if (icon) icon.textContent = '▶';
      if (label) label.textContent = TRACES[nextIndex].label;
    }

    function run(trace) {
      token++;
      var myToken = token;
      resetNodes();
      running = true;
      nextIndex = (TRACES.indexOf(trace) + 1) % TRACES.length;
      btn.classList.add('is-running');
      btn.setAttribute('aria-busy', 'true');
      if (inst) inst.classList.add('is-running');
      if (icon) icon.textContent = '●';
      if (label) label.textContent = 'Tracing…';

      if (isReduced()) {
        trace.steps.forEach(function (s) { applyStep(s, 0); });
        finish();
        return;
      }

      applyStep(trace.steps[0], 560);
      var i = 0;
      function next() {
        if (myToken !== token) return;
        i++;
        if (i >= trace.steps.length) { finish(); return; }
        applyStep(trace.steps[i], Math.min(620, trace.steps[i].wait - 80));
        var upcoming = trace.steps[i + 1];
        window.setTimeout(next, upcoming ? upcoming.wait : 600);
      }
      window.setTimeout(next, trace.steps[1] ? trace.steps[1].wait : 720);
    }

    btn.addEventListener('click', function () {
      run(TRACES[nextIndex]);
    });

    if ('IntersectionObserver' in window && !isReduced()) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting && !autoStarted && !running) {
          autoStarted = true;
          io.disconnect();
          window.setTimeout(function () { if (!running) run(TRACES[0]); }, 480);
        }
      }, { threshold: 0.3 });
      io.observe(rootEl);
    }
  })();

  /* ======================================================================
     11. GRIDCAST — accessible endpoint tabs
     ====================================================================== */
  (function gridCast() {
    var tablist = $('.api-tabs', $('#project-gridcast'));
    if (!tablist) return;
    var tabs = $$('.api-tab', tablist);
    var panel = $('#api-code');
    var code = $('#api-code code');
    var note = $('#api-note');
    var DATA = {
      single: {
        code: 'POST /predict\n# body: one driver + starting grid slot\n\n→ 200 OK · podium probability for one driver',
        note: 'One driver + grid slot → podium probability. Swagger docs live in the repo.'
      },
      race: {
        code: 'POST /predict-race\n# body: a full race starting grid\n\n→ 200 OK · podium probabilities for the field',
        note: 'A full race grid in → ranked podium chances out.'
      },
      file: {
        code: 'POST /predict-file\n# multipart upload: race grid CSV\n\n→ 200 OK · ranked podium probabilities (JSON)',
        note: 'Upload a CSV grid → ranked podium probabilities for every driver.'
      }
    };
    function select(tab, focus) {
      var key = tab.getAttribute('data-api');
      var d = DATA[key];
      if (!d) return;
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
      });
      if (code) code.textContent = d.code;
      if (note) note.textContent = d.note;
      if (panel) panel.setAttribute('aria-labelledby', tab.id);
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(tab), n = tabs.length, next = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + n) % n;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = n - 1;
        if (next > -1) { e.preventDefault(); select(tabs[next], true); }
      });
    });
    var initial = tabs.filter(function (t) { return t.classList.contains('is-active'); })[0] || tabs[0];
    select(initial, false);
  })();

  /* ======================================================================
     12. LOOKBOOK — draggable editorial gallery, arrows + keyboard
     ====================================================================== */
  (function lookbook() {
    var strip = $('#lookbook-rail');
    var prev = $('#lb-prev');
    var next = $('#lb-next');
    var count = $('#lb-count');
    var progress = $('#lb-progress');
    if (!strip) return;
    var cards = $$('.lb-card', strip);
    var track = $('.lb__track', strip);
    if (!cards.length) return;
    var raf = 0, down = false, startX = 0, startScroll = 0, dragPointer = null;
    // `idx` is the active look. On wide screens several plates are visible, so the last
    // plates share the maximum scroll offset; walking the index lets Next/End reach 05 / 05
    // on every viewport instead of stopping at the left-most plate in view.
    var idx = 0, autoScroll = false, settleTimer = 0;

    function targets() {
      var r = strip.getBoundingClientRect();
      var padLeft = parseFloat(getComputedStyle(strip).paddingLeft) || 0;
      var max = Math.max(0, strip.scrollWidth - strip.clientWidth);
      return cards.map(function (card) {
        var cr = card.getBoundingClientRect();
        return clamp(cr.left - r.left - padLeft + strip.scrollLeft, 0, max);
      });
    }
    function nearestIndex(ts) {
      var idx = 0, best = Infinity;
      ts.forEach(function (t, i) {
        var d = Math.abs(t - strip.scrollLeft);
        if (d < best) { best = d; idx = i; }
      });
      return idx;
    }
    function paint() {
      raf = 0;
      if (prev) prev.disabled = idx <= 0;
      if (next) next.disabled = idx >= cards.length - 1;
      if (count) count.textContent = pad2(idx + 1) + ' / ' + pad2(cards.length);
      if (progress) progress.style.width = Math.round(Math.max(14, ((idx + 1) / cards.length) * 100)) + '%';
      cards.forEach(function (c, i) { c.classList.toggle('is-current', i === idx); });
    }
    function requestSync() { if (!raf) raf = requestAnimationFrame(syncFromScroll); }
    function syncFromScroll() {
      if (autoScroll) return;
      idx = nearestIndex(targets());
      paint();
    }
    function goTo(left) {
      strip.scrollTo({ left: left, behavior: isReduced() ? 'auto' : 'smooth' });
    }
    function goToIndex(i) {
      idx = clamp(i, 0, cards.length - 1);
      var max = Math.max(0, strip.scrollWidth - strip.clientWidth);
      var dest = Math.min(targets()[idx], max);
      window.clearTimeout(settleTimer);
      if (Math.abs(dest - strip.scrollLeft) < 2) {
        autoScroll = false;
      } else {
        autoScroll = true;
        goTo(dest);
        // Fallback settle if `scrollend` is not supported by the browser.
        settleTimer = window.setTimeout(function () { autoScroll = false; paint(); }, 700);
      }
      paint();
    }
    function stepBy(dir) { goToIndex(idx + dir); }
    function releaseAutoScroll() {
      autoScroll = false;
      window.clearTimeout(settleTimer);
    }
    if (prev) prev.addEventListener('click', function () { stepBy(-1); });
    if (next) next.addEventListener('click', function () { stepBy(1); });

    // Mouse drag-to-scroll (touch and trackpads scroll natively)
    strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
    strip.addEventListener('pointerdown', function (e) {
      releaseAutoScroll();
      if (e.pointerType === 'touch' || e.button !== 0) return;
      down = true; startX = e.clientX; startScroll = strip.scrollLeft; dragPointer = e.pointerId;
      strip.classList.add('is-dragging');
      try { strip.setPointerCapture(e.pointerId); } catch (err) {}
    });
    strip.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== dragPointer) return;
      strip.scrollLeft = startScroll - (e.clientX - startX);
    });
    function endDrag() {
      if (!down) return;
      down = false;
      strip.classList.remove('is-dragging');
      if (dragPointer !== null) { try { strip.releasePointerCapture(dragPointer); } catch (err) {} }
      dragPointer = null;
      requestSync();
    }
    strip.addEventListener('pointerup', endDrag);
    strip.addEventListener('pointercancel', endDrag);

    // Keyboard support when the rail is focused
    strip.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
      else if (e.key === 'Home') { e.preventDefault(); goToIndex(0); }
      else if (e.key === 'End') { e.preventDefault(); goToIndex(cards.length - 1); }
    });

    strip.addEventListener('scroll', requestSync, { passive: true });
    strip.addEventListener('scrollend', function () {
      if (!autoScroll) return;
      autoScroll = false;
      window.clearTimeout(settleTimer);
      paint();
    });
    window.addEventListener('resize', function () { if (!autoScroll) requestSync(); }, { passive: true });
    if (window.ResizeObserver && track) {
      try { new ResizeObserver(function () { if (!autoScroll) requestSync(); }).observe(track); } catch (err) {}
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint).catch(function () {});
    paint();
  })();

  /* ======================================================================
     13. COPY EMAIL + TOAST
     ====================================================================== */
  (function copyEmail() {
    var btn = $('#copy-email');
    var toast = $('#toast');
    if (!btn) return;
    var resetTimer = 0, toastTimer = 0;
    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('is-visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2600);
    }
    function legacyCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0'; ta.style.pointerEvents = 'none';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    function feedback(ok) {
      var textEl = $('.copy-btn__text', btn);
      btn.classList.toggle('is-copied', ok);
      if (textEl) textEl.textContent = ok ? 'Copied ✓' : 'Press Ctrl+C';
      showToast(ok ? 'Email copied — sinanshareeff@gmail.com' : 'Couldn’t copy automatically — email: sinanshareeff@gmail.com');
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(function () {
        btn.classList.remove('is-copied');
        if (textEl) textEl.textContent = 'Copy email';
      }, 2400);
    }
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || 'sinanshareeff@gmail.com';
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { feedback(true); }, function () { feedback(legacyCopy(text)); });
      } else {
        feedback(legacyCopy(text));
      }
    });
  })();

  /* ======================================================================
     14. IST CLOCK + YEAR
     ====================================================================== */
  (function istClock() {
    var clock = $('#ist-clock');
    var year = $('#year');
    var timeFmt = null, yearFmt = null;
    try {
      timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      yearFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric' });
    } catch (e) { timeFmt = null; yearFmt = null; }
    function fmtNow() {
      if (timeFmt) return timeFmt.format(new Date());
      var d = new Date(Date.now() + (5.5 * 60 + new Date().getTimezoneOffset()) * 60000);
      return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
    }
    function tick() {
      if (clock) clock.textContent = fmtNow();
      if (year) {
        var y;
        if (yearFmt) { try { y = yearFmt.format(new Date()); } catch (e) { y = String(new Date().getFullYear()); } }
        else { y = String(new Date().getFullYear()); }
        year.textContent = y;
      }
    }
    tick();
    window.setInterval(function () { if (!document.hidden) tick(); }, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  })();

  /* ======================================================================
     15. SAME-PAGE ANCHORS — skip-link focus handling
     ====================================================================== */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href');
    if (!id || id === '#') return;
    var target = document.querySelector(id);
    if (!target) return;
    if (a.classList.contains('skip-link') || target.id === 'main') {
      e.preventDefault();
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
    }
  });
})();
