#version 300 es
precision highp float;
precision highp int;
in vec3 vP, vO, vN;
in vec4 vL;
in vec2 vM;
flat in int vMat;
out vec4 o;
uniform vec3 uEye;                   /* in the ute's own space */
uniform vec3 uLTop, uLNear, uLFar, uLFront, uLBack;
uniform vec3 uMove, uPaint, uPaint2;
uniform float uSide, uTime, uWheel, uMaskK;
uniform vec4 uMetal;                 /* flake for the two paints: x, y; blend front x: z; blend softness: w */
uniform vec4 uLamps;                 /* running lights, headlights, spots, roof bar */
uniform vec3 uGlow;                  /* tail lights, indicators, cabin light */
uniform vec4 uDirt;                  /* dust, mud, wash front x, wetness */
uniform vec4 uSuds;
uniform vec4 uPolish;                /* swirl strength, haze, front x, tape on */
uniform vec4 uTorch;                 /* inspection light on the paint: x, y, z, strength */
uniform vec4 uBeads;                 /* strength, slide, scale, 0 */
uniform sampler2D uNoise, uLines, uMask, uBadge, uPlate, uNs, uNt, uNf;
//LIGHT
vec3 bw;                              /* projection weights for the noise */
vec4 tri(float s) { return texture(uNoise, vP.xz * s) * bw.y + texture(uNoise, vP.xy * s + .37) * bw.z + texture(uNoise, vP.yz * s + .71) * bw.x; }
vec3 bump(vec3 n, float h, float k) { /* tilt the surface by a height in metres */
  vec3 dx = dFdx(vP), dy = dFdy(vP), a = cross(dy, n), b = cross(n, dx);
  float d = dot(dx, a); d = abs(d) < 1e-12 ? 1e-12 : d;
  return normalize(n - k * (a * dFdx(h) + b * dFdy(h)) / d);
}
float gapDist(vec3 n) {
  vec3 a = abs(n);
  if (a.y > max(a.x, a.z)) return texture(uLines, vec2((vP.x + .9) / 3.4, (vP.z - .5) / 1.4)).r * .024;
  if (a.z > a.x) return texture(uLines, vec2((vP.x + .9) / 3.4, abs(vP.y) / .98)).g * .024;
  return texture(uLines, vec2(abs(vP.y) / .98, (vP.z - .7) / .6)).b * .024;
}
vec3 exact(vec3 n) { /* the true body normal, read from the maps wherever the panel is smooth */
  vec3 a = abs(n), m; float s = vP.y < 0. ? -1. : 1.; vec2 t;
  if (a.y > max(a.x, a.z)) { t = texture(uNs, vec2((vP.x + .9) / 3.4, (vP.z - .5) / 1.4)).rg * 2. - 1.; m = vec3(t.x, s * sqrt(max(1. - dot(t, t), 0.)), t.y); }
  else if (a.z > a.x) { t = texture(uNt, vec2((vP.x + .9) / 3.4, abs(vP.y) / .98)).rg * 2. - 1.; m = vec3(t.x, s * t.y, sqrt(max(1. - dot(t, t), 0.))); }
  else { t = texture(uNf, vec2(abs(vP.y) / .98, (vP.z - .7) / .6)).rg * 2. - 1.; m = vec3(sqrt(max(1. - dot(t, t), 0.)), s * t.x, t.y); }
  return normalize(mix(n, m, smoothstep(.84, .94, dot(n, m))));
}
float cleaned(vec3 n) { /* where the visitor has wiped */
  vec3 w = n * n; w *= w; w /= w.x + w.y + w.z;
  vec2 u = vec2((vP.x + 3.1) / 6., vP.z / 2.3);
  vec4 s = texture(uMask, u), t = texture(uMask, vec2(u.x, (vP.y + 1.15) / 2.3)), f = texture(uMask, vec2((vP.y + 1.15) / 4.6 + (n.x > 0. ? .5 : 0.), u.y));
  return ((n.y > 0. ? s.r : s.g) * w.y + t.b * w.z + f.a * w.x) * uMaskK;
}
void main() {
  vec3 P = vP + uMove, V = normalize(uEye - vP), Ng = normalize(vN); if (vMat == 0 && vP.x > -.80 && abs(vP.y) < .955) Ng = exact(Ng); vec3 N = Ng;
  if (dot(N, V) < 0. && vMat != 23) N = normalize(N - V * dot(N, V) * 1.02);
  vec3 lt = vL.xyz * vL.xyz; float lf = vL.w * vL.w, lb = vM.x * vM.x, ao = vM.y * vM.y;
  vec3 E;
  if (uWheel > .5) {
    /* wheels turn, so their light is worked out from the way each part faces */
    float up = max(N.z, 0.), sd = max(N.y * sign(vP.y), 0.);
    E = ao * (uLTop * (.16 * up + .07) + (vP.y > 0. ? uLNear : uLFar) * .30 * (.25 + sd) + uLFront * .14 * max(N.x, 0.) + uLBack * .14 * max(-N.x, 0.));
  } else {
    E = uLTop * lt.x * .42 + (uSide > 0. ? uLNear : uLFar) * lt.y * .24 + (uSide > 0. ? uLFar : uLNear) * lt.z * .24 + uLFront * lf * .16 + uLBack * lb * .16;
  }
  vec3 alb = vec3(.013), F0 = vec3(.042), em = vec3(0.); float blur = .2, coat = 0.;
  vec3 q4 = N * N; q4 *= q4; bw = q4 / (q4.x + q4.y + q4.z);
  float px = length(fwidth(vP));
  bool body = false;
  if (vMat == 0) {
    float k = smoothstep(-uMetal.w, uMetal.w, vP.x - uMetal.z + (texture(uNoise, vP.xz * .4).r - .5) * .25 * step(.02, uMetal.w));
    alb = mix(uPaint2, uPaint, k); float fl = mix(uMetal.y, uMetal.x, k);
    blur = .0035; body = true; coat = fl;
  } else if (vMat == 1) { alb = vec3(.008); blur = .02; }
  else if (vMat == 2) { alb = vec3(.017); blur = .24; }
  else if (vMat == 3) { alb = vec3(.014, .014, .015); blur = .075; F0 = vec3(.052); }
  else if (vMat == 4) { alb = vec3(.017); blur = .13; F0 = vec3(.05); }
  else if (vMat == 5) {
    alb = vec3(.015); blur = .075; F0 = vec3(.05);
    vec2 u = vec2(.5 - uSide * (vP.x + 1.68) / .92, .5 - (vP.z - 1.545) / .92);
    if (abs(vN.y) > .8 && u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec3 t = texture(uBadge, u).rgb; t *= t; alb += t * .82; }
  }
  else if (vMat == 6) { alb = vec3(.026); blur = .36; F0 = vec3(.040); }
  else if (vMat == 7) { alb = vec3(0.); F0 = vec3(.70, .71, .73); blur = .15; alb = vec3(.05); }
  else if (vMat == 8) { alb = vec3(0.); F0 = vec3(.78); blur = .025; }
  else if (vMat == 9) { alb = vec3(.004); blur = .6; F0 = vec3(.012); }
  else if (vMat == 10) { alb = vec3(.022); blur = .5; F0 = vec3(.03); }
  else if (vMat == 11) { alb = vec3(.030); blur = .7; F0 = vec3(.02); }
  else if (vMat == 12) { alb = vec3(.016); blur = .8; F0 = vec3(.02); }
  else if (vMat == 13) { alb = vec3(.46, .004, .006); blur = .07; }
  else if (vMat == 14) { alb = vec3(.62, .13, .006); blur = .04; em = vec3(1., .26, .01) * uGlow.y; }
  else if (vMat == 15) { alb = vec3(.26, .002, .004); blur = .03; em = vec3(1., .012, .012) * uGlow.x; }
  else if (vMat == 16) { alb = vec3(.35); blur = .01; em = vec3(.92, .97, 1.) * uLamps.y; }
  else if (vMat == 17) { alb = vec3(.5); blur = .05; em = vec3(.95, .98, 1.) * uLamps.x; }
  else if (vMat == 18) { alb = vec3(.30); blur = .02; em = vec3(1., .93, .80) * uLamps.z; }
  else if (vMat == 19) { float c = abs(fract(vP.y * 12.5) - .5); alb = vec3(.20); blur = .03; em = vec3(.95, .98, 1.) * uLamps.w * (.35 + 1.3 * smoothstep(.42, .1, c)); }
  else if (vMat == 20) { vec2 u = vec2(.5 - vP.y * sign(vN.x) * -1. / .372, .5 - (vP.z - (vP.x > 0. ? .715 : .905)) / .132); vec3 t = texture(uPlate, vec2(vP.x > 0. ? u.x : 1. - (1. - u.x), u.y)).rgb; alb = t * t * .8 + .006; blur = .05; }
  else if (vMat == 21) { alb = vec3(.004); blur = .01; em = vec3(.10, .12, .16) * uGlow.z; }
  else if (vMat == 22) { alb = vec3(.02); F0 = vec3(.42); blur = .13; }

  /* panel gaps */
  float gap = 0.;
  if (body && abs(vP.y) < .955 && vP.x > -.8) {
    float d = gapDist(Ng), g = .0024, w = max(px * .7, .0005);
    gap = (1. - smoothstep(g - w, g + w, d)) * min(1., g * 2.6 / w);
    float lip = (1. - smoothstep(g, g + .004 + px, d)) * (1. - gap);
    if (lip > .01 && px < .004) N = bump(N, -sqrt(max(d - g, 0.) * .004), lip * .8);
  }

  /* red dirt */
  float dirt = 0., mud = 0., wet = 0., foam = 0.;
  bool skin = vMat < 9 || vMat == 12 || (vMat > 12 && vMat < 21);
  float wf = 9.;
  if (skin && uDirt.x + uDirt.y > .001) {
    vec4 a = tri(.31), b = tri(1.13), c = tri(4.1);
    float h = vP.z, front = smoothstep(-.05, .1, 0.);
    float spray = exp(-dot(vec2(vP.x - .72, h - .62) * vec2(1.5, 1.7), vec2(vP.x - .72, h - .62) * vec2(1.5, 1.7))) + exp(-dot(vec2(vP.x + 2.5, h - .70) * vec2(1.4, 1.7), vec2(vP.x + 2.5, h - .70) * vec2(1.4, 1.7))) + .8 * exp(-dot(vec2(vP.x - 2.35, h - .60) * vec2(2., 1.9), vec2(vP.x - 2.35, h - .60) * vec2(2., 1.9)));
    float low = smoothstep(1.32, .42, h);
    float m = low * .52 + spray * .42 + (a.r - .5) * .85 + (b.r - .5) * .55;
    mud = smoothstep(.50, .66, m) * (.72 + .28 * c.r);
    float sz = clamp(low * .7 + spray * .8, 0., 1.), th = .93 - .20 * sz - (a.r - .5) * .34 - (b.r - .5) * .22;
    float sp = smoothstep(th, th + .07 + px * 9., c.g) * smoothstep(.12, .6, sz + a.r * .3) * smoothstep(.016, .004, px);
    mud *= uDirt.y; sp *= uDirt.y;
    float side = 1. - bw.z, run = texture(uNoise, vec2((abs(N.y) > abs(N.x) ? vP.x : vP.y) * .9, h * .11)).a;
    float dust = (.46 + .34 * bw.z + .30 * low + .22 * (a.r - .5) + .20 * (c.b - .5)) * mix(1., .42 + 1.0 * run, side * .8);
    dust = clamp(dust, 0., 1.) * uDirt.x;
    dirt = 1. - (1. - mud) * (1. - dust * .82) * (1. - sp * .80);
    /* wiped by hand, or washed off as the page moves */
    float cl = cleaned(Ng); cl = smoothstep(.30, .62, cl + (b.r - .5) * .34 + (c.b - .5) * .10);
    wf = vP.x + (a.r - .5) * .7 + (vP.z - 1.) * .22 - uDirt.z;
    float gone = max(cl, smoothstep(.0, .22, wf));
    dirt *= 1. - gone * mix(.985, .93, float(vMat == 6)); mud *= 1. - gone;
    wet = uDirt.w * smoothstep(.05, .3, wf);
    if (uWheel > .5 || vMat == 6) dirt = max(dirt, uDirt.y * .55 * (1. - smoothstep(-.2, .2, wf)) * (.6 + .6 * b.r));
    if (dirt > .003) {
      vec3 dry = mix(vec3(.300, .112, .052), vec3(.205, .064, .028), b.r), md = mix(vec3(.112, .030, .012), vec3(.170, .050, .020), c.r);
      vec3 dc = mix(dry, md, clamp(mud * 1.15, 0., 1.));
      if (px < .012) N = bump(N, mud * (.0016 + .0022 * c.r + .0012 * c.b), .9 * (1. - gone));
      alb = mix(alb, dc, dirt); F0 *= 1. - dirt * .92; blur = mix(blur, .7, min(1., dirt * 1.6)); coat *= 1. - dirt; em *= 1. - dirt * .7;
    }
  }

  /* suds: a thick white band that slides over the ute and takes the dirt with it */
  if (uSuds.z > 0. && skin) {
    vec4 a = tri(.31); float t = uSuds.w;
    float k = vP.x + (a.r - .5) * .7 + (vP.z - 1.) * .22;
    float f = smoothstep(uSuds.x - .02, uSuds.x + .20, k) * (1. - smoothstep(uSuds.x + uSuds.y - .75, uSuds.x + uSuds.y + .1, k));
    vec2 uv = abs(N.y) > .55 ? vP.xz : abs(N.z) > .55 ? vP.xy : vP.yz; vec2 dr = vec2(0., t * .02 * (1. - bw.z));
    float big = texture(uNoise, uv * .9 + dr).r, cel = texture(uNoise, uv * 1.9 + dr * 2.).g, fine = texture(uNoise, uv * 7. + dr * 7.).g;
    float drip = texture(uNoise, vec2(uv.x * .8, uv.y * .18 + t * .012)).a;
    foam = smoothstep(.42, .60, f * (.62 + .55 * big + .35 * (drip - .5)) + .02) * uSuds.z;
    if (foam > .002) {
      float hgt = big * .016 + cel * .007 + fine * .0016;
      vec3 nf = px < .02 ? bump(N, hgt, .85) : N; N = normalize(mix(N, nf, foam));
      alb = mix(alb, vec3(.90, .92, .94), foam); F0 = mix(F0, vec3(.03), foam); blur = mix(blur, .5, foam); E *= mix(1., .80 + .35 * cel, foam); em *= 1. - .85 * foam; coat *= 1. - foam; dirt *= 1. - foam;
      E += foam * .035 * (uLTop + uLNear);
    }
    wet = max(wet, uSuds.z * smoothstep(uSuds.x + .3, uSuds.x + .8, k) * .9);
  }

  /* running water on what has just been rinsed */
  if (wet > .01 && (body || vMat == 3 || vMat == 4 || vMat == 5 || vMat == 1) && px < .03) {
    vec2 uv = abs(N.y) > .55 ? vP.xz : abs(N.z) > .55 ? vP.xy : vP.yz;
    float r1 = texture(uNoise, vec2(uv.x * 1.7, uv.y * .22 + uTime * .05)).a, r2 = texture(uNoise, uv * 1.1 + vec2(0., uTime * .03)).r, dr = texture(uNoise, uv * 3.1 + vec2(0., uTime * .012)).g;
    float hgt = (r1 * .0022 + r2 * .0016) * (1. - bw.z * .5) + smoothstep(.62, .92, dr) * .0016 * smoothstep(.0065, .002, px);
    N = normalize(mix(N, bump(N, hgt, .55), wet * (1. - foam)));
  }

  /* polish: haze and swirls on one side of the tape, mirror on the other */
  float swirl = 0.;
  if (body && (uPolish.x > 0. || uPolish.y > 0.)) {
    float dull = 1. - smoothstep(-.004, .004, vP.x - uPolish.z);
    if (uPolish.w > .5 && uPolish.w < 1.5) dull = 1. - smoothstep(-.004 - px, .004 + px, uPolish.z - vP.y);
    blur = mix(blur, .032, dull * uPolish.y); coat *= 1. - .5 * dull * uPolish.y;
    alb = mix(alb, alb * .92 + .012, dull * uPolish.y);
    swirl = dull * uPolish.x;
  }

  /* beads of water */
  if (uBeads.x > .001 && (body || vMat == 1) && px < .012) {
    vec2 uv = abs(N.y) > .55 ? vP.xz : abs(N.z) > .55 ? vec2(vP.y, vP.x) : vP.yz;
    vec2 uw = fwidth(uv); float cov = 0., dome = 0.; vec2 off = vec2(0.);
    for (int l = 0; l < 4; l++) {
      float s = uBeads.z * (l == 0 ? 17. : l == 1 ? 29. : l == 2 ? 52. : 98.);
      vec2 g = mat2(.8, .6, -.6, .8) * uv * s + float(l) * 17.3; if (l < 2) { g = uv * s + float(l) * 9.1; g.y += uBeads.y * (.5 + .9 * fract(sin(floor(g.x) * 12.9898 + float(l)) * 43758.5453)); }
      vec2 id = floor(g), f = fract(g) - .5;
      vec4 r = fract(sin(vec4(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)), dot(id, vec2(73.3, 157.7)))) * 43758.5453);
      float R = mix(.13, .40, r.z * r.z) * step(l == 0 ? .55 : .20, r.w); if (R < .05) continue;
      vec2 c = (r.xy - .5) * (.94 - 2. * R), d2 = f - c; d2 *= 1. + .16 * sin(vec2(r.x, r.y) * 6. + atan(d2.y, d2.x) * 2.);
      float dl = length(d2), pw = max(uw.x, uw.y) * s, k = clamp((R - dl) / pw + .5, 0., 1.) * smoothstep(.9, 2.2, R / pw);
      if (k > cov) { cov = k; float d = min(dl / R, 1.); dome = sqrt(max(1. - d * d, 0.)); off = d2 / R; if (l > 1) off = off * mat2(.8, .6, -.6, .8); }
    }
    cov *= uBeads.x;
    if (cov > .003) {
      vec3 tx, ty; if (abs(N.y) > .55) { tx = vec3(1., 0., 0.); ty = vec3(0., 0., 1.); } else if (abs(N.z) > .55) { tx = vec3(0., 1., 0.); ty = vec3(1., 0., 0.); } else { tx = vec3(0., 1., 0.); ty = vec3(0., 0., 1.); }
      tx = normalize(tx - N * dot(tx, N)); ty = normalize(ty - N * dot(ty, N));
      vec3 bn = normalize(N * (.30 + .85 * dome) + (tx * off.x + ty * off.y) * .92);
      /* light gathers on the far side of each bead, the near side stays dark */
      float lens = pow(clamp(dot(normalize(tx * off.x + ty * off.y + 1e-4), normalize(vec3(-.25, -.35, -.2) - V * .55)) * .5 + .5, 0., 1.), 3.) * smoothstep(.25, .92, length(off));
      N = normalize(mix(N, bn, cov)); blur = mix(blur, .010, cov); F0 = mix(F0, vec3(.045), cov);
      em += cov * lens * (alb * 1.4 + .035) * (E * .9 + .10); alb *= mix(1., .45 + .55 * dome, cov);
    }
  }

  { vec3 nx = dFdx(N), ny = dFdy(N); float v = min(dot(nx, nx) + dot(ny, ny), .30); blur = sqrt(blur * blur + v * .42); } /* calm the sparkle on tiny edges */
  float nv = clamp(dot(N, V), 0., 1.);
  vec3 R = reflect(-V, N);
  float so = clamp(ao * 1.35 + .03, 0., 1.); if (uWheel > .5) so *= .75;
  if (R.z < 0.) so *= mix(1., .55, smoothstep(0., -.5, R.z));
  vec3 F = F0 + (max(vec3(1. - blur * 1.2), F0) - F0) * pow(1. - nv, 5.);
  vec3 spec = env(P, R, blur) * F * so;
  if (blur > .3) spec *= .6;
  if (coat > .001) { /* metallic flake: a broad sheen under the clear coat, with a few sparks */
    vec3 fl = normalize(N + (texture(uNoise, (bw.y > .5 ? vP.xz : vP.xy) * 60.).rgb - .5) * vec3(.55));
    spec += env(P, reflect(-V, fl), .30) * alb * coat * 1.9 * so;
  }
  vec3 c = alb * E + spec + em;
  /* the torch: a tight hot spot, and every fine scratch around it lighting up in circles */
  if (uTorch.w > 0. && body) {
    vec3 L = uTorch.xyz - vP; float dl = length(L); L /= dl; vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.), nl = max(dot(N, L), 0.);
    float hot = pow(nh, mix(5200., 420., swirl)) * mix(34., 7., swirl);
    vec3 T = H - N * dot(N, H); float a = length(T); vec2 dir; vec2 uv; if (bw.z > .5) { dir = T.xy; uv = vP.xy; } else { dir = T.xz; uv = vP.xz; } dir /= max(length(dir), 1e-5);
    float g = 0.;
    if (swirl > .01 && a < .62) for (int l = 0; l < 9; l++) {
      float fl = float(l), s = 14. * pow(1.2, fl), ca = cos(fl * 1.7), sa = sin(fl * 1.7); mat2 M = mat2(ca, -sa, sa, ca); vec2 q = M * uv * s + fl * 5.71; vec2 id = floor(q), f = fract(q) - .5;
      vec4 r = fract(sin(vec4(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)), dot(id, vec2(73.3, 157.7)))) * 43758.5453);
      float an = r.x * 6.2832; vec2 t = vec2(cos(an), sin(an)); f -= (r.yz - .5) * .3; float cv = dot(f, t), ln = abs(dot(f, vec2(-t.y, t.x)) + cv * cv * (r.w - .5) * 1.1);
      float wd = .007 + px * s * .60, al = max(1. - abs(dot(t * M, dir)), 0.); al *= al; al *= al;
      g += smoothstep(wd, 0., ln) * smoothstep(.5, .30, abs(cv)) * al * min(1., .020 / wd) * (.45 + .9 * r.w);
    }
    float web = exp(-a * a * 26.) + .10 * exp(-a * 5.);
    c += (hot + (g * 30. + .30 * exp(-a * a * 60.)) * swirl * web * nl) * uTorch.w * vec3(1., .985, .95) * smoothstep(3., .4, dl) * so * (1. - dirt);
  }
  c *= 1. - gap * .93;
  /* the tape line of a fifty-fifty */
  if (body && uPolish.w > .5 && uPolish.w < 1.5) {
    float d = abs(vP.y - uPolish.z), tw = .0125; float t = 1. - smoothstep(tw - px, tw + px, d);
    if (t > 0. && Ng.z > .3 && vP.x > 1.06) { vec3 tc = vec3(.55, .012, .012) * (.86 + .2 * texture(uNoise, vP.xy * vec2(3., 40.)).a); c = mix(c, tc * (E + .02) * 1.1 + spec * .25, t); }
  }
  /* cabin light */
  if (uGlow.z > 0. && (vMat == 10 || vMat == 11)) { vec3 L = vec3(.10, 0., 1.72) - vP; float d2 = dot(L, L); c += alb * uGlow.z * vec3(1., .82, .60) * (max(dot(N, L * inversesqrt(d2)), 0.) * .8 + .22) / (d2 + .15); }
  o = vec4(c, 1.);
}
