// Hero story: LIBERO and SO-101. Two design stages: wide (1600 x 860) and phone (720 x 1740), each scaled as one unit.
// render(stage, t, set) describes every moving element at time t. For playback it is sampled at 60 Hz into Web
// Animations keyframes (transform and opacity, plus stroke-dashoffset for the client outlines), so motion runs off
// the main thread; JavaScript only starts, pauses and seeks them and updates the round counter.
(function () {
  'use strict';
  var root = document.getElementById('story');
  if (!root) return;

  var FPS = 60;
  // timeline (s): 1 wall, 2 LIBERO split, 3 client nodes, 4 three separate federated runs, 5 results
  var SCENES = [0, 2.8, 6.0, 8.3, 14.4];
  var T4 = 8.3, T5 = 14.4, D5 = T5 - 11.5, END = 16 + D5;
  var RUN0 = 8.7, RL = 1.4, RATE = 140 / 1.3, ENDR = [100, 140, 160];   // run k draws rounds 20..ENDR[k]
  var CAPTIONS = ['Robot data, models and methods, test settings', 'LIBERO’s 40 tasks split across 8 clients (sites)',
                  'Each client keeps its data', 'Only model updates travel; one federated run per VLA',
                  'Results: LIBERO in simulation, SO-101 on real arms'];
  var ROUNDS = [];                                // two token round-trips per run
  for (var ri = 0; ri < 3; ri++) ROUNDS.push(RUN0 + ri * RL + 0.05, RUN0 + ri * RL + 0.72);
  var R2 = 12.9;                                  // the SO-101 network's one round (scene-5 clock)
  var GAP = 6, RIN = 0.3, FOC = 0.7;              // ring sector gap; inner / outer radius; clip centre at 0.7 R
  var MORPH = 5.95, MD = 0.8, MS = 0.04;          // grid-to-ring morph start, length, stagger per client

  // Result rows: one template used twice. Columns [flower | clip grid | bars] share x across rows; within a row the
  // flower centre, the grid and the bars block share the row's midline.
  function rows(L, R) {
    L.fin = {}; L.heads = {}; L.bars = {};
    R.ys.forEach(function (y0, i) {
      var n = i + 1, mid = y0 + R.mid, k = n === 1 ? 'libero-eval' : 'so101-eval';
      L.fin[k] = [R.grid[0], mid - R.grid[3] / 2 + (R.gridDy || 0), R.grid[2], R.grid[3]];
      L.bars['bars' + n] = [R.bars[0], mid - R.bars[3] / 2, R.bars[2], R.bars[3]];
      L.heads['r' + n + '-title'] = [R.title[0], y0 + R.title[1], R.title[2]];
      L.heads['r' + n + '-grid'] = [R.grid[0], y0 + R.sub, R.grid[2]];
      L.heads['r' + n + '-bars'] = [R.bars[0], y0 + R.sub, R.bars[2]];
    });
    var f = R.fl, S = L.star;
    L.fl = f;
    L.fin1 = { scale: f.R / S.R, c: [f.x, R.ys[0] + R.mid] };
    L.fin1.ss = f.D / (S.s * L.fin1.scale);
    L.star2 = { c: [f.x, R.ys[1] + R.mid], R: f.R, s: f.D };
    L.fleg = [0, 1].map(function (i) { return [f.x - f.R - f.gap, R.ys[i] + R.mid, f.lw, f.rowh]; });
    L.rowline = [R.title[0], R.ys[1], R.line, 1];
    return L;
  }
  var WIDE = rows({
    W: 1600, H: 860,
    zones: { data: [0, 0, 802, 860], eval: [800, 0, 800, 860] },
    titles: { data: [40, 14, 560], eval: [1000, 14, 560] },
    spine: [640, 62, 320, 744],
    wall: { libero: [40, 62, 560, 315], so101: [110, 476, 420, 315], 'libero-eval': [1000, 62, 560, 315], 'so101-eval': [1000, 476, 560, 315] },
    labels: { so101: [40, 797, 560], 'so101-eval': [1000, 797, 560] },
    cols: { so101: [110, 446, 420, 30], 'so101-eval': [1000, 446, 560, 30] },
    legend: [304, 610, 992, 200],
    zoom: [304, 24, 992, 558],
    star: { c: [630, 430], R: 340, s: 200, s0: 192, lw: 230, rowh: 40, gap: 24 }, LH: 38,
    shift3: [295, 0],
    chart: [1000, 110, 568],
    counter: [1000, 62, 568, 40]
  }, { ys: [0, 430], mid: 239, title: [40, 14, 520], sub: 14, line: 1528,
       fl: { x: 420, R: 170, D: 96, lw: 195, rowh: 26, gap: 24 }, grid: [605, 0, 523, 294], bars: [1148, 0, 420, 294] });
  var TALL = rows({
    W: 720, H: 1900, tall: true,
    zones: { data: [0, 0, 720, 881], eval: [0, 879, 720, 1021] },
    titles: { data: [24, 14, 672], eval: [24, 1006, 672] },
    spine: [24, 806, 672, 190],
    wall: { libero: [24, 62, 672, 378], so101: [24, 548, 328, 246], 'libero-eval': [24, 1054, 672, 378], 'so101-eval': [24, 1532, 328, 184.5] },
    labels: { so101: [368, 548, 328], 'so101-eval': [368, 1532, 328] },
    cols: { so101: [24, 516, 328, 30], 'so101-eval': [24, 1500, 328, 30] },
    legend: [24, 880, 672, 320],
    zoom: [24, 480, 672, 378],
    star: { c: [466, 560], R: 230, s: 134, s0: 128, lw: 200, rowh: 48, gap: 32 }, LH: 27,
    shift3: [0, 320],
    chart: [24, 950, 672],
    counter: [24, 905, 672, 40]
  }, { ys: [0, 950], mid: 300, title: [24, 14, 672], sub: 590, line: 672,
       fl: { x: 516, R: 180, D: 100, lw: 280, rowh: 38, gap: 32 }, grid: [24, 0, 328, 184.5], bars: [368, 0, 328, 302] });
  // phone: the grid and bars sit below the flower, centred on a second line
  [0, 1].forEach(function (i) {
    var y = [0, 950][i] + 630, k = i ? 'so101-eval' : 'libero-eval';
    TALL.fin[k][1] = y + (302 - 184.5) / 2; TALL.bars['bars' + (i + 1)][1] = y;
  });

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  // one curve family: cubic in-out for moves (= cubic-bezier(.65,0,.35,1)), cubic out for fades
  function move(t, a, b) { var x = clamp((t - a) / (b - a)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function fade(t, a, b) { var x = clamp((t - a) / (b - a)); return 1 - Math.pow(1 - x, 3); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function px(el, r) {
    el.style.left = r[0] + 'px'; el.style.top = r[1] + 'px'; el.style.width = r[2] + 'px';
    if (r[3] != null) el.style.height = r[3] + 'px';
  }
  // Ring geometry: n equal annular sectors (outer radius R, inner RIN * R), sector k centred at -90 + 360k/n degrees,
  // separated by straight gaps of constant width GAP. A sector element is a square of side T centred on its clip point
  // A (FOC * R on the mid-angle), clipped by clip-path: path(). Its outline always has the commands M A L A Z (corner,
  // outer arc, line, inner arc, close), so the scene-2 rectangle (arcs of near-infinite radius) can morph into the wedge.
  function mid(n, k) { return (-90 + 360 / n * k) * Math.PI / 180; }
  function pol(S, rad, a) { return [S.c[0] + rad * Math.cos(a), S.c[1] + rad * Math.sin(a)]; }
  function wedge(S, n, k) {
    var R = S.R, r = R * RIN, h = Math.PI / n, c = mid(n, k), dR = Math.asin(GAP / 2 / R), dr = Math.asin(GAP / 2 / r);
    var P = [pol(S, R, c - h + dR), pol(S, R, c + h - dR), pol(S, r, c + h - dr), pol(S, r, c - h + dr)];
    return { P: P, R: R, r: r, A: pol(S, R * FOC, c) };
  }
  function shapeD(Q, ro, ri) {
    var f = function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); };
    return 'M' + f(Q[0]) + ' A' + ro.toFixed(1) + ' ' + ro.toFixed(1) + ' 0 0 1 ' + f(Q[1]) + ' L' + f(Q[2]) +
           ' A' + ri.toFixed(1) + ' ' + ri.toFixed(1) + ' 0 0 0 ' + f(Q[3]) + ' Z';
  }
  // curvature runs linearly from flat (the rectangle) to the wedge's
  function radius(rFinal, k) { return 1 / (k / rFinal + (1 - k) / 1e5); }
  // Polar tiling of one sector: the annulus is split into two bands (at 'split' of its width; 0.55 and 0.5 cover the
  // most, measured), each band into equal angular
  // cells (inner, outer counts per ring). Each cell holds one upright tile of aspect asp (w / h), as large as fits with
  // only its corners (30% of each side) allowed to cross the cell's edges, gaps TG wide between neighbours.
  function fitTiles(S, n, k, cells, asp, split) {
    var TG = S.R > 250 ? 2.5 : 1.5;                                 // gap between tiles, about 2.5 px on screen at 1440
    var R = S.R, r = R * RIN, m = r + (R - r) * split, h = Math.PI / n, c = mid(n, k), out = [];
    var edge0 = c - h, span = 2 * h;
    [[r, m, cells[0]], [m, R, cells[1]]].forEach(function (b, bi) {
      for (var j = 0; j < b[2]; j++) {
        var a1 = edge0 + span * j / b[2], a2 = edge0 + span * (j + 1) / b[2];
        var g1 = j === 0 ? GAP / 2 + TG : TG / 2, g2 = j === b[2] - 1 ? GAP / 2 + TG : TG / 2;
        var rin = b[0] + (bi ? TG / 2 : TG), rout = b[1] - (bi ? TG : TG / 2);
        var inside = function (x, y) {
          var dx = x - S.c[0], dy = y - S.c[1], rad = Math.hypot(dx, dy);
          if (rad < rin || rad > rout) return false;
          var a = Math.atan2(dy, dx), d1 = a - a1, d2 = a2 - a;
          while (d1 < -Math.PI) d1 += 2 * Math.PI; while (d1 > Math.PI) d1 -= 2 * Math.PI;
          while (d2 < -Math.PI) d2 += 2 * Math.PI; while (d2 > Math.PI) d2 -= 2 * Math.PI;
          return d1 > 0 && d2 > 0 && rad * Math.sin(Math.min(d1, Math.PI / 2)) >= g1 && rad * Math.sin(Math.min(d2, Math.PI / 2)) >= g2;
        };
        var fits = function (cx, cy, wd) {
          var ht = wd / asp;
          for (var e = 0; e < 4; e++) for (var f = 0.3; f <= 0.701; f += 0.05) {
            var x = [cx - wd / 2 + f * wd, cx + wd / 2, cx + wd / 2 - f * wd, cx - wd / 2][e];
            var y = [cy - ht / 2, cy - ht / 2 + f * ht, cy + ht / 2, cy + ht / 2 - f * ht][e];
            if (!inside(x, y)) return false;
          }
          return inside(cx, cy);
        };
        var best = null, am = (a1 + a2) / 2, rm = (rin + rout) / 2;
        for (var u = -5; u <= 5; u++) for (var v = -5; v <= 5; v++) {
          var p = pol(S, rm + v * (rout - rin) / 20, am + u * (a2 - a1) / 20), lo = 0, hi = 2 * (rout - rin) * Math.max(1, asp);
          for (var it = 0; it < 18; it++) { var md = (lo + hi) / 2; if (fits(p[0], p[1], md)) lo = md; else hi = md; }
          if (!best || lo > best[2]) best = [p[0], p[1], lo];
        }
        out.push([best[0], best[1], best[2], best[2] / asp]);
      }
    });
    return out;
  }
  // until its video has a frame, a tile canvas shows the atlas poster
  var posters = {};
  function drawPoster(cv) {
    var u = cv.getAttribute('data-poster'), im = posters[u];
    if (!im) { im = posters[u] = new Image(); im.src = u; }
    var go = function () { if (!cv._live) cv._el._tiles.forEach(function (t) {
      cv._cx.drawImage(im, t.s[0], t.s[1], t.s[2], t.s[3], t.d[0], t.d[1], t.d[2], t.d[3]); }); };
    if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go);
  }
  // the band split that covers most of this sector (sectors face different ways, so upright tiles fit differently)
  function bestTiles(S, n, k) {
    var best = null, area = -1;
    [0.5, 0.55, 0.6].concat(n > 4 ? [] : [0.45]).forEach(function (sp) {
      var t = fitTiles(S, n, k, n > 4 ? [1, 2] : [3, 5], n > 4 ? 1 : 120 / 104, sp), a = 0;
      t.forEach(function (b) { a += b[2] * b[3]; });
      if (a > area) { area = a; best = t; }
    });
    return best;
  }
  // rects: for the LIBERO ring, each client's rectangle in the scene-2 grid ([cx, cy, w, h], cluster coordinates)
  function layoutRing(st, cl, S, n, rects) {
    var L = st._L, rim = cl.querySelector('.st-rim'), rims = cl.querySelectorAll('.st-rimp');
    cl.style.width = L.W + 'px'; cl.style.height = L.H + 'px';
    rim.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H); rim.setAttribute('width', L.W); rim.setAttribute('height', L.H);
    cl.querySelectorAll('.st-sec').forEach(function (el, k) {
      var w = wedge(S, n, k), ext = 0, span = Math.PI / n;
      var pts = w.P.slice();
      for (var f = 0; f <= 8; f++) pts.push(pol(S, S.R, mid(n, k) - span + 2 * span * f / 8));   // the outer arc bulges past its corners
      pts.forEach(function (p) { ext = Math.max(ext, Math.abs(p[0] - w.A[0]), Math.abs(p[1] - w.A[1])); });
      var rect = rects && rects[k], sf = 1, T;
      if (rect) { sf = Math.min(1, ext / (rect[2] / 2)); T = Math.max(rect[2], rect[3], 2 * ext / sf) + 4; }   // rectangle at scale 1, wedge at sf
      else T = 2 * ext + 4;
      var loc = function (p) { return [(p[0] - w.A[0]) / sf + T / 2, (p[1] - w.A[1]) / sf + T / 2]; };
      var W = w.P.map(loc), Q0 = null;
      if (rect) {   // rectangle corners (local), assigned to the wedge corners by the cyclic shift that moves them least
        var hw = rect[2] / 2, hh = rect[3] / 2, C = [[T / 2 - hw, T / 2 - hh], [T / 2 + hw, T / 2 - hh], [T / 2 + hw, T / 2 + hh], [T / 2 - hw, T / 2 + hh]];
        var best = 1e18;
        for (var sh = 0; sh < 4; sh++) {
          var dsum = 0;
          for (var j = 0; j < 4; j++) dsum += Math.hypot(C[(j + sh) % 4][0] - W[j][0], C[(j + sh) % 4][1] - W[j][1]);
          if (dsum < best) { best = dsum; Q0 = [0, 1, 2, 3].map(function (jj) { return C[(jj + sh) % 4]; }); }
        }
      }
      px(el, [w.A[0] - T / 2, w.A[1] - T / 2, T, T]);
      // all of a sector's tiles share one canvas (fewer layers to upload per video frame); pixels at 1.2x the
      // sector's scene-4 size, about the atlas tiles' own resolution
      var cv = el.querySelector('.st-tiles'), first = +cv.getAttribute('data-first'), pr = 1.2 * sf;
      var G = cv.getAttribute('data-region').split(',').map(Number);   // this ring's 6 x 4 tiles in the atlas
      px(cv, [0, 0, T, T]); cv.width = cv.height = Math.round(T * pr);
      el._tiles = bestTiles(S, n, k).map(function (b, j) {
        var p = loc([b[0], b[1]]), i = first + j;
        return { s: [G[0] + (i % 6) * G[2] / 6, G[1] + Math.floor(i / 6) * G[3] / 4, G[2] / 6, G[3] / 4],
                 d: [(p[0] - b[2] / sf / 2) * pr, (p[1] - b[3] / sf / 2) * pr, b[2] / sf * pr, b[3] / sf * pr] };
      });
      cv._cx = cv.getContext('2d'); cv._el = el;
      drawPoster(cv);
      var gc = el.querySelector('.st-gc');
      if (gc && rect) {                                              // the client's rectangle in the scene-2 grid
        px(gc, [T / 2 - rect[2] / 2, T / 2 - rect[3] / 2, rect[2], rect[3]]);
        gc.style.backgroundSize = '200% 400%';
        gc.style.backgroundPosition = (k % 2) * 100 + '% ' + (Math.floor(k / 2) * 100 / 3) + '%';
      }
      el._m = { A: w.A, T: T, sf: sf, W: W, Q0: Q0, ro: w.R / sf, ri: w.r / sf, rect: rect, O: loc(S.c) };
      el.style.clipPath = "path('" + shapeD(W, w.R / sf, w.r / sf) + "')";
      rims[k].setAttribute('d', shapeD(w.P, w.R, w.r));
    });
    px(cl.querySelector('.st-server'), [S.c[0] - S.s / 2, S.c[1] - S.s / 2, S.s, S.s]);
  }
  // a sector's outline at morph progress k (local coordinates)
  function morph(m, k) {
    if (!m.Q0) return { Q: m.W, ro: m.ro, ri: m.ri };
    return { Q: m.W.map(function (p, j) { return [lerp(m.Q0[j][0], p[0], k), lerp(m.Q0[j][1], p[1], k)]; }), ro: radius(m.ro, k), ri: radius(m.ri, k) };
  }
  // legends hug the ring: their right edge sits 'gap' left of the ring, whatever the text width
  function legendBox(el, right, cy, W, rowh, n) {
    px(el, [0, cy - n * rowh / 2]); el.style.left = 'auto'; el.style.right = (W - right) + 'px'; el.style.width = 'max-content';
    el.style.height = n * rowh + 'px'; el.style.setProperty('--rh', rowh + 'px');
  }

  // the larger of an element's two rects is its layout box; both states are reached by translate + scale <= 1
  function big(a, b) { return !b || a[2] >= b[2] ? a : b; }
  function fromBox(Lr, r) { return [r[0] - Lr[0], r[1] - Lr[1], r[2] / Lr[2]]; }
  function layout(st, L) {
    var q = function (s) { return st.querySelector(s); };
    st._L = L;
    st.style.width = L.W + 'px'; st.style.height = L.H + 'px';
    px(q('.st-zone-data'), L.zones.data); px(q('.st-zone-eval'), L.zones.eval);
    px(q('#st-zt-data'), L.titles.data); px(q('#st-zt-eval'), L.titles.eval);
    px(q('.st-spine'), L.spine);
    Object.keys(L.wall).forEach(function (k) {
      var r = L.wall[k], box = k === 'libero' ? L.zoom : big(r, L.fin[k]);
      px(q('#st-' + k), box);
      px(q('#st-' + k + '-lab'), L.labels[k] || [r[0], r[1] + r[3] + 6, r[2]]);
    });
    Object.keys(L.cols).forEach(function (k) { px(q('#st-' + k + '-cols'), L.cols[k]); });
    px(q('.st-legend'), L.legend);
    var Z = L.zoom, rects = [];
    for (var k = 0; k < 8; k++) rects.push([Z[0] + (k % 2 + 0.5) * Z[2] / 2 - L.shift3[0], Z[1] + (Math.floor(k / 2) + 0.5) * Z[3] / 4 - L.shift3[1], Z[2] / 2 - 8, Z[3] / 4 - 8]);
    layoutRing(st, q('#st-c1'), L.star, 8, rects);
    layoutRing(st, q('#st-c2'), L.star2, 3, null);
    var S = L.star;
    legendBox(q('#st-c1 .st-rleg'), S.c[0] - S.R - S.gap, S.c[1], L.W, S.rowh, 8);
    legendBox(q('#st-fleg1'), L.fleg[0][0], L.fleg[0][1], L.W, L.fleg[0][3], 8);
    legendBox(q('#st-fleg2'), L.fleg[1][0], L.fleg[1][1], L.W, L.fleg[1][3], 3);
    px(q('.st-chart'), L.chart);
    px(q('.st-counter'), L.counter);
    Object.keys(L.heads).forEach(function (k) { px(q('#st-' + k), L.heads[k]); });
    Object.keys(L.bars).forEach(function (k) { px(q('#st-' + k), L.bars[k]); });
    // the bars header sits the same distance above the first bar group in both rows (the SO-101 block is shorter
    // and centred on the row, so its header moves down with it)
    var top = function (n) { var b = q('#st-bars' + n); return L.bars['bars' + n][1] + b.firstElementChild.offsetTop; };
    var d = top(1) - L.heads['r1-bars'][1];
    if (d > 0) px(q('#st-r2-bars'), [L.heads['r2-bars'][0], top(2) - d, L.heads['r2-bars'][2]]);
    px(q('.st-rowline'), L.rowline);
  }

  function render(st, t, set) {
    var L = st._L, S = L.star, S2 = L.star2;
    var q = function (s) { return st.querySelector(s); };
    var qa = function (s) { return st.querySelectorAll(s); };
    var tr = function (el, x, y, s) { set(el, 'transform', 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)' + (s == null ? '' : ' scale(' + s.toFixed(4) + ')')); };
    var op = function (el, v) { set(el, 'opacity', v.toFixed(3)); };
    var u = t < T5 ? Math.min(t, 11.5) : t - D5;  // scene-5 clock: holds at 11.5 until scene 5 starts
    var out = fade(t, 2.8, 3.15);                  // scene 2 clears everything but LIBERO as the zoom starts
    var wave = function (i) { return fade(t, 0.1 + i * 0.3, 0.5 + i * 0.3); };

    // ---- scene 1: the wall and the spine ----
    qa('.st-zone').forEach(function (z) { op(z, 1 - out); });
    op(q('#st-zt-data'), 1 - out); op(q('#st-zt-eval'), 1 - out);
    op(q('.st-spine'), wave(2) * (1 - out));
    [['so101', 1], ['libero-eval', 3], ['so101-eval', 3]].forEach(function (a) {
      op(q('#st-' + a[0] + '-lab'), wave(a[1]) * (1 - out));
    });
    op(q('#st-so101'), wave(1) * (1 - out));
    op(q('#st-so101-cols'), wave(1) * (1 - out)); op(q('#st-so101-eval-cols'), wave(3) * (1 - out));
    // the two evaluation grids return in scene 5, each in its results row
    var back1 = fade(u, 12.0, 12.4), back2 = fade(u, 12.3, 12.7);
    ['libero-eval', 'so101-eval'].forEach(function (k, i) {
      var el = q('#st-' + k), box = big(L.wall[k], L.fin[k]), f = fromBox(box, u < 11.5 ? L.wall[k] : L.fin[k]);
      tr(el, f[0], f[1], f[2]);
      op(el, u < 11.5 ? wave(3) * (1 - out) : (i ? back2 : back1));
    });

    // ---- scene 2: LIBERO (laid out at its zoomed size) starts scaled down to its wall rect ----
    var g = L.wall.libero, Z = L.zoom, z = move(t, 2.8, 3.7);
    tr(q('#st-libero'), lerp(g[0] - Z[0], 0, z), lerp(g[1] - Z[1], 0, z), lerp(g[2] / Z[2], 1, z));
    op(q('#st-libero'), wave(0) * (1 - fade(t, 5.75, 5.95)));
    op(q('#st-libero-lab'), wave(0) * (1 - out));
    // client outlines are drawn around each group like a pen, one after another
    var legend = qa('.st-legend li');
    qa('.st-out').forEach(function (o, k) {
      var a = 3.8 + k * 0.09, d = move(t, a, a + 0.65);
      set(o, 'strokeDashoffset', (1 - d).toFixed(4));
      op(o, (d > 0 ? 1 : 0) * (1 - fade(t, 5.7, 5.95)));
      op(legend[k], fade(t, a + 0.55, a + 0.85) * (1 - fade(t, 6.0, 6.3)));
    });

    // ---- scenes 3-5: the LIBERO network ----
    var sh = move(t, T4, T4 + 0.6), s5 = move(u, 11.5, 12.4), F = L.fin1;
    tr(q('#st-c1'),
       lerp(L.shift3[0] * (1 - sh), F.c[0] - S.c[0] * F.scale, s5),
       lerp(L.shift3[1] * (1 - sh), F.c[1] - S.c[1] * F.scale, s5), lerp(1, F.scale, s5));
    var pulse = function (tt, rs, off, dur) { var p = 0; rs.forEach(function (r) { p = Math.max(p, Math.sin(Math.PI * clamp((tt - r - off) / dur))); }); return p; };
    var sp = pulse(t, ROUNDS, 0.8, 0.2);
    var c1 = q('#st-c1'), rims = c1.querySelectorAll('.st-rimp');
    // each client's outlined rectangle in the scene-2 grid becomes its wedge: clip-path, translate and scale in one move
    c1.querySelectorAll('.st-sec').forEach(function (el, i) {
      var M = el._m, k = move(t, MORPH + i * MS, MORPH + i * MS + MD), sh = morph(M, k);
      var cx = lerp(M.rect[0], M.A[0], k), cy = lerp(M.rect[1], M.A[1], k), g = lerp(1, M.sf, k);   // no pulse: the rim's path would change every frame, which only the main thread can paint
      tr(el, cx - M.A[0], cy - M.A[1], g);
      set(el, 'clipPath', "path('" + shapeD(sh.Q, sh.ro, sh.ri) + "')");
      var gq = sh.Q.map(function (p) { return [cx + (p[0] - M.T / 2) * g, cy + (p[1] - M.T / 2) * g]; });
      set(rims[i], 'd', "path('" + shapeD(gq, sh.ro * g, sh.ri * g) + "')");
      var a = fade(t, 5.7, 5.95);
      op(el, a); op(rims[i], a);
      op(el.querySelector('.st-gc'), 1 - clamp((k - 0.3) / 0.4));
      var ti = clamp((k - 0.4) / 0.45), tc = el.querySelector('.st-tiles');
      op(tc, ti); set(tc, 'transform', 'scale(' + lerp(0.9, 1, ti * ti * (3 - 2 * ti)).toFixed(4) + ')');
    });
    op(c1.querySelector('.st-rleg'), fade(t, 6.9, 7.3) * (1 - fade(u, 11.5, 11.8)));
    var srv = c1.querySelector('.st-server'), sa = fade(t, 6.5, 6.9);
    op(srv, sa);
    set(srv, 'transform', 'scale(' + (lerp(lerp(0.7, 0.94, sa) * S.s0 / S.s, F.ss, s5) * (1 + 0.06 * sp)).toFixed(4) + ')');
    // one run per VLA: the server names the model of the run being drawn, then lists all three
    var L0 = RUN0 + 3 * RL + 0.1, li = move(t, L0, L0 + 0.6);
    ['.st-m1', '.st-m2', '.st-m3'].forEach(function (s, i) {
      var b = c1.querySelector(s), rs = RUN0 + i * RL;
      var on = fade(t, rs - 0.2, rs + 0.1) * (i < 2 ? 1 - fade(t, rs + RL - 0.2, rs + RL + 0.05) : 1);
      op(b, i === 2 ? on : Math.max(on, fade(t, L0 + 0.3, L0 + 0.6)));
      tr(b, 0, (1 - i) * L.LH * (1 - li));
    });
    tokens(c1, S, 8, ROUNDS, tr, op, t);

    // ---- scene 4: three separate runs, each curve uncovered by its own sliding clip window ----
    var chart = q('.st-chart'), kpx = L.chart[2] / 900;
    op(chart, fade(t, T4, T4 + 0.4) * (1 - fade(u, 11.5, 11.8)));
    [0, 1, 2].forEach(function (i) {
      var rs = RUN0 + i * RL, r = Math.min(ENDR[i], 20 + RATE * Math.max(0, t - rs));
      var xr = t < rs ? 0 : 120 + (r - 20) / 140 * 480 + 9, hide = (900 - xr) * kpx, v = '.st-v' + (i + 1);
      tr(q('.st-r' + (i + 1)), -hide, 0); tr(q('.st-r' + (i + 1) + ' .st-reveal-in'), hide, 0);
      op(q('.st-cref' + v), fade(t, rs - 0.2, rs + 0.2)); op(q('.st-creflab' + v), fade(t, rs - 0.2, rs + 0.2));
      var te = rs + (ENDR[i] - 20) / RATE;
      op(q('.st-cend' + v), fade(t, te, te + 0.3));
    });
    op(q('.st-counter'), fade(t, 8.5, 8.9) * (1 - fade(u, 11.5, 11.8)));

    // ---- scene 5: the results rows ----
    ['#st-r1-title', '#st-r1-grid', '#st-r1-bars'].forEach(function (s) { op(q(s), fade(u, 11.9, 12.3)); });
    ['#st-r2-title', '#st-r2-grid', '#st-r2-bars'].forEach(function (s) { op(q(s), fade(u, 12.2, 12.6)); });
    op(q('.st-rowline'), fade(u, 11.9, 12.3));
    op(q('#st-fleg1'), fade(u, 12.3, 12.7)); op(q('#st-fleg2'), fade(u, 12.6, 12.9));
    bars(q('#st-bars1'), 12.4, u, set, op);
    bars(q('#st-bars2'), 13.0, u, set, op);
    // SO-101 network: forms in place, runs one round
    var c2 = q('#st-c2'), f2 = fade(u, 12.3, 12.7);
    var rims2 = c2.querySelectorAll('.st-rimp');
    c2.querySelectorAll('.st-sec').forEach(function (n, k) {
      var a = fade(u, 12.3 + k * 0.08, 12.7 + k * 0.08);
      op(n, a); op(rims2[k], a);
    });
    var s2 = c2.querySelector('.st-server');
    op(s2, f2); set(s2, 'transform', 'scale(' + (lerp(0.8, 1, f2) * (1 + 0.06 * pulse(u, [R2], 0.8, 0.2))).toFixed(4) + ')');
    tokens(c2, S2, 3, [R2], tr, op, u);
  }

  // updates travel along the gap before each sector, between the ring's outer edge and the server disc
  function tokens(cl, S, n, rounds, tr, op, t) {
    var outs = cl.querySelectorAll('.st-tok-out'), ins = cl.querySelectorAll('.st-tok-in');
    for (var k = 0; k < n; k++) {
      var a = mid(n, k) - Math.PI / n, ko = 0, ki = 0, vo = 0, vi = 0;
      rounds.forEach(function (r) {
        var x = (t - r) / 0.3; if (x >= 0 && x <= 1) { ko = move(x, 0, 1); vo = 1; }
        var y = (t - r - 0.55) / 0.28; if (y >= 0 && y <= 1) { ki = move(y, 0, 1); vi = 1; }
      });
      var r0 = (S.s0 || S.s) / 2, r1 = S.R - 8, po = pol(S, lerp(r0, r1, ko), a), pi = pol(S, lerp(r1, r0, ki), a);
      tr(outs[k], po[0], po[1]); op(outs[k], vo);
      tr(ins[k], pi[0], pi[1]); op(ins[k], vi);
    }
  }
  function bars(box, t0, t, set, op) {
    box.querySelectorAll('.st-bgroup').forEach(function (g, i) {
      op(g.querySelector('.st-bname'), fade(t, t0 + i * 0.15, t0 + 0.4 + i * 0.15));
      g.querySelectorAll('.st-brow').forEach(function (r, j) {
        var a = t0 + i * 0.15 + j * 0.08, s = r.querySelector('s'), v = parseFloat(s.style.getPropertyValue('--v'));
        set(s, 'transform', 'scaleX(' + (v * move(t, a, a + 0.7)).toFixed(4) + ')');
        op(r, fade(t, a - 0.1, a + 0.2));
        op(r.querySelector('b'), fade(t, a + 0.5, a + 0.8));
      });
    });
  }

  function text(st, t) {
    var h, k = Math.floor((t - RUN0) / RL);
    if (t < RUN0) h = 'round <b>20</b> / 160';
    else if (k < 3) h = 'run ' + (k + 1) + ' of 3 &#183; round <b>' + Math.round(Math.min(ENDR[k], 20 + RATE * (t - RUN0 - k * RL))) + '</b> / 160';
    else h = '3 separate runs, one per VLA';
    var c = st.querySelector('.st-counter'); if (c._h !== h) { c._h = h; c.innerHTML = h; }
  }
  function applyStatic(st, t) { render(st, t, function (el, k, v) { el.style[k] = v; }); text(st, t); }

  // ---- playback ----
  var view = root.querySelector('.st-view'), stage = root.querySelector('.st-stage');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var anims = [], playing = false, mode = null;

  function build() {
    anims.forEach(function (a) { a.cancel(); });
    anims = [];
    var tracks = new Map(), N = END * FPS;
    for (var i = 0; i <= N; i++) {
      render(stage, i / FPS, function (el, k, v) {
        var tk = tracks.get(el); if (!tk) { tk = {}; tracks.set(el, tk); }
        (tk[k] = tk[k] || []).push(v);
      });
    }
    tracks.forEach(function (tk, el) {
      Object.keys(tk).forEach(function (k) {
        var v = tk[k], frames = [];
        for (var i = 0; i <= N; i++) {
          if (i === 0 || i === N || v[i] !== v[i - 1] || v[i] !== v[i + 1]) { var f = { offset: i / N }; f[k] = v[i]; frames.push(f); }
        }
        if (frames.length === 2 && frames[0][k] === frames[1][k]) { el.style[k] = frames[0][k]; return; }
        var a = el.animate(frames, { duration: END * 1000, fill: 'both', easing: 'linear' });
        a.pause(); anims.push(a);
      });
    });
  }
  function now() { return anims.length ? anims[0].currentTime / 1000 : 0; }
  function seekTo(t) { anims.forEach(function (a) { a.currentTime = t * 1000; }); }

  // Clips of hidden grids are paused only once fully faded out, and restarted while still invisible.
  var groups = [
    { vids: stage.querySelectorAll('#st-gw'), on: function (t) { return t < 7.1; } },                    // demonstration grids
    { vids: stage.querySelectorAll('#st-ge'), on: function (t) { return t < 3.2 || t >= T5 + 0.3; } },   // evaluation grids
    { vids: stage.querySelectorAll('#st-hr'), on: function (t) { return t > 5.6; } }                     // ring tiles
  ];
  // Pause every stage clip while the stage is off screen or the tab is hidden, so an open page costs no CPU. Once the
  // story has ended (or is paused) the clips loop for at most LOOP_MS, then hold their frame; scrolling the stage back
  // into view or clicking it plays them again.
  var LOOP_MS = 20000, liveUntil = 0, liveTimer = 0;
  var stageSeen = true, lastT = 0;
  function seen() { return stageSeen && !document.hidden && (playing || Date.now() < liveUntil); }
  function wake() {
    liveUntil = Date.now() + LOOP_MS; clearTimeout(liveTimer);
    liveTimer = setTimeout(function () { videos(lastT); stage.classList.add('st-idle'); }, LOOP_MS + 50);
    stage.classList.remove('st-idle'); videos(lastT);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var was = stageSeen; stageSeen = es[es.length - 1].isIntersecting;
      if (stageSeen && !was) wake(); else videos(lastT);
    }).observe(stage);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); else videos(lastT); });
  stage.addEventListener('click', wake);
  function videos(t) {
    lastT = t;
    groups.forEach(function (g) {
      var on = g.on(t) && !reduce && seen();
      g.vids.forEach(function (v) {
        if (on && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!on && !v.paused) v.pause();
      });
    });
  }

  var cap = root.querySelector('.st-caption'), dots = root.querySelectorAll('.st-dots button');
  var pauseBtn = root.querySelector('.st-pause'), replayBtn = root.querySelector('.st-replay');
  var shownScene = -1;
  function sceneAt(t) { var s = 0; SCENES.forEach(function (a, i) { if (t >= a) s = i; }); return s; }
  function ui(t) {
    text(stage, t); videos(t);
    var s = sceneAt(t);
    if (s !== shownScene) {
      shownScene = s; cap.textContent = CAPTIONS[s];
      cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === s ? 'step' : 'false'); });
    }
    stage.classList.toggle('st-still', !playing);              // no animation runs: let the compositor drop its layers
    pauseBtn.textContent = playing ? 'Pause' : 'Play';
    pauseBtn.disabled = t >= END && !playing;
  }
  function tick() {
    if (!playing) return;
    var t = now();
    if (t >= END) { playing = false; wake(); ui(END); return; }
    ui(t);
    requestAnimationFrame(tick);
  }
  function play() {
    if (now() >= END) seekTo(0);
    playing = true; stage.classList.remove('st-idle');
    anims.forEach(function (a) { a.play(); });
    requestAnimationFrame(tick);
  }
  function stop() { playing = false; anims.forEach(function (a) { a.pause(); }); wake(); ui(now()); }
  pauseBtn.addEventListener('click', function () { if (playing) stop(); else play(); });
  replayBtn.addEventListener('click', function () { seekTo(0); play(); });
  dots.forEach(function (d, i) { d.addEventListener('click', function () { seekTo(SCENES[i]); play(); }); });
  root.seek = function (t) { stop(); seekTo(t); ui(t); };   // inspect any frame

  function fit() {
    var vw = document.documentElement.clientWidth, tall = vw < 700, L = tall ? TALL : WIDE;
    if (mode !== L) {
      var t = now(), was = playing;
      mode = L; root.classList.toggle('st-tall', tall);
      layout(stage, L);
      if (reduce) applyStatic(stage, END); else { build(); seekTo(t); if (was) play(); }
      root.querySelectorAll('.st-thumb').forEach(function (b) { b.remove(); });
      if (reduce) thumbs();
    }
    var w;
    if (tall) w = vw;
    else {
      var maxW = Math.min(vw - 48, L.W), top = view.getBoundingClientRect().top + window.scrollY;
      w = Math.max(Math.min(maxW, (window.innerHeight - top - 80) * L.W / L.H), Math.min(maxW, 600));
    }
    var s = w / L.W;
    view.style.width = w + 'px'; view.style.height = (L.H * s) + 'px';
    view.style.borderRadius = tall ? '0' : '12px';
    stage.style.transform = 'scale(' + s + ')';
    root.querySelectorAll('.st-thumb').forEach(function (b) {
      b.style.aspectRatio = L.W + ' / ' + L.H; b.firstChild.style.transform = 'scale(' + (b.clientWidth / L.W) + ')';
    });
  }
  function thumbs() {
    var box0 = root.querySelector('.st-thumbs');
    [2.7, 5.9, 8.2, 14.3].forEach(function (tt) {
      var box = document.createElement('div'); box.className = 'st-thumb';
      var c = stage.cloneNode(true), cs = stage.querySelectorAll('canvas');
      c.querySelectorAll('canvas').forEach(function (cc, i) { if (cs[i].width) cc.getContext('2d').drawImage(cs[i], 0, 0); });
      c.querySelectorAll('video.st-src').forEach(function (v) { v.parentNode.removeChild(v); });
      c.querySelectorAll('video').forEach(function (v) {
        var img = document.createElement('img'); img.src = v.getAttribute('poster'); img.alt = '';
        img.setAttribute('style', v.getAttribute('style') || '');
        v.parentNode.replaceChild(img, v);
      });
      box.appendChild(c); box0.appendChild(box);
      c._L = stage._L;
      applyStatic(c, tt);
    });
  }
  window.addEventListener('resize', fit);

  if (reduce) {
    root.querySelectorAll('video').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });
    root.classList.add('st-static');
    fit(); ui(END);
    return;
  }
  fit();
  ui(0);
  // Every clip is drawn on a canvas from one of three hidden atlas videos (tools/build_hero_atlases.py): #st-gw holds
  // the demonstration grids, #st-ge the evaluation grids, #st-hr the ring tiles. Canvases repaint only when their atlas
  // has a new frame (rVFC) and only while they can be seen, so a paused atlas costs nothing. Two decoders at most; and Chrome on macOS drops the page to about 15 fps while two or
  // more visible <video> elements play, which canvases avoid.
  stage.querySelectorAll('.st-src').forEach(function (v) {
    var outs = [].map.call(stage.querySelectorAll('canvas[data-src="' + v.getAttribute('data-id') + '"]'), function (c) {
      var g = c.getAttribute('data-region').split(',').map(Number), o = { c: c, cx: c.getContext('2d'), g: g };
      var id = (c.closest('[id]') || {}).id;                  // when this canvas can be seen (story time)
      o.live = c.classList.contains('st-gc') ? function (t) { return t > 5.6 && t < 7.1; }
        : id === 'st-libero' ? function (t) { return t < 7.1; }
        : id === 'st-so101' ? function (t) { return t < 3.3; }
        : id === 'st-libero-eval' || id === 'st-so101-eval' ? function (t) { return t < 3.3 || t >= T5; }
        : c.closest('#st-c2') ? function (t) { return t >= T5; }
        : function (t) { return t > 5.6; };
      if (c.classList.contains('st-gc')) {                 // a LIBERO client's rectangle of the scene-2 grid
        var k = [].indexOf.call(stage.querySelectorAll('.st-gc'), c);
        o.g = [g[0] + (k % 2) * g[2] / 2, g[1] + Math.floor(k / 2) * g[3] / 4, g[2] / 2, g[3] / 4];
      }
      return o;
    });
    function paint() {
      if (v.readyState >= 2) outs.forEach(function (o) {
        if (!o.live(lastT)) return;
        if (o.c._el) { o.c._live = 1; o.c._el._tiles.forEach(function (t) { o.cx.drawImage(v, t.s[0], t.s[1], t.s[2], t.s[3], t.d[0], t.d[1], t.d[2], t.d[3]); }); }
        else o.cx.drawImage(v, o.g[0], o.g[1], o.g[2], o.g[3], 0, 0, o.c.width, o.c.height);
      });
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(paint);
    }
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(paint); else v.addEventListener('timeupdate', paint);
    v.addEventListener('seeked', paint); v.addEventListener('loadeddata', paint);
  });

  // every poster is decoded before the clock starts, so no tile is ever blank; clips get a short grace to start
  function ready() {
    var urls = {};
    stage.querySelectorAll('video, canvas[data-poster]').forEach(function (v) { urls[v.getAttribute(v.tagName === 'VIDEO' ? 'poster' : 'data-poster')] = 1; });
    var posters = Object.keys(urls).map(function (u) {
      var im = new Image(); im.src = u;
      return (im.decode ? im.decode() : Promise.resolve()).catch(function () {});
    });
    var clips = Array.prototype.map.call(stage.querySelectorAll('video'), function (v) {
      return v.readyState >= 3 ? Promise.resolve() : new Promise(function (r) {
        v.addEventListener('canplaythrough', r, { once: true }); v.addEventListener('error', r, { once: true });
      });
    });
    return Promise.all(posters).then(function () {
      return Promise.race([Promise.all(clips), new Promise(function (r) { setTimeout(r, 1500); })]);
    });
  }
  var inView = new Promise(function (resolve) {
    if (!('IntersectionObserver' in window)) return resolve();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); resolve(); } });
    }, { threshold: 0.35 });
    io.observe(view);
  });
  Promise.all([inView, ready()]).then(play);
})();

