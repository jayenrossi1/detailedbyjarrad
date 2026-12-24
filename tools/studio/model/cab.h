// The cab: bonnet, guards, doors, roof. Original single-cab shape in the spirit of the badge.
#include "core.h"
#define XF 1.53      // front axle
#define XR (-1.62)   // rear axle
#define ZA 0.415     // axle height
#define XB (-0.765)  // back of the cab

SPL(sY0, -0.95,0.898, -0.45,0.911, 0.15,0.917, 0.75,0.918, 1.25,0.916, 1.65,0.909, 1.95,0.891, 2.15,0.862, 2.32,0.822, 2.50,0.765)
SPL(sZC, -0.90,1.092, -0.20,1.098, 0.60,1.101, 1.20,1.102, 1.70,1.095, 2.05,1.080, 2.40,1.052)
SPL(sPB, 0,0, 0.028,-0.0072, 0.070,-0.0118, 0.140,-0.0098, 0.220,-0.0045, 0.310,-0.0010, 0.390,-0.0040, 0.460,-0.0150, 0.540,-0.0390, 0.640,-0.0800)
SPL(sPA, 0,0, 0.045,-0.0065, 0.095,-0.0170, 0.150,-0.0340, 0.220,-0.0640, 0.300,-0.1080)
SPL(sHC, 0.85,1.300, 1.10,1.303, 1.40,1.298, 1.70,1.283, 1.95,1.262, 2.15,1.236, 2.30,1.204, 2.42,1.154, 2.55,1.074)
SPL(sYD, 0.90,0.590, 1.40,0.555, 1.90,0.490, 2.40,0.400)
static Spline sRC; static const double sRC_d[] = {-0.85,1.830, -0.50,1.857, -0.20,1.864, 0.10,1.857, 0.35,1.832, 0.60,1.782};
static double pbS, paS;
static void cab_init(void) {
  SPL_INIT(sY0); SPL_INIT(sZC); SPL_INIT(sPB); SPL_INIT(sPA); SPL_INIT(sHC); SPL_INIT(sYD); SPL_INIT(sRC);
  pbS = (spl(&sPB, 1e-4) - spl(&sPB, 0)) / 1e-4; paS = (spl(&sPA, 1e-4) - spl(&sPA, 0)) / 1e-4;
}
static inline double ramp(double t, double r) { return 0.5 + 0.25 * (sabs(t + 1, r) - sabs(t - 1, r)); } // 0..1, straight middle, soft ends

