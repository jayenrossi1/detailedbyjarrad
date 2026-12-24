"""Every part of the ute, as (vertices, normals, triangles) tagged with a material and a group.
Groups: 'half' is mirrored to the other side, 'one' is drawn once, 'wheel' is drawn at each corner."""
import sys, math, time, pickle, numpy as np
import kit, geo
from geo import *
XF, XR, ZA = 1.53, -1.62, 0.415
FAST = '--fast' in sys.argv
PARTS = []   # (name, material, group, V, N, T)
def put(name, mat, group, m): PARTS.append((name, mat, group, *geo.fixw(m)))
def solid(name, h, err, nw=0.02, target=0, keep=None, planar=False, ang=13.0):
    V, T = kit.mesh(name, h * (1.6 if FAST else 1)); N = kit.grad(name, V)
    if keep is not None: T = T[keep(V[T].mean(1))]
    V, T, u = kit.compact(V, T); N = N[u]; S, e = kit.simplify(V, N, T, target, err, nw); V2, S, u = kit.compact(V, S); return corner_normals(name, V2.astype(np.float64), S, planar=planar, ang=ang)
def refine(V, T, lmax, project=None):
    """Split long edges so that light and shade can vary smoothly across big panels."""
    V = list(map(tuple, V)); T = [tuple(t) for t in T]
    for _ in range(7):
        P = A(V); t = np.array(T); e = np.stack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]], 1); L = np.linalg.norm(P[e[..., 0]] - P[e[..., 1]], axis=2); long = L > lmax
        if not long.any(): break
        mid, new = {}, []
        def m(a, b):
            k = (a, b) if a < b else (b, a)
            if k not in mid: mid[k] = len(P) + len(new); new.append((P[a] + P[b]) / 2)
            return mid[k]
        out = []
        for (a, b, c), l, ln in zip(T, long, L):
            n = int(l.sum())
            if n == 0: out.append((a, b, c)); continue
            if n == 3: x, y, z = m(a, b), m(b, c), m(c, a); out += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]; continue
            r = {0: (a, b, c), 1: (b, c, a), 2: (c, a, b)}
            if n == 1: i = int(np.argmax(l)); p, q, w = r[i]; x = m(p, q); out += [(p, x, w), (x, q, w)]
            else: i = int(np.argmin(l)); w, p, q = r[i]; x, y = m(p, q), m(q, w); out += [(p, x, y), (x, q, y)] + [(w, p, y)] if False else [(w, p, x), (w, x, y), (x, q, y)]
        nn = A(new); nn = project(nn) if project is not None else nn; V = [tuple(v) for v in P] + [tuple(v) for v in nn]; T = out
    return A(V), np.array(T, np.int32)
def projector(name, off=0.0):
    def f(P):
        P = P.copy()
        for _ in range(3): d = kit.ev(name, P); g = kit.grad(name, P); d = np.clip(d, -0.004, 0.004); P -= g * d[:, None]
        return P
    return f
def corner_normals(name, V, T, ang=13.0, inward=0.0055, planar=False):
    """One normal per corner, read just inside each triangle, so edges stay crisp and curves stay smooth."""
    C = V[T]; g = C.mean(1, keepdims=True); d = (g - C) * 0.12; L = np.linalg.norm(d, axis=2, keepdims=True); d *= np.minimum(1, inward / (L + 1e-12)); nc = kit.grad(name, (C + d).reshape(-1, 3)).reshape(-1, 3, 3)
    fn = np.cross(C[:, 1] - C[:, 0], C[:, 2] - C[:, 0]); fa = np.linalg.norm(fn, axis=1, keepdims=True); fn /= fa + 1e-15; bad = np.einsum('ijk,ik->ij', nc, fn) < math.cos(math.radians(40)); nc[bad] = np.repeat(fn[:, None], 3, 1)[bad]
    if planar: el = np.max(np.linalg.norm(C - np.roll(C, 1, axis=1), axis=2), axis=1); big = fa[:, 0] / (el + 1e-12) > 0.0045; nc[big] = np.repeat(fn[:, None], 3, 1)[big]
    vn = kit.grad(name, V); co = math.cos(math.radians(ang)); order = np.argsort(T.reshape(-1), kind='stable'); vid = T.reshape(-1)[order]; N0 = nc.reshape(-1, 3); w = np.repeat(fa[:, 0], 3); OV, ON, idx = [], [], np.empty(len(vid), np.int64); st = np.r_[0, np.flatnonzero(np.diff(vid)) + 1, len(vid)]
    for a, b in zip(st[:-1], st[1:]):
        cs = order[a:b]; v = vid[a]; n = N0[cs]
        if (n @ vn[v]).min() > co: OV.append(V[v]); ON.append(vn[v]); idx[cs] = len(OV) - 1; continue
        cl = []
        for c, nn in zip(cs, n):
            for q in cl:
                if q[0] @ nn > co * np.linalg.norm(q[0]): q[0] = q[0] + nn * (w[c] + 1e-9) / (w[cs].max() + 1e-9); q[1].append(c); break
            else: cl.append([nn * (w[c] + 1e-9) / (w[cs].max() + 1e-9), [c]])
        for q in cl: OV.append(V[v]); ON.append(q[0] / (np.linalg.norm(q[0]) + 1e-15)); idx[q[1]] = len(OV) - 1
    return A(OV), A(ON), idx.reshape(-1, 3).astype(np.int32)
