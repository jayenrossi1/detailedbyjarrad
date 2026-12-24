"""Direct geometry for the fabricated parts: rounded boxes, bent tubes, turned profiles, bevelled plates.
Every function returns (V, N, T): positions, normals, triangles, wound outwards."""
import numpy as np, math
def A(x): return np.asarray(x, np.float64)
def merge(*ms):
    V, N, T, o = [], [], [], 0
    for m in ms:
        if m is None or len(m[0]) == 0: continue
        V.append(m[0]); N.append(m[1]); T.append(m[2] + o); o += len(m[0])
    return np.vstack(V), np.vstack(N), np.vstack(T).astype(np.int32)
def xf(m, R=None, t=(0, 0, 0), s=None):
    V, N, T = m; V = V.copy(); N = N.copy()
    if s is not None: s = A(s); V = V * s; N = N / s; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; T = T[:, ::-1] if np.prod(s) < 0 else T
    if R is not None: V = V @ A(R).T; N = N @ A(R).T
    return V + A(t), N, T
def rot(axis, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return A({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis])
def mirror(m):
    V, N, T = m; f = A([1, -1, 1]); return V * f, N * f, T[:, ::-1].copy()
def grid(P, closed_u=False, closed_v=False, flip=False, N=None):
    """P: (nu, nv, 3). Normals from the grid unless given."""
    nu, nv, _ = P.shape
    if N is None:
        du = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed_u else np.gradient(P, axis=0)
        dv = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) if closed_v else np.gradient(P, axis=1)
        N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
        if flip: N = -N
    i = np.arange(nu if closed_u else nu - 1); j = np.arange(nv if closed_v else nv - 1); I, J = np.meshgrid(i, j, indexing='ij'); I2 = (I + 1) % nu; J2 = (J + 1) % nv
    a, b, c, d = (I * nv + J).ravel(), (I2 * nv + J).ravel(), (I2 * nv + J2).ravel(), (I * nv + J2).ravel()
    T = np.vstack([np.c_[a, b, c], np.c_[a, c, d]]); T = T[:, ::-1] if flip else T
    return P.reshape(-1, 3), N.reshape(-1, 3), T.astype(np.int32)
def rbox(c, h, r=0.004, seg=2, R=None):
    """Rounded box: centre, half sizes, edge radius."""
    h = A(h); r = min(r, h.min() * 0.999); V, N, T = [], [], []; o = 0; core = h - r
    a = np.linspace(-1, 1, 2); ang = np.linspace(0, math.pi / 4, seg + 1)
    # each face is a grid whose border bends round to 45 degrees on every side; neighbours meet there
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax + 1) % 3, (ax + 2) % 3
            tu = np.r_[-ang[::-1], ang]; su = np.r_[-np.ones(seg + 1), np.ones(seg + 1)]
            P = np.zeros((2 * seg + 2, 2 * seg + 2, 3)); Q = np.zeros_like(P)
            for i in range(2 * seg + 2):
                for j in range(2 * seg + 2):
                    d = np.zeros(3); d[ax] = 1.0; d[u] = math.tan(tu[i]); d[v] = math.tan(tu[j]); d /= np.linalg.norm(d); d[ax] *= sg
                    p = np.zeros(3); p[ax] = sg * core[ax]; p[u] = su[i] * core[u]; p[v] = su[j] * core[v]
                    P[i, j] = p + d * r; Q[i, j] = d
            g = grid(P, N=Q, flip=(sg < 0)); V.append(g[0]); N.append(g[1]); T.append(g[2] + o); o += len(g[0])
    m = (np.vstack(V), np.vstack(N), np.vstack(T).astype(np.int32)); return xf(m, R, c)
def fillet(pts, rad, n=5):
    """Round the corners of a polyline. rad: one value or one per interior corner."""
    pts = A(pts); out = [pts[0]]; k = len(pts); rad = [rad] * (k - 2) if np.isscalar(rad) else rad
    for i in range(1, k - 1):
        p, a, b = pts[i], pts[i - 1] - pts[i], pts[i + 1] - pts[i]; la, lb = np.linalg.norm(a), np.linalg.norm(b); a /= la; b /= lb
        th = math.acos(np.clip(a @ b, -1, 1)); 
        if rad[i - 1] <= 0 or th > math.pi - 1e-3: out.append(p); continue
        d = min(rad[i - 1] / math.tan(th / 2), la * 0.49, lb * 0.49); r = d * math.tan(th / 2); bis = (a + b) / np.linalg.norm(a + b); c = p + bis * (r / math.sin(th / 2))
        s, e = p + a * d - c, p + b * d - c; w = math.acos(np.clip(s @ e / (r * r), -1, 1))
        for q in range(n + 1): t = q / n; out.append(c + (math.sin((1 - t) * w) * s + math.sin(t * w) * e) / math.sin(w))
    out.append(pts[-1]); return A(out)
