#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform vec3 uEyeW, uRx, uRy, uRz, uRingP, uRingN, uRingRed, uRingWht, uHaze;
uniform float uRingR;
uniform float uTime;
float band(float d, float a, float b, float w) { return smoothstep(a - w, a + w, d) - smoothstep(b - w, b + w, d); }
void main() {
  vec2 q = vU * 2. - 1.; vec3 r = normalize(uRx * q.x + uRy * q.y + uRz); vec3 c = vec3(0.);
  float dn = dot(r, uRingN);
  if (abs(dn) > .01) {
    float t = dot(uRingP - uEyeW, uRingN) / dn;
    if (t > 0.) {
      vec3 h = uEyeW + r * t - uRingP; float d = length(h), k = fwidth(d) * .8 + .001, R = uRingR;
      c += uRingRed * band(d, R * .925, R, k) * (.93 + .07 * smoothstep(R * .925, R * .9625, d) * smoothstep(R, R * .9625, d)) + uRingWht * band(d, R * .872, R * .884, k);
      float g = min(abs(d - R * .9625), 2.5); c += uRingRed * (.020 * exp(-g * 2.1) + .008 * exp(-g * .75)) * uHaze.x; c += uRingWht * .004 * exp(-abs(d - R * .878) * 3.) * uHaze.x;
    }
  }
  /* a little light hangs in the air above the floor */
  c += vec3(.010, .0098, .0105) * uHaze.y * exp(-abs(r.z + .01) * 9.);
  o = vec4(c, 1.);
}