def skin_at(off, name='skin'): return lambda P: np.abs(kit.ev(name, P) + off) < 0.0014
def on_skin(y, z, off=0.0, x0=1.6, x1=2.5):
    """x of the body front at (y, z), pushed inwards by off."""
    y, z = np.broadcast_arrays(A(y), A(z)); lo, hi = np.full(y.shape, x0), np.full(y.shape, x1)
    for _ in range(40): m = (lo + hi) / 2; f = kit.ev('skin', np.stack([m, y, z], -1).reshape(-1, 3)).reshape(y.shape) + off; hi = np.where(f > 0, m, hi); lo = np.where(f > 0, lo, m)
    return lo
def side_at(x, z, off=0.0):
    x, z = np.broadcast_arrays(A(x), A(z)); lo, hi = np.full(x.shape, 0.4), np.full(x.shape, 1.1)
    for _ in range(40): m = (lo + hi) / 2; f = kit.ev('skin', np.stack([x, m, z], -1).reshape(-1, 3)).reshape(x.shape) + off; hi = np.where(f > 0, m, hi); lo = np.where(f > 0, lo, m)
    return lo
def outline(name, pts, off, n=5):
    """Points of a rounded polygon: the model's outlines are a polygon grown by a radius."""
    pts = A(pts); area = 0.5 * np.sum(pts[:, 0] * np.roll(pts[:, 1], -1) - np.roll(pts[:, 0], -1) * pts[:, 1]); pts = pts if area > 0 else pts[::-1]; out = []
    for i in range(len(pts)):
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]; e0, e1 = b - a, c - b; n0, n1 = A([e0[1], -e0[0]]) / np.hypot(*e0), A([e1[1], -e1[0]]) / np.hypot(*e1); t0, t1 = math.atan2(n0[1], n0[0]), math.atan2(n1[1], n1[0]); d = (t1 - t0 + math.pi) % (2 * math.pi) - math.pi
        for q in np.linspace(0, 1, n if d > 0.2 else 2): t = t0 + d * q; out.append(b + off * A([math.cos(t), math.sin(t)]))
    return A(out)
def dense(P, step=0.045, closed=True):
    P = A(P); Q = [] 
    for i in range(len(P) if closed else len(P) - 1): a, b = P[i], P[(i + 1) % len(P)]; k = max(1, int(np.linalg.norm(b - a) / step)); Q += [a + (b - a) * q / k for q in range(k)]
    return A(Q)
t0 = time.time()
# ---- Cab ------------------------------------------------------------------------------------
V, T = kit.mesh('paint', 0.0055 if FAST else 0.0027); N = kit.grad('paint', V); c = kit.classify(V[T].mean(1)); DENSE = (V, N, T[c == 0])
for k, (mat, err, nw) in enumerate([('paint', 0.00055, 0.012), ('trim', 0.0020, 0.01)]):
    v, t, u = kit.compact(V, T[c == k]); n = N[u]; S, e = kit.simplify(v, n, t, 0, err * (1.5 if FAST else 1), nw); v2, S, u = kit.compact(v, S); v2 = v2.astype(float)
    if k == 0: v2, S = refine(v2, S, 0.085, projector('paint'))
    put('cab_' + mat, mat, 'half', corner_normals('paint', v2, S)); print('cab', mat, len(S))
put('glass_side', 'glass', 'half', solid('glass_side', 0.006, 0.0004, keep=skin_at(0.0045)))
put('glass_front', 'glass', 'half', solid('glass_front', 0.0045, 0.0004, keep=lambda P: kit.grad('glass_front', P) @ A([0.582, 0, 0.813]) > 0.7))
put('lamp_lens', 'lens', 'half', solid('lamp_lens', 0.0030, 0.0003, keep=skin_at(0.0015)))
put('lamp_bowl', 'gloss', 'half', solid('lamp_bowl', 0.0030, 0.0005))
put('cowl', 'plastic', 'half', solid('cowl', 0.0022, 0.0006))
put('handle', 'paint', 'half', solid('handle', 0.0022, 0.0003))
put('mirror_cap', 'paint', 'half', solid('mirror_cap', 0.0030, 0.0003, ang=50))
put('mirror_base', 'plastic', 'half', solid('mirror_base', 0.0030, 0.0005))
# clear parts take their normals from the smooth surface behind them, right up to the edge
for i, q in enumerate(PARTS):
    if q[0] in ('glass_side', 'glass_front', 'lamp_lens'): V = q[3]; PARTS[i] = (*q[:4], kit.grad('screen_surf' if q[0] == 'glass_front' else 'skin', V), q[5])
