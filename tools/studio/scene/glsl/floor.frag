#version 300 es
precision highp float;
in vec2 vW;
out vec4 o;
uniform vec3 uEyeW, uLTop, uLNear, uLFar, uLFront, uMove;
uniform vec2 uRes, uC;
uniform float uTime, uWetF, uHasRefl;
uniform vec4 uMudW;                   /* red run-off: amount, front x */
uniform sampler2D uNoise, uRefl, uFloorMap, uMap;
uniform vec4 uMapT;                   /* the ute on the map: cos, sin, east, north (metres) */
uniform vec4 uMapS;                   /* map corner east, north, 1 / width, 1 / height */
uniform vec4 uMapK;                   /* strength, pulse clock, haze distance, line half width */
uniform vec4 uTown[8];                /* east, north, lit 0 to 1, ring clock */
uniform vec4 uLamps;
uniform float uPool;
//LIGHT
void main() {
  vec3 P = vec3(vW, 0.), V = normalize(uEyeW - P); float dist = length(uEyeW - P);
  vec2 q = vW - uMove.xy;
  vec4 a = texture(uNoise, vW * .11), b = texture(uNoise, vW * .47), c = texture(uNoise, vW * 2.3), g = texture(uNoise, vW * 9.);
  float pud = smoothstep(.40, .62, a.r * .72 + b.r * .28 + uWetF * .22);
  vec2 m = vec2((q.x + 5.) / 10., (q.y + 3.2) / 6.4); vec2 s = texture(uFloorMap, m).rg; s *= s; float inb = smoothstep(0., .14, m.x) * smoothstep(1., .86, m.x) * smoothstep(0., .2, m.y) * smoothstep(1., .8, m.y);
  float top = mix(.30, s.r * .30, inb), sky = mix(1., s.g, inb);
  float fall = exp(-dot(vW - vec2(.2, 0.), vW - vec2(.2, 0.)) * .045);
  vec3 alb = vec3(.030, .029, .029) * (.45 + .75 * c.r + .55 * (g.b - .3)) * mix(1., .42, pud);
  if (uMudW.x > 0.) { float r = exp(-pow(max(abs(q.y) - .95, 0.) * 1.5, 2.)) * smoothstep(-3.4, -2.6, q.x) * smoothstep(3.1, 2.3, q.x); float k = r * uMudW.x * smoothstep(.25, .75, a.r * .5 + b.r * .5 + .12); alb = mix(alb, vec3(.085, .026, .011), clamp(k, 0., .85)); }
  vec3 E = (uLTop * top + (uLNear + uLFar) * .03 * sky + uLFront * .01) * fall;
  float rough = mix(.075 + .10 * c.r, .004, pud), amp = mix(.030, .0025, pud);
  vec3 N = normalize(vec3((b.r - .5) * amp * 1.2 + (g.b - .5) * amp * 1.6, (c.r - .5) * amp * 1.6 + (g.g - .5) * amp, 1.));
  vec3 R = reflect(-V, N); R.z = abs(R.z); float nv = clamp(V.z, 0., 1.), F = mix(.030, .045, pud) + .955 * pow(1. - nv, 5.) * mix(.42, 1., pud);
  vec3 e = env(P, R, rough);
  if (uHasRefl > .5) {
    vec2 uv = gl_FragCoord.xy / uRes + N.xy * vec2(1., 2.2) * (1.2 / max(dist, 1.)) * mix(3.2, 1.6, pud);
    vec4 r = textureLod(uRefl, uv, mix(3.6 + c.r, 1.15, pud)); e = mix(e, r.rgb / max(r.a, .001), clamp(r.a, 0., 1.));
  } else e *= sky;
  vec3 col = alb * E + e * F * mix(.62, 1., pud);
  float fade = smoothstep(11.5, 3.2, length((vW - uC) * vec2(.80, 1.)));
  col *= fade;
  if (uPool > 0.) { /* headlights thrown on the wet floor */
    float hb = 0.; for (int i = -1; i < 2; i += 2) { vec2 d = q - vec2(2.25, float(i) * .62); float r = length(d), an = (d.y - float(i) * .03 * d.x) / max(d.x, .05); hb += step(0., d.x) * smoothstep(.62, .04, abs(an)) * smoothstep(.7, 3.2, r) * exp(-r * .20) * (.75 + .5 * smoothstep(.22, .0, abs(an))); }
    vec3 pa = mix(vec3(.026), alb, .30) * (.80 + .5 * a.r); col += uPool * hb * vec3(.92, .96, 1.) * (pa * 2.7 + .008 * (1. - pud * .7)) * exp(-max(dist - 14., 0.) * .06);
  }
  if (uMapK.x > 0.) {
    vec2 w = mat2(uMapT.x, uMapT.y, -uMapT.y, uMapT.x) * vW + uMapT.zw, uv = (w - uMapS.xy) * uMapS.zw; vec3 e = vec3(0.); float px = length(fwidth(w)) * .7, far = exp(-dist / uMapK.z);
    if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
      vec2 t = texture(uMap, uv).rg; float d = t.r * t.r * 6., hw = uMapK.w, lw = max(px, .02);
      float core = (1. - smoothstep(hw - lw, hw + lw, d)) * min(1., hw * 2. / lw), run = fract(t.g * 7. - uMapK.y), pulse = uMapK.y < 0. ? 0. : smoothstep(.86, 1., run) * smoothstep(1., .995, run);
      e += vec3(5.2, .03, .035) * core * (.55 + 1.6 * pulse) + vec3(5., 4.6, 4.6) * core * pulse * .5 + vec3(1., .006, .008) * (.34 * exp(-d * 2.6) + .10 * exp(-d * .8)) * smoothstep(1., .55, t.r);
    }
    for (int i = 0; i < 8; i++) { float d = length(w - uTown[i].xy), k = uTown[i].z, r = 1.15 + .55 * k, lw = max(px, .015); if (d > 7.) continue;
      float rr = 1. - smoothstep(.13 - lw, .13 + lw, abs(d - r)), wr = 1. - smoothstep(.035 - lw, .035 + lw, abs(d - r + .30)); e = mix(e, vec3(0.), smoothstep(r + .02, r - .1, d) * .85);
      e += vec3(4.6, .03, .035) * rr * (.45 + 1.1 * k) + vec3(3.2) * wr * (.30 + k) * min(1., .07 / lw); float c = fract(uTown[i].w), q2 = r + c * 5.; e += k * step(.001, uTown[i].w) * vec3(3., .02, .03) * (1. - c) * (1. - c) * exp(-pow((d - q2) * 5., 2.)); }
    float shade = mix(1., clamp(sky * 1.25, 0., 1.), inb); col += e * uMapK.x * far * shade * (.80 + .28 * (c.r - .5) + .2 * (g.b - .5)) * mix(1., .72, pud * .5);
  }
  o = vec4(col, 1.);
}
