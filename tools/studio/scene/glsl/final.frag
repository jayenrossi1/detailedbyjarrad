#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform sampler2D uT, uBloom;
uniform vec4 uFx;                     /* exposure, bloom, vignette, fade to black */
uniform vec2 uSize;
uniform float uTime, uWhite, uCut;
uniform vec4 uFlare[2];                /* headlights into the lens: x, y, strength, size */
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec3 c = textureLod(uT, vU, 0.).rgb + textureLod(uBloom, vU, 0.).rgb * uFx.y;
  for (int i = 0; i < 2; i++) if (uFlare[i].z > .002) {
    vec2 d = (vU - uFlare[i].xy) * vec2(uSize.x / uSize.y, 1.) / uFlare[i].w; float r = length(d);
    c += uFlare[i].z * vec3(.86, .93, 1.) * (2.2 * exp(-r * 26.) + .55 * exp(-r * 9.) + .06 * exp(-r * 3.) + 1.5 * exp(-abs(d.y) * 150.) * exp(-abs(d.x) * 4.2));
  }
  vec2 q = vU - .5; float v = 1. - uFx.z * smoothstep(.25, .95, length(q * vec2(1., .92)) * 1.25);
  c *= uFx.x * v; c = film(c); c = pow(c, vec3(1. / 2.2));
  c = mix(c, vec3(1.), uWhite);
  float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453);
  c += (n - .5) * (1.6 / 255. + .010 * (1. - c.g) * step(.004, c.r + c.g + c.b));
  o = vec4(uCut > 1.5 ? vec3(textureLod(uT, vU, 0.).a) : c * uFx.w, 1.);
}