# lamp internals: two projectors and a light guide that runs along the bottom edge
for (y, z, r) in ((0.692, 1.066, 0.027), (0.782, 1.081, 0.024)):
    x = float(on_skin(y, z, 0.030)); prof = [(r * 1.18, -0.030), (r * 1.18, 0.0), (r * 1.02, 0.004), (r, -0.002)]
    ring = lathe(prof, 20, sharp=[1, 2]); lens = lathe([(r, -0.002), (r * 0.9, 0.005), (r * 0.6, 0.011), (r * 0.25, 0.0140), (0.0005, 0.0145)], 20)
    R = rot('z', -90); put('proj_ring', 'chrome', 'half', xf(ring, R, (x - 0.02, y, z))); put('proj_lens', 'headlight', 'half', xf(lens, R, (x - 0.02, y, z)))
ys = np.linspace(0.612, 0.838, 16); zs = np.interp(ys, [0.600, 0.800, 0.86], [1.0065, 1.0375, 1.049]); xs = on_skin(ys, zs, 0.016)
yt = np.linspace(0.6255, 0.6135, 5); zt = np.linspace(1.076, 1.018, 5); P = np.vstack([np.c_[on_skin(yt, zt, 0.018), yt, zt], np.c_[xs, ys, zs][1:]])
put('drl', 'drl', 'half', tube(P, 0.0052, 8))
# grille: frame, slats, dark core
ys = np.linspace(-0.548, 0.548, 27)
for i, z in enumerate(np.linspace(0.838, 1.072, 6)):
    x = on_skin(np.abs(ys), np.full_like(ys, z), 0.030); put('slat', 'gloss', 'one', sweep(np.c_[x, ys, np.full_like(ys, z)], rrect(0.0125, 0.024, 0.0045, 2), up=(0.25, 0, 1)))
put('grille_core', 'black', 'one', rbox((2.245, 0, 0.955), (0.03, 0.56, 0.165), 0.01, 1))
P = [(0, -0.553, 0.955)] + [(0, -0.553, 1.108), (0, 0.553, 1.108), (0, 0.553, 0.802), (0, -0.553, 0.802)] + [(0, -0.553, 0.954)]; P = fillet(P, 0.034, 5); P = dense(P[:-1], 0.05); P[:, 0] = on_skin(np.abs(P[:, 1]), P[:, 2], 0.001)
put('grille_frame', 'gloss', 'one', tube(P, 0.0105, 8, closed=True))
P_glass = [(0.785, 1.290), (0.262, 1.683), (0.216, 1.697), (-0.306, 1.700), (-0.373, 1.290)]; P = dense(outline('g', P_glass, 0.026)); put('seal_side', 'rubber', 'half', tube(np.c_[P[:, 0], side_at(P[:, 0], P[:, 1], 0.0022), P[:, 1]], 0.0052, 7, closed=True))
P_scr = [(-0.735, 0.010), (-0.572, 0.748), (0.572, 0.748), (0.735, 0.010)]; P = dense(outline('s', P_scr, 0.058), 0.05); sc = lambda y, s, off: np.stack([1.045 - 0.813 * s + 0.582 * (off - (0.100 * (y / 0.75) ** 2 - 0.016 * (1 - (2 * np.clip(s / 0.88, -0.3, 1.3) - 1) ** 2))), y, 1.292 + 0.582 * s + 0.813 * (off - (0.100 * (y / 0.75) ** 2 - 0.016 * (1 - (2 * np.clip(s / 0.88, -0.3, 1.3) - 1) ** 2)))], -1); put('seal_front', 'rubber', 'one', tube(sc(P[:, 0], P[:, 1], -0.0022), 0.0062, 7, closed=True))
P_lamp = [(0.602, 1.006), (0.634, 1.086), (0.800, 1.116), (1.00, 1.136), (1.00, 1.074), (0.800, 1.036)]; P = dense(outline('l', P_lamp, 0.014), 0.03); lx = lambda z: 1.925 + (1.14 - z) * 0.9
L = []
for y, z in P:
    if y > 0.905: continue
    x = float(on_skin(min(y, 0.905), z, 0.001))
    if x > lx(z) + 0.012 and y < 0.86: L.append((x, y, z))
top_ = [p for p in L if p[2] > np.interp(p[1], [0.6, 0.8, 1.0], [1.05, 1.076, 1.105])]; bot_ = [p for p in L if p not in top_]
def side_run(z0, z1, n):
    zz = np.linspace(z0, z1, n); return [(lx(z), float(side_at(lx(z), z, 0.001)), z) for z in zz]
def side_line(p0, zf, sg, n=6):
    """Follow the lamp's edge round the corner of the body to its tip."""
    out = []; xs_ = np.linspace(p0[0], lx(zf(0.90)), n + 1)[1:]
    for x in xs_:
        y = 0.87
        for _ in range(12): z = zf(y); y = float(side_at(x, z, 0.001))
        out.append((x, y, zf(y)))
    return out