def frames(P, closed=False, up=(0, 0, 1)):
    P = A(P); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    u = A(up) - T[0] * (A(up) @ T[0]); 
    if np.linalg.norm(u) < 1e-3: u = A([1, 0, 0]) - T[0] * T[0][0]
    u /= np.linalg.norm(u); U = [u]
    for i in range(1, len(P)): u = U[-1] - T[i] * (U[-1] @ T[i]); u /= np.linalg.norm(u) + 1e-12; U.append(u)
    U = A(U); return T, U, np.cross(T, U)
def tube(P, r, n=12, caps=True, closed=False, round_cap=0.0):
    P = A(P); T, U, B = frames(P, closed); a = np.linspace(0, 2 * math.pi, n, endpoint=False); r = np.broadcast_to(A(r), (len(P),))
    D = U[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]; m = [grid(P[:, None] + D * r[:, None, None], closed_u=closed, closed_v=True, N=D)]
    if caps and not closed:
        for e, sg in ((0, -1), (-1, 1)):
            if round_cap > 0:
                rings, nr = [], []
                for q in np.linspace(0, math.pi / 2, 4): rings.append(P[e] + D[e] * r[e] * math.cos(q) + sg * T[e] * r[e] * round_cap * math.sin(q)); nr.append(D[e] * math.cos(q) + sg * T[e] * math.sin(q))
                m.append(grid(A(rings), closed_v=True, N=A(nr), flip=(sg < 0)))
            else:
                V = np.vstack([P[e], P[e] + D[e] * r[e]]); i = np.arange(n); t = np.c_[np.zeros(n, int), 1 + i, 1 + (i + 1) % n]; m.append((V, np.tile(sg * T[e], (n + 1, 1)), t if sg > 0 else t[:, ::-1]))
    return fixw(merge(*m))
def sweep(P, prof, up=(0, 0, 1), closed=False, caps=True):
    """Sweep a closed 2D profile (u along 'up', b sideways) with sharp profile corners."""
    P = A(P); prof = A(prof); T, U, B = frames(P, closed, up); n = len(prof); ms = []
    area = 0.5 * np.sum(prof[:, 0] * np.roll(prof[:, 1], -1) - np.roll(prof[:, 0], -1) * prof[:, 1]); prof = prof if area > 0 else prof[::-1]
    for i in range(n):
        p, q = prof[i], prof[(i + 1) % n]; e = q - p; nn = A([e[1], -e[0]]); nn /= np.linalg.norm(nn) + 1e-12
        a = P + U * p[0] + B * p[1]; b = P + U * q[0] + B * q[1]; No = U * nn[0] + B * nn[1]; ms.append(grid(np.stack([a, b], 1), closed_u=closed, N=np.stack([No, No], 1)))
    if caps and not closed:
        import mapbox_earcut as ec
        t = ec.triangulate_float64(prof, np.array([n], np.uint32)).reshape(-1, 3).astype(int)
        for e, sg in ((0, -1), (-1, 1)):
            V = P[e] + U[e] * prof[:, :1] + B[e] * prof[:, 1:]; tt = t.copy(); nrm = np.cross(V[tt[0][1]] - V[tt[0][0]], V[tt[0][2]] - V[tt[0][0]]); tt = tt if (nrm @ T[e]) * sg > 0 else tt[:, ::-1]; ms.append((V, np.tile(sg * T[e], (n, 1)), tt))
    return fixw(merge(*ms))
def rrect(w, h, r, n=3):
    out = []
    for cx, cy, a0 in ((w - r, h - r, 0), (-w + r, h - r, 90), (-w + r, -h + r, 180), (w - r, -h + r, 270)):
        for q in np.linspace(0, 90, n + 1): a = math.radians(a0 + q); out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return A(out)
