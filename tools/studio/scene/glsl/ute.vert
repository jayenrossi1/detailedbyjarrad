#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
layout(location=1) in vec2 aOct;
layout(location=2) in vec4 aL;
layout(location=3) in vec2 aM;
uniform mat4 uVP, uModel;
uniform vec3 uLo, uMove;
uniform float uStep, uSide, uFlip;
uniform vec4 uSuds;              /* front x, width, amount, time */
uniform sampler2D uNoise;
out vec3 vP, vO, vN;
out vec4 vL;
out vec2 vM;
flat out int vMat;
vec3 octo(vec2 e) {
  vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
  float t = max(-n.z, 0.);
  n.x += n.x >= 0. ? -t : t;
  n.y += n.y >= 0. ? -t : t;
  return normalize(n);
}
void main() {
  vec3 p = uLo + aPos.xyz * uStep, n = octo(aOct / 511.5 - 1.);
  p.y *= uSide; n.y *= uSide;
  vO = p;
  vec3 w = (uModel * vec4(p, 1.)).xyz; vN = mat3(uModel) * n;
#ifdef SUDS
  if (uSuds.z > 0. && aPos.w < 22.5) {
    float k = w.x + (textureLod(uNoise, w.xz * .23, 0.).r - .5) * .7 + (w.z - 1.) * .22;
    float f = smoothstep(uSuds.x, uSuds.x + .18, k) * (1. - smoothstep(uSuds.x + uSuds.y - .5, uSuds.x + uSuds.y, k));
    float b = textureLod(uNoise, w.xz * .9 + w.y * .5 + vec2(0., uSuds.w * .03), 0.).r;
    w += vN * f * uSuds.z * (.008 + .030 * b) * smoothstep(.25, .8, w.z);
  }
#endif
  vP = w; vL = aL; vM = aM; vMat = int(aPos.w + .5);
  vec3 q = w + uMove; q.z *= uFlip;
  gl_Position = uVP * vec4(q, 1.);
}
