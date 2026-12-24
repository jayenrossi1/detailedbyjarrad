// Light baker: a small BVH ray caster. For every vertex it works out how much light arrives from the
// studio's five soft lights (top, near side, far side, front, back), with real shadows and one bounce.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
typedef struct { float lo[3], hi[3]; int l, n; } Node;
static float *TV; static float *TA; static int NT; static int *IDX; static Node *ND; static int NN;
static inline float fmn(float a, float b) { return a < b ? a : b; }
static inline float fmxx(float a, float b) { return a > b ? a : b; }
static void bounds(int s, int n, float *lo, float *hi, float *cl, float *ch) {
  for (int a = 0; a < 3; a++) { lo[a] = cl[a] = 1e30f; hi[a] = ch[a] = -1e30f; }
  for (int i = s; i < s + n; i++) { const float *t = TV + 9 * IDX[i]; for (int a = 0; a < 3; a++) { float x = t[a], y = t[3 + a], z = t[6 + a], m = fmn(x, fmn(y, z)), M = fmxx(x, fmxx(y, z)), c = (x + y + z) / 3; lo[a] = fmn(lo[a], m); hi[a] = fmxx(hi[a], M); cl[a] = fmn(cl[a], c); ch[a] = fmxx(ch[a], c); } }
}
static void split(int id, int s, int n) {
  Node *N = &ND[id]; float cl[3], ch[3]; bounds(s, n, N->lo, N->hi, cl, ch); if (n <= 4) { N->l = s; N->n = n; return; }
  int ba = -1, bb = 0; float bc = 1e30f; enum { K = 16 };
  for (int a = 0; a < 3; a++) {
    if (ch[a] - cl[a] < 1e-6f) continue; float bl[K][3], bh[K][3]; int cn[K] = {0}; for (int i = 0; i < K; i++) for (int q = 0; q < 3; q++) { bl[i][q] = 1e30f; bh[i][q] = -1e30f; }
    float sc = K * 0.9999f / (ch[a] - cl[a]);
    for (int i = s; i < s + n; i++) { const float *t = TV + 9 * IDX[i]; int b = (int)(((t[a] + t[3 + a] + t[6 + a]) / 3 - cl[a]) * sc); cn[b]++; for (int q = 0; q < 3; q++) { bl[b][q] = fmn(bl[b][q], fmn(t[q], fmn(t[3 + q], t[6 + q]))); bh[b][q] = fmxx(bh[b][q], fmxx(t[q], fmxx(t[3 + q], t[6 + q]))); } }
    float RA[K]; int RN[K]; float l[3] = {1e30f, 1e30f, 1e30f}, h[3] = {-1e30f, -1e30f, -1e30f}; int c = 0;
    for (int i = K - 1; i > 0; i--) { c += cn[i]; for (int q = 0; q < 3; q++) { l[q] = fmn(l[q], bl[i][q]); h[q] = fmxx(h[q], bh[i][q]); } float x = h[0] - l[0], y = h[1] - l[1], z = h[2] - l[2]; RA[i] = c ? x * y + y * z + z * x : 0; RN[i] = c; }
    for (int q = 0; q < 3; q++) { l[q] = 1e30f; h[q] = -1e30f; } c = 0;
    for (int i = 0; i < K - 1; i++) { c += cn[i]; for (int q = 0; q < 3; q++) { l[q] = fmn(l[q], bl[i][q]); h[q] = fmxx(h[q], bh[i][q]); } if (!c || !RN[i + 1]) continue; float x = h[0] - l[0], y = h[1] - l[1], z = h[2] - l[2]; float co = c * (x * y + y * z + z * x) + RN[i + 1] * RA[i + 1]; if (co < bc) { bc = co; ba = a; bb = i; } }
  }
  int m;
  if (ba < 0) m = s + n / 2; else { float sc = 16 * 0.9999f / (ch[ba] - cl[ba]); int i = s, j = s + n - 1; while (i <= j) { const float *t = TV + 9 * IDX[i]; int b = (int)(((t[ba] + t[3 + ba] + t[6 + ba]) / 3 - cl[ba]) * sc); if (b <= bb) i++; else { int x = IDX[i]; IDX[i] = IDX[j]; IDX[j] = x; j--; } } m = i; if (m == s || m == s + n) m = s + n / 2; }
  int L = NN; NN += 2; ND[id].l = L; ND[id].n = 0; split(L, s, m - s); split(L + 1, m, s + n - m);
}
void bvh_build(const float *tris, const float *albedo, int nt) { NT = nt; TV = (float *)malloc(nt * 36); memcpy(TV, tris, nt * 36); TA = (float *)malloc(nt * 4); memcpy(TA, albedo, nt * 4); IDX = (int *)malloc(nt * 4); for (int i = 0; i < nt; i++) IDX[i] = i; ND = (Node *)malloc(sizeof(Node) * (2 * nt + 2)); NN = 1; split(0, 0, nt); }
static int hit(const float *o, const float *d, float tmax, int any, float *tb, int *ti) {
  float inv[3] = {1 / d[0], 1 / d[1], 1 / d[2]}; int st[64], sp = 0; st[sp++] = 0; int found = 0; float t0 = tmax;
  while (sp) {
    Node *N = &ND[st[--sp]]; float a = 0, b = t0; for (int q = 0; q < 3; q++) { float x = (N->lo[q] - o[q]) * inv[q], y = (N->hi[q] - o[q]) * inv[q]; if (x > y) { float z = x; x = y; y = z; } a = fmxx(a, x); b = fmn(b, y); } if (a > b) continue;
    if (N->n) { for (int i = N->l; i < N->l + N->n; i++) { const float *t = TV + 9 * IDX[i]; float e1[3] = {t[3] - t[0], t[4] - t[1], t[5] - t[2]}, e2[3] = {t[6] - t[0], t[7] - t[1], t[8] - t[2]};
        float p[3] = {d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]}, de = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (fabsf(de) < 1e-12f) continue; float id = 1 / de, s[3] = {o[0] - t[0], o[1] - t[1], o[2] - t[2]}, u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) * id; if (u < 0 || u > 1) continue;
        float q[3] = {s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]}, v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * id; if (v < 0 || u + v > 1) continue; float tt = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * id; if (tt > 1e-4f && tt < t0) { if (any) return 1; t0 = tt; *ti = IDX[i]; found = 1; } } }
    else { st[sp++] = N->l; st[sp++] = N->l + 1; }
  }
  *tb = t0; return found;
}
static inline uint32_t rng(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline float rf(uint32_t *s) { return (rng(s) >> 8) * (1.0f / 16777216.0f); }
// lights: centre, half-axis u, half-axis v, scale. The normal is u x v.
#define NL 5
static float LC[NL][3], LU[NL][3], LVV[NL][3], LN[NL][3], LS[NL];
void lights(const float *p) { for (int i = 0; i < NL; i++) { memcpy(LC[i], p + 10 * i, 12); memcpy(LU[i], p + 10 * i + 3, 12); memcpy(LVV[i], p + 10 * i + 6, 12); LS[i] = p[10 * i + 9]; float *u = LU[i], *v = LVV[i], *n = LN[i]; n[0] = u[1] * v[2] - u[2] * v[1]; n[1] = u[2] * v[0] - u[0] * v[2]; n[2] = u[0] * v[1] - u[1] * v[0]; float l = sqrtf(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]); LS[i] *= 4 * l; for (int q = 0; q < 3; q++) n[q] /= l; } }
static float direct(int k, const float *p, const float *n, float r1, float r2) {
  float a = 2 * r1 - 1, b = 2 * r2 - 1, d[3], l = 0; for (int q = 0; q < 3; q++) { d[q] = LC[k][q] + a * LU[k][q] + b * LVV[k][q] - p[q]; l += d[q] * d[q]; } l = sqrtf(l); for (int q = 0; q < 3; q++) d[q] /= l;
  float c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], e = -(d[0] * LN[k][0] + d[1] * LN[k][1] + d[2] * LN[k][2]); if (c <= 0 || e <= 0) return 0; float t; int i; if (hit(p, d, l - 1e-3f, 1, &t, &i)) return 0; return LS[k] * c * e / (l * l) * 0.31830989f;
}
static void basis(const float *n, float *t, float *b) { float s = n[2] >= 0 ? 1.f : -1.f, a = -1 / (s + n[2]), c = n[0] * n[1] * a; t[0] = 1 + s * n[0] * n[0] * a; t[1] = s * c; t[2] = -s * n[0]; b[0] = c; b[1] = s + n[1] * n[1] * a; b[2] = -n[1]; }
// out: NL light values, sky visibility, open visibility (any direction above ground)
void bake(const float *P, const float *N, int nv, int nd, int ni, float eps, float *out) {
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < nv; i++) {
    uint32_t s = 0x9E3779B9u * (i + 1) ^ 0x5bd1e995u; if (!s) s = 1; for (int q = 0; q < 6; q++) rng(&s); const float *n = N + 3 * i; float p[3] = {P[3 * i] + n[0] * eps, P[3 * i + 1] + n[1] * eps, P[3 * i + 2] + n[2] * eps}, *o = out + (NL + 2) * i; memset(o, 0, 4 * (NL + 2)); int g = (int)sqrtf(nd);
    for (int k = 0; k < NL; k++) { float a = 0; for (int x = 0; x < g; x++) for (int y = 0; y < g; y++) a += direct(k, p, n, (x + rf(&s)) / g, (y + rf(&s)) / g); o[k] = a / (g * g); }
    float t[3], b[3]; basis(n, t, b); int gi = (int)sqrtf(ni); float sky = 0, op = 0;
    for (int x = 0; x < gi; x++) for (int y = 0; y < gi; y++) {
      float r1 = (x + rf(&s)) / gi, r2 = (y + rf(&s)) / gi, r = sqrtf(r1), ph = 6.2831853f * r2, a = r * cosf(ph), c = r * sinf(ph), z = sqrtf(fmxx(0, 1 - r1)); float d[3]; for (int q = 0; q < 3; q++) d[q] = a * t[q] + c * b[q] + z * n[q]; float tb; int ti;
      if (!hit(p, d, 1e3f, 0, &tb, &ti)) { op += 1; if (d[2] > 0) sky += 1; continue; }
      float h[3]; const float *T = TV + 9 * ti; float e1[3] = {T[3] - T[0], T[4] - T[1], T[5] - T[2]}, e2[3] = {T[6] - T[0], T[7] - T[1], T[8] - T[2]}, m[3] = {e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]}, l = 1 / sqrtf(m[0] * m[0] + m[1] * m[1] + m[2] * m[2] + 1e-20f); if (m[0] * d[0] + m[1] * d[1] + m[2] * d[2] > 0) l = -l; for (int q = 0; q < 3; q++) { m[q] *= l; h[q] = p[q] + d[q] * tb + m[q] * 1e-3f; }
      for (int k = 0; k < NL; k++) o[k] += TA[ti] * direct(k, h, m, rf(&s), rf(&s)) / (gi * gi);
    }
    o[NL] = sky / (gi * gi); o[NL + 1] = op / (gi * gi);
  }
}
void occluded(const float *O, const float *D, int n, uint8_t *out) {
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) { float t; int k; out[i] = hit(O + 3 * i, D + 3 * i, 1e3f, 1, &t, &k); }
}
