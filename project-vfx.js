/* ==========================================================================
   PROJECT 3D — original canvas-3D motifs for every project instrument
   (ReflectRAG, MalayalamTokenLens, LoRAForge, GridCast, Wax Museum Challenge)

   Hand-built miniature 3D engine: perspective projection + painter sorting,
   no libraries, no external assets. One shared rAF only while visible,
   DPR-capped, pointer-reactive, and reduced-motion aware (renders a single
   composed frame instead of animating).
   ========================================================================== */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function isReduced() { return !!reduceQuery.matches; }
  var DPR = Math.min(window.devicePixelRatio || 1, 1.75);

  /* ---------- palette (warm only, matches instrument dark scope) ---------- */
  var C = {
    ember: [255, 90, 34],
    hi: [255, 124, 66],
    amber: [255, 178, 92],
    gold: [255, 213, 150],
    bone: [243, 235, 222],
    deep: [170, 48, 14]
  };
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a).toFixed(3) + ')'; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function mix3(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }

  /* ---------- soft glow sprites (cached radial gradients) ---------- */
  var glowCache = {};
  function glowSprite(c) {
    var key = c.join(',');
    if (glowCache[key]) return glowCache[key];
    var cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, rgba(c, 0.95));
    grd.addColorStop(0.25, rgba(c, 0.5));
    grd.addColorStop(0.6, rgba(c, 0.14));
    grd.addColorStop(1, rgba(c, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    glowCache[key] = cv;
    return cv;
  }
  function glow(ctx, x, y, r, c, alpha) {
    var sp = glowSprite(c);
    ctx.globalAlpha = clamp(alpha == null ? 1 : alpha, 0, 1);
    ctx.drawImage(sp, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  /* ---------- tiny 3D math ---------- */
  function rotX(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; }
  function rotY(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; }
  function rotZ(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }
  function project(p, cx, cy, focal, dist) {
    var z = p[2] + dist;
    var k = focal / Math.max(z, 24);
    return { x: cx + p[0] * k, y: cy - p[1] * k, k: k, z: z };
  }
  function depthAlpha(z, dist, spread) {
    return clamp(1 - (z + dist) / spread, 0.08, 1);
  }

  /* ======================================================================
     SCENE 1 — ReflectRAG: "Reflection gyroscope"
     Three tilted evidence orbits + nodes, looping around a warm core.
     ====================================================================== */
  function drawRag(sc) {
    var ctx = sc.ctx, w = sc.w, h = sc.h, t = sc.t, P = easeOut(sc.power);
    if (P <= 0.001) return;
    var cx = w * 0.5, cy = h * 0.47;
    var unit = Math.min(w * 0.4, h * 0.46);
    var dist = unit * 3.1, focal = unit * 3.1;
    var px = sc.px * 0.24, py = sc.py * 0.2;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // warm core
    glow(ctx, cx, cy, unit * (0.42 + 0.03 * Math.sin(t * 1.3)), C.ember, 0.5 * P);
    glow(ctx, cx, cy, unit * 0.14, C.gold, 0.55 * P);

    var rings = [
      { R: 1.0,  rx: 1.06, ry: 0.18, rz: 0.12, spin: 0.30, col: C.ember, nodes: [0.2, 2.5, 4.4], n: 60 },
      { R: 0.7,  rx: 1.38, ry: 1.02, rz: -0.42, spin: -0.46, col: C.amber, nodes: [1.1, 3.6, 5.2], n: 48 },
      { R: 0.43, rx: 0.68, ry: -0.78, rz: 0.94, spin: 0.72, col: C.gold, nodes: [0.4, 3.0], n: 38 }
    ];
    var nodePts = [];

    for (var ri = 0; ri < rings.length; ri++) {
      var ring = rings[ri];
      var R = ring.R * unit * (0.72 + 0.28 * P);
      var axle = ring.rz + t * 0.12 * (ri % 2 ? -1 : 1);
      var N = ring.n, prev = null;
      var pts = [];
      for (var i = 0; i <= N; i++) {
        var u = (i / N) * TAU;
        var p = [Math.cos(u) * R, Math.sin(u) * R, 0];
        p = rotZ(p, axle);
        p = rotX(p, ring.rx + py);
        p = rotY(p, ring.ry + px + t * 0.1 * (ri % 2 ? -1 : 1));
        pts.push(project(p, cx, cy, focal, dist));
      }
      for (var j = 0; j < N; j++) {
        var a = pts[j], b = pts[j + 1];
        var da = depthAlpha((a.z + b.z) / 2, dist, dist * 1.45);
        ctx.strokeStyle = rgba(ring.col, (0.1 + 0.42 * da) * P);
        ctx.lineWidth = 0.8 + da * 0.9;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // orbiting evidence nodes
      for (var k = 0; k < ring.nodes.length; k++) {
        var nu = ring.nodes[k] + t * ring.spin;
        var np = [Math.cos(nu) * R, Math.sin(nu) * R, 0];
        np = rotZ(np, axle);
        np = rotX(np, ring.rx + py);
        np = rotY(np, ring.ry + px + t * 0.1 * (ri % 2 ? -1 : 1));
        var q = project(np, cx, cy, focal, dist);
        var qa = depthAlpha(q.z, dist, dist * 1.3);
        nodePts.push({ x: q.x, y: q.y, d: qa, col: ring.col });
        var pulse = 0.82 + 0.18 * Math.sin(t * 2.4 + k * 1.7 + ri);
        glow(ctx, q.x, q.y, (9 + 10 * qa) * pulse * (0.6 + 0.4 * P), ring.col, 0.7 * qa * P);
        ctx.fillStyle = rgba(C.gold, (0.5 + 0.45 * qa) * P);
        ctx.beginPath();
        ctx.arc(q.x, q.y, 1.2 + 1.4 * qa, 0, TAU);
        ctx.fill();
      }
    }

    // chords between orbiting nodes — the loop that keeps evidence honest
    for (var m = 0; m < nodePts.length; m++) {
      for (var n = m + 2; n < nodePts.length; n += 2) {
        var A = nodePts[m], B = nodePts[n];
        var dx = A.x - B.x, dy = A.y - B.y;
        if (dx * dx + dy * dy > unit * unit * 1.15) continue;
        var la = Math.min(A.d, B.d) * 0.2 * P;
        ctx.strokeStyle = rgba(C.gold, la);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
      }
    }

    // travelling signal along the outer ring
    var sigU = (t * 0.85) % 1;
    var sp = [Math.cos(sigU * TAU) * unit * (0.72 + 0.28 * P), Math.sin(sigU * TAU) * unit * (0.72 + 0.28 * P), 0];
    sp = rotZ(sp, rings[0].rz + t * 0.12);
    sp = rotX(sp, rings[0].rx + py);
    sp = rotY(sp, rings[0].ry + px + t * 0.1);
    var sq = project(sp, cx, cy, focal, dist);
    glow(ctx, sq.x, sq.y, 16 * P, C.gold, 0.65 * P * depthAlpha(sq.z, dist, dist * 1.2));

    ctx.restore();
  }

  /* ======================================================================
     SCENE 2 — MalayalamTokenLens: "Split-token ring"
     One wide-tile arc (few pieces) vs a long narrow-tile arc (many pieces).
     ====================================================================== */
  function drawToken(sc) {
    var ctx = sc.ctx, w = sc.w, h = sc.h, t = sc.t, P = easeOut(sc.power);
    if (P <= 0.001) return;
    var cx = w * 0.64, cy = h * 0.34;
    var R = clamp(Math.min(w * 0.34, h * 0.36), 84, 236) * (0.72 + 0.28 * P);
    var dist = R * 3.2, focal = R * 3.2;
    var yaw = t * 0.34 + sc.px * 0.45;
    var tilt = 1.02 + sc.py * 0.18 + 0.05 * Math.sin(t * 0.6);

    function place(cornerList) {
      var out = [];
      for (var i = 0; i < cornerList.length; i++) {
        var p = cornerList[i];
        p = rotX(p, tilt);
        p = rotY(p, yaw);
        out.push(project(p, cx, cy, focal, dist));
      }
      return out;
    }

    // soft halo behind ring
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, cx, cy, R * 1.2, C.ember, 0.3 * P);
    glow(ctx, cx, cy, R * 0.5, C.gold, 0.32 * P);

    // outer dashed orbit
    var orbitPts = [];
    for (var o = 0; o <= 64; o++) {
      var ou = (o / 64) * TAU;
      orbitPts.push(place([[Math.cos(ou) * R * 1.3, 0, Math.sin(ou) * R * 1.3]])[0]);
    }
    ctx.strokeStyle = rgba(C.gold, 0.18 * P);
    ctx.lineWidth = 1;
    for (var oi = 0; oi < 64; oi += 2) {
      ctx.beginPath();
      ctx.moveTo(orbitPts[oi].x, orbitPts[oi].y);
      ctx.lineTo(orbitPts[oi + 1].x, orbitPts[oi + 1].y);
      ctx.stroke();
    }
    ctx.restore();

    // build tiles: EN arc (wide) + ML arc (narrow)
    var tiles = [];
    function arc(start, end, count, kind) {
      var span = (end - start) / count;
      for (var i = 0; i < count; i++) {
        var a0 = start + i * span + span * 0.11;
        var a1 = start + (i + 1) * span - span * 0.11;
        tiles.push({ a0: a0, a1: a1, kind: kind, i: i });
      }
    }
    arc(0.3, 2.3, 5, 'en');      // English: fewer, wider pieces
    arc(2.72, 5.5, 20, 'ml');    // Malayalam: many, finer pieces

    // draw far tiles first (painter by mean depth)
    var items = [];
    for (var ti = 0; ti < tiles.length; ti++) {
      var tl = tiles[ti];
      var bounce = Math.sin(t * 1.25 + ti * 0.55) * 0.045 * R * P;
      var rIn = R * 0.9, rOut = R * 1.14, thick = R * 0.075;
      // four top corners + two inner-bottom corners: top face + inner wall give the tiles volume
      function corner(ang, rad, y) {
        var p = [Math.cos(ang) * rad, y + bounce, Math.sin(ang) * rad];
        p = rotX(p, tilt); p = rotY(p, yaw);
        return project(p, cx, cy, focal, dist);
      }
      var tA0 = corner(tl.a0, rIn, thick), tA1 = corner(tl.a0, rOut, thick);
      var tB0 = corner(tl.a1, rIn, thick), tB1 = corner(tl.a1, rOut, thick);
      var bA0 = corner(tl.a0, rIn, -thick), bA1 = corner(tl.a1, rIn, -thick);
      var zmean = (tA0.z + tA1.z + tB0.z + tB1.z) / 4;
      items.push({ a0: tA0, a1: tA1, b0: tB0, b1: tB1, cA: bA0, cB: bA1, z: zmean, kind: tl.kind, i: tl.i });
    }
    items.sort(function (a, b) { return b.z - a.z; });

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var d = depthAlpha(it.z, dist, dist * 1.5);
      var isEn = it.kind === 'en';
      var colTop = isEn ? mix3(C.deep, C.hi, d) : mix3(C.amber, C.gold, d);
      // side wall (inner face) for volume
      ctx.beginPath();
      ctx.moveTo(it.a0.x, it.a0.y); ctx.lineTo(it.b0.x, it.b0.y); ctx.lineTo(it.cB.x, it.cB.y); ctx.lineTo(it.cA.x, it.cA.y);
      ctx.closePath();
      ctx.fillStyle = rgba(isEn ? C.deep : C.ember, (isEn ? 0.35 : 0.22) * d * P);
      ctx.fill();
      // top face
      ctx.beginPath();
      ctx.moveTo(it.a0.x, it.a0.y); ctx.lineTo(it.a1.x, it.a1.y); ctx.lineTo(it.b1.x, it.b1.y); ctx.lineTo(it.b0.x, it.b0.y);
      ctx.closePath();
      if (isEn) {
        ctx.fillStyle = rgba(colTop, (0.42 + 0.4 * d) * P);
        ctx.fill();
        ctx.strokeStyle = rgba(C.gold, 0.55 * d * P);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else {
        ctx.fillStyle = rgba(colTop, (0.1 + 0.2 * d) * P);
        ctx.fill();
        ctx.strokeStyle = rgba(C.gold, (0.3 + 0.55 * d) * P);
        ctx.lineWidth = 1.05;
        ctx.stroke();
      }
    }
    // glowing markers at the two ends of each arc (the "≠" tension)
    var marks = [0.3, 2.3, 2.72, 5.5];
    for (var mk = 0; mk < marks.length; mk++) {
      var ang = marks[mk];
      var mp = [Math.cos(ang) * R * 1.02, 0.07 * R, Math.sin(ang) * R * 1.02];
      mp = rotY(rotX(mp, tilt), yaw);
      var mq = project(mp, cx, cy, focal, dist);
      glow(ctx, mq.x, mq.y, 22 * P, mk < 2 ? C.ember : C.gold, 0.5 * P * depthAlpha(mq.z, dist, dist * 1.2));
    }
    ctx.restore();
  }

  /* ======================================================================
     SCENE 3 — LoRAForge: "Adapter manifold"
     A frozen base lattice + a small glowing low-rank patch above it.
     ====================================================================== */
  function drawLora(sc) {
    var ctx = sc.ctx, w = sc.w, h = sc.h, t = sc.t, P = easeOut(sc.power);
    if (P <= 0.001) return;
    var cx = w * 0.5, cy = h * 0.4;
    var W = Math.min(w * 0.86, 560), D = W * 0.46;
    var dist = 760, focal = 760;
    var tilt = 1.04 + sc.py * 0.1 + 0.02 * Math.sin(t * 0.5);
    var yaw = t * 0.2 + sc.px * 0.28;
    var hover = (34 + 8 * Math.sin(t * 0.9)) * P;

    function tf(x, y, z) {
      var p = [x, y, z];
      p = rotX(p, tilt);
      p = rotY(p, yaw);
      return project(p, cx, cy, focal, dist);
    }
    function wave(x, z) {
      return Math.sin(x * 0.016 + t * 1.1 + z * 0.022) * 7 * P * Math.cos(z * 0.01 + t * 0.4);
    }

    var nx = 13, nz = 8;
    var base = [];
    for (var ix = 0; ix < nx; ix++) {
      base[ix] = [];
      for (var iz = 0; iz < nz; iz++) {
        var x = (ix / (nx - 1) - 0.5) * W;
        var z = (iz / (nz - 1) - 0.5) * D;
        base[ix][iz] = tf(x, wave(x, z), z);
      }
    }

    ctx.save();
    // base lattice (frozen — muted bone)
    for (var i = 0; i < nx; i++) {
      for (var j = 0; j < nz; j++) {
        var p = base[i][j];
        var d = depthAlpha(p.z, dist, dist * 1.5);
        if (j < nz - 1) {
          var pz = base[i][j + 1];
          ctx.strokeStyle = rgba(C.bone, (0.045 + 0.1 * d) * P);
          ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(pz.x, pz.y); ctx.stroke();
        }
        if (i < nx - 1) {
          var px2 = base[i + 1][j];
          ctx.strokeStyle = rgba(C.bone, (0.045 + 0.1 * d) * P);
          ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(px2.x, px2.y); ctx.stroke();
        }
      }
    }
    for (var i2 = 0; i2 < nx; i2++) {
      for (var j2 = 0; j2 < nz; j2++) {
        var b = base[i2][j2];
        var db = depthAlpha(b.z, dist, dist * 1.45);
        ctx.fillStyle = rgba(C.bone, (0.1 + 0.3 * db) * P);
        ctx.beginPath();
        ctx.arc(b.x, b.y, 0.7 + 0.8 * db, 0, TAU);
        ctx.fill();
      }
    }

    // adapter patch hovering above the frozen base
    var ax = (nx - 1) * 0.22, bx = (nx - 1) * 0.8, az = (nz - 1) * 0.24, bz = (nz - 1) * 0.78;
    var an = 7, am = 5;
    var adp = [];
    for (var ai = 0; ai < an; ai++) {
      adp[ai] = [];
      for (var aj = 0; aj < am; aj++) {
        var fx = lerp(bx, ax, ai / (an - 1)) / (nx - 1) - 0.5; // reversed direction = low-rank "twist"
        var fz = lerp(az, bz, aj / (am - 1)) / (nz - 1) - 0.5;
        var xx = fx * W, zz = fz * D;
        var wobble = Math.sin(t * 1.6 + ai * 0.7 + aj * 0.5) * 3.2;
        adp[ai][aj] = tf(xx, wave(xx, zz) + hover + wobble, zz);
      }
    }

    ctx.globalCompositeOperation = 'lighter';
    // adapter grid + glow
    for (var ii = 0; ii < an; ii++) {
      for (var jj = 0; jj < am; jj++) {
        var ap = adp[ii][jj];
        var ad = depthAlpha(ap.z, dist, dist * 1.55);
        var tone = ii / (an - 1);
        if (jj < am - 1) {
          var apz = adp[ii][jj + 1];
          ctx.strokeStyle = rgba(mix3(C.ember, C.gold, tone), (0.25 + 0.5 * ad) * P);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(ap.x, ap.y); ctx.lineTo(apz.x, apz.y); ctx.stroke();
        }
        if (ii < an - 1) {
          var apx = adp[ii + 1][jj];
          ctx.strokeStyle = rgba(mix3(C.ember, C.gold, tone), (0.25 + 0.5 * ad) * P);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(ap.x, ap.y); ctx.lineTo(apx.x, apx.y); ctx.stroke();
        }
        var pulse = 0.8 + 0.2 * Math.sin(t * 2.2 + ii + jj);
        glow(ctx, ap.x, ap.y, (6 + 7 * ad) * pulse * (0.6 + 0.4 * P), mix3(C.ember, C.gold, tone), 0.55 * ad * P);
        ctx.fillStyle = rgba(C.gold, (0.55 + 0.4 * ad) * P);
        ctx.beginPath(); ctx.arc(ap.x, ap.y, 1 + 1.2 * ad, 0, TAU); ctx.fill();
      }
    }

    // filament particles: adapter → base (low-rank delta flowing in)
    var rises = 12;
    for (var r = 0; r < rises; r++) {
      var ph = (t * 0.24 + r / rises) % 1;
      var ui = (r * 3) % (an - 1), uj = (r * 2) % (am - 1);
      var fi = (r * 5) % (nx - 2), fj = (r * 3) % (nz - 2);
      var from = adp[ui][uj];
      var to = base[fi + 1][fj + 1];
      var e = ph * ph * (3 - 2 * ph);
      var px = lerp(from.x, to.x, e), py = lerp(from.y, to.y, e) - Math.sin(e * Math.PI) * 16;
      var fade = Math.sin(ph * Math.PI);
      glow(ctx, px, py, 9 * fade * P + 3, r % 2 ? C.amber : C.gold, 0.7 * fade * P);
    }
    ctx.restore();
  }

  /* ======================================================================
     SCENE 4 — GridCast: "Circuit flythrough"
     A camera flying a closed 3D circuit; ribbon road, pylons, speed gates.
     ====================================================================== */
  function circuit(s) {
    var rr = 120 + 30 * Math.cos(3 * s);
    return [rr * Math.sin(s), 17 * Math.sin(2 * s + 0.4), -rr * Math.cos(s)];
  }
  function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm3(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  function drawGrid(sc) {
    var ctx = sc.ctx, w = sc.w, h = sc.h, t = sc.t, P = easeOut(sc.power);
    if (P <= 0.001) return;
    var camS = t * 0.2;
    var camP = circuit(camS);
    var look = circuit(camS + 0.24);
    var cam = [camP[0], camP[1] + 10.5, camP[2]];
    var fwd = norm3(sub3(look, cam));
    var worldUp = [0, 1, 0];
    var right = norm3(cross3(fwd, worldUp));
    var up = cross3(right, fwd);

    var focal = h * 1.28;
    var cx = w * 0.5, cy = h * 0.36;

    function toCam(p) {
      var r = sub3(p, cam);
      return [dot3(r, right), dot3(r, up), dot3(r, fwd)];
    }
    function projLocal(l) {
      var z = Math.max(l[2], 4);
      var k = focal / z;
      return { x: cx + l[0] * k, y: cy - l[1] * k + h * 0.16, k: k, z: z };
    }

    ctx.save();
    // horizon bloom
    ctx.globalCompositeOperation = 'lighter';
    var hg = ctx.createLinearGradient(0, 0, 0, h);
    hg.addColorStop(0, rgba(C.ember, 0.02));
    hg.addColorStop(0.42, rgba(C.ember, 0.14 * P));
    hg.addColorStop(0.62, rgba(C.deep, 0.05 * P));
    hg.addColorStop(1, rgba(C.deep, 0.0));
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    var ahead = 58, step = 0.108, halfW = 11.5;
    var L = [], Rr = [], Cc = [], Zs = [];
    for (var i = 0; i < ahead; i++) {
      var s = camS + 0.05 + i * step;
      var c = circuit(s);
      var tan = norm3(sub3(circuit(s + 0.02), circuit(s - 0.02)));
      // lateral vector in the road plane
      var lat = norm3(cross3(tan, worldUp));
      var lw = halfW * (0.86 + 0.14 * Math.sin(s * 3));
      var pl = sub3(c, [lat[0] * lw, 0, lat[2] * lw]);
      var pr = [c[0] + lat[0] * lw, c[1], c[2] + lat[2] * lw];
      var plC = toCam(pl), prC = toCam(pr), pcC = toCam(c);
      L.push(projLocal(plC));
      Rr.push(projLocal(prC));
      Cc.push(projLocal(pcC));
      Zs.push(pcC[2]);
    }

    // ribbon road (far -> near)
    for (var j = ahead - 2; j >= 0; j--) {
      if (Zs[j] < 6 || Zs[j + 1] < 6) continue;
      var d = clamp(1 - Zs[j] / 320, 0, 1);
      var fade = Math.sin(clamp(Zs[j] / 300, 0, 1) * Math.PI);
      ctx.beginPath();
      ctx.moveTo(L[j].x, L[j].y); ctx.lineTo(L[j + 1].x, L[j + 1].y);
      ctx.lineTo(Rr[j + 1].x, Rr[j + 1].y); ctx.lineTo(Rr[j].x, Rr[j].y);
      ctx.closePath();
      var grad = ctx.createLinearGradient(L[j].x, L[j].y, Rr[j].x, Rr[j].y);
      grad.addColorStop(0, rgba(C.ember, (0.05 + 0.2 * d) * fade * P));
      grad.addColorStop(0.5, rgba(C.deep, (0.03 + 0.13 * d) * fade * P));
      grad.addColorStop(1, rgba(C.amber, (0.05 + 0.18 * d) * fade * P));
      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    // rails
    for (var side = 0; side < 2; side++) {
      var arr = side ? Rr : L;
      for (var k = ahead - 2; k >= 0; k--) {
        if (Zs[k] < 6 || Zs[k + 1] < 6) continue;
        var df = clamp(1 - Zs[k] / 290, 0, 1);
        ctx.strokeStyle = rgba(side ? C.gold : C.amber, (0.1 + 0.6 * df) * P);
        ctx.lineWidth = 0.8 + 2.2 * df;
        ctx.beginPath(); ctx.moveTo(arr[k].x, arr[k].y); ctx.lineTo(arr[k + 1].x, arr[k + 1].y); ctx.stroke();
      }
    }
    // centre dashes
    for (var c2 = ahead - 2; c2 >= 0; c2--) {
      if (Zs[c2] < 6 || Zs[c2 + 1] < 6) continue;
      if (((c2 + Math.floor(t * 9)) % 4) > 1) continue;
      var dc = clamp(1 - Zs[c2] / 300, 0, 1);
      ctx.strokeStyle = rgba(C.gold, (0.18 + 0.7 * dc) * P);
      ctx.lineWidth = 0.8 + 2.0 * dc;
      ctx.beginPath(); ctx.moveTo(Cc[c2].x, Cc[c2].y); ctx.lineTo(Cc[c2 + 1].x, Cc[c2 + 1].y); ctx.stroke();
    }
    // pylons + gates
    for (var g = 4; g < ahead; g += 6) {
      if (Zs[g] < 6) continue;
      var dg = clamp(1 - Zs[g] / 280, 0, 1);
      for (var sSide = 0; sSide < 2; sSide++) {
        var basePt = sSide ? Rr[g] : L[g];
        // pylon rises from its projected road edge
        var topY = basePt.y - 9 * basePt.k * 0.42;
        ctx.strokeStyle = rgba(C.ember, (0.25 + 0.5 * dg) * P);
        ctx.lineWidth = 1 + 1.4 * dg;
        ctx.beginPath(); ctx.moveTo(basePt.x, basePt.y); ctx.lineTo(basePt.x, topY); ctx.stroke();
        glow(ctx, basePt.x, topY, 5 + 9 * dg, sSide ? C.gold : C.ember, 0.65 * dg * P);
      }
      // overhead light bar every other gate
      if ((g / 6) % 2 === 0) {
        ctx.strokeStyle = rgba(C.amber, 0.16 * dg * P);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(L[g].x, L[g].y - 9 * L[g].k * 0.42); ctx.lineTo(Rr[g].x, Rr[g].y - 9 * Rr[g].k * 0.42); ctx.stroke();
      }
    }
    // speed sparks hugging the rails
    for (var sp = 0; sp < 9; sp++) {
      var idx = 3 + ((sp * 5 + Math.floor(t * 16)) % (ahead - 6));
      var pt = (sp % 2 ? Rr : L)[idx];
      if (pt.z < 8) continue;
      var ds = clamp(1 - pt.z / 220, 0, 1);
      glow(ctx, pt.x, pt.y, 4 + 8 * ds, sp % 2 ? C.gold : C.hi, 0.5 * ds * P);
    }
    ctx.restore();
  }

  /* ======================================================================
     SCENE 5 — Wax Museum Challenge: "Pose dojo"
     Two wireframe armatures mirror each other inside scan rings + floor grid.
     ====================================================================== */
  function drawWax(sc) {
    var ctx = sc.ctx, w = sc.w, h = sc.h, t = sc.t, P = easeOut(sc.power);
    if (P <= 0.001) return;
    var cx = w * 0.5, cy = h * 0.5;
    var S = Math.min(w * 0.34, h * 0.3) * (0.8 + 0.2 * P);
    var dist = 560, focal = 560;
    var yaw = 0.35 + Math.sin(t * 0.45) * 0.42 + sc.px * 0.5;
    var pitch = 0.08 + sc.py * 0.1;

    function cam(x, y, z) {
      var p = [x, y, z];
      p = rotY(p, yaw);
      p = rotX(p, pitch);
      return project([p[0] * S, p[1] * S, p[2] * S], cx, cy, focal, dist);
    }

    // scan rings + floor
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var ring = 0; ring < 4; ring++) {
      var ry = -0.62 + ring * 0.62 + ((t * 0.18 + ring * 0.25) % 0.62);
      var ra = 0.32 * (1 - ((ry + 0.62) / 2.4)) + 0.1;
      var rad = 0.95;
      ctx.strokeStyle = rgba(ring % 2 ? C.gold : C.ember, ra * P);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = 0; i <= 44; i++) {
        var u = (i / 44) * TAU;
        var q = cam(Math.cos(u) * rad, ry, Math.sin(u) * rad);
        if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }
    // floor rings
    var floors = [0.55, 0.82, 1.1];
    for (var f = 0; f < floors.length; f++) {
      ctx.strokeStyle = rgba(C.bone, (0.09 - f * 0.02) * P);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var j = 0; j <= 40; j++) {
        var ua = (j / 40) * TAU;
        var fq = cam(Math.cos(ua) * floors[f], -0.62, Math.sin(ua) * floors[f]);
        if (j === 0) ctx.moveTo(fq.x, fq.y); else ctx.lineTo(fq.x, fq.y);
      }
      ctx.stroke();
    }
    // floor spokes
    for (var sp = 0; sp < 8; sp++) {
      var sa = (sp / 8) * TAU + t * 0.08;
      var f1 = cam(Math.cos(sa) * 0.42, -0.62, Math.sin(sa) * 0.42);
      var f2 = cam(Math.cos(sa) * 1.1, -0.62, Math.sin(sa) * 1.1);
      ctx.strokeStyle = rgba(C.bone, 0.06 * P);
      ctx.beginPath(); ctx.moveTo(f1.x, f1.y); ctx.lineTo(f2.x, f2.y); ctx.stroke();
    }
    ctx.restore();

    // --- armature pose (two players, second copies first with a delay) ---
    function pose(time, freeze) {
      var sw = Math.sin(time * 2.1), sw2 = Math.sin(time * 2.1 + 1.1);
      var fz = freeze; // 0 = moving, 1 = frozen
      var aL = lerp(0.35 + sw * 0.85, 1.9, fz * 0.7);
      var aR = lerp(0.35 - sw2 * 0.85, 0.6, fz * 0.7);
      var bendL = 0.5 + Math.sin(time * 2.1 + 0.7) * 0.5;
      var bendR = 0.5 + Math.sin(time * 2.1 + 1.9) * 0.5;
      var torsoLean = Math.sin(time * 1.05) * 0.06;
      var bob = Math.sin(time * 2.1) * 0.025;
      var joints = {
        head: [torsoLean * 0.5, 1.7 + bob, 0],
        neck: [torsoLean * 0.4, 1.46 + bob, 0],
        chest: [torsoLean * 0.15, 1.14 + bob, 0.02],
        pelvis: [0, 0.7 + bob, 0],
        shL: [-0.34, 1.4 + bob, 0], shR: [0.34, 1.4 + bob, 0],
        elL: [-0.34 - Math.sin(aL) * 0.42, 1.38 - Math.cos(aL) * 0.42 + bob, 0.04 + bendL * 0.1],
        wrL: [-0.34 - Math.sin(aL) * 0.7, 1.38 - Math.cos(aL) * 0.68 + bob, 0.08 + bendL * 0.26],
        elR: [0.34 + Math.sin(aR) * 0.42, 1.38 - Math.cos(aR) * 0.42 + bob, 0.04 + bendR * 0.1],
        wrR: [0.34 + Math.sin(aR) * 0.7, 1.38 - Math.cos(aR) * 0.68 + bob, 0.08 + bendR * 0.26],
        hipL: [-0.19, 0.64 + bob, 0], hipR: [0.19, 0.64 + bob, 0],
        knL: [-0.24 + torsoLean * 0.2, 0.16, 0.04], knR: [0.24, 0.16, -0.02],
        anL: [-0.27, -0.44, 0.06], anR: [0.27, -0.44, 0.02]
      };
      return joints;
    }
    var bones = [
      ['head', 'neck'], ['neck', 'chest'], ['chest', 'pelvis'],
      ['shL', 'elL'], ['elL', 'wrL'], ['shR', 'elR'], ['elR', 'wrR'],
      ['chest', 'shL'], ['chest', 'shR'], ['pelvis', 'hipL'], ['pelvis', 'hipR'],
      ['hipL', 'knL'], ['knL', 'anL'], ['hipR', 'knR'], ['knR', 'anR']
    ];

    function drawFigure(j, ox, col, alpha, dashed) {
      function P3(k) {
        var p = j[k];
        var q = cam(p[0] + ox, p[1], p[2]);
        return q;
      }
      // bones
      for (var b = 0; b < bones.length; b++) {
        var A = P3(bones[b][0]), B = P3(bones[b][1]);
        var da = depthAlpha((A.z + B.z) / 2, dist, dist * 1.5);
        if (dashed) ctx.setLineDash([4, 5]);
        ctx.strokeStyle = rgba(col, (0.22 + 0.55 * da) * alpha * P);
        ctx.lineWidth = 1.4 + 1.8 * da;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
        if (dashed) ctx.setLineDash([]);
      }
      // joints + glow
      var keys = Object.keys(j);
      for (var k = 0; k < keys.length; k++) {
        if (keys[k] === 'head') continue;
        var q = P3(keys[k]);
        var d = depthAlpha(q.z, dist, dist * 1.4);
        ctx.fillStyle = rgba(C.gold, (0.55 + 0.4 * d) * alpha * P);
        ctx.beginPath(); ctx.arc(q.x, q.y, (1.6 + 2.4 * d) * (alpha > 0.8 ? 1 : 0.8), 0, TAU); ctx.fill();
      }
      // head halo
      var hq = P3('head');
      var hd = depthAlpha(hq.z, dist, dist * 1.4);
      glow(ctx, hq.x, hq.y, 26 * alpha * P, col, 0.55 * alpha * P * hd);
      ctx.strokeStyle = rgba(col, (0.55 + 0.4 * hd) * alpha * P);
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(hq.x, hq.y, 0.17 * S * hq.k, 0, TAU); ctx.stroke();
      // chest core
      var cq = P3('chest');
      glow(ctx, cq.x, cq.y, 18 * alpha * P, C.ember, 0.45 * alpha * P);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // freeze moment: every ~5.2s both figures hold the pose briefly
    var cyc = t % 5.2;
    var freeze = cyc > 3.9 ? clamp((cyc - 3.9) / 0.35, 0, 1) * clamp((5.2 - cyc) / 0.3, 0, 1) : 0;
    var poseA = pose(t, freeze);
    var poseB = pose(t - 0.38, freeze);
    drawFigure(poseB, 0.58, C.gold, 0.72, true);
    drawFigure(poseA, -0.58, C.ember, 0.95, false);
    // "freeze" flash ring
    if (freeze > 0.05) {
      var flash = Math.sin(freeze * Math.PI);
      ctx.strokeStyle = rgba(C.gold, 0.5 * flash * P);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (var fi = 0; fi <= 48; fi++) {
        var fu = (fi / 48) * TAU;
        var fq2 = cam(Math.cos(fu) * (1.15 + (1 - freeze) * 0.2), -0.44, Math.sin(fu) * (1.15 + (1 - freeze) * 0.2));
        if (fi === 0) ctx.moveTo(fq2.x, fq2.y); else ctx.lineTo(fq2.x, fq2.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  var SCENES = {
    rag: { draw: drawRag, staticT: 2.4 },
    token: { draw: drawToken, staticT: 3.1 },
    lora: { draw: drawLora, staticT: 2.6 },
    grid: { draw: drawGrid, staticT: 2.2 },
    wax: { draw: drawWax, staticT: 2.4 }
  };

  /* ======================================================================
     Controller
     ====================================================================== */
  function mount(canvas) {
    var name = canvas.getAttribute('data-vfx');
    var def = SCENES[name];
    if (!def) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var stage = canvas.parentElement;
    var host = canvas.closest('[data-tilt]') || canvas.closest('.lab__visual') || stage;
    var sc = {
      canvas: canvas, ctx: ctx, def: def, host: host, stage: stage,
      w: 0, h: 0, dpr: DPR, t: 0, power: 0, visible: false, running: false,
      px: 0, py: 0, tx: 0, ty: 0, raf: 0, last: 0
    };

    function paint() {
      if (!sc.w || !sc.h) return;
      ctx.setTransform(sc.dpr, 0, 0, sc.dpr, 0, 0);
      ctx.clearRect(0, 0, sc.w, sc.h);
      def.draw(sc);
    }

    function frame(now) {
      if (!sc.running) return;
      var dt = sc.last ? Math.min(0.05, (now - sc.last) / 1000) : 0.016;
      sc.last = now;
      var boost = host.classList.contains('is-running') ? 1.8 : 1;
      sc.t += dt * boost;
      sc.power = Math.min(1, sc.power + dt * 0.62);
      var k = 1 - Math.exp(-dt * 4.6);
      sc.px += (sc.tx - sc.px) * k;
      sc.py += (sc.ty - sc.py) * k;
      paint();
      sc.raf = requestAnimationFrame(frame);
    }

    function start() {
      if (sc.running) return;
      sc.running = true; sc.last = 0;
      sc.raf = requestAnimationFrame(frame);
    }
    function stop() {
      sc.running = false;
      if (sc.raf) cancelAnimationFrame(sc.raf);
      sc.raf = 0;
    }
    function paintStatic() {
      sc.power = 1; sc.px = sc.ty = 0; sc.py = 0; sc.t = def.staticT || 2.4;
      paint();
    }
    function sync() {
      var should = sc.visible && !document.hidden && !isReduced();
      if (should) start(); else { stop(); if (sc.visible) paintStatic(); }
      if (isReduced() && sc.visible) paintStatic();
    }
    function resize() {
      var r = stage.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (w === sc.w && h === sc.h) return;
      sc.w = w; sc.h = h;
      sc.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      sc.canvas.width = Math.round(w * sc.dpr);
      sc.canvas.height = Math.round(h * sc.dpr);
      if (!sc.running) { if (sc.visible) (isReduced() ? paintStatic() : paint()); }
    }

    // pointer parallax (feeds internal 3D rotation, on top of the CSS instrument tilt)
    function onMove(e) {
      if (e.pointerType === 'touch' || isReduced()) return;
      var r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      sc.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      sc.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    }
    function onLeave() { sc.tx = 0; sc.ty = 0; }
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });
    host.addEventListener('pointercancel', onLeave, { passive: true });

    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(resize).observe(stage);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }
    if (typeof IntersectionObserver === 'function') {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          sc.visible = en.isIntersecting;
          if (sc.visible && sc.w === 0) resize();
          sync();
        });
      }, { rootMargin: '14% 0px 14% 0px', threshold: 0.04 }).observe(stage);
    } else {
      sc.visible = true;
    }
    document.addEventListener('visibilitychange', sync);
    if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', sync);

    resize();
    if (!sc.visible) {
      // draw the first frame early so there is never an empty box on reveal
      if (sc.w) paintStatic();
    }
    return sc;
  }

  /* ---------- boot ---------- */
  function boot() {
    var canvases = Array.prototype.slice.call(document.querySelectorAll('canvas[data-vfx]'));
    if (!canvases.length) return;
    var mounted = [];
    canvases.forEach(function (c) {
      var sc = mount(c);
      if (!sc) return;
      mounted.push(sc);
    });
    // expose for QA / debugging (read-only convenience)
    window.SinanProjectVFX = { scenes: mounted };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