def lathe(prof, n=48, sharp=None, a0=0.0, a1=None):
    """Turn a profile (radius, y) about the y axis. sharp: indices where the profile has a hard corner."""
    prof = A(prof); sharp = set(sharp or []); segs, cur = [], [0]
    for i in range(1, len(prof)):
        cur.append(i)
        if i in sharp and i != len(prof) - 1: segs.append(cur); cur = [i]
    segs.append(cur); full = a1 is None; a = np.linspace(a0, a0 + 2 * math.pi, n, endpoint=False) if full else np.linspace(a0, a1, n); ms = []
    for s in segs:
        p = prof[s]; d = np.gradient(p, axis=0) if len(p) > 2 else np.tile(p[-1] - p[0], (len(p), 1)); nn = np.c_[d[:, 1], -d[:, 0]]; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
        c, sn = np.cos(a)[:, None], np.sin(a)[:, None]
        V = np.stack([p[None, :, 0] * c, np.broadcast_to(p[None, :, 1], (n, len(p))), p[None, :, 0] * sn], 2); N = np.stack([nn[None, :, 0] * c, np.broadcast_to(nn[None, :, 1], (n, len(p))), nn[None, :, 0] * sn], 2)
        g = grid(V, closed_u=full, N=N); t0 = g[2][len(g[2]) // 2]; fn = np.cross(g[0][t0[1]] - g[0][t0[0]], g[0][t0[2]] - g[0][t0[0]]); 
        if fn @ g[1][t0].sum(0) < 0: g = (g[0], g[1], g[2][:, ::-1])
        ms.append(g)
    return fixw(merge(*ms))
def plate(poly, y0, y1, r=0.004, holes=()):
    """A bevelled plate: polygon in (x, z), from y0 to y1. Holes are plain cut-outs."""
    import mapbox_earcut as ec
    poly = A(poly); area = 0.5 * np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1]); poly = poly if area > 0 else poly[::-1]; n = len(poly)
    e = np.roll(poly, -1, 0) - poly; en = np.c_[e[:, 1], -e[:, 0]]; en /= np.linalg.norm(en, axis=1, keepdims=True); pn = np.roll(en, 1, 0); m = en + pn; m /= np.sum(m * en, axis=1, keepdims=True); inner = poly - m * r
    lo, hi = min(y0, y1), max(y0, y1); ms = []
    rings = [inner]; ends = [n]; 
    for hh in holes: rings.append(A(hh)); ends.append(ends[-1] + len(hh))
    P2 = np.vstack(rings); t = ec.triangulate_float64(P2, np.array(ends, np.uint32)).reshape(-1, 3).astype(int); a = P2[t[0]]; ccw = (a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[1][1] - a[0][1]) * (a[2][0] - a[0][0]) > 0
    for y, s in ((lo, -1), (hi, 1)):
        V = np.c_[P2[:, 0], np.full(len(P2), y), P2[:, 1]]; tt = t if (ccw == (s < 0)) else t[:, ::-1]; ms.append((V, np.tile([0, s, 0], (len(P2), 1)).astype(float), tt))
    for i in range(n):
        j = (i + 1) % n; nn = A([en[i, 0], 0, en[i, 1]])
        def quad(p0, p1, p2, p3, n0, n1, n2, n3):
            V = A([p0, p1, p2, p3]); N = A([n0, n1, n2, n3]); tt = np.array([[0, 1, 2], [0, 2, 3]]); f = np.cross(V[1] - V[0], V[2] - V[0]); return V, N, tt if f @ (n0 + n2) > 0 else tt[:, ::-1]
        o0, o1, i0, i1 = poly[i], poly[j], inner[i], inner[j]; dn, up = A([0, -1.0, 0]), A([0, 1.0, 0])
        ms.append(quad(A([o0[0], lo + r, o0[1]]), A([o1[0], lo + r, o1[1]]), A([o1[0], hi - r, o1[1]]), A([o0[0], hi - r, o0[1]]), nn, nn, nn, nn))
        ms.append(quad(A([o0[0], hi - r, o0[1]]), A([o1[0], hi - r, o1[1]]), A([i1[0], hi, i1[1]]), A([i0[0], hi, i0[1]]), nn, nn, up, up))
        ms.append(quad(A([o0[0], lo + r, o0[1]]), A([o1[0], lo + r, o1[1]]), A([i1[0], lo, i1[1]]), A([i0[0], lo, i0[1]]), nn, nn, dn, dn))
    for hh in holes:
        hh = A(hh); k = len(hh); c = hh.mean(0); q0 = np.c_[hh[:, 0], np.full(k, lo), hh[:, 1]]; q1 = np.c_[hh[:, 0], np.full(k, hi), hh[:, 1]]; nrm = c - hh; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True); N3 = np.c_[nrm[:, 0], np.zeros(k), nrm[:, 1]]
        g = grid(np.stack([q0, q1], 1), closed_u=True, N=np.stack([N3, N3], 1)); f = np.cross(g[0][g[2][0][1]] - g[0][g[2][0][0]], g[0][g[2][0][2]] - g[0][g[2][0][0]]); ms.append(g if f @ g[1][g[2][0][0]] > 0 else (g[0], g[1], g[2][:, ::-1]))
    return fixw(merge(*ms))
def ball(c, r, nu=16, nv=10, sc=(1, 1, 1)):
    th = np.linspace(0, math.pi, nv); ph = np.linspace(0, 2 * math.pi, nu, endpoint=False)
    D = np.stack([np.sin(th)[None] * np.cos(ph)[:, None], np.sin(th)[None] * np.sin(ph)[:, None], np.broadcast_to(np.cos(th)[None], (nu, nv))], 2); return xf(fixw(grid(D * r, closed_u=True, N=D)), None, c, sc)
def fixw(m):
    """Make winding agree with the normals."""
    V, N, T = m; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); s = np.einsum('ij,ij->i', f, N[T].sum(1)); T = T.copy(); T[s < 0] = T[s < 0][:, ::-1]; ar = np.linalg.norm(f, axis=1); return V, N, T[ar > 1e-12]