static double S_side(double x, double z) { // half-width of the lower body
  double zc = spl(&sZC, x), u = z - zc, y = spl(&sY0, x);
  // curve above and below the shoulder crease, with the kink itself rolled to a tight radius
  double curved = u > 0 ? spl(&sPA, u) - paS * u : spl(&sPB, -u) + pbS * u;
  double lin = 0.5 * (paS - pbS) * u + 0.5 * (paS + pbS) * sabs(u, 0.0075);
  y += curved + lin;
  // lower door sculpt: a ledge that rises towards the back
  double zl = 0.672 + 0.040 * clampd((0.95 - x) / 1.75, 0, 1.1), v = z - zl;
  double fade = sstep(0.98, 0.60, x);
  y -= fade * 0.0130 * ramp(v / 0.010, 0.45) * sq(1 - clampd(v / 0.17, 0, 1));
  // arch flare
  double r = hyp2(x - XF, z - 0.435);
  y += 0.030 * ramp((0.585 - r) / 0.038, 0.40) * sstep(0.30, 0.50, z + 0.12);
  return y;
}
static double H_top(double x, double y) { // bonnet, then the belt line under the glass
  double h = spl(&sHC, x), a = fabs(y) / 0.8;
  h -= 0.036 * a * a + 0.040 * a * a * a * a * a * a;
  double yd = spl(&sYD, x);
  h += 0.015 * (1 - ramp((fabs(y) - yd) / 0.022, 0.40)) * sstep(2.52, 2.05, x);
  double t = sstep5(0.84, 1.08, x);
  return mixd(1.252, h, t);
}
static double X_front(double y, double z) {
  double a = fabs(y);
  return 2.400 - 0.030 * sq(a / 0.55) - 0.075 * pow(a / 0.85, 6) - 0.09 * mx(z - 0.95, 0) - 0.35 * sq(mx(z - 1.045, 0));
}
static double G_side(double x, double z) { double t = z - 1.24; return 0.872 - 0.205 * t - 0.185 * t * t - 0.018 * sq((x + 0.15) / 0.8); }
static double R_top(double x, double y) { double a = fabs(y) / 0.62; return spl(&sRC, x) - 0.036 * a * a - 0.020 * a * a * a * a; }
#define WNX 0.582
#define WNZ 0.813
static inline double w_s(double x, double z) { return (1.045 - x) * WNZ + (z - 1.292) * WNX; }
static double W_scr(double x, double y, double z) {
  double s = clampd(w_s(x, z) / 0.88, -0.3, 1.3);
  return (x - 1.045) * WNX + (z - 1.292) * WNZ + 0.100 * sq(y / 0.75) - 0.016 * (1 - sq(2 * s - 1));
}
#define E1 1e-3
static double d_side(double x, double y, double z) { double s = S_side(x, z), a = (S_side(x + E1, z) - s) / E1, b = (S_side(x, z + E1) - s) / E1; return (y - s) / sqrt(1 + a * a + b * b); }
static double d_top(double x, double y, double z) { double s = H_top(x, y), a = (H_top(x + E1, y) - s) / E1, b = (H_top(x, y + E1) - s) / E1; return (z - s) / sqrt(1 + a * a + b * b); }
static double d_front(double x, double y, double z) { double s = X_front(y, z), a = (X_front(y + E1, z) - s) / E1, b = (X_front(y, z + E1) - s) / E1; return (x - s) / sqrt(1 + a * a + b * b); }
static double d_green(double x, double y, double z) { double s = G_side(x, z), a = (G_side(x + E1, z) - s) / E1, b = (G_side(x, z + E1) - s) / E1; return (y - s) / sqrt(1 + a * a + b * b); }
static double d_roof(double x, double y, double z) { double s = R_top(x, y), a = (R_top(x + E1, y) - s) / E1, b = (R_top(x, y + E1) - s) / E1; return (z - s) / sqrt(1 + a * a + b * b); }
static double d_rear(double x, double y, double z) { return -x + XB + 0.03 * pow(fabs(y) / 0.88, 6) + 0.02 * mx(z - 1.25, 0); }

static double cab_lower(double x, double y, double z) {
  double a = cmaxd(d_side(x, y, z), d_top(x, y, z), 0.085);
  a = cmaxd(a, d_front(x, y, z), 0.15);
  return imax(a, d_rear(x, y, z), 0.030);
}
static double cab_upper(double x, double y, double z) {
  double a = cmaxd(d_green(x, y, z), d_roof(x, y, z), 0.14);
  a = cmaxd(a, W_scr(x, y, z), 0.060);
  a = imax(a, d_rear(x, y, z), 0.045);
  return mx(a, 1.10 - z);
}
static double cab_skin(double x, double y, double z) { // closed outer shape, no openings
  y = fabs(y);
  return imin(cab_lower(x, y, z), cab_upper(x, y, z), 0.008);
}