zt_ = lambda y: np.interp(y, [0.80, 1.00], [1.1300, 1.1500]); zb_ = lambda y: np.interp(y, [0.80, 1.00], [1.0222, 1.0602])
top_.sort(key=lambda p: p[1]); bot_.sort(key=lambda p: p[1]); ring_ = bot_ + side_line(bot_[-1], zb_, 1) + side_line(top_[-1], zt_, 1)[::-1] + top_[::-1]; put('seal_lamp', 'rubber', 'half', tube(ring_, 0.0046, 7, closed=True))
# side repeater, wipers
x = 1.010; z = 0.985; put('repeater', 'amber', 'half', rbox((x, float(side_at(x, z)) + 0.001, z), (0.030, 0.005, 0.011), 0.0045, 1, rot('y', -8)))
def scr(y, s, off=0.0):
    """Point on the windscreen at lateral y and slope distance s, lifted by off."""
    y, s = np.broadcast_arrays(A(y), A(s)); k = 0.100 * (y / 0.75) ** 2 - 0.016 * (1 - (2 * np.clip(s / 0.88, -0.3, 1.3) - 1) ** 2); d = off - k
    return np.stack([1.045 - 0.813 * s + 0.582 * d, y, 1.292 + 0.582 * s + 0.813 * d], -1)
for y0, y1, s1 in ((0.52, -0.08, 0.125), (-0.14, -0.66, 0.16)):
    q = np.linspace(0, 1, 9); blade = scr(y0 + (y1 - y0) * q, 0.055 + (s1 - 0.055) * q, 0.010); put('wiper', 'plastic', 'one', tube(blade, 0.0055, 6))
    piv = scr(y0, -0.035, -0.004); mid = scr(y0 + (y1 - y0) * 0.55, 0.055 + (s1 - 0.055) * 0.55, 0.022); put('wiper_arm', 'plastic', 'one', tube([piv, scr(y0 - 0.02, 0.03, 0.020), mid], [0.0055, 0.0055, 0.0042], 6))
# ---- Bull bar --------------------------------------------------------------------------------
put('bar_beam', 'steel', 'half', solid('bar_beam', 0.0024, 0.0004, 0.006, planar=True)); put('bar_upright', 'steel', 'half', solid('bar_upright', 0.0024, 0.0004, 0.006, planar=True))
hoop = fillet([(2.487, 0, 1.206), (2.484, 0.36, 1.206), (2.452, 0.700, 1.198), (2.300, 0.935, 1.120), (2.232, 0.948, 0.960), (2.235, 0.930, 0.800)], [0.8, 0.22, 0.16, 0.20], 6); put('hoop', 'steel', 'half', tube(hoop, 0.0315, 14, caps=False))
a = 30; c = (2.525 - 0.030 * 0.866, 0.635 - 0.030 * 0.5, 0.708); Rz = rot('z', a)
fog = lathe([(0.043, -0.030), (0.043, 0.004), (0.038, 0.007), (0.036, 0.001)], 24, sharp=[1, 2]); put('fog_ring', 'chrome', 'half', xf(fog, rot('z', -90 + a), (c[0] + 0.02, c[1] - 0.04, c[2])))
fl = lathe([(0.036, 0.001), (0.028, 0.006), (0.0005, 0.010)], 24); put('fog_lens', 'foglight', 'half', xf(fl, rot('z', -90 + a), (c[0] + 0.02, c[1] - 0.04, c[2])))
put('ind', 'amber', 'half', rbox((c[0] - 0.045, c[1] + 0.078, c[2]), (0.006, 0.030, 0.040), 0.005, 1, Rz)); put('pocket', 'black', 'half', rbox((c[0] - 0.045, c[1] - 0.022, c[2]), (0.004, 0.130, 0.055), 0.002, 1, Rz))
hook = fillet([(2.50, 0.285, 0.565), (2.655, 0.285, 0.560), (2.655, 0.285, 0.500), (2.50, 0.285, 0.505)], 0.028, 5); put('hook', 'red', 'half', tube(hook, 0.0115, 8))
put('plate_back', 'plastic', 'one', rbox((2.6235, 0, 0.715), (0.004, 0.190, 0.070), 0.003, 1)); q = grid(A([[[2.6282, -0.186, 0.649], [2.6282, -0.186, 0.781]], [[2.6282, 0.186, 0.649], [2.6282, 0.186, 0.781]]])); put('plate', 'plate', 'one', q)
put('antenna', 'plastic', 'one', tube([(2.487, -0.335, 1.235), (2.487, -0.335, 1.33), (2.484, -0.335, 1.345), (2.470, -0.336, 1.70), (2.44, -0.338, 2.15)], [0.011, 0.011, 0.0066, 0.0060, 0.0046], 7)); put('ant_spring', 'chrome', 'one', tube([(2.487, -0.335, 1.262), (2.487, -0.335, 1.312)], 0.0145, 10))
put('skid', 'steel', 'one', plate([(2.56, 0.532), (2.30, 0.455), (1.98, 0.43), (1.98, 0.42), (2.30, 0.443), (2.565, 0.522)], -0.42, 0.42, 0.002))
# ---- Sills, arches, underbody ------------------------------------------------------------------
put('slider', 'steel', 'half', tube(fillet([(1.00, 0.80, 0.500), (0.93, 0.945, 0.480), (-0.72, 0.945, 0.480), (-0.80, 0.80, 0.500)], 0.10, 5), 0.0300, 12)); 
for x in (0.70, 0.08, -0.55): put('slider_leg', 'steel', 'half', tube([(x, 0.60, 0.545), (x, 0.93, 0.485)], 0.020, 8, caps=False))
put('sill', 'black', 'half', rbox((0.09, 0.72, 0.555), (0.90, 0.135, 0.035), 0.01, 1))
def arch(cx, cz, r, a0, a1, y0, y1, n=20):
    a = np.radians(np.linspace(a0, a1, n)); P = np.stack([np.stack([cx + r * np.cos(a), np.full(n, y), cz + r * np.sin(a)], -1) for y in (y0, y1)], 1); Nn = np.stack([np.stack([-np.cos(a), np.zeros(n), -np.sin(a)], -1)] * 2, 1); return fixw(grid(P, N=Nn))