// Hero snap: while the hero fills the screen, the first downward scroll intent (wheel, trackpad, swipe, PageDown,
// Space, ArrowDown) glides to the Overview in one move; an upward intent just below the Overview returns to the top.
// Everywhere else scrolling is untouched. Links, focus jumps and programmatic scrolls never trigger it.
(function () {
  'use strict';
  var ov = document.getElementById('summary'), view = document.querySelector('#story .st-view');
  if (!ov || !view) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 700, INERTIA = 300, MARGIN = 8, busy = false, lockUntil = 0, touchY = null, fired = false;
  function target() { return Math.round(ov.getBoundingClientRect().top + window.scrollY); }
  // off when the window is too short for the hero to fill it (the animation would not fit on one screen)
  function enabled() { return view.getBoundingClientRect().bottom + window.scrollY <= window.innerHeight + 2; }
  function intent(dir) {          // 1 = down, -1 = up; returns the destination, or null for free scrolling
    if (!enabled()) return null;
    var y = window.scrollY, T = target();
    if (dir > 0 && y < T - MARGIN) return T;
    var rel = T - y;                // the Overview's top, relative to the viewport top
    if (dir < 0 && y > 0 && rel >= -2 && rel <= window.innerHeight * 0.4) return 0;
    return null;
  }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function glide(to) {
    var from = window.scrollY, t0 = performance.now();
    if (reduce) { window.scrollTo({ top: to, behavior: 'instant' }); lockUntil = performance.now() + INERTIA; return; }
    busy = true;
    (function step(now) {
      var k = Math.min(1, (now - t0) / DUR);
      window.scrollTo({ top: from + (to - from) * ease(k), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step);
      else { busy = false; lockUntil = performance.now() + INERTIA; }
    })(t0);
  }
  function locked() { return busy || performance.now() < lockUntil; }
  function handle(e, dir) {
    if (locked()) { e.preventDefault(); return true; }
    var to = intent(dir);
    if (to == null) return false;
    e.preventDefault(); glide(to); return true;
  }
  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;   // pinch-zoom and sideways scrolls stay free
    if (locked()) { e.preventDefault(); return; }
    if (e.deltaY !== 0) handle(e, e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var el = e.target, tag = el && el.tagName;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A|VIDEO)$/.test(tag))) return;
    var dir = { PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1 }[e.key];
    if (e.key === ' ' || e.key === 'Spacebar') dir = e.shiftKey ? -1 : 1;
    if (dir) handle(e, dir);
  });
  window.addEventListener('touchstart', function (e) { touchY = e.touches.length === 1 ? e.touches[0].clientY : null; fired = false; }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (touchY == null) return;
    if (fired || locked()) { e.preventDefault(); return; }
    var dy = touchY - e.touches[0].clientY;
    if (Math.abs(dy) < 10) return;
    fired = handle(e, dy > 0 ? 1 : -1);
    if (!fired) touchY = null;
  }, { passive: false });
})();
