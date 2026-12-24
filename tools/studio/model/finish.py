"""Drop everything no camera can see, bake the studio light into every vertex, pack the lot small."""
import sys, math, time, pickle, zlib, json, ctypes as C, numpy as np
import build_model as B, kit, geo, meshoptimizer as mo
from build_model import refine, projector, corner_normals
t0 = time.time(); K = C.CDLL(kit.WORK + '/bake.so'); fp = lambda a: a.ctypes.data_as(C.POINTER(C.c_float))
XF, XR, ZA, YW = B.XF, B.XR, B.ZA, 0.800
ALB = dict(paint=0.78, alloy=0.45, chrome=0.6, red=0.25, amber=0.3, seat=0.05, disc=0.35)
CLEAR = {'glass', 'lens'}
SMALL = {'repeater', 'handle', 'wiper', 'wiper_arm', 'antenna', 'ant_spring', 'lock', 'lock_t', 'lock_plate', 'rib', 'hinge', 'plate_back', 'seal_side', 'seal_front', 'seal_lamp', 'grille_frame', 'mirror_base'}
def world(parts):
    tris, al = [], []
    for nm, mat, g, V, N, T in parts:
        if mat in CLEAR or nm in SMALL: continue
        a = ALB.get(mat, 0.03); inst = []
        if g == 'half': inst = [(1, 1, (0, 0, 0)), (1, -1, (0, 0, 0))]
        elif g == 'one': inst = [(1, 1, (0, 0, 0))]
        else: inst = [(1, sy, (x, sy * YW, ZA)) for x in (XF, XR) for sy in (1, -1)]
        for sx, sy, o in inst: tris.append((V * [sx, sy, 1] + np.array(o))[T].reshape(-1, 9)); al.append(np.full(len(T), a))
    G = 14.0; tris.append(np.array([[-G, -G, 0, G, -G, 0, G, G, 0], [-G, -G, 0, G, G, 0, -G, G, 0]], float)); al.append(np.full(2, 0.03))
    return np.ascontiguousarray(np.vstack(tris), np.float32), np.ascontiguousarray(np.concatenate(al), np.float32)
def build(parts):
    t, a = world(parts); K.bvh_build(fp(t), fp(a), len(t)); return len(t)
LIGHTS = np.array([[0, 0, 4.3, 3.2, 0, 0, 0, -1.5, 0, 1], [0, 5.2, 1.9, 4.5, 0, 0, 0, 0, 1.1, 1], [0, -5.2, 1.9, -4.5, 0, 0, 0, 0, 1.1, 1], [7.0, 0, 1.9, 0, -2.8, 0, 0, 0, 1.1, 1], [-7.0, 0, 1.9, 0, 2.8, 0, 0, 0, 1.1, 1]], np.float32)
K.lights(fp(np.ascontiguousarray(LIGHTS.ravel())))
def bake(P, N, nd, ni, eps=0.002):
    P = np.ascontiguousarray(P, np.float32); N = np.ascontiguousarray(N, np.float32); o = np.zeros((len(P), 7), np.float32); K.bake(fp(P), fp(N), len(P), nd, ni, C.c_float(eps), fp(o)); return o
parts = [list(p) for p in B.PARTS]; n = build(parts); print('occluders', n, round(time.time() - t0, 1))
# turned and swept pieces can come out inside out; the side that sees more daylight is the outside
fl = []
for p in parts:
    if p[0] in ('cab_paint', 'cab_trim', 'rim', 'liner_f', 'liner_in', 'mudguard', 'plate', 'back_plate') or p[1] in CLEAR: continue
    V, N, T = p[3], p[4], p[5]; o = np.array([XF, YW, ZA]) if p[2] in ('wheel', 'caliper') else np.zeros(3); k = np.linspace(0, len(T) - 1, min(len(T), 400)).astype(int); c = V[T[k]].mean(1) + o; n = np.cross(V[T[k][:, 1]] - V[T[k][:, 0]], V[T[k][:, 2]] - V[T[k][:, 0]]); w = np.linalg.norm(n, axis=1); n = n / (w[:, None] + 1e-15)
    # a solid's own far wall is close behind a wrong-facing surface, so test for a hit within the part's size
    a1, a2 = bake(c, n, 1, 49, 0.0012)[:, 6], bake(c, -n, 1, 49, 0.0012)[:, 6]; s1, s2 = (a1 * w).sum(), (a2 * w).sum()
    vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum() / 6
    if s2 > s1 * 1.15 and s2 > 0: p[4] = -N; p[5] = T[:, ::-1].copy(); fl.append(p[0])
print('turned the right way out:', fl)
# 1. the paint: hidden faces go first, then the visible skin is simplified on its own
V, N, T = B.DENSE; c = V[T].mean(1); nn = N[T].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; vis = bake(c, nn, 1, 25, 0.003)[:, 6] > 0; print('dense paint', len(T), 'visible', int(vis.sum()), round(time.time() - t0, 1))
# grow the visible set by a couple of rings so edges are never nibbled
for _ in range(14): vv = np.zeros(len(V), bool); vv[T[vis]] = True; vis = vv[T].any(1)
v, t, u = kit.compact(V, T[vis]); nr = N[u]; S, e = kit.simplify(v, nr, t, 0, 0.00070, 0.0030); v2, S, u = kit.compact(v, S); print('paint simplified', len(S)); v2, S = refine(v2.astype(float), S, 0.130, projector('paint')); pv, pn, pt = corner_normals('paint', v2, S); print('paint final', len(pt))
for p in parts:
    if p[0] == 'cab_paint': p[3], p[4], p[5] = pv, pn, pt
