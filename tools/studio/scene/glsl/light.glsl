uniform vec3 uTopC, uNearC, uFarC, uFrontC, uFill;   /* lamp brightness as seen in reflections; near = y>0 */
uniform vec3 uRingP, uRingN, uRingRed, uRingWht;
uniform float uRingR;
uniform vec4 uSweep;                                 /* moving light bar: x, half width, strength, softness */
float band(float d, float a, float b, float w) { return smoothstep(a - w, a + w, d) - smoothstep(b - w, b + w, d); }
/* What a ray sees in the studio. w is how blurred the surface is (tangent of the half angle). */
vec3 lamps(vec3 p, vec3 r, float w) {
  vec3 c = uFill * (.55 + .45 * r.z);
  if (r.z > .015) {
    float t = (4.3 - p.z) / r.z, k = .02 + w * t;
    vec2 q = p.xy + r.xy * t - vec2(.15, 0.);
    float d = length(q * vec2(.58, 1.));
    c += uTopC * (band(d, .98, 1.52, k) + .8 * band(d, .66, .72, k)) * smoothstep(9., 5., length(q));
    c += uSweep.z * vec3(1.) * band(q.x, uSweep.x - uSweep.y, uSweep.x + uSweep.y, uSweep.w + k) * band(q.y, -2.6, 2.6, .4 + k);
  }
  if (abs(r.y) > .02) {
    float s = sign(r.y), t = (s * 5.2 - p.y) / r.y;
    if (t > 0. && t < 60.) {
      vec3 q = p + r * t; float k = .09 + w * t;
      float v = band(q.x, -15., 4.8, k + .3) * (.55 + .45 * smoothstep(-9., 1., q.x));
      vec3 l = s > 0. ? uNearC : uFarC;
      c += l * v * (band(q.z, 1.95, 2.75, k) + .05 * band(q.z, .75, 4.2, k + .7));
      c += uSweep.z * .8 * band(q.x, uSweep.x - uSweep.y, uSweep.x + uSweep.y, uSweep.w + k) * band(q.z, .3, 4., .4 + k);
    }
  }
  if (r.x > .02) {
    float t = (7.5 - p.x) / r.x;
    if (t < 60.) { vec3 q = p + r * t; float k = .07 + w * t; c += uFrontC * band(q.y, -2.4, 2.4, k + .15) * (band(q.z, 2.3, 2.9, k) + .06 * band(q.z, .7, 4.2, k + .7)); }
  }
  float dn = dot(r, uRingN);
  if (abs(dn) > .01) {
    float t = dot(uRingP - p, uRingN) / dn;
    if (t > 0.) { float d = length(p + r * t - uRingP), k = .012 + w * t; c += uRingRed * band(d, uRingR * .925, uRingR, k) + uRingWht * band(d, uRingR * .872, uRingR * .884, k); }
  }
  return c;
}
/* Rays that head down bounce off the wet floor and see the lamps from there. */
vec3 env(vec3 p, vec3 r, float w) {
  if (r.z >= 0.) return lamps(p, r, w);
  float g = 1. + r.z, f = .05 + .62 * g * g * g * g * g;
  vec3 up = lamps(p, vec3(r.xy, .0), w);
  return mix(lamps(vec3(p.xy, -p.z), vec3(r.xy, -r.z), w + .05) * f, up, smoothstep(-.02 - w, 0., r.z) * .5);
}
