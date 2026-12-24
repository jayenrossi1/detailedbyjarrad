(function(){"use strict";var Ne=1.53,Z=-1.62,J=.415,Le=.8;function Ce(s,l,e,w,d,N){var F=1/Math.tan(s/2),E=new Float32Array(16);return E[0]=F/l,E[5]=F,E[8]=d||0,E[9]=N||0,E[10]=(w+e)/(e-w),E[11]=-1,E[14]=2*w*e/(e-w),E}function ke(s,l){return[s[0]-l[0],s[1]-l[1],s[2]-l[2]]}function $e(s,l){return[s[1]*l[2]-s[2]*l[1],s[2]*l[0]-s[0]*l[2],s[0]*l[1]-s[1]*l[0]]}function Ue(s,l){return s[0]*l[0]+s[1]*l[1]+s[2]*l[2]}function Ge(s){var l=Math.hypot(s[0],s[1],s[2])||1;return[s[0]/l,s[1]/l,s[2]/l]}function et(s,l,e){var w=Ge(ke(s,l)),d=Ge($e([0,0,1],w)),N=$e(w,d);if(e){var F=Math.cos(e),E=Math.sin(e),U=[d[0]*F+N[0]*E,d[1]*F+N[1]*E,d[2]*F+N[2]*E],ne=[N[0]*F-d[0]*E,N[1]*F-d[1]*E,N[2]*F-d[2]*E];d=U,N=ne}return{m:new Float32Array([d[0],N[0],w[0],0,d[1],N[1],w[1],0,d[2],N[2],w[2],0,-Ue(d,s),-Ue(N,s),-Ue(w,s),1]),x:d,y:N,z:w}}function Ae(s,l){for(var e=new Float32Array(16),w=0;w<4;w++)for(var d=0;d<4;d++)e[w*4+d]=s[d]*l[w*4]+s[4+d]*l[w*4+1]+s[8+d]*l[w*4+2]+s[12+d]*l[w*4+3];return e}function Oe(s,l,e){return s<l?l:s>e?e:s}function g(s,l,e){return s+(l-s)*e}function te(s,l,e){var w=Oe((e-s)/(l-s),0,1);return w*w*(3-2*w)}function tt(s){var l=new Uint8Array(s),e=new DataView(s).getUint32(0,!0),w=JSON.parse(new TextDecoder().decode(l.subarray(4,4+e))),d=4+e,N={meta:w,groups:{}};function F(k){for(var T=new Uint16Array(k),L=0,W=0;W<k;W++){var $=l[d+W]|l[d+k+W]<<8;L+=$>>>1^-($&1),T[W]=L}return d+=2*k,T}function E(k){for(var T=new Uint8Array(k),L=0,W=0;W<k;W++){var $=l[d+W];L+=$>>>1^-($&1),T[W]=L}return d+=k,T}function U(k,T,L){for(var W=new Uint16Array(k*3),$=0,ce=d,c=0,re=0;re<k*3;re++){var q=0,S=0,K;do K=l[ce++],q|=(K&127)<<S,S+=7;while(K&128);L?(W[re]=$-q,q||$++):(c+=q>>>1^-(q&1),W[re]=c)}return d+=T,W}["half","one","wheel","caliper"].forEach(function(k){for(var T=w.groups[k],L=T.nv,W=F(L),$=F(L),ce=F(L),c=F(L),re=F(L),q=[E(L),E(L),E(L),E(L),E(L)],S=E(L),K=new ArrayBuffer(L*20),ee=new Uint16Array(K),O=new Uint8Array(K),ge=0,ze=T.runs[0][1],ie=0;ie<L;ie++){for(;ze===0;)ge++,ze=T.runs[ge][1];ze--;var me=ie*10,pe=ie*20;ee[me]=W[ie],ee[me+1]=$[ie],ee[me+2]=ce[ie],ee[me+3]=T.runs[ge][0],ee[me+4]=c[ie],ee[me+5]=re[ie],O[pe+12]=q[0][ie]*2,O[pe+13]=q[1][ie]*2,O[pe+14]=q[2][ie]*2,O[pe+15]=q[3][ie]*2,O[pe+16]=q[4][ie]*2,O[pe+17]=S[ie]*2}var z=U(T.nt[0],T.ib[0],!0),b=U(T.nt[1],T.ib[1]),oe=T.nt[2]?U(T.nt[2],T.ib[2]):new Uint16Array(0),X=new Uint16Array(z.length+b.length+oe.length);X.set(z),X.set(b,z.length),X.set(oe,z.length+b.length),N.groups[k]={v:K,i:X,lo:T.lo,n0:z.length,n1:b.length,ng:oe.length}});var ne=w.floor,B=ne[0]*ne[1];N.floor=new Uint8Array(B*2);for(var j=0;j<B;j++)N.floor[2*j]=l[d+j],N.floor[2*j+1]=l[d+B+j];d+=B*2;var p=w.lines[0],xe=w.lines[1];N.lines=new Uint8Array(p*xe*4);for(var ve=0;ve<3;ve++)for(var Te=0;Te<xe;Te++)for(var le=0,ue=0;ue<p;ue++)le=le+l[d++]&255,N.lines[(Te*p+ue)*4+ve]=le;for(var Pe=new Uint16Array(1024),G=new Float32Array(1),be=new Int32Array(G.buffer),ae=1;ae<1024;ae++)G[0]=ae/1023,Pe[ae]=(be[0]>>23&255)-112<<10|be[0]>>13&1023;return N.nmaps=w.nmaps.map(function(k){for(var T=k[0],L=k[1],W=T*L,$=new Uint16Array(W*2),ce=0;ce<2;ce++){for(var c=new Int32Array(W),re=0;re<L;re++)for(var q=0;q<T;q++){var S=re*T+q,K=l[d+S]|l[d+W+S]<<8,ee=K>>>1^-(K&1);c[S]=ee+(re?q?c[S-1]+c[S-T]-c[S-T-1]:c[S-T]:q?c[S-1]:0),$[S*2+ce]=Pe[c[S]&1023]}d+=2*W}return{w:T,h:L,d:$}}),N}function I(s){function l(S,K,ee){return S<K?K:S>ee?ee:S}function e(S,K,ee){return S+(K-S)*ee}var w=new Uint8Array(s*s*4),d=7;function N(){return d=d*16807%2147483647,d/2147483647}function F(S,K){for(var ee=new Float32Array(S*K),O=0;O<ee.length;O++)ee[O]=N();return function(ge,ze){var ie=ge*S,me=ze*K,pe=Math.floor(ie),z=Math.floor(me),b=ie-pe,oe=me-z;b=b*b*b*(b*(b*6-15)+10),oe=oe*oe*oe*(oe*(oe*6-15)+10);var X=pe%S,r=(pe+1)%S,n=z%K*S,f=(z+1)%K*S;return e(e(ee[X+n],ee[r+n],b),e(ee[X+f],ee[r+f],b),oe)}}var E=[F(4,4),F(8,8),F(16,16),F(32,32),F(64,64)],U=[F(64,64),F(128,128)],ne=[F(48,3),F(96,4),F(24,2)],B=22,j=[],p=[],xe,ve,Te;for(xe=0;xe<B*B;xe++)j.push(N()),p.push(N());for(Te=0;Te<s;Te++)for(ve=0;ve<s;ve++){var le=ve/s,ue=Te/s,Pe=0,G=.5;for(xe=0;xe<5;xe++)Pe+=G*E[xe](le,ue),G*=.5;Pe=l((Pe/.96875-.5)*1.75+.5,0,1);for(var be=Math.floor(le*B),ae=Math.floor(ue*B),k=9,T=-1;T<2;T++)for(var L=-1;L<2;L++){var W=(be+L+B)%B,$=(ae+T+B)%B,ce=$*B+W,c=be+L+j[ce]-le*B,re=ae+T+p[ce]-ue*B;k=Math.min(k,c*c+re*re)}var q=(Te*s+ve)*4;w[q]=Pe*255,w[q+1]=l(1-Math.sqrt(k),0,1)*255,w[q+2]=(U[0](le,ue)*.55+U[1](le,ue)*.45)*255,w[q+3]=l((ne[0](le,ue)*.5+ne[1](le,ue)*.3+ne[2](le,ue)*.2-.5)*1.6+.5,0,1)*255}return w}var m={light:`uniform vec3 uTopC, uNearC, uFarC, uFrontC, uFill;
uniform vec3 uRingP, uRingN, uRingRed, uRingWht;
uniform float uRingR;
uniform vec4 uSweep;
float band(float d, float a, float b, float w) { return smoothstep(a - w, a + w, d) - smoothstep(b - w, b + w, d); }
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
vec3 env(vec3 p, vec3 r, float w) {
if (r.z >= 0.) return lamps(p, r, w);
float g = 1. + r.z, f = .05 + .62 * g * g * g * g * g;
vec3 up = lamps(p, vec3(r.xy, .0), w);
return mix(lamps(vec3(p.xy, -p.z), vec3(r.xy, -r.z), w + .05) * f, up, smoothstep(-.02 - w, 0., r.z) * .5);
}
`,uteV:`#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;
layout(location=1) in vec2 aOct;
layout(location=2) in vec4 aL;
layout(location=3) in vec2 aM;
uniform mat4 uVP, uModel;
uniform vec3 uLo, uMove;
uniform float uStep, uSide, uFlip;
uniform vec4 uSuds;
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
`,uteF:`#version 300 es
precision highp float;
precision highp int;
in vec3 vP, vO, vN;
in vec4 vL;
in vec2 vM;
flat in int vMat;
out vec4 o;
uniform vec3 uEye;
uniform vec3 uLTop, uLNear, uLFar, uLFront, uLBack;
uniform vec3 uMove, uPaint, uPaint2;
uniform float uSide, uTime, uWheel, uMaskK;
uniform vec4 uMetal;
uniform vec4 uLamps;
uniform vec3 uGlow;
uniform vec4 uDirt;
uniform vec4 uSuds;
uniform vec4 uPolish;
uniform vec4 uTorch;
uniform vec4 uBeads;
uniform sampler2D uNoise, uLines, uMask, uBadge, uPlate, uNs, uNt, uNf;
//LIGHT
vec3 bw;
vec4 tri(float s) { return texture(uNoise, vP.xz * s) * bw.y + texture(uNoise, vP.xy * s + .37) * bw.z + texture(uNoise, vP.yz * s + .71) * bw.x; }
vec3 bump(vec3 n, float h, float k) {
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
vec3 exact(vec3 n) {
vec3 a = abs(n), m; float s = vP.y < 0. ? -1. : 1.; vec2 t;
if (a.y > max(a.x, a.z)) { t = texture(uNs, vec2((vP.x + .9) / 3.4, (vP.z - .5) / 1.4)).rg * 2. - 1.; m = vec3(t.x, s * sqrt(max(1. - dot(t, t), 0.)), t.y); }
else if (a.z > a.x) { t = texture(uNt, vec2((vP.x + .9) / 3.4, abs(vP.y) / .98)).rg * 2. - 1.; m = vec3(t.x, s * t.y, sqrt(max(1. - dot(t, t), 0.))); }
else { t = texture(uNf, vec2(abs(vP.y) / .98, (vP.z - .7) / .6)).rg * 2. - 1.; m = vec3(sqrt(max(1. - dot(t, t), 0.)), s * t.x, t.y); }
return normalize(mix(n, m, smoothstep(.84, .94, dot(n, m))));
}
float cleaned(vec3 n) {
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
float gap = 0.;
if (body && abs(vP.y) < .955 && vP.x > -.8) {
float d = gapDist(Ng), g = .0024, w = max(px * .7, .0005);
gap = (1. - smoothstep(g - w, g + w, d)) * min(1., g * 2.6 / w);
float lip = (1. - smoothstep(g, g + .004 + px, d)) * (1. - gap);
if (lip > .01 && px < .004) N = bump(N, -sqrt(max(d - g, 0.) * .004), lip * .8);
}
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
if (wet > .01 && (body || vMat == 3 || vMat == 4 || vMat == 5 || vMat == 1) && px < .03) {
vec2 uv = abs(N.y) > .55 ? vP.xz : abs(N.z) > .55 ? vP.xy : vP.yz;
float r1 = texture(uNoise, vec2(uv.x * 1.7, uv.y * .22 + uTime * .05)).a, r2 = texture(uNoise, uv * 1.1 + vec2(0., uTime * .03)).r, dr = texture(uNoise, uv * 3.1 + vec2(0., uTime * .012)).g;
float hgt = (r1 * .0022 + r2 * .0016) * (1. - bw.z * .5) + smoothstep(.62, .92, dr) * .0016 * smoothstep(.0065, .002, px);
N = normalize(mix(N, bump(N, hgt, .55), wet * (1. - foam)));
}
float swirl = 0.;
if (body && (uPolish.x > 0. || uPolish.y > 0.)) {
float dull = 1. - smoothstep(-.004, .004, vP.x - uPolish.z);
if (uPolish.w > .5 && uPolish.w < 1.5) dull = 1. - smoothstep(-.004 - px, .004 + px, uPolish.z - vP.y);
blur = mix(blur, .032, dull * uPolish.y); coat *= 1. - .5 * dull * uPolish.y;
alb = mix(alb, alb * .92 + .012, dull * uPolish.y);
swirl = dull * uPolish.x;
}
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
float lens = pow(clamp(dot(normalize(tx * off.x + ty * off.y + 1e-4), normalize(vec3(-.25, -.35, -.2) - V * .55)) * .5 + .5, 0., 1.), 3.) * smoothstep(.25, .92, length(off));
N = normalize(mix(N, bn, cov)); blur = mix(blur, .010, cov); F0 = mix(F0, vec3(.045), cov);
em += cov * lens * (alb * 1.4 + .035) * (E * .9 + .10); alb *= mix(1., .45 + .55 * dome, cov);
}
}
{ vec3 nx = dFdx(N), ny = dFdy(N); float v = min(dot(nx, nx) + dot(ny, ny), .30); blur = sqrt(blur * blur + v * .42); }
float nv = clamp(dot(N, V), 0., 1.);
vec3 R = reflect(-V, N);
float so = clamp(ao * 1.35 + .03, 0., 1.); if (uWheel > .5) so *= .75;
if (R.z < 0.) so *= mix(1., .55, smoothstep(0., -.5, R.z));
vec3 F = F0 + (max(vec3(1. - blur * 1.2), F0) - F0) * pow(1. - nv, 5.);
vec3 spec = env(P, R, blur) * F * so;
if (blur > .3) spec *= .6;
if (coat > .001) {
vec3 fl = normalize(N + (texture(uNoise, (bw.y > .5 ? vP.xz : vP.xy) * 60.).rgb - .5) * vec3(.55));
spec += env(P, reflect(-V, fl), .30) * alb * coat * 1.9 * so;
}
vec3 c = alb * E + spec + em;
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
if (body && uPolish.w > .5 && uPolish.w < 1.5) {
float d = abs(vP.y - uPolish.z), tw = .0125; float t = 1. - smoothstep(tw - px, tw + px, d);
if (t > 0. && Ng.z > .3 && vP.x > 1.06) { vec3 tc = vec3(.55, .012, .012) * (.86 + .2 * texture(uNoise, vP.xy * vec2(3., 40.)).a); c = mix(c, tc * (E + .02) * 1.1 + spec * .25, t); }
}
if (uGlow.z > 0. && (vMat == 10 || vMat == 11)) { vec3 L = vec3(.10, 0., 1.72) - vP; float d2 = dot(L, L); c += alb * uGlow.z * vec3(1., .82, .60) * (max(dot(N, L * inversesqrt(d2)), 0.) * .8 + .22) / (d2 + .15); }
o = vec4(c, 1.);
}
`,glassF:`#version 300 es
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
if (abs(N.y) < .7) {  vec2 q = vec2(abs(vP.y + .28) - .0, vP.z - 1.27); vec2 k = vec2(vP.y - .36, vP.z - 1.24); vec2 j = vec2(vP.y + .26, vP.z - 1.24); float w = min(length(k * vec2(1., 1.75)) - .60, length(j * vec2(1., 1.75)) - .60); d *= mix(.16, 1., smoothstep(-.012, .012, w + (n2 - .5) * .03)); }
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
`,floorV:`#version 300 es
precision highp float;
layout(location=0) in vec2 aQ;
uniform mat4 uVP;
uniform vec2 uC;
uniform float uExt;
out vec2 vW;
void main() { vW = uC + aQ * uExt; gl_Position = uVP * vec4(vW, 0., 1.); }
`,floorF:`#version 300 es
precision highp float;
in vec2 vW;
out vec4 o;
uniform vec3 uEyeW, uLTop, uLNear, uLFar, uLFront, uMove;
uniform vec2 uRes, uC;
uniform float uTime, uWetF, uHasRefl;
uniform vec4 uMudW;
uniform sampler2D uNoise, uRefl, uFloorMap, uMap;
uniform vec4 uMapT;
uniform vec4 uMapS;
uniform vec4 uMapK;
uniform vec4 uTown[8];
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
if (uPool > 0.) {
float hb = 0.; for (int i = -1; i < 2; i += 2) { vec2 d = q - vec2(2.25, float(i) * .62); float r = length(d), an = (d.y - float(i) * .03 * d.x) / max(d.x, .05); hb += step(0., d.x) * smoothstep(.62, .04, abs(an)) * smoothstep(.7, 3.2, r) * exp(-r * .20) * (.75 + .5 * smoothstep(.22, .0, abs(an))); }
vec3 pa = mix(vec3(.026), alb, .30) * (.80 + .5 * a.r); col += uPool * hb * vec3(.92, .96, 1.) * (pa * 2.7 + .008 * (1. - pud * .7)) * exp(-max(dist - 14., 0.) * .06);
}
if (uMapK.x > 0.) {
vec2 w = mat2(uMapT.x, uMapT.y, -uMapT.y, uMapT.x) * vW + uMapT.zw, uv = (w - uMapS.xy) * uMapS.zw; vec3 e = vec3(0.); float px = length(fwidth(w)) * .7, far = exp(-dist / uMapK.z);
if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
vec2 t = texture(uMap, uv).rg; float d = t.r * t.r * 6., hw = uMapK.w, lw = max(px, .02);
float core = (1. - smoothstep(hw - lw, hw + lw, d)) * min(1., hw * 2. / lw), run = fract(t.g * 7. - uMapK.y), pulse = smoothstep(.86, 1., run) * smoothstep(1., .995, run);
e += vec3(5.2, .03, .035) * core * (.55 + 1.6 * pulse) + vec3(5., 4.6, 4.6) * core * pulse * .5 + vec3(1., .006, .008) * (.34 * exp(-d * 2.6) + .10 * exp(-d * .8)) * smoothstep(1., .55, t.r);
}
for (int i = 0; i < 8; i++) { float d = length(w - uTown[i].xy), k = uTown[i].z, r = 1.15 + .55 * k, lw = max(px, .015); if (d > 7.) continue;
float rr = 1. - smoothstep(.13 - lw, .13 + lw, abs(d - r)), wr = 1. - smoothstep(.035 - lw, .035 + lw, abs(d - r + .30)); e = mix(e, vec3(0.), smoothstep(r + .02, r - .1, d) * .85);
e += vec3(4.6, .03, .035) * rr * (.45 + 1.1 * k) + vec3(3.2) * wr * (.30 + k) * min(1., .07 / lw); float c = fract(uTown[i].w), q2 = r + c * 5.; e += k * step(.001, uTown[i].w) * vec3(3., .02, .03) * (1. - c) * (1. - c) * exp(-pow((d - q2) * 5., 2.)); }
float shade = mix(1., clamp(sky * 1.25, 0., 1.), inb); col += e * uMapK.x * far * shade * (.80 + .28 * (c.r - .5) + .2 * (g.b - .5)) * mix(1., .72, pud * .5);
}
o = vec4(col, 1.);
}
`,quadV:`#version 300 es
precision highp float;
layout(location=0) in vec2 aQ;
out vec2 vU;
void main() { vU = aQ * .5 + .5; gl_Position = vec4(aQ, 0., 1.); }
`,bgF:`#version 300 es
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
c += vec3(.010, .0098, .0105) * uHaze.y * exp(-abs(r.z + .01) * 9.);
o = vec4(c, 1.);
}
`,downF:`#version 300 es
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
`,upF:`#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform sampler2D uT;
uniform vec2 uPx;
uniform float uK;
vec3 s(vec2 d) { return textureLod(uT, vU + d * uPx, 0.).rgb; }
void main() { o = vec4((s(vec2(0.)) * 4. + (s(vec2(-1., 0.)) + s(vec2(1., 0.)) + s(vec2(0., -1.)) + s(vec2(0., 1.))) * 2. + s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) / 16. * uK, 1.); }
`,finalF:`#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform sampler2D uT, uBloom;
uniform vec4 uFx;
uniform vec2 uSize;
uniform float uTime, uWhite;
uniform vec4 uFlare[2];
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
o = vec4(c * uFx.w, 1.);
}
`,clothF:`#version 300 es
precision highp float;
in vec2 vU;
out vec4 o;
uniform vec4 uView;
uniform vec4 uPrint;
uniform float uFold;
uniform sampler2D uNoise, uBadge;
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
`},nt=[0,0,0];function Fe(s,l,e,w,d,N,F,E,U){var ne=Math.abs(s-w)-F,B=Math.abs(l-d)-E,j=Math.abs(e-N)-U;return Math.hypot(Math.max(ne,0),Math.max(B,0),Math.max(j,0))+Math.min(Math.max(ne,B,j),0)}function V(s,l,e){var w=Math.abs(l),d=Math.max(Fe(s,l,e,.82,0,.9,1.585,.905,.4),e-(1.305-.036*Math.max(s-1,0)-.12*Math.max(s-1.9,0)-.06*w*w)),N=Math.max(Fe(s,l,e,.15,0,1.45,.92,.87,.41),(s-1.045)*.582+(e-1.292)*.813+.1*w*w/.5625,w-(.872-.33*Math.max(e-1.24,0))),F=Math.max(Fe(s,l,e,-1.94,0,1.46,1.03,.915,.53),(-s-2.7)*.68+(e-1.99)*.73),E=Math.min(Fe(s,l,e,2.4,0,.69,.22,.93,.15),Fe(s,l,e,2.48,0,1.03,.05,.68,.19)),U=Math.max(Math.hypot(s-Ne,e-J)-.415,Math.abs(w-.8)-.145),ne=Math.max(Math.hypot(s-Z,e-J)-.415,Math.abs(w-.8)-.145);return Math.min(d,N,F,E,U,ne)}function De(s,l){var e=s.getContext("webgl2",{failIfMajorPerformanceCaveat:!l.anyGpu,antialias:!1,alpha:!1,depth:!1,stencil:!1,powerPreference:"high-performance",preserveDrawingBuffer:!!l.keep});if(!e)return null;var w=!!(e.getExtension("EXT_color_buffer_float")||e.getExtension("EXT_color_buffer_half_float"));e.getExtension("OES_texture_float_linear");var d=e.getExtension("EXT_texture_filter_anisotropic"),N=e.getExtension("KHR_parallel_shader_compile"),F={},E=l.model,U={gl:e,lost:!1};s.addEventListener("webglcontextlost",function(r){r.preventDefault(),U.lost=!0,l.onLost&&l.onLost()});function ne(r,n,f){var o=e.createShader(r);return e.shaderSource(o,n.replace("#version 300 es",`#version 300 es
`+f).replace("//LIGHT",m.light)),e.compileShader(o),o}function B(r,n,f,o){var h=e.createProgram(),x=ne(e.VERTEX_SHADER,n,o||""),R=ne(e.FRAGMENT_SHADER,f,o||"");e.attachShader(h,x),e.attachShader(h,R),e.linkProgram(h),F[r]={p:h,a:x,b:R,u:{},ok:!1}}B("ute",m.uteV,m.uteF,`#define SUDS
`),B("glass",m.uteV,m.glassF,`#define SUDS
`),B("floor",m.floorV,m.floorF),B("bg",m.quadV,m.bgF),B("down",m.quadV,m.downF),B("up",m.quadV,m.upF),B("final",m.quadV,m.finalF),B("cloth",m.quadV,m.clothF),U.compiled=function(){if(!N)return!0;for(var r in F)if(!e.getProgramParameter(F[r].p,N.COMPLETION_STATUS_KHR))return!1;return!0};function j(r){var n=F[r];if(!n.ok){if(!e.getProgramParameter(n.p,e.LINK_STATUS))throw new Error(r+": "+(e.getShaderInfoLog(n.a)||"")+(e.getShaderInfoLog(n.b)||"")+(e.getProgramInfoLog(n.p)||""));for(var f=e.getProgramParameter(n.p,e.ACTIVE_UNIFORMS),o=0;o<f;o++){var h=e.getActiveUniform(n.p,o);n.u[h.name]={l:e.getUniformLocation(n.p,h.name),t:h.type}}n.ok=!0}return e.useProgram(n.p),n}function p(r,n,f){var o=r.u[n];if(o)switch(o.t){case e.FLOAT:e.uniform1f(o.l,f);break;case e.FLOAT_VEC2:e.uniform2fv(o.l,f);break;case e.FLOAT_VEC3:e.uniform3fv(o.l,f);break;case e.FLOAT_VEC4:e.uniform4fv(o.l,f);break;case e.FLOAT_MAT4:e.uniformMatrix4fv(o.l,!1,f);break;default:e.uniform1i(o.l,f)}}var xe={};Object.keys(E.groups).forEach(function(r){var n=E.groups[r],f=e.createVertexArray(),o=e.createBuffer(),h=e.createBuffer();e.bindVertexArray(f),e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,n.v,e.STATIC_DRAW),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,h),e.bufferData(e.ELEMENT_ARRAY_BUFFER,n.i,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.UNSIGNED_SHORT,!1,20,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,2,e.UNSIGNED_SHORT,!1,20,8),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,4,e.UNSIGNED_BYTE,!0,20,12),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,2,e.UNSIGNED_BYTE,!0,20,16),xe[r]={vao:f,lo:n.lo,n0:n.n0,n1:n.n1,ng:n.ng}});var ve=e.createVertexArray(),Te=e.createBuffer();e.bindVertexArray(ve),e.bindBuffer(e.ARRAY_BUFFER,Te),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null);function le(r,n,f,o,h,x){x=x||{};var R=e.createTexture();return e.bindTexture(e.TEXTURE_2D,R),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,f,r,n,0,o,e.UNSIGNED_BYTE,h),ue(x),R}function ue(r){var n=r.repeat?e.REPEAT:e.CLAMP_TO_EDGE;e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),r.mip?(e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),d&&e.texParameterf(e.TEXTURE_2D,d.TEXTURE_MAX_ANISOTROPY_EXT,8)):e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR)}function Pe(r){var n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r),ue({mip:!0}),n}var G={noise:le(256,256,e.RGBA,e.RGBA,l.noise||I(256),{repeat:!0,mip:!0}),lines:le(E.meta.lines[0],E.meta.lines[1],e.RGBA,e.RGBA,E.lines),floor:le(E.meta.floor[0],E.meta.floor[1],e.RG8,e.RG,E.floor),black:le(1,1,e.RGBA,e.RGBA,new Uint8Array([0,0,0,0]))},be=E.nmaps.map(function(r){var n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texImage2D(e.TEXTURE_2D,0,e.RG16F,r.w,r.h,0,e.RG,e.HALF_FLOAT,r.d),ue({mip:w}),n});G.badge=l.badge?Pe(l.badge):G.black;var ae=document.createElement("canvas");ae.width=512,ae.height=184;var k=ae.getContext("2d");k.fillStyle="#050505",k.fillRect(0,0,512,184),k.strokeStyle="#d8d8d8",k.lineWidth=5,k.beginPath(),k.roundRect?k.roundRect(9,9,494,166,18):k.rect(9,9,494,166),k.stroke(),k.fillStyle="#f2f2f2",k.textAlign="center",k.textBaseline="middle",k.font="700 "+(l.plateSize||124)+'px Archivo, "Arial Narrow", Arial, sans-serif';try{k.fontStretch="condensed"}catch(r){}k.fillText(l.plate||"JARRAD",256,99,440),G.plate=Pe(ae);var T=512,L=256,W=new Uint8Array(T*L*4);G.mask=le(T,L,e.RGBA,e.RGBA,W);var $=!1,ce=0,c=null,re=w?e.RGBA16F:e.RGBA8,q=w?e.HALF_FLOAT:e.UNSIGNED_BYTE;function S(r,n,f,o){var h=e.createTexture();e.bindTexture(e.TEXTURE_2D,h),e.texImage2D(e.TEXTURE_2D,0,re,r,n,0,e.RGBA,q,null),ue({}),o&&e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR);var x=e.createFramebuffer(),R=null;return e.bindFramebuffer(e.FRAMEBUFFER,x),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,h,0),f&&(R=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,R),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,r,n),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,R)),{t:h,f:x,d:R,w:r,h:n}}function K(r){r&&(r.t&&e.deleteTexture(r.t),r.d&&e.deleteRenderbuffer(r.d),r.c&&e.deleteRenderbuffer(r.c),e.deleteFramebuffer(r.f))}function ee(r,n,f){var o=e.createFramebuffer(),h=e.createRenderbuffer(),x=e.createRenderbuffer();e.bindFramebuffer(e.FRAMEBUFFER,o),e.bindRenderbuffer(e.RENDERBUFFER,h),e.renderbufferStorageMultisample(e.RENDERBUFFER,f,re,r,n),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,h),e.bindRenderbuffer(e.RENDERBUFFER,x),e.renderbufferStorageMultisample(e.RENDERBUFFER,f,e.DEPTH_COMPONENT24,r,n),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,x);var R=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;return{f:o,c:h,d:x,ok:R}}U.size=function(r,n,f){var o=Math.max(2,Math.round(r*f.scale)),h=Math.max(2,Math.round(n*f.scale));if(!(c&&c.w===o&&c.h===h&&c.cw===r&&c.ch===n&&c.key===f.msaa+"/"+f.refl)){c&&(K(c.main),K(c.ms),K(c.refl),c.bloom.forEach(K)),s.width=r,s.height=n;var x=e.getInternalformatParameter(e.RENDERBUFFER,re,e.SAMPLES),R=Math.min(f.msaa,x&&x.length?x[0]:0);c={w:o,h,cw:r,ch:n,key:f.msaa+"/"+f.refl},c.main=S(o,h,R<2),c.ms=R>1?ee(o,h,R):null,c.ms&&!c.ms.ok&&(K(c.ms),K(c.main),c.ms=null,c.main=S(o,h,!0)),c.refl=f.refl?S(Math.max(2,Math.round(o*f.refl)),Math.max(2,Math.round(h*f.refl)),!0,!0):null,c.bloom=[];for(var _=o,Y=h,ye=0;ye<6;ye++)_=Math.max(2,_>>1),Y=Math.max(2,Y>>1),c.bloom.push(S(_,Y))}};function O(r,n,f,o){r.u[n]&&(e.activeTexture(e.TEXTURE0+f),e.bindTexture(e.TEXTURE_2D,o),e.uniform1i(r.u[n].l,f))}function ge(r,n){["uTopC","uNearC","uFarC","uFrontC","uFill","uRingRed","uRingWht","uLTop","uLNear","uLFar","uLFront","uLBack","uSweep","uTime","uDirt","uSuds","uPolish","uTorch","uBeads","uLamps","uGlow","uPaint","uPaint2","uMetal","uMove","uHaze","uMudW","uWetF","uMaskK","uPool","uExt"].forEach(function(f){n[f]!==void 0&&p(r,f,n[f])}),p(r,"uRingP",n.ring.p),p(r,"uRingN",n.ring.n),p(r,"uRingR",n.ring.r)}var ze=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function ie(r,n,f,o){var h=Math.cos(f),x=Math.sin(f),R=Math.cos(o),_=Math.sin(o);return new Float32Array([h*R,x*R,-_,0,-x,h,0,0,h*_,x*_,R,0,r,n,J,1])}function me(r,n,f,o,h,x){p(r,"uVP",f),p(r,"uStep",E.meta.step),p(r,"uFlip",o);function R(_,Y,ye,Me){var Ee=xe[_],We=x?Ee.ng:h?Ee.n1:Ee.n0,Ve=x?Ee.n0+Ee.n1:h?Ee.n0:0;We&&(e.bindVertexArray(Ee.vao),p(r,"uLo",Ee.lo),p(r,"uSide",Y),p(r,"uModel",ye),p(r,"uWheel",Me),e.frontFace(Y*o>0?e.CCW:e.CW),e.drawElements(e.TRIANGLES,We,e.UNSIGNED_SHORT,Ve*2))}R("half",1,ze,0),R("half",-1,ze,0),!x&&(R("one",1,ze,0),[[Ne,1],[Ne,-1],[Z,1],[Z,-1]].forEach(function(_){var Y=_[0]===Ne?n.steer:0;R("wheel",_[1],ie(_[0],_[1]*Le,Y,n.spin),1),R("caliper",_[1],ie(_[0],_[1]*Le,Y,0),1)}))}function pe(r){O(r,"uNoise",0,G.noise),O(r,"uLines",1,G.lines),O(r,"uMask",2,G.mask),O(r,"uBadge",3,G.badge),O(r,"uPlate",4,G.plate),O(r,"uNs",6,be[0]),O(r,"uNt",7,be[1]),O(r,"uNf",8,be[2])}function z(r){e.bindVertexArray(ve),e.drawArrays(e.TRIANGLE_STRIP,0,4)}var b=null;U.camera=function(r){var n=c.w/c.h,f=et(r.eye,r.tgt,r.roll||0),o=Ce(r.fov*Math.PI/180,n,r.near||.08,r.far||60,r.sx||0,r.sy||0);return b={v:f,p:o,vp:Ae(o,f.m),eye:r.eye},b},U.draw=function(r){if(!(U.lost||!c)){var n,f;U.camera(r.cam),$&&(e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,G.mask),e.texSubImage2D(e.TEXTURE_2D,0,0,0,T,L,e.RGBA,e.UNSIGNED_BYTE,W),$=!1);var o=[b.eye[0]-r.uMove[0],b.eye[1]-r.uMove[1],b.eye[2]];e.disable(e.BLEND),e.enable(e.CULL_FACE),e.cullFace(e.BACK),e.depthFunc(e.LEQUAL),c.refl&&r.refl!==!1&&(e.bindFramebuffer(e.FRAMEBUFFER,c.refl.f),e.viewport(0,0,c.refl.w,c.refl.h),e.clearColor(0,0,0,0),e.enable(e.DEPTH_TEST),e.depthMask(!0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),n=j("ute"),ge(n,r),pe(n),p(n,"uEye",[o[0],o[1],-o[2]]),me(n,r,b.vp,-1,1,!1),e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,c.refl.t),e.generateMipmap(e.TEXTURE_2D)),e.bindFramebuffer(e.FRAMEBUFFER,c.ms?c.ms.f:c.main.f),e.viewport(0,0,c.w,c.h),e.clearColor(0,0,0,1),e.depthMask(!0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.disable(e.DEPTH_TEST),e.frontFace(e.CCW),e.disable(e.CULL_FACE),n=j("bg"),ge(n,r);var h=b.v.x,x=b.v.y,R=b.v.z,_=b.p;p(n,"uEyeW",b.eye),p(n,"uRx",[h[0]/_[0],h[1]/_[0],h[2]/_[0]]),p(n,"uRy",[x[0]/_[5],x[1]/_[5],x[2]/_[5]]),p(n,"uRz",[0,1,2].map(function(Y){return h[Y]*_[8]/_[0]+x[Y]*_[9]/_[5]-R[Y]})),z(n),e.enable(e.DEPTH_TEST),e.enable(e.CULL_FACE),n=j("ute"),ge(n,r),pe(n),p(n,"uEye",o),me(n,r,b.vp,1,r.lod?1:0,!1),e.disable(e.CULL_FACE),n=j("floor"),ge(n,r),p(n,"uVP",b.vp),p(n,"uEyeW",b.eye),p(n,"uC",r.floorC||[0,0]),p(n,"uRes",[c.w,c.h]),p(n,"uHasRefl",c.refl&&r.refl!==!1?1:0),["uTopC","uNearC","uFarC","uFrontC"].forEach(function(Y){var ye=r.floorLamps===void 0?.06:r.floorLamps;p(n,Y,[r[Y][0]*ye,r[Y][1]*ye,r[Y][2]*ye])}),O(n,"uNoise",0,G.noise),O(n,"uFloorMap",1,G.floor),O(n,"uRefl",5,c.refl?c.refl.t:G.black),O(n,"uMap",6,G.map||G.black),p(n,"uMapK",r.uMapK||[0,0,1,1]),r.uMapK&&r.uMapK[0]>0&&(p(n,"uMapT",r.uMapT),p(n,"uMapS",r.uMapS),p(n,"uTown[0]",r.uTown)),z(n),e.enable(e.CULL_FACE),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.depthMask(!1),n=j("glass"),ge(n,r),pe(n),p(n,"uEye",o),e.cullFace(e.FRONT),me(n,r,b.vp,1,0,!0),e.cullFace(e.BACK),me(n,r,b.vp,1,0,!0),e.depthMask(!0),e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.frontFace(e.CCW),oe(r)}};function oe(r){var n,f;c.ms&&(e.bindFramebuffer(e.READ_FRAMEBUFFER,c.ms.f),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,c.main.f),e.blitFramebuffer(0,0,c.w,c.h,0,0,c.w,c.h,e.COLOR_BUFFER_BIT,e.NEAREST),e.invalidateFramebuffer&&e.invalidateFramebuffer(e.READ_FRAMEBUFFER,[e.COLOR_ATTACHMENT0,e.DEPTH_ATTACHMENT])),n=j("down");var o=c.main;for(f=0;f<c.bloom.length;f++){var h=c.bloom[f];e.bindFramebuffer(e.FRAMEBUFFER,h.f),e.viewport(0,0,h.w,h.h),O(n,"uT",0,o.t),p(n,"uPx",[1/o.w,1/o.h]),p(n,"uFirst",f?0:1),z(n),o=h}for(n=j("up"),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),f=c.bloom.length-1;f>0;f--){var x=c.bloom[f-1];e.bindFramebuffer(e.FRAMEBUFFER,x.f),e.viewport(0,0,x.w,x.h),O(n,"uT",0,c.bloom[f].t),p(n,"uPx",[1/c.bloom[f].w,1/c.bloom[f].h]),p(n,"uK",.82),z(n)}e.disable(e.BLEND),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,c.cw,c.ch),n=j("final"),O(n,"uT",0,c.main.t),O(n,"uBloom",1,c.bloom[0].t),p(n,"uFx",r.uFx),p(n,"uFlare[0]",r.uFlare||[0,0,0,1,0,0,0,1]),p(n,"uSize",[c.cw,c.ch]),p(n,"uTime",r.uTime),p(n,"uWhite",r.uWhite||0),z(n)}U.cloth=function(r){if(!(U.lost||!c)){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.frontFace(e.CCW),e.bindFramebuffer(e.FRAMEBUFFER,c.ms?c.ms.f:c.main.f),e.viewport(0,0,c.w,c.h);var n=j("cloth");p(n,"uView",[c.w/c.h,r.uTime,r.light[0],r.light[1]]),p(n,"uPrint",r.print),p(n,"uFold",r.fold),O(n,"uNoise",0,G.noise),O(n,"uBadge",3,G.print||G.badge),z(n),oe(r)}},U.image=function(r,n,f){if(G[r]&&G[r]!==G.black&&e.deleteTexture(G[r]),!f){G[r]=Pe(n);return}var o=G[r]=e.createTexture();e.bindTexture(e.TEXTURE_2D,o),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,n),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),ue({})},U.ray=function(r,n,f){var o=b.p,h=b.v,x=(r+o[8])/o[0],R=(n+o[9])/o[5];return{o:[b.eye[0]-f.uMove[0],b.eye[1]-f.uMove[1],b.eye[2]],d:Ge([h.x[0]*x+h.y[0]*R-h.z[0],h.x[1]*x+h.y[1]*R-h.z[1],h.x[2]*x+h.y[2]*R-h.z[2]])}},U.hit=function(r,n,f){if(!b)return null;for(var o=U.ray(r,n,f),h=.2,x=[0,0,0],R=0;R<90;R++){x=[o.o[0]+o.d[0]*h,o.o[1]+o.d[1]*h,o.o[2]+o.d[2]*h];var _=V(x[0],x[1],x[2]);if(_<.004){var Y=.01,ye=Ge([V(x[0]+Y,x[1],x[2])-V(x[0]-Y,x[1],x[2]),V(x[0],x[1]+Y,x[2])-V(x[0],x[1]-Y,x[2]),V(x[0],x[1],x[2]+Y)-V(x[0],x[1],x[2]-Y)]);return{p:x,n:ye}}if(h+=_*.92,h>24)break}return null};function X(r,n,f,o,h,x){for(var R=Math.max(0,Math.floor((n-o)*T)),_=Math.min(T-1,Math.ceil((n+o)*T)),Y=Math.max(0,Math.floor((f-h)*L)),ye=Math.min(L-1,Math.ceil((f+h)*L)),Me=Y;Me<=ye;Me++)for(var Ee=R;Ee<=_;Ee++){var We=((Ee+.5)/T-n)/o,Ve=((Me+.5)/L-f)/h,Ke=We*We+Ve*Ve;if(Ke<1){var Be=(Me*T+Ee)*4+r,Ye=1-Ke;if(Ye=Math.min(1,Ye*2.2)*x*255,W[Be]<255){var He=Math.min(255,W[Be]+Ye);r<2&&(ce+=(He-W[Be])/255),W[Be]=He}}}}return U.wipe=function(r,n){var f=r.p,o=r.n.map(function(_){return _*_}),h=(f[0]+3.1)/6,x=f[2]/2.3,R=function(_){return _>.12?Math.min(1,_*1.7):0};X(r.n[1]>0?0:1,h,x,n/6,n/2.3,R(o[1])),o[2]>.12&&X(2,h,(f[1]+1.15)/2.3,n/6,n/2.3,R(o[2])),o[0]>.12&&X(3,(f[1]+1.15)/4.6+(r.n[0]>0?.5:0),x,n/4.6,n/2.3,R(o[0])),$=!0},U.cleaned=function(r){var n=r.p,f=r.n.map(function(R){return R*R*R*R}),o=f[0]+f[1]+f[2],h=n[2]/2.3;function x(R,_,Y){return W[(Oe(Math.floor(Y*L),0,L-1)*T+Oe(Math.floor(_*T),0,T-1))*4+R]/255}return(x(r.n[1]>0?0:1,(n[0]+3.1)/6,h)*f[1]+x(2,(n[0]+3.1)/6,(n[1]+1.15)/2.3)*f[2]+x(3,(n[1]+1.15)/4.6+(r.n[0]>0?.5:0),h)*f[0])/o},U.wiped=function(){return ce/(T*L)},U.unwipe=function(){W.fill(0),ce=0,$=!0},U.pixels=function(){return[c.w,c.h]},U}function he(){return{cam:{eye:[6.3,3.9,1.35],tgt:[0,0,.98],fov:30,sx:0,sy:0},uTime:0,uMove:[0,0,0],spin:0,steer:0,lod:0,floorC:[0,0],uPaint:[.8,.8,.79],uPaint2:[.8,.8,.79],uMetal:[0,0,-9,.01],uLTop:[3.1,3.1,3.12],uLNear:[.85,.85,.87],uLFar:[.55,.55,.56],uLFront:[1.1,1.1,1.12],uLBack:[1.2,.03,.03],uTopC:[8,8,8.1],uNearC:[6,6,6.1],uFarC:[3.2,3.2,3.3],uFrontC:[5,5,5.1],uFill:[.03,.03,.034],ring:{p:[-3,-1.9,2.25],n:[.845,.535,0],r:2.25},uRingRed:[5.2,.02,.03],uRingWht:[5,5,5],uHaze:[1,1,0],uSweep:[9,.3,0,.05],uDirt:[0,0,9,0],uSuds:[9,1.6,0,0],uPolish:[0,0,9,0],uTorch:[0,0,0,0],uBeads:[0,0,1,0],uLamps:[7,0,0,0],uGlow:[.5,0,0],uMudW:[0,0,0,0],uWetF:1,uMaskK:1,uPool:0,uExt:15,uFx:[1,.055,.55,1],uWhite:0}}function _e(s){function l(){return fetch(s).then(function(e){if(!e.ok)throw new Error("model "+e.status);return new Response(e.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()}).then(function(e){return{model:tt(e),noise:I(256)}})}return new Promise(function(e,w){var d,N;try{N=URL.createObjectURL(new Blob(["var decode="+tt+";var noiseTexture="+I+';onmessage=function(e){fetch(e.data).then(function(r){if(!r.ok)throw new Error("model "+r.status);return new Response(r.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()}).then(function(b){var o={model:decode(b),noise:noiseTexture(256)},t=[o.noise.buffer,o.model.lines.buffer,o.model.floor.buffer];o.model.nmaps.forEach(function(m){t.push(m.d.buffer)});for(var k in o.model.groups){t.push(o.model.groups[k].v,o.model.groups[k].i.buffer)}postMessage(o,t)}).catch(function(x){postMessage({error:String(x)})})}'],{type:"text/javascript"})),d=new Worker(N)}catch(E){l().then(e,w);return}function F(){d.terminate(),URL.revokeObjectURL(N)}d.onmessage=function(E){F(),E.data.error?l().then(e,w):e(E.data)},d.onerror=function(E){E.preventDefault&&E.preventDefault(),F(),l().then(e,w)},d.postMessage(new URL(s,location.href).href)})}window.DBJScene={create:De,unpack:_e,decode:tt,studio:he,mix:g,clamp:Oe,smooth:te}})(),(function(){"use strict";var Ne=window.DBJScene,Z=Ne.clamp,J=Ne.mix,Le=Ne.smooth,Ce=Math.PI/180;function ke(g){return g*g*g*(g*(g*6-15)+10)}function $e(g){return g<0?0:g>1?1:g*g*(3-2*g)}var Ue={az:31,el:-1,fov:31,tx:-.15,ty:0,tz:1.3,fw:6.6,fh:4.5,x0:0,y0:.08,x1:1,y1:.76,dust:0,mud:0,wash:-4,wet:0,mask:0,suds:0,sudsX:-4.7,sudsW:1.9,black:0,haze:0,swirl:0,tape:-.98,tapeOn:0,torch:0,beads:0,slide:0,cabin:0,own:0,run:7,head:0,spots:0,bar:0,tail:.5,pool:0,ra:32,rd:3.55,rx:0,rz:2.25,ring:1,lamps:1,floor:.06,haze2:1,move:0,spin:0,steer:0,bloom:.055,vig:.55,expo:1,fade:1,map:0,high:0,cloth:0,fin:0,sl:0,sr:0,sb:0,px:0,py:0,ps:1,pt:0},Ge={hero:[{at:0,dust:1,mud:1,mask:1,wash:9,sudsX:2.6,tape:.86,fw:7.4,fh:4.35,tz:1.42,y0:.05,y1:.73,p:{az:24,el:.5,fov:40,tx:.25,tz:1.75,fw:4.7,fh:4.7,y0:.07,y1:.55,ra:25}}],dirt:[{at:0,dust:1,mud:1,wash:9,sudsX:2.6,tape:.86,az:48,el:-1,fov:34,tx:.85,ty:.55,tz:.82,fw:2.9,fh:1.9,x0:.4,y0:.1,x1:1,y1:.95,ra:52,rd:3.2,p:{fw:2.1,fh:1.9,x0:0,x1:1,y0:.08,y1:.56,tx:1.05}},{at:1,dust:1,mud:1,wash:9,sudsX:2.6,tape:.86,az:74,el:2,fov:34,tx:.15,ty:.55,tz:.88,fw:3.4,fh:2,x0:.4,y0:.1,x1:1,y1:.95,ra:74,rd:3.4,p:{fw:2.4,fh:1.9,x0:0,x1:1,y0:.08,y1:.56,tx:.2}}],wash:[{at:0,dust:1,mud:1,wash:3.1,wet:1,suds:1,sudsX:2.5,tape:.86,az:70,el:5,fov:34,tx:.7,tz:1.05,fw:5,fh:2.6,x0:0,y0:.08,x1:.62,y1:.95,ra:66,rd:3.6,p:{az:52,fw:3.6,fh:3,x0:0,x1:1,y0:.08,y1:.55}},{at:1,dust:1,mud:1,wash:-4,wet:1,suds:1,sudsX:-4.7,tape:.86,az:104,el:3,fov:34,tx:-.55,tz:1.05,fw:5.8,fh:2.6,x0:0,y0:.08,x1:.62,y1:.95,ra:100,rd:3.6,p:{az:122,fw:3.8,fh:3,x0:0,x1:1,y0:.08,y1:.55}}],polish:[{at:0,black:1,haze:1,swirl:1,tape:.86,tapeOn:1,torch:1,az:27,el:25,fov:34,tx:1.52,ty:.05,tz:1.18,fw:2.35,fh:1.45,x0:.36,y0:.1,x1:1,y1:.96,ra:27,rd:3.6,p:{az:20,el:30,fw:1.95,fh:1.7,x0:0,x1:1,y0:.08,y1:.55}},{at:.22,black:1,haze:1,swirl:1,tape:0,tapeOn:1,torch:1,az:26,el:25,fov:34,tx:1.52,ty:.05,tz:1.18,fw:2.2,fh:1.4,x0:.36,y0:.1,x1:1,y1:.96,ra:27,rd:3.6,p:{az:20,el:30,fw:1.85,fh:1.6,x0:0,x1:1,y0:.08,y1:.55}},{at:.76,black:1,haze:1,swirl:1,tape:0,tapeOn:1,torch:1,az:21,el:24,fov:34,tx:1.52,ty:.05,tz:1.18,fw:2.1,fh:1.35,x0:.36,y0:.1,x1:1,y1:.96,ra:24,rd:3.6,p:{az:16,el:29,fw:1.8,fh:1.55,x0:0,x1:1,y0:.08,y1:.55}},{at:1,black:1,haze:1,swirl:1,tape:-.98,tapeOn:1,torch:1,az:19,el:23,fov:34,tx:1.52,ty:.05,tz:1.18,fw:2.1,fh:1.35,x0:.36,y0:.1,x1:1,y1:.96,ra:24,rd:3.6,p:{az:14,el:28,fw:1.8,fh:1.55,x0:0,x1:1,y0:.08,y1:.55}}],beads:[{at:0,black:1,beads:1,slide:0,az:34,el:17,fov:30,tx:1.62,ty:.22,tz:1.17,fw:1.25,fh:.8,x0:0,y0:.05,x1:.66,y1:.98,ra:30,rd:3.6,p:{fw:.95,fh:.8,x0:0,x1:1,y0:.06,y1:.58}},{at:1,black:1,beads:1,slide:-2.6,az:24,el:21,fov:30,tx:1.55,ty:.12,tz:1.18,fw:1.15,fh:.75,x0:0,y0:.05,x1:.66,y1:.98,ra:24,rd:3.6,p:{fw:.9,fh:.75,x0:0,x1:1,y0:.06,y1:.58}}],inside:[{at:0,cabin:4.2,az:66,el:5,fov:28,tx:.12,ty:.3,tz:1.42,fw:2.3,fh:1.35,x0:.36,y0:.1,x1:1,y1:.95,ra:66,rd:3.6,p:{fw:1.8,fh:1.6,x0:0,x1:1,y0:.08,y1:.55}},{at:1,cabin:4.8,az:86,el:4,fov:28,tx:.02,ty:.3,tz:1.42,fw:2.05,fh:1.2,x0:.36,y0:.1,x1:1,y1:.95,ra:84,rd:3.6,p:{fw:1.65,fh:1.45,x0:0,x1:1,y0:.08,y1:.55}}],done:[{at:0,own:1,run:9,head:7,spots:5,az:36,el:1,fov:31,tx:-.1,tz:1.35,fw:6.6,fh:4.4,x0:.02,y0:.07,x1:.7,y1:.95,ra:36,p:{az:27,fov:40,tx:.2,tz:1.7,fw:4.8,fh:4.6,x0:0,x1:1,y0:.07,y1:.55}},{at:1,own:1,run:9,head:7,spots:5,az:26,el:0,fov:31,tx:-.1,tz:1.35,fw:6.4,fh:4.3,x0:.02,y0:.07,x1:.7,y1:.95,ra:28,p:{az:20,fov:40,tx:.2,tz:1.7,fw:4.7,fh:4.6,x0:0,x1:1,y0:.07,y1:.55}}],map:[{at:0,own:1,map:1,high:1,ring:0,lamps:.92,floor:0,haze2:.3,run:9,head:9,spots:5,tail:1.6,pool:.9,vig:.8,az:-90,el:52,fov:34,tx:0,tz:0,fw:44,fh:62,x0:.36,y0:.08,x1:1,y1:.98,p:{high:0,el:54,fov:40,tx:3,fw:36,fh:30,x0:0,x1:1,y0:.09,y1:.6}},{at:1,own:1,map:1,high:0,ring:0,lamps:.92,floor:0,haze2:.3,run:9,head:9,spots:5,tail:1.6,pool:.9,vig:.8,az:-74,el:33,fov:34,tx:0,tz:.5,fw:14,fh:10,x0:.36,y0:.08,x1:1,y1:.95,p:{el:38,fov:40,fw:10.5,fh:12,x0:0,x1:1,y0:.09,y1:.58}}],cloth:[{at:0,cloth:1,own:1,vig:.4,px:-.21,py:.02,ps:.84,pt:.05,p:{px:0,py:.21,ps:.86,pt:.03}},{at:1,cloth:1,own:1,vig:.4,px:-.21,py:.02,ps:.84,pt:.05,p:{px:0,py:.21,ps:.86,pt:.03}}],finale:[{at:0,fin:1,own:1,run:9,head:16,spots:12,bar:0,pool:1.5,az:4,el:-1,fov:31,tx:0,tz:1.35,fw:5.6,fh:4.4,x0:.36,y0:.07,x1:1,y1:.92,ra:2,rd:4,p:{az:4,fov:40,tz:1.75,fw:4.7,fh:4.7,x0:0,x1:1,y0:.07,y1:.56}}]},et=[.006,.006,.007],Ae={white:[[.8,.8,.79],0],black:[et,0],silver:[[.36,.37,.39],.55],grey:[[.06,.064,.072],.5],red:[[.3,.004,.007],.35],blue:[[.008,.032,.15],.5]};function Oe(g){var te=g.canvas,tt=document.documentElement,I=null,m=Ne.studio(),nt=!1,Fe=!!g.manual,V=g.map,De=1,he=1,_e=!1,s=[],l=[],e=Object.keys(Ue),w=0,d=null,N=0,F=0,E=!1,U=null,ne="",B={},j=!!(window.matchMedia&&window.matchMedia("(hover: none)").matches),p={x:0,y:0,sx:0,sy:0,on:!1,cx:0,cy:0},xe=100;function ve(){De=te.clientWidth||window.innerWidth;var t=document.querySelector(".act__pin");he=t&&t.offsetHeight||window.innerHeight,_e=!!(window.matchMedia&&window.matchMedia("(max-aspect-ratio: 82/100), (max-width: 60rem) and (min-height: 32.01rem)").matches);var i=window.pageYOffset||0,a=te.clientHeight||he;s=[],l=[],Array.prototype.forEach.call(document.querySelectorAll("[data-station]"),function(u){var v=u.getAttribute("data-station"),M=Ge[v];if(M){var A=u.getBoundingClientRect();if(A.height){var y=A.top+i,C=A.height,D=y,Q=Math.max(y,y+C-he),P=l[l.length-1],H=M.map(function(de){var fe={},se;for(se in Ue)fe[se]=Ue[se];for(se in de)se!=="p"&&(fe[se]=de[se]);if(_e&&de.p)for(se in de.p)fe[se]=de.p[se];return le(u,v,fe),fe.y0=fe.y0*he/a,fe.y1=fe.y1*he/a,{y:D+de.at*(Q-D),v:fe,s:v}});if(P&&y-P.bottom>4){var Re=s[s.length-1];P.bottom>Re.y&&s.push({y:P.bottom,v:Re.v,s:P.name}),s.push({y:Math.max(P.bottom+1,y-he),v:H[0].v,s:v})}s=s.concat(H),l.push({name:v,el:u,top:y,bottom:y+C,a:D,z:Q})}}}),I&&q()}function Te(t,i){for(var a=0,u=0,v=t;v&&v!==i;)a+=v.offsetLeft,u+=v.offsetTop,v=v.offsetParent;return{l:a,t:u,r:a+t.offsetWidth,b:u+t.offsetHeight}}function le(t,i,a){var u=t.querySelector(".nameplate, .act__copy, .reach__copy, .finale__copy"),v=t.querySelector(".act__pin, .reach__pin")||t;if(u){var M=Te(u,v),A=16;i==="hero"?(a.y1=Z((M.t+(M.b-M.t)*(_e?.1:.12))/he,.35,.92),a.sb=_e?.8:0):_e?(a.y1=Z((M.t+A*1.4)/he,.34,.66),a.sb=1):M.l<De*.3?(a.x0=Z((M.r+A*(i==="polish"?-2:1))/De,.2,.5),a.sl=1):(a.x1=Z((M.l-A*(i==="beads"?-3:.5))/De,.5,.8),a.sr=1)}}function ue(t){var i=s.length,a=0;if(!i)return null;if(t<=s[0].y)return s[0].v;if(t>=s[i-1].y)return s[i-1].v;for(;a<i-2&&s[a+1].y<=t;)a++;var u=s[a],v=s[a+1],M=(t-u.y)/Math.max(1,v.y-u.y),A=u.s!==v.s,y=A?ke(M):u.v.tape!==v.v.tape?$e(M):M,C={},D;for(D=0;D<e.length;D++){var Q=e[D];C[Q]=J(u.v[Q],v.v[Q],y)}if(A&&(C.t=M,C.from=u.s,C.to=v.s,u.v.cloth!==v.v.cloth||u.v.map!==v.v.map||u.v.fin!==v.v.fin)){var P=Math.abs(2*M-1);C.fade*=Le(.08,.6,P);var H=M<.5?u.v:v.v;for(D in H)D!=="fade"&&(C[D]=H[D])}return C}function Pe(t){var i=t+he*.5,a;for(a=0;a<l.length;a++)if(i>=l[a].top&&i<l[a].bottom)return l[a];return null}function G(t){for(var i=te.clientHeight||he,a=0;a<l.length;a++)if(l[a].bottom>t+2&&l[a].top<t+i-2)return!0;return!1}var be=Math.min(screen.width,screen.height)<700,ae=be?95e4:23e5,k=be?42e4:6e5,T=be?13e5:36e5,L=4,W=.5,$=0,ce=0,c=5,re=0;function q(){var t=te.clientWidth||De,i=te.clientHeight||he,a=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(ae/(t*i)));Fe&&(a=window.devicePixelRatio||1),g.pixels&&(a=g.pixels),I.size(Math.round(t*a),Math.round(i*a),{scale:1,msaa:L,refl:W}),c=10,Me=null}var S=.016,K=0,ee=0,O=0,ge=!1,ze=0;function ie(t){if(!(Fe||g.pixels)){if(c>0){c--;return}if(S+=(t-S)*.15,t>.11){if(++ze>3){ze=0,ae>k||L>2?(ae=k,L=2,W=.34,re+=2,q(),c=3):g.force||me();return}}else ze=0;if(O>0&&--O===0&&K<.037&&S>K*.9){ge=!0,re=0,ae=ee,q();return}if(t>(ge?.042:.026)?($+=t>.05?3:1,ce=0):($=Math.max(0,$-.34),t<.0185&&ce++),$>14){if($=0,re++,K=S,ee=ae,O=10,ae>k)ae=Math.max(k,ae*.62);else if(L>2)L=2,W=.34;else return;q()}else ce>150&&re===0&&!ge&&ae<T&&(ce=0,ae=Math.min(T,ae*1.35),q())}}function me(){nt=!0,E=!1,g.onFail&&g.onFail()}var pe=!1,z={clean:0,lit:0,done:!1,sweep:-1,demo:-1,touched:!1,idle:0},b={name:"white",from:Ae.white,to:Ae.white,t:1},oe={t:0,on:!1},X={x:1.6,y:-.25,tx:1.6,ty:-.25,held:0},r={x:-.3,y:.35},n=1,f=null,o=null;V&&(o={x:V.towns[0].x,y:V.towns[0].y,yaw:80*Ce,town:0,spin:0,steer:0,zoom:0,ping:0,lit:V.towns.map(function(t,i){return i?0:1})},V.roads.forEach(function(t){t.q=[],t.s=[0];for(var i=0;i<t.p.length;i+=2)t.q.push([t.p[i],t.p[i+1]]);for(i=1;i<t.q.length;i++)t.s.push(t.s[i-1]+Math.hypot(t.q[i][0]-t.q[i-1][0],t.q[i][1]-t.q[i-1][1]));t.l=t.s[t.s.length-1]}));function h(t,i){var a=V.towns.length,u=[],v=[],M=[],A;for(A=0;A<a;A++)u.push(1e9),v.push(null),M.push(A);for(u[t]=0;M.length;){M.sort(function(P,H){return u[P]-u[H]});var y=M.shift();if(y===i)break;V.roads.forEach(function(P){[[P.a,P.b,1],[P.b,P.a,-1]].forEach(function(H){H[0]===y&&u[y]+P.l<u[H[1]]&&(u[H[1]]=u[y]+P.l,v[H[1]]=[P,H[2],y])})})}for(var C=[],D=i,Q=[];D!==t&&v[D];)Q.unshift(v[D]),D=v[D][2];return Q.forEach(function(P){var H=P[1]>0?P[0].q:P[0].q.slice().reverse();C=C.concat(C.length?H.slice(1):H)}),C}function x(t){if(!o||t===o.town&&!f){o&&(o.ping=.001),we();return}var i=f?f.to:o.town,a=h(i,t);if(f&&(o.x=V.towns[i].x,o.y=V.towns[i].y),!(a.length<2)){var u=[0],v;for(v=1;v<a.length;v++)u.push(u[v-1]+Math.hypot(a[v][0]-a[v-1][0],a[v][1]-a[v-1][1]));f={p:a,s:u,l:u[u.length-1],t:0,to:t,d:0},f.T=Z(1.5+f.l*.042,1.9,5),o.town=t,o.ping=0,we()}}function R(t,i){i=Z(i,0,t.l);for(var a=1;a<t.s.length-1&&t.s[a]<i;)a++;var u=(i-t.s[a-1])/Math.max(1e-4,t.s[a]-t.s[a-1]);return[J(t.p[a-1][0],t.p[a][0],u),J(t.p[a-1][1],t.p[a][1],u)]}function _(t){for(;t>Math.PI;)t-=2*Math.PI;for(;t<-Math.PI;)t+=2*Math.PI;return t}function Y(t){if(!o)return!1;var i=!1,a;if(f){f.t+=t/f.T;var u=Z(f.t,0,1),v=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;v=J(v,u*u*(3-2*u),.5);var M=v*f.l,A=R(f,M),y=R(f,M+2.2),C=R(f,M-1.1),D=Math.atan2(y[1]-C[1],y[0]-C[0]),Q=_(D-o.yaw),P=1-Math.exp(-t*(Math.abs(Q)>1.2?9:7));o.yaw=_(o.yaw+Q*P),o.steer+=(Z(Q*1.3,-.5,.5)-o.steer)*(1-Math.exp(-t*8)),o.spin+=(M-f.d)/.415,f.d=M,o.x=A[0],o.y=A[1],o.zoom+=(Le(0,.25,u)*Le(1,.72,u)-o.zoom)*(1-Math.exp(-t*5)),i=!0,f.t>=1&&(f=null,o.ping=.001,g.onArrive&&g.onArrive(o.town))}else Math.abs(o.steer)>.002&&(o.steer*=Math.exp(-t*6),i=!0),o.zoom>.002&&(o.zoom*=Math.exp(-t*4),i=!0),o.ping>0&&(o.ping+=t*.9,o.ping>=1&&(o.ping=0),i=!0);for(a=0;a<o.lit.length;a++){var H=a===o.town?1:0;Math.abs(o.lit[a]-H)>.004&&(o.lit[a]+=(H-o.lit[a])*(1-Math.exp(-t*5)),i=!0)}return i}var ye=null,Me=null,Ee=.66;function We(){Me=[];for(var t=0;t<26;t++)for(var i=0;i<44;i++){var a=I.hit((i+.5)/22-1,1-(t+.5)/13,m);a&&a.p[2]>.3&&Me.push(a)}}function Ve(){Me||We();for(var t=0,i=0;i<Me.length;i++)I.cleaned(Me[i])>.45&&t++;return Me.length?t/Me.length/Ee:0}function Ke(t,i,a){if(!(!I||!U||z.done||z.sweep>=0)){for(var u=te.clientWidth,v=te.clientHeight,M=ye||[t,i],A=Math.hypot(t-M[0],i-M[1]),y=Z(Math.ceil(A/(_e?16:26)),1,14),C=!1,D=1;D<=y;D++){var Q=J(M[0],t,D/y),P=J(M[1],i,D/y),H=I.hit(Q/u*2-1,1-P/v*2,m);H&&(I.wipe(H,Z((a||(j?44:48))/xe,.12,.6)),C=!0)}return ye=[t,i],C&&(z.clean=Z(Ve(),0,1),g.onClean&&g.onClean(z.clean),z.clean>=1&&(z.sweep=0,g.onSpotless&&g.onSpotless()),we()),C}}function Be(){ye=null}function Ye(t){var i=(t.x1-t.x0)*te.clientWidth,a=(t.y1-t.y0)*te.clientHeight,u=te.clientHeight,v=o&&t.map>.5?1+o.zoom*.85*(1-t.high):1,M=xe=Math.min(i/(t.fw*v),a/(t.fh*v)),A=u/M/2/Math.tan(t.fov*Ce/2),y=(t.az+p.sx*(t.map>.5?5:2.6))*Ce,C=(t.el-p.sy*(t.map>.5?3:1.1))*Ce,D=t.tx,Q=t.ty;if(t.map>.5&&o&&(y-=o.yaw,t.high>0)){var P=V.lo[0]+V.size[0]/2,H=V.lo[1]+V.size[1]/2,Re=(P-o.x)*t.high,de=(H-2-o.y)*t.high,fe=Math.cos(-o.yaw),se=Math.sin(-o.yaw);D+=Re*fe-de*se,Q+=Re*se+de*fe}var Xe=Math.max(.12,t.tz+A*Math.sin(C));return{eye:[D+A*Math.cos(C)*Math.cos(y),Q+A*Math.cos(C)*Math.sin(y),Xe],tgt:[D,Q,t.tz],fov:t.fov,sx:1-(t.x0+t.x1),sy:t.y0+t.y1-1,near:Z(A*.05,.05,1.5),far:t.map>.5?Math.max(420,A*2.5):Math.max(60,A*3)}}function He(t,i){return[t[0]*i,t[1]*i,t[2]*i]}var Ie=Ne.studio();function dt(t){var i=t.ra*Ce,a=t.lampK===void 0?1:t.lampK,u=Math.max(t.arr===void 0?t.lamps:t.arr,.004);m.uTime=F%600,m.cam=Ye(t),["uLTop","uLNear","uLFar","uLFront","uTopC","uNearC","uFarC","uFrontC","uFill"].forEach(function(je){m[je]=He(Ie[je],u)}),m.uLBack=He(Ie.uLBack,Math.max(t.ring,.05)),m.ring={p:[-Math.cos(i)*t.rd+t.rx,-Math.sin(i)*t.rd,t.rz],n:[Math.cos(i),Math.sin(i),0],r:2.25},m.uRingRed=He(Ie.uRingRed,t.ring),m.uRingWht=He(Ie.uRingWht,t.ring),m.uHaze=[1,t.haze2,0];var v=t.dust;t.mask>0&&z.done&&(v*=1-t.mask);var M=t.mask;if(m.uMaskK=M,m.uDirt=[v,t.dust>0?t.mud*v/Math.max(t.dust,.001):0,t.wash,t.wet],m.uSweep=[9,.3,0,.05],z.sweep>=0){var A=z.sweep;m.uDirt[2]=Math.min(m.uDirt[2],J(3.4,-3.6,ke(Z(A/.8,0,1)))),m.uSweep=[J(4.2,-4.4,ke(Z((A-.12)/.88,0,1))),.34,9*t.mask,.12]}m.uSuds=[t.sudsX,t.sudsW,t.suds,m.uTime],m.uWetF=t.wet>0?J(1,1.6,t.wet):1;var y=Ae[b.name]||Ae.white,C=b.from,D=b.to;if(m.uMetal=[0,0,-9,.01],t.black>.001?(m.uPaint=et,m.uPaint2=Ie.uPaint,m.uMetal=[0,0,J(3.1,-3.4,t.black),.22]):t.own>.001?b.t<1?(m.uPaint=D[0],m.uPaint2=C[0],m.uMetal=[D[1],C[1],J(3,-1.3,ke(b.t)),.1],m.uSweep=[J(3,-1.3,ke(b.t)),.1,8*Math.sin(Math.PI*b.t),.1]):(m.uPaint=y[0],m.uPaint2=Ie.uPaint,m.uMetal=[y[1],0,J(3.1,-3.4,t.own),.2]):m.uPaint=m.uPaint2=Ie.uPaint,m.uPolish=[t.swirl,t.haze,t.tape,t.tapeOn>.5?1:0],m.uTorch=[X.x,X.y,1.24+.62,t.torch*1.05],m.uBeads=[t.beads,t.slide+F*.05*t.beads,1,0],m.uLamps=[t.run*a,t.head*a,t.spots*a,t.bar*a],m.uPool=t.pool*Math.min(a,2.4),m.uGlow=[t.tail,0,t.cabin],m.floorLamps=t.floor,m.uFx=[t.expo,t.bloom,t.vig,t.fade*n],m.uMove=[t.move,0,0],m.floorC=[t.move*.5,0],m.spin=t.spin+(o?o.spin:0),m.steer=t.steer+(o?o.steer*t.map:0),m.uExt=t.map>.5?150:15,m.lod=re>1||t.map>.5&&t.high>.4?1:0,t.head>.05){var Q=m.cam.eye,P=I.camera(m.cam).vp,H=[],Re;for(Re=-1;Re<2;Re+=2){var de=2.2+t.move,fe=Re*.63,se=.985,Xe=Q[0]-de,qe=Q[1]-fe,Qe=Q[2]-se,Je=Math.hypot(Xe,qe,Qe),Ze=Z(Xe/Je,0,1),Se=P[3]*de+P[7]*fe+P[11]*se+P[15];H.push((P[0]*de+P[4]*fe+P[8]*se+P[12])/Se*.5+.5,(P[1]*de+P[5]*fe+P[9]*se+P[13])/Se*.5+.5,Se>.1?Math.pow(Ze,7)*t.head*Math.min(a,4)*J(.0042,.0018,t.arr===void 0?1:t.arr):0,Z(1.5*xe/135,.45,1.6))}m.uFlare=H}else m.uFlare=null;if(t.map>.5&&o){m.uMapK=[1,F*.1,90+220*t.high,J(.13,.42,t.high)],m.uMapT=[Math.cos(o.yaw),Math.sin(o.yaw),o.x,o.y],m.uMapS=[V.lo[0],V.lo[1],1/V.size[0],1/V.size[1]];var mt=[];V.towns.forEach(function(je,pt){mt.push(je.x,je.y,o.lit[pt],pt===o.town&&!f?o.ping:0)}),m.uTown=mt}else m.uMapK=null}var ot=[];function ut(t){if(g.labels){var i=t.map>.5&&t.fade>.2,a;if(!i){B.labels&&(g.labels.forEach(function(Se){Se.style.opacity=0,Se.style.pointerEvents="none"}),B.labels=!1);return}B.labels=!0;var u=I.camera(m.cam),v=u.vp,M=te.clientWidth,A=te.clientHeight,y=Math.cos(-o.yaw),C=Math.sin(-o.yaw),D=t.x0*M,Q=l.filter(function(Se){return Se.name==="map"})[0]||{top:0,bottom:1e9};for(a=0;a<V.towns.length;a++){ot[a]||(ot[a]=g.labels[a].offsetWidth+24);var P=V.towns[a].x-o.x,H=V.towns[a].y-o.y,Re=P*y-H*C,de=P*C+H*y,fe=v[3]*Re+v[7]*de+v[15],se=(v[0]*Re+v[4]*de+v[12])/fe,Xe=(v[1]*Re+v[5]*de+v[13])/fe,qe=g.labels[a],Qe=(se*.5+.5)*M,Je=(.5-Xe*.5)*A,Ze=fe>0&&Qe>D+30&&Qe+ot[a]<M&&Je>Math.max(96,Q.top-d)&&Je<Math.min(t.y1*A+10,Q.bottom-d);qe.style.opacity=Ze?1:0,qe.style.pointerEvents=Ze?"auto":"none",Ze&&(qe.style.transform="translate3d("+Qe.toFixed(1)+"px,"+Je.toFixed(1)+"px,0)"),qe.classList.toggle("is-on",a===o.town)}}}function ft(t){if(E=!1,!(nt||!I||I.lost)){if(t=t/1e3,pe&&be&&!Fe&&N&&t-N<.027){we();return}var i=N?t-N:.016,a=Z(i,.001,.05),u=!1,v=!1;N=t,F+=a,w=window.pageYOffset||0,d===null&&(d=w),Math.abs(w-d)>he*2.6&&(d=w,n=0);var M=w-d;if(Math.abs(M)>.25?(d+=M*(1-Math.exp(-a*11)),u=!0):d=w,n<1&&(n=Math.min(1,n+a*2.6),u=!0),!G(d)&&!G(w)){d=w,N=0;return}p.sx+=(p.x-p.sx)*(1-Math.exp(-a*5)),p.sy+=(p.y-p.sy)*(1-Math.exp(-a*5)),Math.abs(p.x-p.sx)+Math.abs(p.y-p.sy)>.004&&(u=!0);var A=Pe(d);A&&A.name!==ne&&(ne=A.name,g.onStation&&g.onStation(ne));var y=U=lt(ue(d));if(y){if(z.sweep>=0)z.sweep+=a/1.5,u=!0,z.sweep>=1&&(z.sweep=-1,z.done=!0,I.unwipe(),g.onDone&&g.onDone());else if(ne==="hero"&&!z.touched&&!z.done&&(z.idle+=a,u=!0,z.idle>1.5)){var C=(z.idle-1.5)/2.1;C>=1?(z.touched=!0,Be(),g.onGhost&&g.onGhost(null)):ht(C)}if(z.done){z.lit<1&&(z.lit=Math.min(1,z.lit+a/.7),u=!0);var D=y.mask*y.mask*z.lit*(z.lit<.5?.6+.4*Math.sin(z.lit*60):1);y.run=J(y.run,9,D),y.head=J(y.head,7,D),y.spots=J(y.spots,5,D)}if(b.t<1&&(b.t=Math.min(1,b.t+a/1.1),u=!0),Y(a)&&(u=!0),o&&f&&(u=!0),(y.map>.5||y.cloth>.5||y.suds>.01&&y.sudsX<2.4&&y.sudsX>-4.6||y.beads>.01)&&(v=!0),y.torch>.01){X.held=Math.max(0,X.held-a),X.held||(X.tx=1.55+.3*Math.sin(F*.8),X.ty=-.1+.44*Math.sin(F*.53+.6));var Q=1-Math.exp(-a*(X.held?14:3));X.x+=(X.tx-X.x)*Q,X.y+=(X.ty-X.y)*Q,X.held?u=!0:v=!0}if(st("finale")>.5?oe.on=!0:st("finale")<.02&&(oe.on=!1,oe.t=0),oe.on&&oe.t<1&&(oe.t=Math.min(1,oe.t+a/3),u=!0),y.fin>.5&&ct(y,oe.t),y.cloth>.5){var P=j||!p.on?.42*Math.sin(F*.33):p.sx*.5*De/he,H=j||!p.on?.28+.1*Math.sin(F*.27):-p.sy*.5;r.x+=(P-r.x)*(1-Math.exp(-a*4)),r.y+=(H-r.y)*(1-Math.exp(-a*4))}vt(y),pe&&be||ie(i),pe=v&&!u,(u||v)&&we(),rt.awake=u||v}}}function lt(t){if(!t)return null;var i={};for(var a in t)i[a]=t[a];return i}function st(t){for(var i=0;i<l.length;i++)if(l[i].name===t)return Z((Math.min(l[i].bottom,d+he)-Math.max(l[i].top,d))/he,0,1);return 0}function ct(t,i){var a=1-Math.pow(1-Z(i/.78,0,1),3);t.move=J(-15,0,a),t.spin=t.move/.415,t.arr=Le(.52,.95,i),t.ring*=Le(.46,.9,i),t.lampK=Le(0,.14,i)*J(9,1,Le(.4,.95,i)),t.bloom=J(.2,.06,Le(.42,.95,i)),t.pool=J(3.2,t.pool,Le(.5,.95,i)),t.bar=0,t.haze2=J(.4,1,t.arr)}function vt(t){if(g.shade){var i=[t.sl,t.sr,t.sb].map(function(M){return(M*t.fade).toFixed(2)}).join();i!==B.shade&&(B.shade=i,["--sl","--sr","--sb"].forEach(function(M,A){g.shade.style.setProperty(M,i.split(",")[A])}))}if(t.cloth>.5){var a=te.clientWidth,u=te.clientHeight;if(!_e)t.px=-.5*a/u+a*.3/u,t.ps=Math.min(.84,a*.46/u);else{t.ps=Math.min(.54,a*.98/u),t.py=.5-.08-t.ps/2;for(var v=0;v<l.length;v++)l[v].name==="cloth"&&(t.py+=Math.max(0,d-l[v].a)/u)}I.cloth({uTime:F%900,light:[r.x,r.y],print:[t.px,t.py,t.ps,t.pt],fold:_e?1.5:1,uFx:[1.1,.05,t.vig,t.fade*n]}),B.labels&&ut({map:0,fade:0})}else dt(t),I.draw(m),ut(t);B.first||(B.first=!0,g.onReady&&g.onReady())}function ht(t){var i=te.clientWidth,a=te.clientHeight,u=I.camera(m.cam).vp,v=ke(Z(t,0,1)),M=J(-.75,1.75,v),A=J(.86,1.1,v)+.12*Math.sin(v*13),y=.92,C=u[3]*M+u[7]*y+u[11]*A+u[15],D=(u[0]*M+u[4]*y+u[8]*A+u[12])/C,Q=(u[1]*M+u[5]*y+u[9]*A+u[13])/C,P=(D*.5+.5)*i,H=(.5-Q*.5)*a;Ke(P,H,46),g.onGhost&&g.onGhost([P,H])}function we(){!E&&!nt&&I&&!Fe&&(E=!0,window.requestAnimationFrame(ft))}function xt(t){var i=te.getBoundingClientRect();p.cx=t.clientX-i.left,p.cy=t.clientY-i.top,t.pointerType==="mouse"&&(p.on=!0,p.x=Z(p.cx/i.width*2-1,-1,1),p.y=Z(p.cy/i.height*2-1,-1,1)),we()}function wt(){if(!(!I||!U||U.torch<.2)){var t=te.clientWidth,i=te.clientHeight,a=I.ray(p.cx/t*2-1,1-p.cy/i*2,m),u=(1.22-a.o[2])/a.d[2];u>0&&(X.tx=Z(a.o[0]+a.d[0]*u,.95,2.35),X.ty=Z(a.o[1]+a.d[1]*u,-.85,.85),X.held=2.5,we())}}if(!Fe){window.addEventListener("scroll",function(){we()},{passive:!0}),window.addEventListener("pointermove",xt,{passive:!0}),document.addEventListener("pointerleave",function(){p.on=!1,p.x=p.y=0,we()});var at=0;if(window.addEventListener("resize",function(){clearTimeout(at),at=setTimeout(function(){ve(),N=0,we()},120)}),document.addEventListener("visibilitychange",function(){N=0,document.hidden||we()}),"ResizeObserver"in window){var yt=new ResizeObserver(function(){clearTimeout(at),at=setTimeout(function(){ve(),we()},120)});yt.observe(document.body)}}ve();function it(t){return new Promise(function(i,a){var u=new Image;u.onload=function(){i(u)},u.onerror=a,u.src=t})}var bt=Promise.all([Ne.unpack(g.base+"ute.bin"+(g.v||"")),it(g.base+"badge.webp"+(g.v||"")),document.fonts&&document.fonts.load?document.fonts.load("700 124px Archivo").catch(function(){}):0]).then(function(t){if(I=Ne.create(te,{model:t[0].model,noise:t[0].noise,badge:t[1],keep:Fe,anyGpu:Fe||g.force,onLost:function(){me()}}),!I)throw new Error("no webgl2");return q(),new Promise(function(i){(function a(u){I.compiled()||u>400?i():setTimeout(function(){a(u+1)},16)})(0)})}).then(function(){return we(),gt(),rt});function gt(){it(g.base+"map.png"+(g.v||"")).then(function(t){I.image("map",t,!0),we()}).catch(function(){}),B.print=it(g.base+"print.webp"+(g.v||"")).then(function(t){I.image("print",t),we()}).catch(function(){})}var rt={go:x,wipe:Ke,lift:Be,shine:wt,request:we,layout:ve,colours:Ae,at:function(){return ne},grab:function(){z.touched||(z.touched=!0,Be(),g.onGhost&&g.onGhost(null))},spotless:function(){return z.done},over:function(t,i){if(!I||!U)return!1;var a=te.clientWidth,u=te.clientHeight;return!!I.hit(t/a*2-1,1-i/u*2,m)},paint:function(t){!Ae[t]||t===b.name||(b.from=b.t<1?b.to:Ae[b.name],b.name=t,b.to=Ae[t],b.t=0,we())},ready:bt,stop:me,still:function(t,i,a){ve();var u=null;l.forEach(function(A){A.name===t&&(u=A)});var v=lt(ue(u.a+i*(u.z-u.a)));if(ne=t,d=u.a,F=a&&a.clock!==void 0?a.clock:3.2,a)for(var M in a)M in Ue&&(v[M]=a[M]);return a&&a.colour&&(b.name=a.colour,b.t=1),a&&a.torch2&&(X.x=a.torch2[0],X.y=a.torch2[1]),a&&a.town!==void 0&&o&&(o.town=a.town,o.x=V.towns[a.town].x,o.y=V.towns[a.town].y,a.yaw!==void 0&&(o.yaw=a.yaw),o.lit=V.towns.map(function(A,y){return y===a.town?1:0})),t==="finale"&&ct(v,a&&a.arrive!==void 0?a.arrive:1),a&&a.light&&(r.x=a.light[0],r.y=a.light[1]),U=v,vt(v),I.gl.finish(),I.gl.getError()},step:function(t){return E=!0,ft(t),{more:!!rt.awake,hero:z,wiped:I.wiped(),ys:d,now:ne,car:o&&{x:o.x,y:o.y,town:o.town,driving:!!f},arrive:oe.t,size:I.pixels()}},print:function(){return B.print},state:function(){return{V:U,S:m,keys:s,stops:l}}};return rt}window.DBJStage={start:Oe}})();
