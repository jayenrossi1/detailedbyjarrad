/* The director: ties the studio scene to the page.
   Every part of the page that shows the scene is a "station" (data-station). Each station has one or
   more keys: where the camera stands and how every dial is set. Scrolling moves between the keys.
   Nothing is drawn while no station is on screen or nothing is moving. */
(function () {
  'use strict';
  var D = window.DBJScene, clamp = D.clamp, mix = D.mix, smooth = D.smooth, RAD = Math.PI / 180;
  function ease(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function hold(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }

  /* ---------- the dials, at rest ---------- */
  var REST = {
    /* camera: angles around the ute, what it looks at, how many metres must fit (w, h) and in which part of the screen */
    az: 31, el: -1, fov: 31, tx: -0.15, ty: 0, tz: 1.3, fw: 6.6, fh: 4.5, x0: 0, y0: 0.08, x1: 1, y1: 0.76,
    /* at rest the ute is washed and polished: the wash, the foam and the tape have already passed over it */
    dust: 0, mud: 0, wash: -4.0, wet: 0, mask: 0, suds: 0, sudsX: -4.7, sudsW: 1.9, black: 0, haze: 0, swirl: 0, tape: -0.98, tapeOn: 0, torch: 0, beads: 0, slide: 0, cabin: 0, own: 0,
    run: 7, head: 0, spots: 0, bar: 0, tail: 0.5, pool: 0, ra: 32, rd: 3.55, rx: 0, rz: 2.25, ring: 1, lamps: 1, floor: 0.06, haze2: 1, move: 0, spin: 0, steer: 0, bloom: 0.055, vig: 0.55, expo: 1, fade: 1, map: 0, high: 0, cloth: 0, fin: 0, sl: 0, sr: 0, sb: 0, px: 0, py: 0, ps: 1, pt: 0
  };
  /* p: what changes on a tall screen */
  var PLAN = {
    hero: [{ at: 0, dust: 1, mud: 1, mask: 1, wash: 9, sudsX: 2.6, tape: 0.86, fw: 7.4, fh: 4.35, tz: 1.42, y0: 0.05, y1: 0.73, p: { az: 24, el: 0.5, fov: 40, tx: 0.25, tz: 1.75, fw: 4.7, fh: 4.7, y0: 0.07, y1: 0.55, ra: 25 } }],
    dirt: [
      { at: 0, dust: 1, mud: 1, wash: 9, sudsX: 2.6, tape: 0.86, az: 48, el: -1, fov: 34, tx: 0.85, ty: 0.55, tz: 0.82, fw: 2.9, fh: 1.9, x0: 0.40, y0: 0.10, x1: 1, y1: 0.95, ra: 52, rd: 3.2, p: { fw: 2.1, fh: 1.9, x0: 0, x1: 1, y0: 0.08, y1: 0.56, tx: 1.05 } },
      { at: 1, dust: 1, mud: 1, wash: 9, sudsX: 2.6, tape: 0.86, az: 74, el: 2, fov: 34, tx: 0.15, ty: 0.55, tz: 0.88, fw: 3.4, fh: 2.0, x0: 0.40, y0: 0.10, x1: 1, y1: 0.95, ra: 74, rd: 3.4, p: { fw: 2.4, fh: 1.9, x0: 0, x1: 1, y0: 0.08, y1: 0.56, tx: 0.2 } }],
    wash: [
      { at: 0, dust: 1, mud: 1, wash: 3.1, wet: 1, suds: 1, sudsX: 2.5, tape: 0.86, az: 70, el: 5, fov: 34, tx: 0.7, tz: 1.05, fw: 5.0, fh: 2.6, x0: 0, y0: 0.08, x1: 0.62, y1: 0.95, ra: 66, rd: 3.6, p: { az: 52, fw: 3.6, fh: 3.0, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } },
      { at: 1, dust: 1, mud: 1, wash: -4.0, wet: 1, suds: 1, sudsX: -4.7, tape: 0.86, az: 104, el: 3, fov: 34, tx: -0.55, tz: 1.05, fw: 5.8, fh: 2.6, x0: 0, y0: 0.08, x1: 0.62, y1: 0.95, ra: 100, rd: 3.6, p: { az: 122, fw: 3.8, fh: 3.0, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } }],
    polish: [
      { at: 0, black: 1, haze: 1, swirl: 1, tape: 0.86, tapeOn: 1, torch: 1, az: 27, el: 25, fov: 34, tx: 1.52, ty: 0.05, tz: 1.18, fw: 2.35, fh: 1.45, x0: 0.36, y0: 0.10, x1: 1, y1: 0.96, ra: 27, rd: 3.6, p: { az: 20, el: 30, fw: 1.95, fh: 1.7, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } },
      { at: 0.22, black: 1, haze: 1, swirl: 1, tape: 0.0, tapeOn: 1, torch: 1, az: 26, el: 25, fov: 34, tx: 1.52, ty: 0.05, tz: 1.18, fw: 2.2, fh: 1.4, x0: 0.36, y0: 0.10, x1: 1, y1: 0.96, ra: 27, rd: 3.6, p: { az: 20, el: 30, fw: 1.85, fh: 1.6, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } },
      { at: 0.76, black: 1, haze: 1, swirl: 1, tape: 0.0, tapeOn: 1, torch: 1, az: 21, el: 24, fov: 34, tx: 1.52, ty: 0.05, tz: 1.18, fw: 2.1, fh: 1.35, x0: 0.36, y0: 0.10, x1: 1, y1: 0.96, ra: 24, rd: 3.6, p: { az: 16, el: 29, fw: 1.8, fh: 1.55, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } },
      { at: 1, black: 1, haze: 1, swirl: 1, tape: -0.98, tapeOn: 1, torch: 1, az: 19, el: 23, fov: 34, tx: 1.52, ty: 0.05, tz: 1.18, fw: 2.1, fh: 1.35, x0: 0.36, y0: 0.10, x1: 1, y1: 0.96, ra: 24, rd: 3.6, p: { az: 14, el: 28, fw: 1.8, fh: 1.55, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } }],
    beads: [
      { at: 0, black: 1, beads: 1, slide: 0, az: 34, el: 17, fov: 30, tx: 1.62, ty: 0.22, tz: 1.17, fw: 1.25, fh: 0.8, x0: 0, y0: 0.05, x1: 0.66, y1: 0.98, ra: 30, rd: 3.6, p: { fw: 0.95, fh: 0.8, x0: 0, x1: 1, y0: 0.06, y1: 0.58 } },
      { at: 1, black: 1, beads: 1, slide: -2.6, az: 24, el: 21, fov: 30, tx: 1.55, ty: 0.12, tz: 1.18, fw: 1.15, fh: 0.75, x0: 0, y0: 0.05, x1: 0.66, y1: 0.98, ra: 24, rd: 3.6, p: { fw: 0.9, fh: 0.75, x0: 0, x1: 1, y0: 0.06, y1: 0.58 } }],
    inside: [
      { at: 0, cabin: 4.2, az: 66, el: 5, fov: 28, tx: 0.12, ty: 0.3, tz: 1.42, fw: 2.3, fh: 1.35, x0: 0.36, y0: 0.10, x1: 1, y1: 0.95, ra: 66, rd: 3.6, p: { fw: 1.8, fh: 1.6, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } },
      { at: 1, cabin: 4.8, az: 86, el: 4, fov: 28, tx: 0.02, ty: 0.3, tz: 1.42, fw: 2.05, fh: 1.2, x0: 0.36, y0: 0.10, x1: 1, y1: 0.95, ra: 84, rd: 3.6, p: { fw: 1.65, fh: 1.45, x0: 0, x1: 1, y0: 0.08, y1: 0.55 } }],
    done: [
      { at: 0, own: 1, run: 9, head: 7, spots: 5, az: 36, el: 1, fov: 31, tx: -0.1, tz: 1.35, fw: 6.6, fh: 4.4, x0: 0.02, y0: 0.07, x1: 0.70, y1: 0.95, ra: 36, p: { az: 27, fov: 40, tx: 0.2, tz: 1.7, fw: 4.8, fh: 4.6, x0: 0, x1: 1, y0: 0.07, y1: 0.55 } },
      { at: 1, own: 1, run: 9, head: 7, spots: 5, az: 26, el: 0, fov: 31, tx: -0.1, tz: 1.35, fw: 6.4, fh: 4.3, x0: 0.02, y0: 0.07, x1: 0.70, y1: 0.95, ra: 28, p: { az: 20, fov: 40, tx: 0.2, tz: 1.7, fw: 4.7, fh: 4.6, x0: 0, x1: 1, y0: 0.07, y1: 0.55 } }],
    map: [
      { at: 0, own: 1, map: 1, high: 1, ring: 0, lamps: 0.92, floor: 0, haze2: 0.3, run: 9, head: 9, spots: 5, tail: 1.6, pool: 0.9, vig: 0.8, az: -90, el: 52, fov: 34, tx: 0, tz: 0, fw: 44, fh: 62, x0: 0.36, y0: 0.08, x1: 1, y1: 0.98, p: { high: 0, el: 54, fov: 40, tx: 3, fw: 36, fh: 30, x0: 0, x1: 1, y0: 0.09, y1: 0.60 } },
      { at: 1, own: 1, map: 1, high: 0, ring: 0, lamps: 0.92, floor: 0, haze2: 0.3, run: 9, head: 9, spots: 5, tail: 1.6, pool: 0.9, vig: 0.8, az: -74, el: 33, fov: 34, tx: 0, tz: 0.5, fw: 14, fh: 10, x0: 0.36, y0: 0.08, x1: 1, y1: 0.95, p: { el: 38, fov: 40, fw: 10.5, fh: 12, x0: 0, x1: 1, y0: 0.09, y1: 0.58 } }],
    cloth: [{ at: 0, cloth: 1, own: 1, vig: 0.4, px: -0.21, py: 0.02, ps: 0.84, pt: 0.05, p: { px: 0, py: 0.21, ps: 0.86, pt: 0.03 } }, { at: 1, cloth: 1, own: 1, vig: 0.4, px: -0.21, py: 0.02, ps: 0.84, pt: 0.05, p: { px: 0, py: 0.21, ps: 0.86, pt: 0.03 } }],
    finale: [{ at: 0, fin: 1, own: 1, run: 9, head: 16, spots: 12, bar: 0, pool: 1.5, az: 4, el: -1, fov: 31, tx: 0, tz: 1.35, fw: 5.6, fh: 4.4, x0: 0.36, y0: 0.07, x1: 1, y1: 0.92, ra: 2, rd: 4, p: { az: 4, fov: 40, tz: 1.75, fw: 4.7, fh: 4.7, x0: 0, x1: 1, y0: 0.07, y1: 0.56 } }]
  };
  var DARK = [0.006, 0.006, 0.007];
  /* the colours a visitor can try: paint (linear light) and how much metal flake is in it */
  var COLOURS = { white: [[0.80, 0.80, 0.79], 0], black: [DARK, 0], silver: [[0.36, 0.37, 0.39], 0.55], grey: [[0.060, 0.064, 0.072], 0.5], red: [[0.30, 0.004, 0.007], 0.35], blue: [[0.008, 0.032, 0.150], 0.5] };

  function start(o) {
    var canvas = o.canvas, root = document.documentElement, api = null, S = D.studio(), dead = false, manual = !!o.manual, bg = o.map;
    var vw = 1, vh = 1, tall = false, keys = [], stops = [], names = Object.keys(REST), y = 0, ys = null, last = 0, clock = 0, running = false, V = null, now = '', shown = {}, touch = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
    var ptr = { x: 0, y: 0, sx: 0, sy: 0, on: false, cx: 0, cy: 0 }, ppmNow = 100;

    /* ---------- layout: turn stations into keys along the page ---------- */
    function layout() {
      vw = canvas.clientWidth || window.innerWidth; var pin = document.querySelector('.act__pin'); vh = pin && pin.offsetHeight || window.innerHeight; /* the small viewport, so a sliding address bar changes nothing */ tall = !!(window.matchMedia && window.matchMedia('(max-aspect-ratio: 82/100), (max-width: 60rem) and (min-height: 32.01rem)').matches);
      var scroll = window.pageYOffset || 0, full = canvas.clientHeight || vh; keys = []; stops = [];
      Array.prototype.forEach.call(document.querySelectorAll('[data-station]'), function (el) {
        var name = el.getAttribute('data-station'), plan = PLAN[name]; if (!plan) return;
        var b = el.getBoundingClientRect(); if (!b.height) return; var T = b.top + scroll, H = b.height, a = T, z = Math.max(T, T + H - vh), prev = stops[stops.length - 1];
        var mine = plan.map(function (k) { var v = {}, q; for (q in REST) v[q] = REST[q]; for (q in k) if (q !== 'p') v[q] = k[q]; if (tall && k.p) for (q in k.p) v[q] = k.p[q]; frameUp(el, name, v); v.y0 = v.y0 * vh / full; v.y1 = v.y1 * vh / full; return { y: a + k.at * (z - a), v: v, s: name }; });
        if (prev && T - prev.bottom > 4) { var tail = keys[keys.length - 1]; if (prev.bottom > tail.y) keys.push({ y: prev.bottom, v: tail.v, s: prev.name }); keys.push({ y: Math.max(prev.bottom + 1, T - vh), v: mine[0].v, s: name }); }
        keys = keys.concat(mine); stops.push({ name: name, el: el, top: T, bottom: T + H, a: a, z: z });
      });
      if (api) resize();
    }
    /* Keep the ute clear of the words: the space it must fit in is whatever the copy leaves free. */
    function spot(el, top) { var x = 0, q = 0, e = el; while (e && e !== top) { x += e.offsetLeft; q += e.offsetTop; e = e.offsetParent; } return { l: x, t: q, r: x + el.offsetWidth, b: q + el.offsetHeight }; }
    function frameUp(el, name, v) {
      var copy = el.querySelector('.nameplate, .act__copy, .reach__copy, .finale__copy'), pin = el.querySelector('.act__pin, .reach__pin') || el; if (!copy) return; var c = spot(copy, pin), rem = 16;
      if (name === 'hero') { v.y1 = clamp((c.t + (c.b - c.t) * (tall ? 0.10 : 0.12)) / vh, 0.35, 0.92); v.sb = tall ? 0.8 : 0; }
      else if (tall) { v.y1 = clamp((c.t + rem * 1.4) / vh, 0.34, 0.66); v.sb = 1; }
      else if (c.l < vw * 0.3) { v.x0 = clamp((c.r + rem * (name === 'polish' ? -2 : 1)) / vw, 0.2, 0.5); v.sl = 1; }
      else { v.x1 = clamp((c.l - rem * (name === 'beads' ? -3 : 0.5)) / vw, 0.5, 0.8); v.sr = 1; }
    }
    function sample(at) {
      var n = keys.length, i = 0; if (!n) return null; if (at <= keys[0].y) return keys[0].v; if (at >= keys[n - 1].y) return keys[n - 1].v;
      while (i < n - 2 && keys[i + 1].y <= at) i++;
      var A = keys[i], B = keys[i + 1], t = (at - A.y) / Math.max(1, B.y - A.y), cross = A.s !== B.s, e = cross ? ease(t) : A.v.tape !== B.v.tape ? hold(t) : t, v = {}, k;
      for (k = 0; k < names.length; k++) { var q = names[k]; v[q] = mix(A.v[q], B.v[q], e); }
      if (cross) { v.t = t; v.from = A.s; v.to = B.s; if (A.v.cloth !== B.v.cloth || A.v.map !== B.v.map || A.v.fin !== B.v.fin) { var f = Math.abs(2 * t - 1); v.fade *= smooth(0.08, 0.6, f); var w = t < 0.5 ? A.v : B.v; for (k in w) if (k !== 'fade') v[k] = w[k]; } }
      return v;
    }
    function station(at) { var mid = at + vh * 0.5, i; for (i = 0; i < stops.length; i++) if (mid >= stops[i].top && mid < stops[i].bottom) return stops[i]; return null; }
    function open(at) { var h = canvas.clientHeight || vh; for (var i = 0; i < stops.length; i++) if (stops[i].bottom > at + 2 && stops[i].top < at + h - 2) return true; return false; }

    /* ---------- how much to draw ---------- */
    var small = Math.min(screen.width, screen.height) < 700, budget = small ? 0.95e6 : 2.3e6, floorPx = small ? 0.42e6 : 0.6e6, topPx = small ? 1.3e6 : 3.6e6, msaa = 4, refl = 0.5, slow = 0, quick = 0, wait = 5, drops = 0;
    function resize() {
      var cw = canvas.clientWidth || vw, ch = canvas.clientHeight || vh, k = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(budget / (cw * ch)));
      if (manual) k = window.devicePixelRatio || 1; if (o.pixels) k = o.pixels; api.size(Math.round(cw * k), Math.round(ch * k), { scale: 1, msaa: msaa, refl: refl }); wait = 10; spots = null;
    }
    var avg = 0.016, before = 0, was = 0, judge = 0, capped = false, awful = 0;
    function pace(dt) { /* frame times decide the resolution, so slow devices stay smooth */
      if (manual || o.pixels) return; if (wait > 0) { wait--; return; } avg += (dt - avg) * 0.15;
      /* hopeless: go straight to the smallest picture, and if that is no better leave it to the stills */
      if (dt > 0.11) { if (++awful > 3) { awful = 0; if (budget > floorPx || msaa > 2) { budget = floorPx; msaa = 2; refl = 0.34; drops += 2; resize(); wait = 3; } else if (!o.force) fail(); return; } } else awful = 0;
      /* a smaller picture made no difference: something else sets the pace (a phone in low power mode), so go back */
      if (judge > 0 && --judge === 0 && before < 0.037 && avg > before * 0.9) { capped = true; drops = 0; budget = was; resize(); return; }
      if (dt > (capped ? 0.042 : 0.026)) { slow += dt > 0.05 ? 3 : 1; quick = 0; } else { slow = Math.max(0, slow - 0.34); if (dt < 0.0185) quick++; }
      if (slow > 14) { slow = 0; drops++; before = avg; was = budget; judge = 10; if (budget > floorPx) budget = Math.max(floorPx, budget * 0.62); else if (msaa > 2) { msaa = 2; refl = 0.34; } else return; resize(); }
      else if (quick > 150 && drops === 0 && !capped && budget < topPx) { quick = 0; budget = Math.min(topPx, budget * 1.35); resize(); }
    }
    function fail() { dead = true; running = false; if (o.onFail) o.onFail(); }

    /* ---------- things that run on time rather than scroll ---------- */
    var calm = false, hero = { clean: 0, lit: 0, done: false, sweep: -1, demo: -1, touched: false, idle: 0 }, paint = { name: 'white', from: COLOURS.white, to: COLOURS.white, t: 1 }, arrive = { t: 0, on: false }, torch = { x: 1.6, y: -0.25, tx: 1.6, ty: -0.25, held: 0 }, light = { x: -0.3, y: 0.35 }, flash = 1, drive = null, car = null;

    /* ----- the road map ----- */
    if (bg) {
      car = { x: bg.towns[0].x, y: bg.towns[0].y, yaw: 80 * RAD, town: 0, spin: 0, steer: 0, zoom: 0, ping: 0, lit: bg.towns.map(function (t, i) { return i ? 0 : 1; }) };
      bg.roads.forEach(function (r) { r.q = []; r.s = [0]; for (var i = 0; i < r.p.length; i += 2) r.q.push([r.p[i], r.p[i + 1]]); for (i = 1; i < r.q.length; i++) r.s.push(r.s[i - 1] + Math.hypot(r.q[i][0] - r.q[i - 1][0], r.q[i][1] - r.q[i - 1][1])); r.l = r.s[r.s.length - 1]; });
    }
    function route(a, b) {
      var n = bg.towns.length, far = [], via = [], open2 = [], i; for (i = 0; i < n; i++) { far.push(1e9); via.push(null); open2.push(i); } far[a] = 0;
      while (open2.length) { open2.sort(function (p, q) { return far[p] - far[q]; }); var u = open2.shift(); if (u === b) break; bg.roads.forEach(function (r) { [[r.a, r.b, 1], [r.b, r.a, -1]].forEach(function (d) { if (d[0] === u && far[u] + r.l < far[d[1]]) { far[d[1]] = far[u] + r.l; via[d[1]] = [r, d[2], u]; } }); }); }
      var pts = [], c = b, legs = []; while (c !== a && via[c]) { legs.unshift(via[c]); c = via[c][2]; }
      legs.forEach(function (g) { var q = g[1] > 0 ? g[0].q : g[0].q.slice().reverse(); pts = pts.concat(pts.length ? q.slice(1) : q); }); return pts;
    }
    function go(i) {
      if (!car || i === car.town && !drive) { if (car) car.ping = 0.001; request(); return; }
      var from = drive ? drive.to : car.town, pts = route(from, i); if (drive) { car.x = bg.towns[from].x; car.y = bg.towns[from].y; } if (pts.length < 2) return;
      var s = [0], k; for (k = 1; k < pts.length; k++) s.push(s[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      drive = { p: pts, s: s, l: s[s.length - 1], t: 0, to: i, d: 0 }; drive.T = clamp(1.5 + drive.l * 0.042, 1.9, 5); car.town = i; car.ping = 0; request();
    }
    function along(q, d) { d = clamp(d, 0, q.l); var i = 1; while (i < q.s.length - 1 && q.s[i] < d) i++; var t = (d - q.s[i - 1]) / Math.max(1e-4, q.s[i] - q.s[i - 1]); return [mix(q.p[i - 1][0], q.p[i][0], t), mix(q.p[i - 1][1], q.p[i][1], t)]; }
    function turn(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
    function motor(dt) {
      if (!car) return false; var busy = false, i;
      if (drive) {
        drive.t += dt / drive.T; var t = clamp(drive.t, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; e = mix(e, t * t * (3 - 2 * t), 0.5); var d = e * drive.l, a = along(drive, d), b = along(drive, d + 2.2), c = along(drive, d - 1.1), want = Math.atan2(b[1] - c[1], b[0] - c[0]), off = turn(want - car.yaw), k = 1 - Math.exp(-dt * (Math.abs(off) > 1.2 ? 9 : 7));
        car.yaw = turn(car.yaw + off * k); car.steer += (clamp(off * 1.3, -0.5, 0.5) - car.steer) * (1 - Math.exp(-dt * 8)); car.spin += (d - drive.d) / 0.415; drive.d = d; car.x = a[0]; car.y = a[1]; car.zoom += (smooth(0, 0.25, t) * smooth(1, 0.72, t) - car.zoom) * (1 - Math.exp(-dt * 5)); busy = true;
        if (drive.t >= 1) { drive = null; car.ping = 0.001; if (o.onArrive) o.onArrive(car.town); }
      } else { if (Math.abs(car.steer) > 0.002) { car.steer *= Math.exp(-dt * 6); busy = true; } if (car.zoom > 0.002) { car.zoom *= Math.exp(-dt * 4); busy = true; } if (car.ping > 0) { car.ping += dt * 0.9; if (car.ping >= 1) car.ping = 0; busy = true; } }
      for (i = 0; i < car.lit.length; i++) { var w = i === car.town ? 1 : 0; if (Math.abs(car.lit[i] - w) > 0.004) { car.lit[i] += (w - car.lit[i]) * (1 - Math.exp(-dt * 5)); busy = true; } }
      return busy;
    }

    /* ----- wiping the dirt off ----- */
    var wipeAt = null, spots = null, ENOUGH = 0.66;
    function look() { /* the parts of the ute that can be seen from here */ spots = []; for (var j = 0; j < 26; j++) for (var i = 0; i < 44; i++) { var h = api.hit((i + 0.5) / 22 - 1, 1 - (j + 0.5) / 13, S); if (h && h.p[2] > 0.3) spots.push(h); } }
    function progress() { if (!spots) look(); var n = 0; for (var i = 0; i < spots.length; i++) if (api.cleaned(spots[i]) > 0.45) n++; return spots.length ? n / spots.length / ENOUGH : 0; }
    function wipeTo(cx, cy, r) {
      if (!api || !V || hero.done || hero.sweep >= 0) return; var W = canvas.clientWidth, H = canvas.clientHeight, from = wipeAt || [cx, cy], len = Math.hypot(cx - from[0], cy - from[1]), n = clamp(Math.ceil(len / (tall ? 16 : 26)), 1, 14), hitAny = false;
      for (var i = 1; i <= n; i++) { var x = mix(from[0], cx, i / n), q = mix(from[1], cy, i / n), h = api.hit(x / W * 2 - 1, 1 - q / H * 2, S); if (h) { api.wipe(h, clamp((r || (touch ? 44 : 48)) / ppmNow, 0.12, 0.6)); hitAny = true; } }
      wipeAt = [cx, cy]; if (hitAny) { hero.clean = clamp(progress(), 0, 1); if (o.onClean) o.onClean(hero.clean); if (hero.clean >= 1) { hero.sweep = 0; if (o.onSpotless) o.onSpotless(); } request(); }
      return hitAny;
    }
    function lift() { wipeAt = null; }

    /* ---------- the camera ---------- */
    function camera(v) {
      var sw = (v.x1 - v.x0) * canvas.clientWidth, sh = (v.y1 - v.y0) * canvas.clientHeight, H = canvas.clientHeight, zoom = car && v.map > 0.5 ? 1 + car.zoom * 0.85 * (1 - v.high) : 1, ppm = ppmNow = Math.min(sw / (v.fw * zoom), sh / (v.fh * zoom)), dist = H / ppm / 2 / Math.tan(v.fov * RAD / 2);
      var az = (v.az + ptr.sx * (v.map > 0.5 ? 5 : 2.6)) * RAD, el = (v.el - ptr.sy * (v.map > 0.5 ? 3 : 1.1)) * RAD, tx = v.tx, ty = v.ty; if (v.map > 0.5 && car) { az -= car.yaw; if (v.high > 0) { var mx = bg.lo[0] + bg.size[0] / 2, my = bg.lo[1] + bg.size[1] / 2, dx = (mx - car.x) * v.high, dy = (my - 2 - car.y) * v.high, c = Math.cos(-car.yaw), s = Math.sin(-car.yaw); tx += dx * c - dy * s; ty += dx * s + dy * c; } }
      var z = Math.max(0.12, v.tz + dist * Math.sin(el));
      return { eye: [tx + dist * Math.cos(el) * Math.cos(az) , ty + dist * Math.cos(el) * Math.sin(az), z], tgt: [tx, ty, v.tz], fov: v.fov, sx: 1 - (v.x0 + v.x1), sy: (v.y0 + v.y1) - 1, near: clamp(dist * 0.05, 0.05, 1.5), far: v.map > 0.5 ? Math.max(420, dist * 2.5) : Math.max(60, dist * 3) };
    }
    function times(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
    var BASE = D.studio();
    function dress(v) {
      var a = v.ra * RAD, lampK = v.lampK === undefined ? 1 : v.lampK, LL = Math.max(v.arr === undefined ? v.lamps : v.arr, 0.004); S.uTime = clock % 600; S.cam = camera(v);
      ['uLTop', 'uLNear', 'uLFar', 'uLFront', 'uTopC', 'uNearC', 'uFarC', 'uFrontC', 'uFill'].forEach(function (k) { S[k] = times(BASE[k], LL); }); S.uLBack = times(BASE.uLBack, Math.max(v.ring, 0.05));
      S.ring = { p: [-Math.cos(a) * v.rd + v.rx, -Math.sin(a) * v.rd, v.rz], n: [Math.cos(a), Math.sin(a), 0], r: 2.25 }; S.uRingRed = times(BASE.uRingRed, v.ring); S.uRingWht = times(BASE.uRingWht, v.ring); S.uHaze = [1, v.haze2, 0];
      var dusty = v.dust; if (v.mask > 0 && hero.done) dusty *= 1 - v.mask; var mk = v.mask; S.uMaskK = mk;
      S.uDirt = [dusty, v.dust > 0 ? v.mud * dusty / Math.max(v.dust, 1e-3) : 0, v.wash, v.wet]; S.uSweep = [9, 0.3, 0, 0.05];
      if (hero.sweep >= 0) { var h = hero.sweep; S.uDirt[2] = Math.min(S.uDirt[2], mix(3.4, -3.6, ease(clamp(h / 0.8, 0, 1)))); S.uSweep = [mix(4.2, -4.4, ease(clamp((h - 0.12) / 0.88, 0, 1))), 0.34, 9 * v.mask, 0.12]; }
      S.uSuds = [v.sudsX, v.sudsW, v.suds, S.uTime]; S.uWetF = v.wet > 0 ? mix(1, 1.6, v.wet) : 1;
      var f = COLOURS[paint.name] || COLOURS.white, p0 = paint.from, p1 = paint.to; S.uMetal = [0, 0, -9, 0.01];
      if (v.black > 0.001) { S.uPaint = DARK; S.uPaint2 = BASE.uPaint; S.uMetal = [0, 0, mix(3.1, -3.4, v.black), 0.22]; }
      else if (v.own > 0.001) { if (paint.t < 1) { S.uPaint = p1[0]; S.uPaint2 = p0[0]; S.uMetal = [p1[1], p0[1], mix(3.0, -1.3, ease(paint.t)), 0.10]; S.uSweep = [mix(3.0, -1.3, ease(paint.t)), 0.10, 8 * Math.sin(Math.PI * paint.t), 0.10]; } else { S.uPaint = f[0]; S.uPaint2 = BASE.uPaint; S.uMetal = [f[1], 0, mix(3.1, -3.4, v.own), 0.2]; } }
      else { S.uPaint = S.uPaint2 = BASE.uPaint; }
      S.uPolish = [v.swirl, v.haze, v.tape, v.tapeOn > 0.5 ? 1 : 0]; S.uTorch = [torch.x, torch.y, 1.24 + 0.62, v.torch * 1.05]; S.uBeads = [v.beads, v.slide + clock * 0.05 * v.beads, 1, 0];
      S.uLamps = [v.run * lampK, v.head * lampK, v.spots * lampK, v.bar * lampK]; S.uPool = v.pool * Math.min(lampK, 2.4); S.uGlow = [v.tail, 0, v.cabin]; S.floorLamps = v.floor;
      S.uFx = [v.expo, v.bloom, v.vig, v.fade * flash]; S.uMove = [v.move, 0, 0]; S.floorC = [v.move * 0.5, 0]; S.spin = v.spin + (car ? car.spin : 0); S.steer = v.steer + (car ? car.steer * v.map : 0); S.uExt = v.map > 0.5 ? 150 : 15; S.lod = drops > 1 || v.map > 0.5 && v.high > 0.4 ? 1 : 0;
      if (v.head > 0.05) { /* headlights catching the lens, only as far as they point at us */
        var e = S.cam.eye, m = api.camera(S.cam).vp, fl = [], k; for (k = -1; k < 2; k += 2) { var lx = 2.2 + v.move, ly = k * 0.63, lz = 0.985, dx = e[0] - lx, dy = e[1] - ly, dz = e[2] - lz, far = Math.hypot(dx, dy, dz), face = clamp(dx / far, 0, 1), w = m[3] * lx + m[7] * ly + m[11] * lz + m[15]; fl.push((m[0] * lx + m[4] * ly + m[8] * lz + m[12]) / w * 0.5 + 0.5, (m[1] * lx + m[5] * ly + m[9] * lz + m[13]) / w * 0.5 + 0.5, w > 0.1 ? Math.pow(face, 7) * v.head * Math.min(lampK, 4) * mix(0.0042, 0.0018, v.arr === undefined ? 1 : v.arr) : 0, clamp(1.5 * ppmNow / 135, 0.45, 1.6)); } S.uFlare = fl;
      } else S.uFlare = null;
      if (v.map > 0.5 && car) { S.uMapK = [1, clock * 0.10, 90 + 220 * v.high, mix(0.13, 0.42, v.high)]; S.uMapT = [Math.cos(car.yaw), Math.sin(car.yaw), car.x, car.y]; S.uMapS = [bg.lo[0], bg.lo[1], 1 / bg.size[0], 1 / bg.size[1]]; var tw = []; bg.towns.forEach(function (t, i) { tw.push(t.x, t.y, car.lit[i], i === car.town && !drive ? car.ping : 0); }); S.uTown = tw; } else S.uMapK = null;
    }

    /* town names float over the floor */
    var wide = [];
    function labels(v) {
      if (!o.labels) return; var on = v.map > 0.5 && v.fade > 0.2, i; if (!on) { if (shown.labels) { o.labels.forEach(function (el) { el.style.opacity = 0; el.style.pointerEvents = 'none'; }); shown.labels = false; } return; }
      shown.labels = true; var cam = api.camera(S.cam), m = cam.vp, W = canvas.clientWidth, H = canvas.clientHeight, c = Math.cos(-car.yaw), s = Math.sin(-car.yaw), right = v.x0 * W, edge = stops.filter(function (q) { return q.name === 'map'; })[0] || { top: 0, bottom: 1e9 };
      for (i = 0; i < bg.towns.length; i++) {
        if (!wide[i]) wide[i] = o.labels[i].offsetWidth + 24; var dx = bg.towns[i].x - car.x, dy = bg.towns[i].y - car.y, x = dx * c - dy * s, q = dx * s + dy * c, w = m[3] * x + m[7] * q + m[15], X = (m[0] * x + m[4] * q + m[12]) / w, Y = (m[1] * x + m[5] * q + m[13]) / w, el = o.labels[i], px = (X * 0.5 + 0.5) * W, py = (0.5 - Y * 0.5) * H, ok = w > 0 && px > right + 30 && px + wide[i] < W && py > Math.max(96, edge.top - ys) && py < Math.min(v.y1 * H + 10, edge.bottom - ys);
        el.style.opacity = ok ? 1 : 0; el.style.pointerEvents = ok ? 'auto' : 'none'; if (ok) el.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0)'; el.classList.toggle('is-on', i === car.town);
      }
    }

    /* ---------- one frame ---------- */
    function frame(t) {
      running = false; if (dead || !api || api.lost) return; t = t / 1000; if (calm && small && !manual && last && t - last < 0.027) { request(); return; } /* phones draw gentle motion at half rate */ var raw = last ? t - last : 0.016, dt = clamp(raw, 0.001, 0.05), more = false, drift = false; last = t; clock += dt; y = window.pageYOffset || 0;
      if (ys === null) ys = y; if (Math.abs(y - ys) > vh * 2.6) { ys = y; flash = 0; } var gap = y - ys; if (Math.abs(gap) > 0.25) { ys += gap * (1 - Math.exp(-dt * 11)); more = true; } else ys = y;
      if (flash < 1) { flash = Math.min(1, flash + dt * 2.6); more = true; }
      if (!open(ys) && !open(y)) { ys = y; last = 0; return; }
      ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 5)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 5)); if (Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > 0.004) more = true;
      var here = station(ys); if (here && here.name !== now) { now = here.name; if (o.onStation) o.onStation(now); }
      var v = V = copy(sample(ys)); if (!v) return;
      /* hero: finish the clean, or show the idea if nobody has touched it */
      if (hero.sweep >= 0) { hero.sweep += dt / 1.5; more = true; if (hero.sweep >= 1) { hero.sweep = -1; hero.done = true; api.unwipe(); if (o.onDone) o.onDone(); } }
      else if (now === 'hero' && !hero.touched && !hero.done) { hero.idle += dt; more = true; if (hero.idle > 1.5) { var u = (hero.idle - 1.5) / 2.1; if (u >= 1) { hero.touched = true; lift(); if (o.onGhost) o.onGhost(null); } else demo(u); } }
      if (hero.done) { if (hero.lit < 1) { hero.lit = Math.min(1, hero.lit + dt / 0.7); more = true; } var on = v.mask * v.mask * hero.lit * (hero.lit < 0.5 ? 0.6 + 0.4 * Math.sin(hero.lit * 60) : 1); v.run = mix(v.run, 9, on); v.head = mix(v.head, 7, on); v.spots = mix(v.spots, 5, on); }
      if (paint.t < 1) { paint.t = Math.min(1, paint.t + dt / 1.1); more = true; }
      if (motor(dt)) more = true; if (car && drive) more = true; if (v.map > 0.5 || v.cloth > 0.5 || v.suds > 0.01 && v.sudsX < 2.4 && v.sudsX > -4.6 || v.beads > 0.01) drift = true;
      /* the inspection light drifts by itself until someone takes it */
      if (v.torch > 0.01) { torch.held = Math.max(0, torch.held - dt); if (!torch.held) { torch.tx = 1.55 + 0.30 * Math.sin(clock * 0.8); torch.ty = -0.10 + 0.44 * Math.sin(clock * 0.53 + 0.6); } var kt = 1 - Math.exp(-dt * (torch.held ? 14 : 3)); torch.x += (torch.tx - torch.x) * kt; torch.y += (torch.ty - torch.y) * kt; if (torch.held) more = true; else drift = true; }
      /* the last stop: headlights come out of the dark and the studio lights up around them */
      if (seenBy('finale') > 0.5) arrive.on = true; else if (seenBy('finale') < 0.02) { arrive.on = false; arrive.t = 0; }
      if (arrive.on && arrive.t < 1) { arrive.t = Math.min(1, arrive.t + dt / 3.0); more = true; }
      if (v.fin > 0.5) stage(v, arrive.t);
      if (v.cloth > 0.5) { var gx = touch || !ptr.on ? 0.42 * Math.sin(clock * 0.33) : ptr.sx * 0.5 * vw / vh, gy = touch || !ptr.on ? 0.28 + 0.1 * Math.sin(clock * 0.27) : -ptr.sy * 0.5; light.x += (gx - light.x) * (1 - Math.exp(-dt * 4)); light.y += (gy - light.y) * (1 - Math.exp(-dt * 4)); }
      render(v); if (!(calm && small)) pace(raw); calm = drift && !more; if (more || drift) request(); self.awake = more || drift;
    }
    function copy(v) { if (!v) return null; var c = {}; for (var k in v) c[k] = v[k]; return c; }
    function seenBy(name) { /* how much of the window a station fills, 0 to 1 */ for (var i = 0; i < stops.length; i++) if (stops[i].name === name) return clamp((Math.min(stops[i].bottom, ys + vh) - Math.max(stops[i].top, ys)) / vh, 0, 1); return 0; }
    function stage(v, t) { var e = 1 - Math.pow(1 - clamp(t / 0.78, 0, 1), 3); v.move = mix(-15, 0, e); v.spin = v.move / 0.415; v.arr = smooth(0.52, 0.95, t); v.ring *= smooth(0.46, 0.9, t); v.lampK = smooth(0, 0.14, t) * mix(9, 1, smooth(0.40, 0.95, t)); v.bloom = mix(0.20, 0.06, smooth(0.42, 0.95, t)); v.pool = mix(3.2, v.pool, smooth(0.5, 0.95, t)); v.bar = 0; v.haze2 = mix(0.4, 1, v.arr); }
    function render(v) {
      if (o.shade) { var sh = [v.sl, v.sr, v.sb].map(function (q) { return (q * v.fade).toFixed(2); }).join(); if (sh !== shown.shade) { shown.shade = sh; ['--sl', '--sr', '--sb'].forEach(function (k, i) { o.shade.style.setProperty(k, sh.split(',')[i]); }); } }
      if (v.cloth > 0.5) { var cw = canvas.clientWidth, ch = canvas.clientHeight; if (!tall) { v.px = -0.5 * cw / ch + (cw * 0.30) / ch; v.ps = Math.min(0.84, cw * 0.46 / ch); } else { v.ps = Math.min(0.54, cw * 0.98 / ch); v.py = 0.5 - 0.08 - v.ps / 2; for (var q = 0; q < stops.length; q++) if (stops[q].name === 'cloth') v.py += Math.max(0, ys - stops[q].a) / ch; } api.cloth({ uTime: clock % 900, light: [light.x, light.y], print: [v.px, v.py, v.ps, v.pt], fold: tall ? 1.5 : 1, uFx: [1.1, 0.05, v.vig, v.fade * flash] }); if (shown.labels) labels({ map: 0, fade: 0 }); }
      else { dress(v); api.draw(S); labels(v); }
      if (!shown.first) { shown.first = true; if (o.onReady) o.onReady(); }
    }
    function demo(u) { /* one easy pass of the cloth along the door and the wing */
      var W = canvas.clientWidth, H = canvas.clientHeight, m = api.camera(S.cam).vp, e = ease(clamp(u, 0, 1)), x = mix(-0.75, 1.75, e), z = mix(0.86, 1.10, e) + 0.12 * Math.sin(e * 13), a = 0.92, w = m[3] * x + m[7] * a + m[11] * z + m[15], X = (m[0] * x + m[4] * a + m[8] * z + m[12]) / w, Y = (m[1] * x + m[5] * a + m[9] * z + m[13]) / w, cx = (X * 0.5 + 0.5) * W, cy = (0.5 - Y * 0.5) * H; wipeTo(cx, cy, 46); if (o.onGhost) o.onGhost([cx, cy]);
    }
    function request() { if (!running && !dead && api && !manual) { running = true; window.requestAnimationFrame(frame); } }

    /* ---------- input ---------- */
    function move(e) { var r = canvas.getBoundingClientRect(); ptr.cx = e.clientX - r.left; ptr.cy = e.clientY - r.top; if (e.pointerType === 'mouse') { ptr.on = true; ptr.x = clamp(ptr.cx / r.width * 2 - 1, -1, 1); ptr.y = clamp(ptr.cy / r.height * 2 - 1, -1, 1); } request(); }
    function shine() { /* where the pointer meets the bonnet */ if (!api || !V || V.torch < 0.2) return; var W = canvas.clientWidth, H = canvas.clientHeight, r = api.ray(ptr.cx / W * 2 - 1, 1 - ptr.cy / H * 2, S), t = (1.22 - r.o[2]) / r.d[2]; if (t > 0) { torch.tx = clamp(r.o[0] + r.d[0] * t, 0.95, 2.35); torch.ty = clamp(r.o[1] + r.d[1] * t, -0.85, 0.85); torch.held = 2.5; request(); } }
    if (!manual) {
      window.addEventListener('scroll', function () { request(); }, { passive: true }); window.addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', function () { ptr.on = false; ptr.x = ptr.y = 0; request(); });
      var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { layout(); last = 0; request(); }, 120); }); document.addEventListener('visibilitychange', function () { last = 0; if (!document.hidden) request(); });
      if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { layout(); request(); }, 120); }); ro.observe(document.body); }
    }

    /* ---------- wake up ---------- */
    layout();
    function load(src) { return new Promise(function (yes, no) { var i = new Image(); i.onload = function () { yes(i); }; i.onerror = no; i.src = src; }); }
    var boot = Promise.all([D.unpack(o.base + 'ute.bin' + (o.v || '')), load(o.base + 'badge.webp' + (o.v || '')), document.fonts && document.fonts.load ? document.fonts.load('700 124px Archivo').catch(function () { }) : 0]).then(function (r) {
      api = D.create(canvas, { model: r[0].model, noise: r[0].noise, badge: r[1], keep: manual, anyGpu: manual || o.force, onLost: function () { fail(); } }); if (!api) throw new Error('no webgl2'); resize();
      return new Promise(function (yes) { (function poll(n) { if (api.compiled() || n > 400) yes(); else setTimeout(function () { poll(n + 1); }, 16); })(0); });
    }).then(function () { request(); extras(); return self; });
    function extras() { /* the map and the print arrive after the first frame */
      load(o.base + 'map.png' + (o.v || '')).then(function (i) { api.image('map', i, true); request(); }).catch(function () { });
      shown.print = load(o.base + 'print.webp' + (o.v || '')).then(function (i) { api.image('print', i); request(); }).catch(function () { });
    }
    var self = {
      go: go, wipe: wipeTo, lift: lift, shine: shine, request: request, layout: layout, colours: COLOURS, at: function () { return now; },
      grab: function () { if (!hero.touched) { hero.touched = true; lift(); if (o.onGhost) o.onGhost(null); } }, spotless: function () { return hero.done; }, over: function (x, q) { if (!api || !V) return false; var W = canvas.clientWidth, H = canvas.clientHeight; return !!api.hit(x / W * 2 - 1, 1 - q / H * 2, S); },
      paint: function (n) { if (!COLOURS[n] || n === paint.name) return; paint.from = paint.t < 1 ? paint.to : COLOURS[paint.name]; paint.name = n; paint.to = COLOURS[n]; paint.t = 0; request(); },
      ready: boot, stop: fail,
      /* for stills and tests: draw one station by hand */
      still: function (name, at, extra) { layout(); var s = null; stops.forEach(function (q) { if (q.name === name) s = q; }); var v = copy(sample(s.a + at * (s.z - s.a))); now = name; ys = s.a; clock = extra && extra.clock !== undefined ? extra.clock : 3.2; if (extra) for (var k in extra) if (k in REST) v[k] = extra[k]; if (extra && extra.colour) { paint.name = extra.colour; paint.t = 1; } if (extra && extra.torch2) { torch.x = extra.torch2[0]; torch.y = extra.torch2[1]; } if (extra && extra.town !== undefined && car) { car.town = extra.town; car.x = bg.towns[extra.town].x; car.y = bg.towns[extra.town].y; if (extra.yaw !== undefined) car.yaw = extra.yaw; car.lit = bg.towns.map(function (t, i) { return i === extra.town ? 1 : 0; }); } if (name === 'finale') stage(v, extra && extra.arrive !== undefined ? extra.arrive : 1); if (extra && extra.light) { light.x = extra.light[0]; light.y = extra.light[1]; } V = v; render(v); api.gl.finish(); return api.gl.getError(); },
      step: function (ms) { running = true; frame(ms); return { more: !!self.awake, hero: hero, wiped: api.wiped(), ys: ys, now: now, car: car && { x: car.x, y: car.y, town: car.town, driving: !!drive }, arrive: arrive.t, size: api.pixels() }; }, print: function () { return shown.print; }, state: function () { return { V: V, S: S, keys: keys, stops: stops }; }
    };
    return self;
  }
  window.DBJStage = { start: start };
})();
