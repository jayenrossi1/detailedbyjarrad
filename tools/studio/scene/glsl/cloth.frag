#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform vec4 uView;                   /* aspect, time, light x, light y */
uniform vec4 uPrint;                  /* centre x, y and size in screen heights, turn */
uniform float uFold;
uniform sampler2D uNoise, uBadge;
/* The lie of the cloth: long soft drapes with a few tight creases between them. */
float lie(vec2 p) {
  float t = uView.y; p *= uFold;
  vec2 q = p + vec2(.34 * sin(p.y * 1.25 + t * .13) + .13 * sin(p.y * 2.9 - p.x * 1.3 + t * .17 + 2.), .22 * sin(p.x * 1.1 - t * .11 + 1.) + .10 * sin(p.x * 2.3 + p.y * 1.7 + .7));
  float a = q.x * .90 + q.y * .44, b = q.x * .97 - q.y * .22;
  float s1 = .5 + .5 * sin(a * 3.3 + .9 * sin(q.y * .9 + .4)), s2 = .5 + .5 * sin(a * 7.1 + 1.6 * sin(q.y * 1.3 + 1.9) + .8), s3 = .5 + .5 * sin(b * 12.7 + 1.8 * sin(q.y * 2.1 + .3));
  float sel = .5 + .5 * sin(q.y * 1.1 + q.x * .7 + 1.);
  return (s1 * sqrt(s1) * .34 + s2 * s2 * .13 * (.35 + .65 * sel) + s3 * s3 * s3 * .034 * (1. - sel)) / uFold;
}
void main() {
  vec2 p = vec2((vU.x - .5) * uView.x, vU.y - .5); float e = .0035; float h = lie(p), hx = lie(p + vec2(e, 0.)), hy = lie(p + vec2(0., e)), hl = lie(p + vec2(-.05, .04)), hr = lie(p + vec2(.07, -.05));
  vec2 g = vec2(hx - h, hy - h) / e; float w1 = texture(uNoise, p * 5.3).b, w2 = texture(uNoise, p * 11.9 + .3).b, w3 = texture(uNoise, p * 11.9 + vec2(.61, .17)).b; vec2 knit = vec2(w2 - .5, w3 - .5) * .26;
  float cs = cos(uPrint.w), sn = sin(uPrint.w); vec2 u = mat2(cs, sn, -sn, cs) * (p - uPrint.xy + g * h * .085) / uPrint.z + .5; vec3 ink = vec3(0.); float ia = 0.;
  if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { ink = texture(uBadge, vec2(u.x, 1. - u.y)).rgb; ia = smoothstep(.05, .30, max(ink.r, max(ink.g, ink.b))); ink *= ink; }
  vec3 N = normalize(vec3(-g * 1.12 + knit * (1. - ia * .75), 1.)), V = vec3(0., 0., 1.);
  vec3 Lp = vec3(uView.zw, .55) - vec3(p, h); float dl = length(Lp); vec3 L = Lp / dl, H = normalize(L + V); float nl = dot(N, L), at = 1. / (1. + dl * dl * 1.5);
  vec3 L2 = normalize(vec3(-.75, .55, .42)); float n2 = max(dot(N, L2), 0.);
  float occ = clamp(1. - (max(hl, hr) - h) * 6.2, .12, 1.);
  float dif = max(nl, 0.) * at * 2.5 + n2 * .42 + .035, fr = pow(1. - max(N.z, 0.), 2.);
  vec3 cloth = vec3(.030, .029, .030) * (.66 + .68 * w2) * (dif + fr * 1.1 * (.3 + n2)) + vec3(.012) * fr * dif;
  vec3 col = cloth; float gl = pow(max(dot(N, H), 0.), 46.) * at * .55 + pow(max(dot(N, normalize(L2 + V)), 0.), 30.) * .06;
  col = mix(col, ink * .92 * (dif * 1.05 + .03) * (.86 + .22 * w1) + gl * (.25 + .75 * ink), ia);
  o = vec4(col * occ * 1.35, 1.);
}
