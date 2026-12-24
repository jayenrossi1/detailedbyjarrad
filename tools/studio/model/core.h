// Small implicit-surface toolkit: smooth curves, fillets, 2D outlines, and a sparse dual-contouring mesher.
#ifndef CORE_H
#define CORE_H
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>

typedef double (*Fn)(double, double, double);

static inline double mn(double a, double b) { return a < b ? a : b; }
static inline double mx(double a, double b) { return a > b ? a : b; }
static inline double clampd(double x, double a, double b) { return x < a ? a : (x > b ? b : x); }
static inline double sq(double x) { return x * x; }
static inline double mixd(double a, double b, double t) { return a + (b - a) * t; }
static inline double sstep(double a, double b, double x) { double t = clampd((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline double sstep5(double a, double b, double x) { double t = clampd((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
static inline double sabs(double x, double r) { return sqrt(x * x + r * r) - r; }           // soft |x|
static inline double hyp2(double a, double b) { return sqrt(a * a + b * b); }
static inline double hyp3(double a, double b, double c) { return sqrt(a * a + b * b + c * c); }

// Circular fillets (true radius when both inputs are distances).
static inline double imax(double a, double b, double r) { // intersection, rounded outside edge
  double u = mx(r + a, 0), v = mx(r + b, 0);
  return mn(-r, mx(a, b)) + hyp2(u, v);
}
static inline double imin(double a, double b, double r) { // union, filled inside corner
  double u = mx(r - a, 0), v = mx(r - b, 0);
  return mx(r, mn(a, b)) - hyp2(u, v);
}
// Curvature-continuous blends for the big soft edges.
static inline double qmax(double a, double b, double k) {
  double h = mx(k - fabs(a - b), 0) / k;
  return mx(a, b) + h * h * h * h * (5 - 4 * h) * k * 0.2 * 0.625 * 1.0 + h * h * h * (1 - h) * k * 0.0;
}
static inline double cmaxd(double a, double b, double k) { // cubic smooth max
  double h = mx(k - fabs(a - b), 0) / k;
  return mx(a, b) + h * h * h * k * (1.0 / 6.0);
}
static inline double cmind(double a, double b, double k) { return -cmaxd(-a, -b, k); }

// Natural cubic spline, C2, for body curves.
typedef struct { int n; double x[24], y[24], m[24]; } Spline;
static void spl_init(Spline *s, int n, const double *xy) {
  double u[24]; s->n = n;
  for (int i = 0; i < n; i++) { s->x[i] = xy[2 * i]; s->y[i] = xy[2 * i + 1]; }
  s->m[0] = u[0] = 0;
  for (int i = 1; i < n - 1; i++) {
    double sig = (s->x[i] - s->x[i - 1]) / (s->x[i + 1] - s->x[i - 1]);
    double p = sig * s->m[i - 1] + 2; s->m[i] = (sig - 1) / p;
    double d = (s->y[i + 1] - s->y[i]) / (s->x[i + 1] - s->x[i]) - (s->y[i] - s->y[i - 1]) / (s->x[i] - s->x[i - 1]);
    u[i] = (6 * d / (s->x[i + 1] - s->x[i - 1]) - sig * u[i - 1]) / p;
  }
  s->m[n - 1] = 0;
  for (int k = n - 2; k >= 0; k--) s->m[k] = s->m[k] * s->m[k + 1] + u[k];
}
static inline double spl(const Spline *s, double x) {
  int n = s->n;
  if (x <= s->x[0]) { double h = s->x[1] - s->x[0]; double d = (s->y[1] - s->y[0]) / h - h * (2 * s->m[0] + s->m[1]) / 6; return s->y[0] + d * (x - s->x[0]); }
  if (x >= s->x[n - 1]) { double h = s->x[n - 1] - s->x[n - 2]; double d = (s->y[n - 1] - s->y[n - 2]) / h + h * (s->m[n - 2] + 2 * s->m[n - 1]) / 6; return s->y[n - 1] + d * (x - s->x[n - 1]); }
  int i = 0; while (i < n - 2 && x > s->x[i + 1]) i++;
  double h = s->x[i + 1] - s->x[i], a = (s->x[i + 1] - x) / h, b = 1 - a;
  return a * s->y[i] + b * s->y[i + 1] + ((a * a * a - a) * s->m[i] + (b * b * b - b) * s->m[i + 1]) * h * h / 6;
}
#define SPL(name, ...) static Spline name; static const double name##_d[] = {__VA_ARGS__};
#define SPL_INIT(name) spl_init(&name, sizeof(name##_d) / sizeof(double) / 2, name##_d)

// Signed distance to a closed polygon (negative inside).
static double poly(double px, double py, const double *v, int n) {
  double d = sq(px - v[0]) + sq(py - v[1]), s = 1;
  for (int i = 0, j = n - 1; i < n; j = i, i++) {
    double ex = v[2 * j] - v[2 * i], ey = v[2 * j + 1] - v[2 * i + 1], wx = px - v[2 * i], wy = py - v[2 * i + 1];
    double t = clampd((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
    d = mn(d, bx * bx + by * by);
    int c1 = py >= v[2 * i + 1], c2 = py < v[2 * j + 1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * sqrt(d);
}
#define POLY(px, py, arr) poly(px, py, arr, sizeof(arr) / sizeof(double) / 2)
static double pline(double px, double py, const double *v, int n) { // distance to an open polyline
  double d = 1e9;
  for (int i = 0; i + 1 < n; i++) {
    double ex = v[2 * i + 2] - v[2 * i], ey = v[2 * i + 3] - v[2 * i + 1], wx = px - v[2 * i], wy = py - v[2 * i + 1];
    double t = clampd((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    d = mn(d, sq(wx - ex * t) + sq(wy - ey * t));
  }
  return sqrt(d);
}
#define PLINE(px, py, arr) pline(px, py, arr, sizeof(arr) / sizeof(double) / 2)

static inline double box3(double x, double y, double z, double hx, double hy, double hz, double r) {
  double qx = fabs(x) - hx + r, qy = fabs(y) - hy + r, qz = fabs(z) - hz + r;
  return hyp3(mx(qx, 0), mx(qy, 0), mx(qz, 0)) + mn(mx(qx, mx(qy, qz)), 0) - r;
}
static inline double box2(double x, double y, double hx, double hy, double r) {
  double qx = fabs(x) - hx + r, qy = fabs(y) - hy + r;
  return hyp2(mx(qx, 0), mx(qy, 0)) + mn(mx(qx, qy), 0) - r;
}
static inline double capsule(double x, double y, double z, const double *a, const double *b, double r) {
  double bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  double t = clampd((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hyp3(px - bx * t, py - by * t, pz - bz * t) - r;
}

static void grad(Fn f, const double *p, double *n) {
  const double e = 2e-4;
  double gx = f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]);
  double gy = f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]);
  double gz = f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e);
  double l = hyp3(gx, gy, gz); if (l < 1e-12) { n[0] = 0; n[1] = 0; n[2] = 1; return; }
  n[0] = gx / l; n[1] = gy / l; n[2] = gz / l;
}

// ---- Sparse dual contouring ------------------------------------------------------------------
typedef struct { uint64_t key; int32_t val; } HEnt;
typedef struct { HEnt *e; uint64_t mask; uint64_t n; } Hash;
static void h_init(Hash *h, uint64_t cap) { uint64_t c = 1024; while (c < cap * 2) c <<= 1; h->e = (HEnt *)malloc(c * sizeof(HEnt)); for (uint64_t i = 0; i < c; i++) h->e[i].key = UINT64_MAX; h->mask = c - 1; h->n = 0; }
static inline uint64_t hmix(uint64_t k) { k ^= k >> 33; k *= 0xff51afd7ed558ccdULL; k ^= k >> 33; k *= 0xc4ceb9fe1a85ec53ULL; k ^= k >> 33; return k; }
static void h_put(Hash *h, uint64_t k, int32_t v);
static void h_grow(Hash *h) { Hash g; h_init(&g, (h->mask + 1)); for (uint64_t i = 0; i <= h->mask; i++) if (h->e[i].key != UINT64_MAX) h_put(&g, h->e[i].key, h->e[i].val); free(h->e); *h = g; }
static void h_put(Hash *h, uint64_t k, int32_t v) { if ((h->n + 1) * 2 > h->mask) h_grow(h); uint64_t i = hmix(k) & h->mask; while (h->e[i].key != UINT64_MAX && h->e[i].key != k) i = (i + 1) & h->mask; if (h->e[i].key == UINT64_MAX) { h->e[i].key = k; h->n++; } h->e[i].val = v; }
static inline int32_t h_get(const Hash *h, uint64_t k) { uint64_t i = hmix(k) & h->mask; while (h->e[i].key != UINT64_MAX) { if (h->e[i].key == k) return h->e[i].val; i = (i + 1) & h->mask; } return -1; }

static void jacobi3(double a[3][3], double w[3], double v[3][3]) {
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) v[i][j] = i == j;
  for (int it = 0; it < 24; it++) {
    int p = 0, q = 1; double m = fabs(a[0][1]);
    if (fabs(a[0][2]) > m) { m = fabs(a[0][2]); p = 0; q = 2; }
    if (fabs(a[1][2]) > m) { m = fabs(a[1][2]); p = 1; q = 2; }
    if (m < 1e-14) break;
    double th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (fabs(th) + sqrt(th * th + 1)), c = 1 / sqrt(t * t + 1), s = t * c;
    for (int k = 0; k < 3; k++) { double x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
    for (int k = 0; k < 3; k++) { double x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
    for (int k = 0; k < 3; k++) { double x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
  }
  for (int i = 0; i < 3; i++) w[i] = a[i][i];
}

typedef struct { float *v; float *n; int nv; int *t; int nt; } MeshOut;

#define BS 16
static MeshOut contour(Fn f, const double *lo, const double *hi, double h, int half, double lip) {
  // half: 1 = only the y>=0 side, with the seam snapped onto y=0.
  double o[3] = {lo[0], half ? -0.5 * h : lo[1], lo[2]};
  int nc[3]; for (int a = 0; a < 3; a++) nc[a] = (int)ceil((hi[a] - o[a]) / h) + 1;
  int nb[3]; for (int a = 0; a < 3; a++) nb[a] = (nc[a] + BS - 1) / BS;
  int64_t tb = (int64_t)nb[0] * nb[1] * nb[2];
  float **bl = (float **)calloc(tb, sizeof(float *));
  double rad = BS * h * 0.8660254 * lip;
#pragma omp parallel for schedule(dynamic, 8)
  for (int64_t b = 0; b < tb; b++) {
    int bi = b % nb[0], bj = (b / nb[0]) % nb[1], bk = b / ((int64_t)nb[0] * nb[1]);
    double cx = o[0] + (bi + 0.5) * BS * h, cy = o[1] + (bj + 0.5) * BS * h, cz = o[2] + (bk + 0.5) * BS * h;
    if (fabs(f(cx, cy, cz)) > rad) continue;
    const int N = BS + 1; float *g = (float *)malloc(sizeof(float) * N * N * N); int pos = 0, neg = 0;
    for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
      double v = f(o[0] + (bi * BS + i) * h, o[1] + (bj * BS + j) * h, o[2] + (bk * BS + k) * h);
      if (v == 0) v = 1e-9; g[(k * N + j) * N + i] = (float)v; if (v < 0) neg = 1; else pos = 1;
    }
    if (pos && neg) bl[b] = g; else free(g);
  }
  // vertices
  int nth = omp_get_max_threads(); typedef struct { double *p; uint64_t *k; int n, cap; } TV; TV *tv = (TV *)calloc(nth, sizeof(TV));
  static const int ED[12][2] = {{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
#pragma omp parallel for schedule(dynamic, 4)
  for (int64_t b = 0; b < tb; b++) {
    float *g = bl[b]; if (!g) continue; TV *t = &tv[omp_get_thread_num()];
    int bi = b % nb[0], bj = (b / nb[0]) % nb[1], bk = b / ((int64_t)nb[0] * nb[1]); const int N = BS + 1;
    for (int k = 0; k < BS; k++) for (int j = 0; j < BS; j++) for (int i = 0; i < BS; i++) {
      double c[8]; int m = 0;
      for (int q = 0; q < 8; q++) { c[q] = g[((k + ((q >> 2) & 1)) * N + j + ((q >> 1) & 1)) * N + i + (q & 1)]; if (c[q] < 0) m |= 1 << q; }
      if (m == 0 || m == 255) continue;
      double base[3] = {o[0] + (bi * BS + i) * h, o[1] + (bj * BS + j) * h, o[2] + (bk * BS + k) * h};
      double ps[12][3], ns[12][3], mp[3] = {0, 0, 0}; int cnt = 0;
      for (int e = 0; e < 12; e++) {
        int a = ED[e][0], d = ED[e][1]; if (((m >> a) & 1) == ((m >> d) & 1)) continue;
        double pa[3] = {base[0] + (a & 1) * h, base[1] + ((a >> 1) & 1) * h, base[2] + ((a >> 2) & 1) * h};
        double pd[3] = {base[0] + (d & 1) * h, base[1] + ((d >> 1) & 1) * h, base[2] + ((d >> 2) & 1) * h};
        double ta = 0, tb2 = 1, fa = c[a], fb = c[d], tt = 0.5, p[3];
        for (int it = 0; it < 5; it++) {
          tt = ta + (tb2 - ta) * clampd(fa / (fa - fb), 0.05, 0.95);
          for (int q = 0; q < 3; q++) p[q] = pa[q] + (pd[q] - pa[q]) * tt;
          double fm = f(p[0], p[1], p[2]); if (fabs(fm) < 1e-7) break;
          if ((fm < 0) == (fa < 0)) { ta = tt; fa = fm; } else { tb2 = tt; fb = fm; }
        }
        for (int q = 0; q < 3; q++) { ps[cnt][q] = p[q]; mp[q] += p[q]; }
        grad(f, p, ns[cnt]); cnt++;
      }
      for (int q = 0; q < 3; q++) mp[q] /= cnt;
      double A[3][3] = {{0}}, r[3] = {0, 0, 0};
      for (int e = 0; e < cnt; e++) { double d = 0; for (int q = 0; q < 3; q++) d += ns[e][q] * (ps[e][q] - mp[q]); for (int q = 0; q < 3; q++) { r[q] += ns[e][q] * d; for (int s = 0; s < 3; s++) A[q][s] += ns[e][q] * ns[e][s]; } }
      double w[3], V[3][3]; jacobi3(A, w, V); double wm = mx(w[0], mx(w[1], w[2])), x[3] = {0, 0, 0};
      for (int q = 0; q < 3; q++) if (w[q] > 0.06 * wm) { double d = (V[0][q] * r[0] + V[1][q] * r[1] + V[2][q] * r[2]) / w[q]; for (int s = 0; s < 3; s++) x[s] += V[s][q] * d; }
      double pt[3]; for (int q = 0; q < 3; q++) pt[q] = clampd(mp[q] + x[q], base[q] - 0.02 * h, base[q] + 1.02 * h);
      int gi = bi * BS + i, gj = bj * BS + j, gk = bk * BS + k; if (half && gj == 0) pt[1] = 0;
      if (t->n == t->cap) { t->cap = t->cap ? t->cap * 2 : 4096; t->p = (double *)realloc(t->p, t->cap * 3 * sizeof(double)); t->k = (uint64_t *)realloc(t->k, t->cap * sizeof(uint64_t)); }
      memcpy(t->p + 3 * t->n, pt, 24); t->k[t->n++] = ((uint64_t)gk << 42) | ((uint64_t)gj << 21) | (uint64_t)gi;
    }
  }
  int nv = 0; for (int q = 0; q < nth; q++) nv += tv[q].n;
  MeshOut out; out.nv = nv; out.v = (float *)malloc(sizeof(float) * 3 * (nv + 1)); out.n = NULL; Hash H; h_init(&H, nv + 16); int w0 = 0;
  for (int q = 0; q < nth; q++) { for (int i = 0; i < tv[q].n; i++) { for (int s = 0; s < 3; s++) out.v[3 * w0 + s] = (float)tv[q].p[3 * i + s]; h_put(&H, tv[q].k[i], w0); w0++; } free(tv[q].p); free(tv[q].k); }
  free(tv);
  // faces
  int cap = nv * 2 + 1024, nt = 0; int *T = (int *)malloc(sizeof(int) * 3 * cap);
  for (int64_t b = 0; b < tb; b++) {
    float *g = bl[b]; if (!g) continue; int bi = b % nb[0], bj = (b / nb[0]) % nb[1], bk = b / ((int64_t)nb[0] * nb[1]); const int N = BS + 1;
    for (int k = 0; k < BS; k++) for (int j = 0; j < BS; j++) for (int i = 0; i < BS; i++) {
      float v0 = g[(k * N + j) * N + i]; int64_t gi = bi * BS + i, gj = bj * BS + j, gk = bk * BS + k;
      for (int ax = 0; ax < 3; ax++) {
        float v1 = ax == 0 ? g[(k * N + j) * N + i + 1] : ax == 1 ? g[(k * N + j + 1) * N + i] : g[((k + 1) * N + j) * N + i];
        if ((v0 < 0) == (v1 < 0)) continue;
        int64_t q4[4][3]; for (int s = 0; s < 4; s++) { q4[s][0] = gi; q4[s][1] = gj; q4[s][2] = gk; }
        int u = (ax + 1) % 3, w = (ax + 2) % 3; q4[1][u]--; q4[2][u]--; q4[2][w]--; q4[3][w]--;
        int id[4], ok = 1; for (int s = 0; s < 4; s++) { if (q4[s][0] < 0 || q4[s][1] < 0 || q4[s][2] < 0) { ok = 0; break; } id[s] = h_get(&H, ((uint64_t)q4[s][2] << 42) | ((uint64_t)q4[s][1] << 21) | (uint64_t)q4[s][0]); if (id[s] < 0) { ok = 0; break; } }
        if (!ok) continue; if (v0 > 0) { int x = id[1]; id[1] = id[3]; id[3] = x; }
        if (nt + 2 > cap) { cap *= 2; T = (int *)realloc(T, sizeof(int) * 3 * cap); }
        float *a = out.v + 3 * id[0], *bb = out.v + 3 * id[1], *cc = out.v + 3 * id[2], *d = out.v + 3 * id[3];
        double d02 = sq(a[0] - cc[0]) + sq(a[1] - cc[1]) + sq(a[2] - cc[2]), d13 = sq(bb[0] - d[0]) + sq(bb[1] - d[1]) + sq(bb[2] - d[2]);
        int tt[6]; if (d02 <= d13) { int z[6] = {id[0], id[1], id[2], id[0], id[2], id[3]}; memcpy(tt, z, 24); } else { int z[6] = {id[0], id[1], id[3], id[1], id[2], id[3]}; memcpy(tt, z, 24); }
        memcpy(T + 3 * nt, tt, 24); nt += 2;
      }
    }
  }
  for (int64_t b = 0; b < tb; b++) free(bl[b]);
  free(bl); free(H.e); out.t = T; out.nt = nt; return out;
}
#endif
