#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform sampler2D uT;
uniform vec2 uPx;
uniform float uK;
vec3 s(vec2 d) { return textureLod(uT, vU + d * uPx, 0.).rgb; }
void main() { o = vec4((s(vec2(0.)) * 4. + (s(vec2(-1., 0.)) + s(vec2(1., 0.)) + s(vec2(0., -1.)) + s(vec2(0., 1.))) * 2. + s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) / 16. * uK, 1.); }