put('liner_f', 'black', 'half', arch(XF, 0.435, 0.488, 11, 171, 0.42, 0.900)); put('mudflap_f', 'rubber', 'half', rbox((1.022, 0.800, 0.400), (0.006, 0.130, 0.165), 0.003, 1, rot('y', -5)))
a = np.radians(np.linspace(8, 174, 20)); V = np.vstack([[XF, 0.42, 0.435], np.c_[XF + 0.49 * np.cos(a), np.full(20, 0.42), 0.435 + 0.49 * np.sin(a)]]); i = np.arange(1, 20); put('liner_in', 'black', 'half', (V, np.tile([0, 1.0, 0], (21, 1)), np.c_[np.zeros(19, int), i, i + 1]))
put('chassis', 'black', 'half', sweep([(2.30, 0.40, 0.62), (0.9, 0.40, 0.60), (-1.0, 0.40, 0.62), (-1.62, 0.40, 0.78), (-2.95, 0.40, 0.80)], rrect(0.060, 0.034, 0.008, 1))); put('floor', 'black', 'half', rbox((0.35, 0.36, 0.60), (1.35, 0.36, 0.03), 0.01, 1)); put('engine', 'black', 'half', rbox((1.55, 0.18, 0.62), (0.55, 0.20, 0.16), 0.03, 1))
put('axle_r', 'black', 'half', tube([(XR, 0, ZA), (XR, 0.66, ZA)], 0.042, 12)); put('diff', 'black', 'half', ball((XR, 0.10, ZA), 0.150, 14, 9, (1.1, 0.9, 0.95))); put('axle_f', 'black', 'half', tube([(XF, 0.05, 0.44), (XF, 0.66, ZA)], 0.030, 8)); put('arm_f', 'black', 'half', sweep([(XF - 0.02, 0.32, 0.40), (XF - 0.01, 0.68, 0.33)], rrect(0.020, 0.07, 0.01, 1)))
for z in (0, 1, 2): put('spring', 'black', 'half', sweep([(XR + 0.62 - 0.1 * z, 0.50, 0.55 - 0.004 * z), (XR + 0.3, 0.50, 0.485 - 0.013 * z), (XR, 0.50, 0.470 - 0.013 * z), (XR - 0.3, 0.50, 0.490 - 0.013 * z), (XR - 0.66 + 0.1 * z, 0.50, 0.58 - 0.004 * z)], rrect(0.0055, 0.032, 0.002, 1)))
put('shock', 'red', 'half', tube([(XF + 0.02, 0.56, 0.42), (XF - 0.03, 0.50, 0.92)], 0.045, 12)); put('exhaust', 'steel', 'one', tube(fillet([(0.6, -0.46, 0.46), (-0.9, -0.52, 0.46), (-1.02, -0.80, 0.50), (-1.08, -0.955, 0.50)], 0.12, 5), 0.032, 12))
# ---- Tray and canopy ---------------------------------------------------------------------------
X0, X1 = -0.905, -2.965
put('tray_rail', 'powder', 'half', rbox(((X0 + X1) / 2, 0.905, 0.965), ((X0 - X1) / 2, 0.030, 0.044), 0.006, 2)); put('tray_floor', 'black', 'half', rbox(((X0 + X1) / 2, 0.44, 0.985), ((X0 - X1) / 2, 0.45, 0.018), 0.004, 1)); put('tray_end', 'powder', 'half', rbox((X1 + 0.028, 0.45, 0.965), (0.030, 0.485, 0.044), 0.006, 2))
for x in (-1.05, -2.20, -2.80): put('tray_cross', 'black', 'half', rbox((x, 0.44, 0.905), (0.035, 0.44, 0.035), 0.004, 1))
body = [(X0 - 0.012, 1.010), (X0 - 0.012, 1.962), (-2.690, 1.990), (X1 + 0.006, 1.735), (X1 + 0.006, 1.010)]
put('canopy', 'powder', 'one', plate(body, -0.900, 0.900, 0.012))
def rpoly(pts, r, n=4): p = fillet([((A(pts[0]) + A(pts[-1])) / 2)] + list(pts) + [((A(pts[0]) + A(pts[-1])) / 2)], r, n); return p[1:-1]
def inset(poly, d):
    poly = A(poly); area = 0.5 * np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1]); poly = poly if area > 0 else poly[::-1]; e = np.roll(poly, -1, 0) - poly; en = np.c_[e[:, 1], -e[:, 0]]; en /= np.linalg.norm(en, axis=1, keepdims=True); pn = np.roll(en, 1, 0); m = en + pn; m /= np.sum(m * en, axis=1, keepdims=True); return poly - m * d
