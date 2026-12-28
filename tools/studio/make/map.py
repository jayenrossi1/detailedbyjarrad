"""The Tablelands road map: real town positions, main roads between them, as a distance field for the
floor of the scene, a small SVG for browsers without it, and the graph the ute drives on."""
import json, math, heapq, pathlib, subprocess, tempfile
import numpy as np, cv2
SITE = pathlib.Path(__file__).resolve().parents[1]
TOWNS = {'Atherton': (-17.2686, 145.4753), 'Mareeba': (-16.9966, 145.4236), 'Malanda': (-17.3519, 145.5950), 'Yungaburra': (-17.2706, 145.5833), 'Herberton': (-17.3833, 145.3833), 'Kuranda': (-16.8194, 145.6379), 'Ravenshoe': (-17.6050, 145.4833), 'Millaa Millaa': (-17.5117, 145.6128)}
# Main roads as lists of points; bends between towns are approximate.
R = [
 ['Kuranda', (-16.842, 145.612), (-16.853, 145.575), (-16.848, 145.545), (-16.868, 145.515), (-16.905, 145.482), (-16.945, 145.452), 'Mareeba'],
 ['Mareeba', (-17.040, 145.428), (-17.085, 145.431), (-17.1283, 145.4286), (-17.170, 145.444), (-17.2236, 145.4775), (-17.247, 145.479), 'Atherton'],
 ['Atherton', (-17.266, 145.505), (-17.258, 145.535), (-17.262, 145.562), 'Yungaburra'],
 ['Yungaburra', (-17.292, 145.598), (-17.312, 145.606), (-17.334, 145.602), 'Malanda'],
 ['Atherton', (-17.292, 145.492), (-17.306, 145.523), (-17.322, 145.552), (-17.340, 145.574), 'Malanda'],
 ['Malanda', (-17.385, 145.603), (-17.424, 145.601), (-17.463, 145.612), 'Millaa Millaa'],
 ['Atherton', (-17.292, 145.461), (-17.318, 145.440), (-17.345, 145.418), (-17.366, 145.396), 'Herberton'],
 ['Herberton', (-17.420, 145.388), (-17.462, 145.402), (-17.505, 145.420), (-17.560, 145.448), 'Ravenshoe'],
 ['Atherton', (-17.310, 145.482), (-17.360, 145.492), (-17.410, 145.487), (-17.462, 145.499), (-17.512, 145.493), (-17.560, 145.489), 'Ravenshoe'],
 ['Millaa Millaa', (-17.528, 145.582), (-17.546, 145.548), (-17.562, 145.515), (-17.582, 145.496), 'Ravenshoe'],
]
S = 1.25                                        # metres of floor for each kilometre
LAT0, LON0 = TOWNS['Atherton']; KY, KX = 110.65, 111.32 * math.cos(math.radians(17.25))
def xy(q):
    la, lo = TOWNS[q] if isinstance(q, str) else q
    return ((lo - LON0) * KX * S, (la - LAT0) * KY * S)
def curve(P, step=.35):
    """Centripetal Catmull-Rom through the points, evenly spaced."""
    P = [np.array(p, float) for p in P]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; t0 = 0; t1 = t0 + np.linalg.norm(b - a) ** .5; t2 = t1 + np.linalg.norm(c - b) ** .5; t3 = t2 + np.linalg.norm(d - c) ** .5
        for t in np.linspace(t1, t2, 40, endpoint=False):
            A1 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b; A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c; A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d
            B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2; B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; o.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    o = np.array(o + [P[-2]]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(o, axis=0).T))]; n = max(2, round(L[-1] / step)); s = np.linspace(0, L[-1], n + 1)
    return np.c_[np.interp(s, L, o[:, 0]), np.interp(s, L, o[:, 1])], L[-1]
names = list(TOWNS); roads = []
for r in R:
    c, L = curve([xy(q) for q in r]); roads.append({'a': names.index(r[0]), 'b': names.index(r[-1]), 'p': c, 'l': L})
dist = {names.index('Atherton'): 0.}; pq = [(0., names.index('Atherton'))]
while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]: continue
    for r in roads:
        for v, w in ((r['a'], r['b']), (r['b'], r['a'])):
            if v == u and d + r['l'] < dist.get(w, 1e9): dist[w] = d + r['l']; heapq.heappush(pq, (dist[w], w))
allp = np.vstack([r['p'] for r in roads]); lo = allp.min(0) - 7; hi = allp.max(0) + 7; size = hi - lo
W = 288; H = round(W * size[1] / size[0]); print('map', size.round(1), W, H, 'max', max(dist.values()))
gx = lo[0] + (np.arange(W) + .5) / W * size[0]; gy = hi[1] - (np.arange(H) + .5) / H * size[1]; X, Y = np.meshgrid(gx, gy); best = np.full((H, W), 1e9); along = np.zeros((H, W)); mx = max(dist.values()) * 1.15
for r in roads:
    p = r['p']; s = np.linspace(0, r['l'], len(p)); da, db = dist[r['a']], dist[r['b']]
    for i in range(len(p) - 1):
        a, b = p[i], p[i + 1]; x0, x1 = min(a[0], b[0]) - 6.2, max(a[0], b[0]) + 6.2; y0, y1 = min(a[1], b[1]) - 6.2, max(a[1], b[1]) + 6.2
        c0, c1 = np.searchsorted(gx, [x0, x1]); r0, r1 = H - np.searchsorted(gy[::-1], [y1, y0]); xs, ys = X[r0:r1, c0:c1], Y[r0:r1, c0:c1]
        ab = b - a; t = np.clip(((xs - a[0]) * ab[0] + (ys - a[1]) * ab[1]) / (ab @ ab), 0, 1); d = np.hypot(xs - a[0] - t * ab[0], ys - a[1] - t * ab[1]); m = d < best[r0:r1, c0:c1]; sv = s[i] + t * (s[i + 1] - s[i]); al = np.minimum(da + sv, db + r['l'] - sv)
        best[r0:r1, c0:c1][m] = d[m]; along[r0:r1, c0:c1][m] = al[m]
enc = np.clip(np.sqrt(np.clip(best, 0, 6) / 6), 0, 1); img = np.zeros((H, W, 3), np.uint8); img[..., 2] = np.round(enc * 255); img[..., 1] = np.round(np.clip(along / mx, 0, 1) * 255) * (best < 1.2)
cv2.imwrite(str(SITE / 'assets/map.png'), img, [cv2.IMWRITE_PNG_COMPRESSION, 9])
def rnd(v): return round(float(v), 2)
meta = {'s': S, 'lo': [rnd(lo[0]), rnd(lo[1])], 'size': [rnd(size[0]), rnd(size[1])], 'towns': [{'n': n, 'x': rnd(xy(n)[0]), 'y': rnd(xy(n)[1])} for n in names], 'roads': [{'a': r['a'], 'b': r['b'], 'p': [rnd(v) for q in curve([xy(k) for k in R[i]], 1.1)[0] for v in q]} for i, r in enumerate(roads)]}
(SITE / 'assets/map.json').write_text(json.dumps(meta, separators=(',', ':'))); print('png', (SITE / 'assets/map.png').stat().st_size, 'json', len(json.dumps(meta, separators=(',', ':'))))
