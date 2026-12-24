#version 300 es
precision highp float;
precision highp int;
in vec3 vP, vO, vN;
in vec4 vL;
in vec2 vM;
flat in int vMat;
out vec4 o;
uniform vec3 uEye, uMove, uLTop, uLNear;
uniform vec4 uDirt, uSuds, uBeads;
uniform vec3 uGlow;
uniform float uSide, uTime, uMaskK;
uniform sampler2D uNoise, uMask;
//LIGHT
float cleaned(vec3 n) {
  vec3 w = n * n; w *= w; w /= w.x + w.y + w.z;
  vec2 u = vec2((vP.x + 3.1) / 6., vP.z / 2.3);
  vec4 s = texture(uMask, u), t = texture(uMask, vec2(u.x, (vP.y + 1.15) / 2.3)), f = texture(uMask, vec2((vP.y + 1.15) / 4.6 + (n.x > 0. ? .5 : 0.), u.y));
  return ((n.y > 0. ? s.r : s.g) * w.y + t.b * w.z + f.a * w.x) * uMaskK;
}
void main() {
  vec3 P = vP + uMove, V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), 0., 1.), F = .042 + .958 * pow(1. - nv, 5.), so = clamp(vM.y * vM.y * 1.4 + .1, 0., 1.);
  float a = vMat == 24 ? .05 : mix(.66, .40, clamp(uGlow.z, 0., 1.)); vec3 c = env(P, reflect(-V, N), .002) * F * so * (vMat == 24 ? .8 : 1.);
  a = max(a, F);
  if (uDirt.x > .001 && vMat == 23) {
    vec2 uv = abs(N.y) > .7 ? vP.xz : vP.yx; float n1 = texture(uNoise, uv * .4).r, n2 = texture(uNoise, uv * 3.).b, run = texture(uNoise, vec2(uv.x * 1.1, uv.y * .1)).a;
    float d = clamp(.42 + .5 * (n1 - .5) + .3 * (n2 - .5) + .35 * (run - .5), 0., 1.) * uDirt.x;
    if (abs(N.y) < .7) { /* the wiper has been over it */ vec2 q = vec2(abs(vP.y + .28) - .0, vP.z - 1.27); vec2 k = vec2(vP.y - .36, vP.z - 1.24); vec2 j = vec2(vP.y + .26, vP.z - 1.24); float w = min(length(k * vec2(1., 1.75)) - .60, length(j * vec2(1., 1.75)) - .60); d *= mix(.16, 1., smoothstep(-.012, .012, w + (n2 - .5) * .03)); }
    float wf = vP.x + (n1 - .5) * .7 + (vP.z - 1.) * .22 - uDirt.z; d *= 1. - max(smoothstep(.3, .6, cleaned(N)), smoothstep(0., .2, wf));
    vec3 E = uLTop * vL.x * vL.x * .42 + uLNear * vL.y * vL.y * .24; c = mix(c, vec3(.27, .098, .046) * (E + .01), d); a = mix(a, 1., d);
  }
  if (uSuds.z > 0. && vMat == 23) {
    vec2 uv = abs(N.y) > .7 ? vP.xz : vP.yx; float k = vP.x + (texture(uNoise, uv * .31).r - .5) * .7 + (vP.z - 1.) * .22, f = smoothstep(uSuds.x - .02, uSuds.x + .2, k) * (1. - smoothstep(uSuds.x + uSuds.y - .75, uSuds.x + uSuds.y + .1, k));
    float fo = smoothstep(.42, .60, f * (.62 + .55 * texture(uNoise, uv * .9 + vec2(0., uTime * .02)).r)) * uSuds.z, ce = texture(uNoise, uv * 2.4).g;
    vec3 E = uLTop * vL.x * vL.x * .42 + uLNear * vL.y * vL.y * .24; c = mix(c, vec3(.9) * (E + .05) * (.75 + .4 * ce), fo); a = mix(a, 1., fo);
  }
  o = vec4(c, a);
}