door = [(X0 - 0.062, 1.062), (X0 - 0.062, 1.912), (-2.392, 1.930), (-2.392, 1.062)]; small = [(-2.452, 1.062), (-2.452, 1.928), (-2.672, 1.932), (X1 + 0.056, 1.712), (X1 + 0.056, 1.062)]
for nm, d in (('door', door), ('small', small)):
    o = rpoly(d, 0.030); put(nm + '_seal', 'rubber', 'half', plate(rpoly(inset(d, -0.007), 0.034), 0.895, 0.9055, 0.002)); put(nm, 'powder' if nm == 'small' else 'sign', 'half', plate(o, 0.900, 0.9145, 0.005))
    fr = plate(rpoly(inset(d, 0.034), 0.022), 0.9145, 0.9145 + 0.0, 0.0001) if False else None
    if nm == 'door':
        for z in np.linspace(1.115, 1.235, 4): put('rib', 'powder', 'half', sweep([(d[0][0] - 0.055, 0.9145, z), (d[2][0] + 0.055, 0.9145, z)], [(-0.012, -0.001), (0.012, -0.001), (0.007, 0.0065), (-0.007, 0.0065)], up=(0, 0, 1)) if True else None)
for x in (-1.32, -2.05, -2.70):
    z = 1.175 if x > -2.4 else 1.175; put('lock_plate', 'steel', 'half', xf(lathe([(0.0005, 0.004), (0.036, 0.004), (0.040, 0.0), (0.040, -0.004)], 24, sharp=[2]), None, (x, 0.9185 if x > -2.4 else 0.9150, z))); put('lock', 'chrome', 'half', rbox((x, 0.9275, z), (0.008, 0.007, 0.026), 0.004, 1)); put('lock_t', 'chrome', 'half', rbox((x, 0.934, z + 0.018), (0.024, 0.006, 0.009), 0.004, 1))
hinge = [(X0 - 0.10, 0.905, 1.950), (-2.40, 0.905, 1.969)]; put('hinge', 'powder', 'half', tube(hinge, 0.010, 8))
# racks on the canopy and over the cab
for x in (-1.10, -1.72, -2.36): 
    zt = 1.968 + (X0 - x) * 0.0157; put('rack_bar', 'steel', 'half', rbox((x, 0.44, zt + 0.062), (0.028, 0.46, 0.014), 0.008, 2)); put('rack_foot', 'steel', 'half', rbox((x, 0.80, zt + 0.026), (0.036, 0.022, 0.030), 0.006, 1))
put('rack_rail', 'steel', 'half', tube(fillet([(-0.98, 0.880, 1.985), (-1.02, 0.880, 2.085), (-2.44, 0.880, 2.110), (-2.52, 0.880, 2.015)], 0.05, 5), 0.0165, 10))
put('awning', 'canvas', 'one', tube([(-1.00, 1.010, 1.975), (-2.62, 1.010, 1.998)], 0.066, 16, round_cap=0.25)); 
for x in (-1.18, -2.40): put('awning_strap', 'plastic', 'one', tube([(x - 0.016, 1.010, 1.977 + (X0 - x) * 0.0142), (x + 0.016, 1.010, 1.977 + (X0 - x) * 0.0142)], 0.0685, 16)); put('awning_arm', 'steel', 'one', rbox((x, 0.915, 2.055), (0.022, 0.075, 0.006), 0.003, 1))
def roofz(x, y): 
    x, y = np.broadcast_arrays(A(x), A(y)); lo, hi = np.full(x.shape, 1.6), np.full(x.shape, 2.0)
    for _ in range(40): m = (lo + hi) / 2; f = kit.ev('skin', np.stack([x, y, m], -1).reshape(-1, 3)).reshape(x.shape); hi = np.where(f > 0, m, hi); lo = np.where(f > 0, lo, m)
    return lo
