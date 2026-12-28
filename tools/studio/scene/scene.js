/* Detailed By Jarrad: the studio.
   A small WebGL2 renderer written for one job: the ute from the badge, its dirt, and its shine.
   No libraries. It is not part of the website: tools/studio/make/pictures.py uses it to take the pictures. */
(function () {
  'use strict';

  var XF = 1.53, XR = -1.62, ZA = 0.415, YW = 0.8;

  /* ---------- maths ---------- */
  function perspective(fy, aspect, n, f, sx, sy) {
    var t = 1 / Math.tan(fy / 2), m = new Float32Array(16);
    m[0] = t / aspect; m[5] = t; m[8] = sx || 0; m[9] = sy || 0; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f);
    return m;
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function view(eye, tgt, roll) {
    var z = norm(sub(eye, tgt)), x = norm(cross([0, 0, 1], z)), y = cross(z, x);
    if (roll) { var c = Math.cos(roll), s = Math.sin(roll), X = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s], Y = [y[0] * c - x[0] * s, y[1] * c - x[1] * s, y[2] * c - x[2] * s]; x = X; y = Y; }
    return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]), x: x, y: y, z: z };
  }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ---------- model file ---------- */
  function decode(buf) {
    var u8 = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl))), at = 4 + hl, out = { meta: meta, groups: {} };
    function d16(n) { var o = new Uint16Array(n), v = 0; for (var i = 0; i < n; i++) { var z = u8[at + i] | (u8[at + n + i] << 8); v += (z >>> 1) ^ -(z & 1); o[i] = v; } at += 2 * n; return o; }
    function d8(n) { var o = new Uint8Array(n), v = 0; for (var i = 0; i < n; i++) { var z = u8[at + i]; v += (z >>> 1) ^ -(z & 1); o[i] = v; } at += n; return o; }
    function idx(n, len, back) { var o = new Uint16Array(n * 3), hi = 0, p = at, prev = 0; for (var i = 0; i < n * 3; i++) { var k = 0, s = 0, b; do { b = u8[p++]; k |= (b & 127) << s; s += 7; } while (b & 128); if (back) { o[i] = hi - k; if (!k) hi++; } else { prev += (k >>> 1) ^ -(k & 1); o[i] = prev; } } at += len; return o; }
    ['half', 'one', 'wheel', 'caliper'].forEach(function (g) {
      var m = meta.groups[g], n = m.nv, x = d16(n), y = d16(n), z = d16(n), a = d16(n), b = d16(n), L = [d8(n), d8(n), d8(n), d8(n), d8(n)], ao = d8(n), v = new ArrayBuffer(n * 20), U = new Uint16Array(v), B = new Uint8Array(v), r = 0, left = m.runs[0][1];
      for (var i = 0; i < n; i++) {
        while (left === 0) { r++; left = m.runs[r][1]; } left--;
        var q = i * 10, p = i * 20; U[q] = x[i]; U[q + 1] = y[i]; U[q + 2] = z[i]; U[q + 3] = m.runs[r][0]; U[q + 4] = a[i]; U[q + 5] = b[i];
        B[p + 12] = L[0][i] * 2; B[p + 13] = L[1][i] * 2; B[p + 14] = L[2][i] * 2; B[p + 15] = L[3][i] * 2; B[p + 16] = L[4][i] * 2; B[p + 17] = ao[i] * 2;
      }
      var i0 = idx(m.nt[0], m.ib[0], true), i1 = idx(m.nt[1], m.ib[1]), ig = m.nt[2] ? idx(m.nt[2], m.ib[2]) : new Uint16Array(0), all = new Uint16Array(i0.length + i1.length + ig.length);
      all.set(i0); all.set(i1, i0.length); all.set(ig, i0.length + i1.length);
      out.groups[g] = { v: v, i: all, lo: m.lo, n0: i0.length, n1: i1.length, ng: ig.length };
    });
    var f = meta.floor, fw = f[0] * f[1]; out.floor = new Uint8Array(fw * 2); for (var i = 0; i < fw; i++) { out.floor[2 * i] = u8[at + i]; out.floor[2 * i + 1] = u8[at + fw + i]; } at += fw * 2;
    var W = meta.lines[0], H = meta.lines[1]; out.lines = new Uint8Array(W * H * 4);
    for (var c = 0; c < 3; c++) for (var j = 0; j < H; j++) { var s = 0; for (var k = 0; k < W; k++) { s = (s + u8[at++]) & 255; out.lines[(j * W + k) * 4 + c] = s; } }
    var HF = new Uint16Array(1024), fv = new Float32Array(1), iv = new Int32Array(fv.buffer); for (var hi2 = 1; hi2 < 1024; hi2++) { fv[0] = hi2 / 1023; HF[hi2] = (((iv[0] >> 23) & 255) - 112) << 10 | ((iv[0] >> 13) & 1023); }
    out.nmaps = meta.nmaps.map(function (d) {
      var w = d[0], h = d[1], n = w * h, F = new Uint16Array(n * 2);
      for (var c = 0; c < 2; c++) { var q = new Int32Array(n); for (var j = 0; j < h; j++) for (var k = 0; k < w; k++) { var i = j * w + k, z = u8[at + i] | (u8[at + n + i] << 8), r = (z >>> 1) ^ -(z & 1); q[i] = r + (j ? (k ? q[i - 1] + q[i - w] - q[i - w - 1] : q[i - w]) : (k ? q[i - 1] : 0)); F[i * 2 + c] = HF[q[i] & 1023]; } at += 2 * n; }
      return { w: w, h: h, d: F };
    });
    return out;
  }
  function noiseTexture(n) {
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    function mix(a, b, t) { return a + (b - a) * t; }
    /* Tiling noise: soft cloud, cells, fine grain, long streaks. */
    var o = new Uint8Array(n * n * 4), seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function layer(cx, cy) { var g = new Float32Array(cx * cy); for (var i = 0; i < g.length; i++) g[i] = rnd(); return function (x, y) { var fx = x * cx, fy = y * cy, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); var a = ix % cx, b = (ix + 1) % cx, c = (iy % cy) * cx, d = ((iy + 1) % cy) * cx; return mix(mix(g[a + c], g[b + c], u), mix(g[a + d], g[b + d], u), v); }; }
    var F = [layer(4, 4), layer(8, 8), layer(16, 16), layer(32, 32), layer(64, 64)], G = [layer(64, 64), layer(128, 128)], S = [layer(48, 3), layer(96, 4), layer(24, 2)], K = 22, px = [], py = [], i, x, y;
    for (i = 0; i < K * K; i++) { px.push(rnd()); py.push(rnd()); }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var u = x / n, v = y / n, f = 0, a = 0.5; for (i = 0; i < 5; i++) { f += a * F[i](u, v); a *= 0.5; } f = clamp((f / 0.96875 - 0.5) * 1.75 + 0.5, 0, 1);
      var cx = Math.floor(u * K), cy = Math.floor(v * K), d = 9; for (var j = -1; j < 2; j++) for (var k = -1; k < 2; k++) { var gx = (cx + k + K) % K, gy = (cy + j + K) % K, q = gy * K + gx, ex = cx + k + px[q] - u * K, ey = cy + j + py[q] - v * K; d = Math.min(d, ex * ex + ey * ey); }
      var p = (y * n + x) * 4; o[p] = f * 255; o[p + 1] = clamp(1 - Math.sqrt(d), 0, 1) * 255; o[p + 2] = (G[0](u, v) * 0.55 + G[1](u, v) * 0.45) * 255; o[p + 3] = clamp((S[0](u, v) * 0.5 + S[1](u, v) * 0.3 + S[2](u, v) * 0.2 - 0.5) * 1.6 + 0.5, 0, 1) * 255;
    }
    return o;
  }

  var G = /*SHADERS*/{};

  var XYZ = [0, 0, 0];

  /* ---------- a rough stand-in for the ute, only used to find where a pointer lands ---------- */
  function boxd(x, y, z, cx, cy, cz, hx, hy, hz) { var a = Math.abs(x - cx) - hx, b = Math.abs(y - cy) - hy, c = Math.abs(z - cz) - hz; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0); }
  function solid(x, y, z) {
    var a = Math.abs(y), low = Math.max(boxd(x, y, z, 0.82, 0, 0.9, 1.585, 0.905, 0.4), z - (1.305 - 0.036 * Math.max(x - 1, 0) - 0.12 * Math.max(x - 1.9, 0) - 0.06 * a * a));
    var top = Math.max(boxd(x, y, z, 0.15, 0, 1.45, 0.92, 0.87, 0.41), (x - 1.045) * 0.582 + (z - 1.292) * 0.813 + 0.1 * a * a / 0.5625, a - (0.872 - 0.33 * Math.max(z - 1.24, 0)));
    var can = Math.max(boxd(x, y, z, -1.94, 0, 1.46, 1.03, 0.915, 0.53), (-x - 2.7) * 0.68 + (z - 1.99) * 0.73);
    var bar = Math.min(boxd(x, y, z, 2.4, 0, 0.69, 0.22, 0.93, 0.15), boxd(x, y, z, 2.48, 0, 1.03, 0.05, 0.68, 0.19));
    var wf = Math.max(Math.hypot(x - XF, z - ZA) - 0.415, Math.abs(a - 0.8) - 0.145), wr = Math.max(Math.hypot(x - XR, z - ZA) - 0.415, Math.abs(a - 0.8) - 0.145);
    return Math.min(low, top, can, bar, wf, wr);
  }

  function create(canvas, opt) {
    var gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: !opt.anyGpu, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    var hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    var aniso = gl.getExtension('EXT_texture_filter_anisotropic'), par = gl.getExtension('KHR_parallel_shader_compile'), progs = {}, model = opt.model, api = { gl: gl, lost: false };
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); api.lost = true; if (opt.onLost) opt.onLost(); });

    /* ----- programs ----- */
    function shader(type, src, defs) { var s = gl.createShader(type); gl.shaderSource(s, src.replace('#version 300 es', '#version 300 es\n' + defs).replace('//LIGHT', G.light)); gl.compileShader(s); return s; }
    function program(name, vs, fs, defs) { var p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, vs, defs || ''), b = shader(gl.FRAGMENT_SHADER, fs, defs || ''); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); progs[name] = { p: p, a: a, b: b, u: {}, ok: false }; }
    program('ute', G.uteV, G.uteF, '#define SUDS\n'); program('glass', G.uteV, G.glassF, '#define SUDS\n'); program('floor', G.floorV, G.floorF); program('bg', G.quadV, G.bgF); program('down', G.quadV, G.downF); program('up', G.quadV, G.upF); program('final', G.quadV, G.finalF); program('cloth', G.quadV, G.clothF);
    api.compiled = function () { if (!par) return true; for (var k in progs) if (!gl.getProgramParameter(progs[k].p, par.COMPLETION_STATUS_KHR)) return false; return true; };
    function use(name) {
      var P = progs[name];
      if (!P.ok) {
        if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { throw new Error(name + ': ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + (gl.getProgramInfoLog(P.p) || '')); }
        var n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var f = gl.getActiveUniform(P.p, i); P.u[f.name] = { l: gl.getUniformLocation(P.p, f.name), t: f.type }; }
        P.ok = true;
      }
      gl.useProgram(P.p); return P;
    }
    function set(P, name, v) {
      var u = P.u[name]; if (!u) return;
      switch (u.t) { case gl.FLOAT: gl.uniform1f(u.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; default: gl.uniform1i(u.l, v); }
    }

    /* ----- geometry ----- */
    var geo = {};
    Object.keys(model.groups).forEach(function (k) {
      var g = model.groups[k], vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, false, 20, 8);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 12); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_BYTE, true, 20, 16);
      geo[k] = { vao: vao, lo: g.lo, n0: g.n0, n1: g.n1, ng: g.ng };
    });
    var quad = gl.createVertexArray(), qb = gl.createBuffer(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);

    /* ----- textures ----- */
    function tex(w, h, ifmt, fmt, data, o) { o = o || {}; var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, data); wrap(o); return t; }
    function wrap(o) { var w = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (o.mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }
    function image(src) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); wrap({ mip: true }); return t; }
    var T = { noise: tex(256, 256, gl.RGBA, gl.RGBA, opt.noise || noiseTexture(256), { repeat: true, mip: true }), lines: tex(model.meta.lines[0], model.meta.lines[1], gl.RGBA, gl.RGBA, model.lines), floor: tex(model.meta.floor[0], model.meta.floor[1], gl.RG8, gl.RG, model.floor), black: tex(1, 1, gl.RGBA, gl.RGBA, new Uint8Array([0, 0, 0, 0])) };
    var nm = model.nmaps.map(function (m) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, m.w, m.h, 0, gl.RG, gl.HALF_FLOAT, m.d); wrap({ mip: hdr }); return t; });
    T.badge = opt.badge ? image(opt.badge) : T.black;
    var pc = document.createElement('canvas'); pc.width = 512; pc.height = 184; var px = pc.getContext('2d'); px.fillStyle = '#050505'; px.fillRect(0, 0, 512, 184); px.strokeStyle = '#d8d8d8'; px.lineWidth = 5; px.beginPath(); if (px.roundRect) px.roundRect(9, 9, 494, 166, 18); else px.rect(9, 9, 494, 166); px.stroke(); px.fillStyle = '#f2f2f2'; px.textAlign = 'center'; px.textBaseline = 'middle'; px.font = '700 ' + (opt.plateSize || 124) + 'px Archivo, "Arial Narrow", Arial, sans-serif'; try { px.fontStretch = 'condensed'; } catch (e) { /* older browsers */ } px.fillText(opt.plate || 'JARRAD', 256, 99, 440); T.plate = image(pc);
    var MW = 512, MH = 256, mask = new Uint8Array(MW * MH * 4); T.mask = tex(MW, MH, gl.RGBA, gl.RGBA, mask); var maskDirty = false, wiped = 0;

    /* ----- targets ----- */
    var R = null, fmtI = hdr ? gl.RGBA16F : gl.RGBA8, fmtT = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    function target(w, h, depth, mips) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmtI, w, h, 0, gl.RGBA, fmtT, null); wrap({}); if (mips) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); var f = gl.createFramebuffer(), d = null; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { t: t, f: f, d: d, w: w, h: h }; }
    function free(x) { if (!x) return; if (x.t) gl.deleteTexture(x.t); if (x.d) gl.deleteRenderbuffer(x.d); if (x.c) gl.deleteRenderbuffer(x.c); gl.deleteFramebuffer(x.f); }
    function multisample(w, h, n) { var f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmtI, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; return { f: f, c: c, d: d, ok: ok }; }
    api.size = function (cw, ch, q) {
      /* cw, ch: canvas pixels. q: { scale, msaa, refl, bloom } */
      var w = Math.max(2, Math.round(cw * q.scale)), h = Math.max(2, Math.round(ch * q.scale));
      if (R && R.w === w && R.h === h && R.cw === cw && R.ch === ch && R.key === q.msaa + '/' + q.refl) return;
      if (R) { free(R.main); free(R.ms); free(R.refl); R.bloom.forEach(free); }
      canvas.width = cw; canvas.height = ch; var smax = gl.getInternalformatParameter(gl.RENDERBUFFER, fmtI, gl.SAMPLES), n = Math.min(q.msaa, smax && smax.length ? smax[0] : 0);
      R = { w: w, h: h, cw: cw, ch: ch, key: q.msaa + '/' + q.refl }; R.main = target(w, h, n < 2); R.ms = n > 1 ? multisample(w, h, n) : null; if (R.ms && !R.ms.ok) { free(R.ms); free(R.main); R.ms = null; R.main = target(w, h, true); }
      R.refl = q.refl ? target(Math.max(2, Math.round(w * q.refl)), Math.max(2, Math.round(h * q.refl)), true, true) : null; R.bloom = []; var bw = w, bh = h; for (var i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); R.bloom.push(target(bw, bh)); }
    };

    /* ----- drawing ----- */
    function bind(P, name, unit, t) { if (!P.u[name]) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[name].l, unit); }
    function common(P, S) { ['uTopC', 'uNearC', 'uFarC', 'uFrontC', 'uFill', 'uRingRed', 'uRingWht', 'uLTop', 'uLNear', 'uLFar', 'uLFront', 'uLBack', 'uSweep', 'uTime', 'uDirt', 'uSuds', 'uPolish', 'uTorch', 'uBeads', 'uLamps', 'uGlow', 'uPaint', 'uPaint2', 'uMetal', 'uMove', 'uHaze', 'uMudW', 'uWetF', 'uMaskK', 'uPool', 'uExt'].forEach(function (k) { if (S[k] !== undefined) set(P, k, S[k]); }); set(P, 'uRingP', S.ring.p); set(P, 'uRingN', S.ring.n); set(P, 'uRingR', S.ring.r); }
    var ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    function wheelMatrix(x, y, steer, spin) { var c = Math.cos(steer), s = Math.sin(steer), a = Math.cos(spin), b = Math.sin(spin); return new Float32Array([c * a, s * a, -b, 0, -s, c, 0, 0, c * b, s * b, a, 0, x, y, ZA, 1]); }
    function parts(P, S, vp, flip, lod, clear) {
      set(P, 'uVP', vp); set(P, 'uStep', model.meta.step); set(P, 'uFlip', flip);
      function go(g, side, m, wheel) { var q = geo[g], n = clear ? q.ng : lod ? q.n1 : q.n0, off = clear ? q.n0 + q.n1 : lod ? q.n0 : 0; if (!n) return; gl.bindVertexArray(q.vao); set(P, 'uLo', q.lo); set(P, 'uSide', side); set(P, 'uModel', m); set(P, 'uWheel', wheel); gl.frontFace(side * flip > 0 ? gl.CCW : gl.CW); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, off * 2); }
      go('half', 1, ID, 0); go('half', -1, ID, 0); if (clear) return; go('one', 1, ID, 0);
      [[XF, 1], [XF, -1], [XR, 1], [XR, -1]].forEach(function (w) { var st = w[0] === XF ? S.steer : 0; go('wheel', w[1], wheelMatrix(w[0], w[1] * YW, st, S.spin), 1); go('caliper', w[1], wheelMatrix(w[0], w[1] * YW, st, 0), 1); });
    }
    function textures(P) { bind(P, 'uNoise', 0, T.noise); bind(P, 'uLines', 1, T.lines); bind(P, 'uMask', 2, T.mask); bind(P, 'uBadge', 3, T.badge); bind(P, 'uPlate', 4, T.plate); bind(P, 'uNs', 6, nm[0]); bind(P, 'uNt', 7, nm[1]); bind(P, 'uNf', 8, nm[2]); }
    function full(P) { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    var cam = null;
    api.camera = function (C) { var a = R.w / R.h, v = view(C.eye, C.tgt, C.roll || 0), p = perspective(C.fov * Math.PI / 180, a, C.near || 0.08, C.far || 60, C.sx || 0, C.sy || 0); cam = { v: v, p: p, vp: mul(p, v.m), eye: C.eye }; return cam; };
    api.draw = function (S) {
      if (api.lost || !R) return; var P, i; api.camera(S.cam);
      if (maskDirty) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.mask); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MW, MH, gl.RGBA, gl.UNSIGNED_BYTE, mask); maskDirty = false; }
      var e = [cam.eye[0] - S.uMove[0], cam.eye[1] - S.uMove[1], cam.eye[2]]; gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.depthFunc(gl.LEQUAL);
      if (R.refl && S.refl !== false) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, R.refl.f); gl.viewport(0, 0, R.refl.w, R.refl.h); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        P = use('ute'); common(P, S); textures(P); set(P, 'uEye', [e[0], e[1], -e[2]]); parts(P, S, cam.vp, -1, 1, false); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, R.refl.t); gl.generateMipmap(gl.TEXTURE_2D);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms ? R.ms.f : R.main.f); gl.viewport(0, 0, R.w, R.h); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); if (S.cut) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else { P = use('bg'); common(P, S); var x = cam.v.x, y = cam.v.y, z = cam.v.z, m = cam.p; set(P, 'uEyeW', cam.eye); set(P, 'uRx', [x[0] / m[0], x[1] / m[0], x[2] / m[0]]); set(P, 'uRy', [y[0] / m[5], y[1] / m[5], y[2] / m[5]]); set(P, 'uRz', [0, 1, 2].map(function (q) { return x[q] * m[8] / m[0] + y[q] * m[9] / m[5] - z[q]; })); full(P); }
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); P = use('ute'); common(P, S); textures(P); set(P, 'uEye', e); parts(P, S, cam.vp, 1, S.lod ? 1 : 0, false);
      gl.disable(gl.CULL_FACE); if (!S.cut) { P = use('floor'); common(P, S); set(P, 'uVP', cam.vp); set(P, 'uEyeW', cam.eye); set(P, 'uC', S.floorC || [0, 0]); set(P, 'uRes', [R.w, R.h]); set(P, 'uHasRefl', R.refl && S.refl !== false ? 1 : 0); ['uTopC', 'uNearC', 'uFarC', 'uFrontC'].forEach(function (k) { var f = S.floorLamps === undefined ? 0.06 : S.floorLamps; set(P, k, [S[k][0] * f, S[k][1] * f, S[k][2] * f]); }); bind(P, 'uNoise', 0, T.noise); bind(P, 'uFloorMap', 1, T.floor); bind(P, 'uRefl', 5, R.refl ? R.refl.t : T.black); bind(P, 'uMap', 6, T.map || T.black); set(P, 'uMapK', S.uMapK || [0, 0, 1, 1]); if (S.uMapK && S.uMapK[0] > 0) { set(P, 'uMapT', S.uMapT); set(P, 'uMapS', S.uMapS); set(P, 'uTown[0]', S.uTown); } full(P); }
      gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P = use('glass'); common(P, S); textures(P); set(P, 'uEye', e); gl.cullFace(gl.FRONT); parts(P, S, cam.vp, 1, 0, true); gl.cullFace(gl.BACK); parts(P, S, cam.vp, 1, 0, true); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.frontFace(gl.CCW);
      finish(S);
    };
    function finish(S) {
      var P, i;
      if (R.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.main.f); gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
      P = use('down'); var src = R.main; for (i = 0; i < R.bloom.length; i++) { var b = R.bloom[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); bind(P, 'uT', 0, src.t); set(P, 'uPx', [1 / src.w, 1 / src.h]); set(P, 'uFirst', i ? 0 : 1); full(P); src = b; }
      P = use('up'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (i = R.bloom.length - 1; i > 0; i--) { var d = R.bloom[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bind(P, 'uT', 0, R.bloom[i].t); set(P, 'uPx', [1 / R.bloom[i].w, 1 / R.bloom[i].h]); set(P, 'uK', 0.82); full(P); } gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, R.cw, R.ch); P = use('final'); bind(P, 'uT', 0, R.main.t); bind(P, 'uBloom', 1, R.bloom[0].t); set(P, 'uFx', S.uFx); set(P, 'uFlare[0]', S.uFlare || [0, 0, 0, 1, 0, 0, 0, 1]); set(P, 'uSize', [R.cw, R.ch]); set(P, 'uTime', S.uTime); set(P, 'uWhite', S.uWhite || 0); set(P, 'uCut', S.cut || 0); full(P);
    }
    /* the draped print behind the clothing */
    api.cloth = function (S) {
      if (api.lost || !R) return; gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.frontFace(gl.CCW); gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms ? R.ms.f : R.main.f); gl.viewport(0, 0, R.w, R.h);
      var P = use('cloth'); set(P, 'uView', [R.w / R.h, S.uTime, S.light[0], S.light[1]]); set(P, 'uPrint', S.print); set(P, 'uFold', S.fold); bind(P, 'uNoise', 0, T.noise); bind(P, 'uBadge', 3, T.print || T.badge); full(P); finish(S);
    };
    api.image = function (name, src, plain) { if (T[name] && T[name] !== T.black) gl.deleteTexture(T[name]); if (!plain) { T[name] = image(src); return; } var t = T[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); wrap({}); };

    /* ----- wiping ----- */
    api.ray = function (nx, ny, S) { var m = cam.p, v = cam.v, a = (nx + m[8]) / m[0], b = (ny + m[9]) / m[5]; return { o: [cam.eye[0] - S.uMove[0], cam.eye[1] - S.uMove[1], cam.eye[2]], d: norm([v.x[0] * a + v.y[0] * b - v.z[0], v.x[1] * a + v.y[1] * b - v.z[1], v.x[2] * a + v.y[2] * b - v.z[2]]) }; };
    api.hit = function (nx, ny, S) {
      if (!cam) return null; var r = api.ray(nx, ny, S), t = 0.2, p = [0, 0, 0];
      for (var i = 0; i < 90; i++) { p = [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t]; var d = solid(p[0], p[1], p[2]); if (d < 0.004) { var e = 0.01, n = norm([solid(p[0] + e, p[1], p[2]) - solid(p[0] - e, p[1], p[2]), solid(p[0], p[1] + e, p[2]) - solid(p[0], p[1] - e, p[2]), solid(p[0], p[1], p[2] + e) - solid(p[0], p[1], p[2] - e)]); return { p: p, n: n }; } t += d * 0.92; if (t > 24) break; }
      return null;
    };
    function dab(ch, u, v, ru, rv, k) { var x0 = Math.max(0, Math.floor((u - ru) * MW)), x1 = Math.min(MW - 1, Math.ceil((u + ru) * MW)), y0 = Math.max(0, Math.floor((v - rv) * MH)), y1 = Math.min(MH - 1, Math.ceil((v + rv) * MH)); for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { var a = ((x + 0.5) / MW - u) / ru, b = ((y + 0.5) / MH - v) / rv, d = a * a + b * b; if (d < 1) { var i = (y * MW + x) * 4 + ch, w = 1 - d; w = Math.min(1, w * 2.2) * k * 255; if (mask[i] < 255) { var nv = Math.min(255, mask[i] + w); if (ch < 2) wiped += (nv - mask[i]) / 255; mask[i] = nv; } } } }
    api.wipe = function (h, r) {
      var p = h.p, n = h.n.map(function (q) { return q * q; }), u = (p[0] + 3.1) / 6, v = p[2] / 2.3, k = function (w) { return w > 0.12 ? Math.min(1, w * 1.7) : 0; };
      dab(h.n[1] > 0 ? 0 : 1, u, v, r / 6, r / 2.3, k(n[1])); if (n[2] > 0.12) dab(2, u, (p[1] + 1.15) / 2.3, r / 6, r / 2.3, k(n[2])); if (n[0] > 0.12) dab(3, (p[1] + 1.15) / 4.6 + (h.n[0] > 0 ? 0.5 : 0), v, r / 4.6, r / 2.3, k(n[0])); maskDirty = true;
    };
    api.cleaned = function (h) { /* 0 to 1: how clean one spot on the ute is */
      var p = h.p, w = h.n.map(function (q) { return q * q * q * q; }), t = w[0] + w[1] + w[2], v = p[2] / 2.3; function at(ch, u, q) { return mask[(clamp(Math.floor(q * MH), 0, MH - 1) * MW + clamp(Math.floor(u * MW), 0, MW - 1)) * 4 + ch] / 255; }
      return (at(h.n[1] > 0 ? 0 : 1, (p[0] + 3.1) / 6, v) * w[1] + at(2, (p[0] + 3.1) / 6, (p[1] + 1.15) / 2.3) * w[2] + at(3, (p[1] + 1.15) / 4.6 + (h.n[0] > 0 ? 0.5 : 0), v) * w[0]) / t;
    };
    api.wiped = function () { return wiped / (MW * MH); };
    api.unwipe = function () { mask.fill(0); wiped = 0; maskDirty = true; };
    api.pixels = function () { return [R.w, R.h]; };
    return api;
  }

  /* The studio as it stands when nothing is happening. */
  function studio() {
    return {
      cam: { eye: [6.3, 3.9, 1.35], tgt: [0, 0, 0.98], fov: 30, sx: 0, sy: 0 }, uTime: 0, uMove: [0, 0, 0], spin: 0, steer: 0, lod: 0, floorC: [0, 0],
      uPaint: [0.80, 0.80, 0.79], uPaint2: [0.80, 0.80, 0.79], uMetal: [0, 0, -9, 0.01],
      uLTop: [3.1, 3.1, 3.12], uLNear: [0.85, 0.85, 0.87], uLFar: [0.55, 0.55, 0.56], uLFront: [1.1, 1.1, 1.12], uLBack: [1.2, 0.03, 0.03],
      uTopC: [8, 8, 8.1], uNearC: [6, 6, 6.1], uFarC: [3.2, 3.2, 3.3], uFrontC: [5, 5, 5.1], uFill: [0.030, 0.030, 0.034],
      ring: { p: [-3.0, -1.9, 2.25], n: [0.845, 0.535, 0], r: 2.25 }, uRingRed: [5.2, 0.02, 0.03], uRingWht: [5, 5, 5], uHaze: [1, 1, 0], uSweep: [9, 0.3, 0, 0.05],
      uDirt: [0, 0, 9, 0], uSuds: [9, 1.6, 0, 0], uPolish: [0, 0, 9, 0], uTorch: [0, 0, 0, 0], uBeads: [0, 0, 1, 0], uLamps: [7, 0, 0, 0], uGlow: [0.5, 0, 0], uMudW: [0, 0, 0, 0], uWetF: 1, uMaskK: 1, uPool: 0, uExt: 15, uFx: [1.0, 0.055, 0.55, 1], uWhite: 0
    };
  }

  function unpack(url) {
    function here() { return fetch(url).then(function (r) { if (!r.ok) throw new Error('model ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }).then(function (b) { return { model: decode(b), noise: noiseTexture(256) }; }); }
    return new Promise(function (yes, no) {
      var w, u;
      try {
        u = URL.createObjectURL(new Blob(['var decode=' + decode + ';var noiseTexture=' + noiseTexture + ';onmessage=function(e){fetch(e.data).then(function(r){if(!r.ok)throw new Error("model "+r.status);return new Response(r.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()}).then(function(b){var o={model:decode(b),noise:noiseTexture(256)},t=[o.noise.buffer,o.model.lines.buffer,o.model.floor.buffer];o.model.nmaps.forEach(function(m){t.push(m.d.buffer)});for(var k in o.model.groups){t.push(o.model.groups[k].v,o.model.groups[k].i.buffer)}postMessage(o,t)}).catch(function(x){postMessage({error:String(x)})})}'], { type: 'text/javascript' })); w = new Worker(u);
      } catch (e) { here().then(yes, no); return; }
      function end() { w.terminate(); URL.revokeObjectURL(u); }
      w.onmessage = function (e) { end(); if (e.data.error) here().then(yes, no); else yes(e.data); }; w.onerror = function (e) { if (e.preventDefault) e.preventDefault(); end(); here().then(yes, no); }; w.postMessage(new URL(url, location.href).href);
    });
  }

  window.DBJScene = { create: create, unpack: unpack, decode: decode, studio: studio, mix: mix, clamp: clamp, smooth: smooth };
})();