// Outlines ------------------------------------------------------------------------------------
static const double P_door[] = {0.853,0.600, 0.863,0.80, 0.880,1.10, 0.868,1.215, 0.232,1.700, 0.180,1.7215, -0.342,1.7235, -0.4145,1.24, -0.4085,0.600};
static const double P_glass[] = {0.785,1.290, 0.262,1.683, 0.216,1.697, -0.306,1.700, -0.373,1.290};
static double door2(double x, double z) { return POLY(x, z, P_door) - 0.050; }
static double glass2(double x, double z) { return POLY(x, z, P_glass) - 0.026; }
static const double P_scr[] = {-0.735,0.010, -0.572,0.748, 0.572,0.748, 0.735,0.010};
static double screen2(double y, double s) { return POLY(y, s, P_scr) - 0.058; }
static const double P_lamp[] = {0.602,1.006, 0.634,1.086, 0.800,1.116, 1.00,1.136, 1.00,1.074, 0.800,1.036};
static double lamp2(double x, double y, double z) { double d = POLY(y, z, P_lamp) - 0.014; return imax(d, (1.925 - x + (1.14 - z) * 0.9) * 0.743, 0.012); }
static double grille2(double y, double z) { return box2(y, z - 0.955, 0.555, 0.155, 0.035); }
static double handle2(double x, double z) { return box2(x + 0.270, z - 1.028, 0.092, 0.026, 0.024); }
static double bonnet_end(double y) { return 1.128 - 0.110 * sq(y / 0.75); }

static double cab_paint(double x, double y, double z) {
  double ay = fabs(y), k = cab_skin(x, y, z), c = k;
  c = imax(c, 0.545 - z, 0.012);                                               // underside
  double r = hyp2(x - XF, z - 0.435), well = imax(r - 0.495, 0.42 - ay, 0.02); // front wheel arch
  c = imax(c, -well, 0.006);
  // pocket for the black panel at the base of the screen
  double W = W_scr(x, y, z);
  double pocket = mx(mx(mx(x - bonnet_end(y), -W - 0.004), mx(ay - 0.790, 0.030 - (k + 0.06))), w_s(x, z) - 0.040);
  if (x < 1.3 && x > 0.5 && z > 1.15) c = imax(c, -pocket, 0.003);
  // cabin hollow
  double cav = mx(k + 0.040, mx(mx(-0.705 - x, x - 0.98), 0.62 - z)); c = mx(c, -cav);
  // openings
  double gl = mx(glass2(x, z), 0.55 - ay); c = imax(c, -gl, 0.0035);
  double sc = mx(screen2(y, w_s(x, z)), -(W + 0.10)); if (z > 1.18 && x > 0.05) c = imax(c, -sc, 0.0035);
  double lm = mx(lamp2(x, ay, z), -(k + 0.13)); c = imax(c, -lm, 0.0025);
  double gr = mx(grille2(y, z), 2.18 - x); c = imax(c, -gr, 0.005);
  double lowf = mx(z - 0.765, 1.86 - x); c = imax(c, -lowf, 0.004);            // cut away behind the steel bumper
  double hd = (sqrt(sq((x + 0.270) / 0.108) + sq((z - 1.026) / 0.040) + sq((ay - S_side(-0.27, 1.026)) / 0.0185)) - 1) * 0.0185; if (x < 0 && x > -0.5) c = imax(c, -hd, 0.003); // handle scoop
  return c;
}
static int cab_cls(double x, double y, double z) { // 0 paint, 1 cabin trim, 2 hidden
  double k = cab_skin(x, y, z);
  if (k < -0.028) { if (x < 1.0 && x > -0.72 && z > 0.60 && z < 1.84) return 1; return 2; }
  return 0;
}
// Glass sits just under the paint; only its outer face is kept.
static double glass_side(double x, double y, double z) { double k = cab_skin(x, y, z); return mx(mx(k + 0.0045, -(k + 0.032)), mx(glass2(x, z) - 0.001, 0.5 - fabs(y))); }
static double glass_front(double x, double y, double z) { double k = W_scr(x, fabs(y), z); return mx(mx(k + 0.0035, -(k + 0.034)), mx(screen2(y, w_s(x, z)) - 0.001, 1.17 - z)); }
static double lamp_lens(double x, double y, double z) { double k = cab_skin(x, y, z), l = lamp2(x, fabs(y), z); return imax(mx(k + 0.0015, -(k + 0.020)), l + 0.0015, 0.003); }
static double lamp_bowl(double x, double y, double z) { // dark housing behind the lens
  double k = cab_skin(x, y, z), l = lamp2(x, fabs(y), z);
  double outer = mx(mx(l - 0.004, k + 0.006), -(k + 0.120));
  double step = 0.030 * ramp((z - 1.064) / 0.006, 0.4);
  double hollow = imax(l + 0.007, -(k + 0.080 - step), 0.010);
  return imax(outer, -hollow, 0.003);
}
static double cowl(double x, double y, double z) { // black panel at the base of the screen
  double k = cab_lower(x, fabs(y), z), W = W_scr(x, y, z), ay = fabs(y);
  double a = mx(mx(k + 0.013, -(k + 0.026)), mx(mx(x - bonnet_end(y) + 0.0015, -W - 0.002), ay - 0.788));
  // vent slots
  double slot = mx(fabs(fmod(ay + 10.0, 0.030) - 0.015) - 0.0055, mx(fabs(x - (bonnet_end(y) - 0.060)) - 0.022, ay - 0.62));
  return mx(a, -mx(slot, -(k + 0.019)));
}
static double handle(double x, double y, double z) {
  double ay = fabs(y), s = S_side(-0.27, 1.028), bow = 0.010 * sq((x + 0.270) / 0.09);
  return box3(x + 0.270, ay - (s + 0.0085 - bow), z - 1.030, 0.092, 0.0095, 0.0155, 0.0092);
}
static double mirror_shell(double x, double y, double z) { // white cap
  double ay = fabs(y), cx = 0.700, cy = 1.075, cz = 1.415;
  double px = x - cx, py = ay - cy, pz = z - cz;
  double tz = 0.098 - 0.10 * sq(py / 0.2) * 0.35, ty = 0.128;
  double body = pow(pow(fabs(py) / ty, 3.2) + pow(fabs(pz + 0.012 * py / 0.12) / tz, 3.2), 1 / 3.2) - 1; body *= 0.095;
  double depth = px - 0.072 * sqrt(mx(1 - sq(py / 0.165) * 0.72 - sq(pz / 0.125) * 0.60, 0.02));
  double a = cmaxd(body, depth, 0.035); a = imax(a, -(px + 0.030), 0.010);
  return a;
}
static double mirror_split(double x, double y, double z) { return z - (1.352 + 0.02 * (fabs(y) - 1.075)); }
static double mirror_cap(double x, double y, double z) { return imax(mirror_shell(x, y, z), -mirror_split(x, y, z) + 0.0010, 0.0025); }
static double mirror_base(double x, double y, double z) {
  double ay = fabs(y); double low = imax(mirror_shell(x, y, z) + 0.0015, mirror_split(x, y, z) + 0.0010, 0.0025);
  const double a[3] = {0.735, 0.905, 1.292}, b[3] = {0.705, 1.010, 1.345};
  double arm = capsule((x - 0.72) * 0.55 + 0.72, ay, z, a, b, 0.019);
  double foot = box3(x - 0.755, ay - 0.880, z - 1.283, 0.062, 0.022, 0.024, 0.014);
  double glassrec = mx(mirror_shell(x, y, z) + 0.012, x - 0.678);
  return imin(imin(mx(low, -glassrec), arm, 0.012), foot, 0.015);
}