zr = 1.955; put('roof_rail', 'steel', 'half', sweep([(0.215, 0.560, zr), (-0.700, 0.560, zr)], rrect(0.022, 0.014, 0.006, 2)))
for x in np.linspace(0.12, -0.62, 6): put('roof_slat', 'steel', 'half', rbox((x, 0.275, zr + 0.004), (0.034, 0.275, 0.011), 0.006, 1))
put('roof_front', 'steel', 'half', rbox((0.222, 0.28, zr), (0.013, 0.29, 0.022), 0.006, 1)); 
for x in (0.10, -0.60): z = float(roofz(x, 0.545)); put('roof_leg', 'steel', 'half', plate([(x + 0.045, z - 0.006), (x - 0.045, z - 0.006), (x - 0.028, zr - 0.01), (x + 0.028, zr - 0.01)], 0.545, 0.572, 0.003))
put('lightbar', 'black', 'half', rbox((0.268, 0.265, zr + 0.002), (0.032, 0.275, 0.033), 0.008, 2)); put('lightbar_lens', 'lightbar', 'half', rbox((0.2985, 0.258, zr + 0.002), (0.004, 0.255, 0.024), 0.003, 1))
# below the tray
put('toolbox', 'powder', 'half', rbox((-2.49, 0.725, 0.742), (0.355, 0.165, 0.158), 0.010, 2)); put('toolbox_lid', 'powder', 'half', rbox((-2.49, 0.893, 0.742), (0.325, 0.006, 0.128), 0.005, 1)); put('tb_lock', 'chrome', 'half', rbox((-2.49, 0.902, 0.800), (0.022, 0.006, 0.010), 0.004, 1))
put('tank', 'powder', 'half', rbox((-1.045, 0.735, 0.735), (0.100, 0.155, 0.150), 0.014, 2))
guard = arch(XR, 0.440, 0.462, 14, 166, 0.660, 0.948, 22); outer = arch(XR, 0.440, 0.476, 14, 166, 0.660, 0.948, 22); outer = (outer[0], -outer[1], outer[2][:, ::-1]); a = np.radians(np.linspace(14, 166, 22)); edge = fixw(grid(np.stack([np.stack([XR + r * np.cos(a), np.full(22, 0.948), 0.440 + r * np.sin(a)], -1) for r in (0.462, 0.476)], 1), N=np.stack([np.tile([0, 1.0, 0], (22, 1))] * 2, 1))); put('mudguard', 'plastic', 'half', merge(guard, outer, edge))
put('mudflap', 'rubber', 'half', rbox((-2.105, 0.805, 0.470), (0.006, 0.145, 0.150), 0.003, 1, rot('y', -4)))
put('tail_box', 'black', 'half', rbox((X1 - 0.012, 0.790, 0.968), (0.022, 0.125, 0.040), 0.006, 1)); put('tail_red', 'tail', 'half', rbox((X1 - 0.034, 0.830, 0.968), (0.004, 0.078, 0.030), 0.003, 1)); put('tail_amber', 'amber', 'half', rbox((X1 - 0.034, 0.715, 0.968), (0.004, 0.032, 0.030), 0.003, 1))
put('towbar', 'steel', 'half', rbox((X1 + 0.05, 0.30, 0.70), (0.045, 0.32, 0.045), 0.008, 1)); put('rear_bar', 'steel', 'half', tube(fillet([(X1 - 0.03, 0, 0.72), (X1 - 0.03, 0.74, 0.72), (X1 + 0.12, 0.88, 0.80)], 0.10, 5), 0.030, 10, caps=False))
put('back_door', 'powder', 'one', rbox((X1 + 0.002, 0, 1.372), (0.010, 0.800, 0.318), 0.006, 1)); put('back_seal', 'rubber', 'one', rbox((X1 + 0.004, 0, 1.372), (0.006, 0.808, 0.326), 0.004, 1)); put('back_lock', 'chrome', 'one', rbox((X1 - 0.014, 0, 1.12), (0.006, 0.030, 0.009), 0.004, 1)); put('back_plate_b', 'plastic', 'one', rbox((X1 - 0.004, 0, 0.905), (0.004, 0.190, 0.070), 0.003, 1)); put('back_plate', 'plate', 'one', grid(A([[[X1 - 0.0086, 0.186, 0.839], [X1 - 0.0086, 0.186, 0.971]], [[X1 - 0.0086, -0.186, 0.839], [X1 - 0.0086, -0.186, 0.971]]])))
# ---- Cabin ---------------------------------------------------------------------------------------
for sy in (1,):
    y = 0.375; put('seat', 'seat', 'half', rbox((0.02, y, 0.955), (0.255, 0.245, 0.080), 0.055, 3, rot('y', 7))); put('seat_back', 'seat', 'half', rbox((-0.345, y, 1.255), (0.072, 0.235, 0.300), 0.055, 3, rot('y', -13))); put('headrest', 'seat', 'half', rbox((-0.448, y, 1.612), (0.046, 0.128, 0.070), 0.040, 3, rot('y', -10))); 
    for d in (-0.055, 0.055): put('post', 'chrome', 'half', tube([(-0.415, y + d, 1.50), (-0.442, y + d, 1.58)], 0.007, 6, caps=False))