# 2. long flat pieces get a few more vertices so light can fall off across them
for p in parts:
    lim = {'canopy': 0.45, 'door': 0.40, 'small': 0.40, 'tray_rail': 0.70, 'toolbox': 0.4, 'toolbox_lid': 0.4, 'back_door': 0.6, 'glass_front': 0.25}.get(p[0])
    if lim:
        V, N, T = p[3], p[4], p[5]; m = np.c_[V, N]; V2, T2 = refine(m, T, lim) if False else (None, None)
        # split in place, interpolating normals
        for _ in range(5):
            e = np.stack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], 1); L = np.linalg.norm(V[e[..., 0]] - V[e[..., 1]], axis=2); 
            if L.max() <= lim: break
            mid, nv, nnm, out = {}, [], [], []
            key = {}; q = np.round(V * 1e4).astype(np.int64); pid = [key.setdefault(tuple(r), i) for i, r in enumerate(q)]
            def M(a, b):
                k = (min(a, b), max(a, b))
                if k not in mid: mid[k] = len(V) + len(nv); nv.append((V[a] + V[b]) / 2); w = N[a] + N[b]; nnm.append(w / np.linalg.norm(w))
                return mid[k]
            for (a, b, c), l in zip(T, L):
                s = l > lim; k = int(s.sum())
                if k == 0: out.append((a, b, c))
                elif k == 3: x, y, z = M(a, b), M(b, c), M(c, a); out += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
                else:
                    r = [(a, b, c), (b, c, a), (c, a, b)]
                    if k == 1: i = int(np.argmax(s)); a1, b1, c1 = r[i]; x = M(a1, b1); out += [(a1, x, c1), (x, b1, c1)]
                    else: i = int(np.argmin(s)); w, a1, b1 = r[i][0], r[i][1], r[i][2]; x, y = M(a1, b1), M(b1, w); out += [(w, a1, x), (w, x, y), (x, b1, y)]
            V = np.vstack([V, nv]); N = np.vstack([N, nnm]); T = np.array(out, np.int32)
        p[3], p[4], p[5] = V, N, T
build(parts)
# 3. cull and bake
out = []; tot = 0; cut = 0
for nm, mat, g, V, N, T in parts:
    if g in ('wheel', 'caliper'):
        o = np.zeros((len(V), 7), np.float32)
        for x in (XF, XR): o = np.maximum(o, bake(V + [x, YW, ZA], N, 36, 100)) if False else o + 0.5 * bake(V + [x, YW, ZA], N, 36, 144)
        keep = np.ones(len(T), bool) if g == 'caliper' else (o[T, 6] > 0.004).any(1)
    else:
        o = bake(V, N, 100 if mat == 'paint' else 49, 196); cen = V[T].mean(1); cn = N[T].sum(1); cn /= np.linalg.norm(cn, axis=1, keepdims=True) + 1e-9; oc = bake(cen, cn, 1, 49); keep = (o[T, 6] > 0).any(1) | (oc[:, 6] > 0)
    # a vertex buried inside a neighbour knows nothing about light; let it borrow from the ones that can see
    if g not in ('wheel', 'caliper'):
        key = np.unique(np.round(V * 1e4).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); dark = o[:, 6] < 0.045
        if dark.any() and not dark.all():
            E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.vstack([E, E[:, ::-1]])
            for _ in range(24):
                if not dark.any(): break
                m = dark[E[:, 0]] & ~dark[E[:, 1]]; acc = np.zeros_like(o); cnt = np.zeros(len(V)); np.add.at(acc, E[m, 0], o[E[m, 1]]); np.add.at(cnt, E[m, 0], 1); f = cnt > 0
                if not f.any(): break
                o[f] = acc[f] / cnt[f][:, None]; dark = dark & ~f
    cut += int((~keep).sum()); tot += int(keep.sum())
    if not keep.any(): print('hidden:', nm); continue
    u, inv = np.unique(T[keep], return_inverse=True); out.append((nm, mat, g, V[u], N[u], inv.reshape(-1, 3).astype(np.int32), o[u]))
print('kept', tot, 'cut', cut, round(time.time() - t0, 1))
gx, gy = np.meshgrid(np.linspace(-5, 5, 128), np.linspace(-3.2, 3.2, 80)); F = np.c_[gx.ravel(), gy.ravel(), np.zeros(gx.size)]; fl = bake(F, np.tile([0, 0, 1.0], (len(F), 1)), 100, 256, 0.004).reshape(80, 128, 7)
pickle.dump((out, fl), open(kit.WORK + '/baked.pkl', 'wb')); print('done', round(time.time() - t0, 1)); print({g: sum(len(p[5]) for p in out if p[2] == g) for g in ('half', 'one', 'wheel', 'caliper')}, {g: sum(len(p[3]) for p in out if p[2] == g) for g in ('half', 'one', 'wheel', 'caliper')})
E = np.vstack([p[6] for p in out if p[1] == 'paint']); print('paint light percentiles', np.percentile(E, [50, 90, 99, 100], axis=0).round(3))
