#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform sampler2D uT;
uniform vec2 uPx;
uniform float uFirst;
vec3 s(vec2 d) { vec3 c = textureLod(uT, vU + d * uPx, 0.).rgb; return uFirst > .5 ? min(c, vec3(24.)) : c; }
vec3 k(vec3 c) { return c / (1. + max(c.r, max(c.g, c.b)) * .25 * uFirst); }
void main() {
  vec3 c = k(s(vec2(0.))) * .125 + (k(s(vec2(-2., -2.))) + k(s(vec2(2., -2.))) + k(s(vec2(-2., 2.))) + k(s(vec2(2., 2.)))) * .03125 + (k(s(vec2(0., -2.))) + k(s(vec2(0., 2.))) + k(s(vec2(-2., 0.))) + k(s(vec2(2., 0.)))) * .0625 + (k(s(vec2(-1., -1.))) + k(s(vec2(1., -1.))) + k(s(vec2(-1., 1.))) + k(s(vec2(1., 1.)))) * .125;
  if (uFirst > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.55, 1.5, m); }
  o = vec4(c, 1.);
}