put('console', 'trim', 'half', rbox((0.05, 0, 0.93), (0.42, 0.095, 0.115), 0.03, 2)); 
dash = [(0.895, 0.80), (0.895, 1.250), (0.820, 1.268), (0.690, 1.248), (0.655, 1.205), (0.665, 1.090), (0.730, 1.020), (0.745, 0.80)]; put('dash', 'trim', 'one', plate(rpoly(dash, 0.03, 3), -0.700, 0.700, 0.01)); put('binnacle', 'trim', 'one', rbox((0.715, -0.365, 1.262), (0.085, 0.175, 0.045), 0.03, 2)); put('screen', 'screen', 'one', rbox((0.664, 0.0, 1.190), (0.010, 0.115, 0.066), 0.006, 1, rot('y', -10)))
a = np.linspace(0, 2 * math.pi, 30, endpoint=False); W = np.c_[np.zeros(30), 0.185 * np.cos(a), 0.185 * np.sin(a)]; Rw = rot('y', -24); C = A([0.520, -0.365, 1.170]); put('wheel_ring', 'trim', 'one', xf(tube(W, 0.0155, 8, closed=True), Rw, C)); put('wheel_hub', 'trim', 'one', xf(rbox((0.010, 0, 0), (0.022, 0.066, 0.052), 0.02, 2), Rw, C))
for g in (0, 180, 270): d = math.radians(g); put('spoke', 'trim', 'one', xf(tube([(0.012, 0.05 * math.cos(d), 0.05 * math.sin(d)), (0, 0.18 * math.cos(d), 0.18 * math.sin(d))], 0.013, 6, caps=False), Rw, C))
put('column', 'trim', 'one', xf(tube([(0.03, 0, 0), (0.20, 0, 0)], 0.030, 8), Rw, C)); put('mirror_in', 'plastic', 'one', rbox((0.330, 0, 1.690), (0.012, 0.115, 0.032), 0.010, 2)); put('visor', 'trim', 'half', rbox((0.250, 0.36, 1.752), (0.075, 0.16, 0.006), 0.004, 1, rot('y', 24)))
# ---- Wheel ---------------------------------------------------------------------------------------
put('rim', 'alloy', 'wheel', solid('rim', 0.0025, 0.00085, 0.004))
side = [(0.224, 0.098), (0.232, 0.112), (0.250, 0.1255), (0.262, 0.1290), (0.266, 0.1315), (0.274, 0.1315), (0.278, 0.1300), (0.300, 0.1370), (0.322, 0.1395), (0.326, 0.1425), (0.340, 0.1420), (0.352, 0.1390), (0.368, 0.1330), (0.384, 0.1240), (0.396, 0.1130), (0.4015, 0.0950)]
tread = [(0.4015, 0.0950), (0.4035, 0.050), (0.404, 0.0), (0.4035, -0.050), (0.4015, -0.0950)]; prof = side + tread[1:] + [(r, -y) for r, y in side[::-1]][1:]
put('tyre', 'rubber', 'wheel', lathe(prof, 60, sharp=[]))
def block(a0, a1, y0, y1, r0, r1, sk=0.0, sh=0.0, tp=0.10):
    """One tread block between two angles; sk skews it across the tyre, sh drops the outer end round the shoulder."""
    def p(a, y, r): return (r * math.cos(a), y, r * math.sin(a))
    am, ym = (a0 + a1) / 2, (y0 + y1) / 2; B, Tt = [], []
    for (a, y) in ((a0, y0), (a1, y0), (a1, y1), (a0, y1)): dr = sh if abs(y) > 0.108 else 0; ak = a + sk * (y - ym); B.append(p(ak, y, r0 - dr)); Tt.append(p(am + sk * (y - ym) + (a - am) * (1 - tp), ym + (y - ym) * (1 - tp * 0.7), r1 - dr))
    ms = []
    def q(P): P = A(P); n = np.cross(P[1] - P[0], P[2] - P[0]); n /= np.linalg.norm(n); c = P.mean(0) - A(p(am, ym, (r0 + r1) / 2 - 0.01)); n = n if n @ c > 0 else -n; ms.append((P, np.tile(n, (4, 1)), np.array([[0, 1, 2], [0, 2, 3]])))
    q(Tt)
    for i in range(4): j = (i + 1) % 4; q([B[i], B[j], Tt[j], Tt[i]])
    return merge(*ms)
bl = []; n = 44; st = 2 * math.pi / n
for i in range(n):
    a = i * st; j = i % 2
    for s in (1, -1):
        o = 0 if s > 0 else st / 2
        bl.append(block(a + o + 0.06 * st, a + o + 0.80 * st, s * 0.078, s * (0.131 if j else 0.124), 0.386, 0.4150, s * 0.5, 0.020 if j else 0.014))
        bl.append(block(a + o + 0.30 * st, a + o + 1.06 * st, s * 0.034, s * 0.070, 0.400, 0.4150, s * -2.6))
        bl.append(block(a + o + 0.10 * st, a + o + (0.46 if j else 0.40) * st, s * 0.1275, s * 0.1445, 0.345, 0.386, 0.0, 0.0, 0.05))
    bl.append(block(a + 0.02 * st, a + 0.78 * st, -0.026, 0.026, 0.400, 0.4155, 3.0 if j else -3.0))
put('tread', 'rubber', 'wheel', merge(*bl))
disc = lathe([(0.075, 0.012), (0.158, 0.012), (0.158, -0.012), (0.075, -0.012)], 36, sharp=[1, 2]); put('brake', 'disc', 'wheel', xf(disc, None, (0, 0.006, 0))); put('hubcore', 'black', 'wheel', lathe([(0.0005, 0.030), (0.075, 0.030), (0.080, -0.05), (0.080, -0.10)], 20, sharp=[1]))
a = np.radians(np.linspace(58, 122, 9)); cal = sweep(np.c_[0.137 * np.cos(a), np.full(9, 0.006), 0.137 * np.sin(a)], rrect(0.030, 0.036, 0.010, 2), up=(0, 0, 1)); put('caliper', 'red', 'caliper', cal)
if __name__ == '__main__':
    tot = {}
    for nm, mat, g, V, N, T in PARTS: tot.setdefault(g, [0, 0]); tot[g][0] += len(V); tot[g][1] += len(T)
    big = sorted(((len(p[5]), p[0]) for p in PARTS), reverse=True)[:16]; print(tot, round(time.time() - t0, 1), 's'); print(big)
    pickle.dump(PARTS, open(kit.WORK + '/ute.pkl', 'wb'))