// ---- Steel bull bar bumper: folded plate look, wings swept back, pockets for the lamps ----------
static double bar_f(double x, double ay) { return mx(mx(x - 2.620, (x - 2.620) * 0.866 + (ay - 0.47) * 0.5), (x - 2.430) * 0.425 + (ay - 0.80) * 0.905); }
static double bar_beam(double x, double y, double z) {
  double ay = fabs(y), f = imax(imax(x - 2.620, (x - 2.620) * 0.866 + (ay - 0.47) * 0.5, 0.004), (x - 2.430) * 0.425 + (ay - 0.80) * 0.905, 0.004), r = 0.0045;
  double b = imax(f, (z - 0.838) * 0.985 + (x - 2.35) * 0.10, r);
  b = imax(b, f * 0.589 + (z - 0.782) * 0.808, r);
  b = imax(b, f * 0.62 - (z - 0.640) * 0.785, r);
  b = imax(b, 0.530 + 0.24 * mx(ay - 0.52, 0) - z, r);
  b = imax(b, ay - 0.962, r); b = mx(b, -(f + 0.30));
  double q = hyp2(x - XF, z - 0.435); b = imax(b, 0.500 - q, r);
  // lamp pocket on the wing
  double la = -(x - 2.525) * 0.5 + (ay - 0.635) * 0.866, ln = (x - 2.525) * 0.866 + (ay - 0.635) * 0.5;
  b = imax(b, -mx(box2(la, z - 0.708, 0.128, 0.053, 0.018), -(ln + 0.050)), 0.003);
  // long vents either side of the plate, and one below
  b = imax(b, -mx(box2(ay - 0.335, z - 0.712, 0.075, 0.030, 0.010), -(f + 0.05)), 0.0025);
  b = imax(b, -mx(box2(y, z - 0.590, 0.30, 0.017, 0.010), -(f + 0.12)), 0.0025);
  return b;
}
static const double P_up[] = {2.632,0.800, 2.606,1.020, 2.528,1.228, 2.440,1.228, 2.512,1.010, 2.522,0.800};
static double bar_upright(double x, double y, double z) {
  double ay = fabs(y), p = POLY(x, z, P_up);
  double b = imax(p, fabs(ay - 0.360) - 0.041, 0.006);
  double front = 2.632 - x + (z > 1.02 ? (z - 1.02) * -0.375 - 0.026 : (z - 0.80) * -0.118); // recessed face
  return imax(b, -mx(box2(ay - 0.360, z - 0.965, 0.022, 0.120, 0.012), -(0.010 - front)), 0.003);
}
// ---- Wheel (local frame: axle along y, outer face at +y) ----------------------------------------
static const double P_hole[] = {0.1290,0.0052, 0.1290,-0.0052, 0.1715,-0.0190, 0.1715,0.0190};
static double rim(double x, double y, double z) {
  double r = hyp2(x, z), th = atan2(z, x);
  double barrel = mx(mx(r - 0.214, 0.2035 - r), mx(-y - 0.125, y - 0.100));
  double lipo = box2(r - 0.2190, y - 0.1065, 0.0180, 0.0115, 0.004), lipi = box2(r - 0.222, y + 0.122, 0.014, 0.008, 0.004);
  double q = clampd((r - 0.070) / 0.132, 0, 1), yf = 0.050 + 0.040 * q * q;
  double disc = mx(mx(y - yf, (yf - 0.024) - y) * 0.95, r - 0.206);
  double s = 2 * M_PI / 12, a = fmod(th + 40 * s + s / 2, s) - s / 2, px = r * cos(a), py = r * sin(a);
  double hole = POLY(px, py, P_hole) - 0.0115; disc = imax(disc, -hole, 0.0055);
  double lug = 2 * M_PI / 6, b = fmod(th + 40 * lug, lug) - lug / 2, lx = r * cos(b) - 0.0700, ly = r * sin(b), lr = hyp2(lx, ly);
  double hub = imax(r - 0.0470, mx(y - 0.0860, 0.02 - y), 0.006);
  double w = imin(imin(disc, hub, 0.008), mn(barrel, lipi), 0.004); w = imin(w, lipo, 0.005);
  w = imax(w, -mx(lr - 0.0165, 0.036 - y), 0.002);
  double hx = mx(fabs(lx), fabs(lx) * 0.5 + fabs(ly) * 0.866) - 0.0105; w = mn(w, imax(hx, mx(y - 0.066, 0.03 - y), 0.002));
  double cap = imax(r - 0.030, y - 0.0885, 0.002); w = mn(w, mx(cap, 0.05 - y));
  double bs = 2 * M_PI / 24, c = fmod(th + 40 * bs, bs) - bs / 2, bx = r * cos(c) - 0.2190, by = r * sin(c);
  w = mn(w, imax(hyp2(bx, by) - 0.0056, mx(y - 0.1225, 0.10 - y), 0.0016));
  return w;
}
