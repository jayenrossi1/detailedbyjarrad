#include "cab.h"
static double screen_surf(double x, double y, double z) { return W_scr(x, fabs(y), z); }
static int ready = 0; static void init_all(void) { if (!ready) { cab_init(); ready = 1; } }
typedef struct { const char *name; Fn f; double lo[3], hi[3]; int half; double lip; } Part;
static const Part PARTS[] = {
  {"paint", cab_paint, {-0.82, 0, 0.52}, {2.46, 0.98, 1.90}, 1, 1.6},
  {"skin", cab_skin, {-0.82, 0, 0.52}, {2.46, 0.98, 1.90}, 1, 1.6},
  {"glass_side", glass_side, {-0.45, 0.62, 1.22}, {0.90, 0.92, 1.76}, 0, 1.6},
  {"glass_front", glass_front, {0.10, 0, 1.15}, {1.12, 0.90, 1.86}, 1, 1.6},
  {"lamp_lens", lamp_lens, {1.88, 0.55, 0.93}, {2.44, 0.95, 1.14}, 0, 1.6},
  {"lamp_bowl", lamp_bowl, {1.84, 0.50, 0.90}, {2.44, 0.95, 1.16}, 0, 1.6},
  {"cowl", cowl, {0.80, 0, 1.18}, {1.16, 0.82, 1.32}, 1, 1.8},
  {"handle", handle, {-0.40, 0.85, 0.98}, {-0.14, 0.97, 1.08}, 0, 1.6},
  {"mirror_cap", mirror_cap, {0.62, 0.92, 1.28}, {0.82, 1.24, 1.55}, 0, 2.2},
  {"mirror_base", mirror_base, {0.60, 0.82, 1.22}, {0.86, 1.24, 1.42}, 0, 2.2},
  {"screen_surf", screen_surf, {0.1, 0, 1.15}, {1.12, 0.9, 1.86}, 1, 1.6},
  {"bar_beam", bar_beam, {1.96, 0, 0.50}, {2.66, 1.00, 0.88}, 1, 1.6},
  {"bar_upright", bar_upright, {2.42, 0.30, 0.78}, {2.66, 0.42, 1.25}, 0, 1.6},
  {"rim", rim, {-0.25, -0.14, -0.25}, {0.25, 0.135, 0.25}, 0, 2.0},
};
int part_index(const char *n) { for (unsigned i = 0; i < sizeof(PARTS) / sizeof(Part); i++) if (!strcmp(PARTS[i].name, n)) return i; return -1; }
int part_mesh(int id, double h, float **v, int *nv, int **t, int *nt) {
  init_all(); const Part *p = &PARTS[id]; MeshOut m = contour(p->f, p->lo, p->hi, h, p->half, p->lip);
  *v = m.v; *nv = m.nv; *t = m.t; *nt = m.nt; return 0;
}
void part_grad(int id, const double *p, int n, double *out) { init_all(); Fn f = PARTS[id].f;
#pragma omp parallel for schedule(static, 2048)
  for (int i = 0; i < n; i++) grad(f, p + 3 * i, out + 3 * i); }
void part_eval(int id, const double *p, int n, double *out) { init_all(); Fn f = PARTS[id].f;
#pragma omp parallel for schedule(static, 2048)
  for (int i = 0; i < n; i++) out[i] = f(p[3 * i], p[3 * i + 1], p[3 * i + 2]); }
void cab_classify(const double *p, int n, int *out) { init_all(); for (int i = 0; i < n; i++) out[i] = cab_cls(p[3 * i], p[3 * i + 1], p[3 * i + 2]); }
void mem_free(void *p) { free(p); }
