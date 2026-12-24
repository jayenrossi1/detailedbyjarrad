"""Panel gaps as a distance map: three views (side, top, front) in the three channels of one texture."""
import numpy as np, zlib, kit
W, H = 1024, 448
X0, X1 = -0.90, 2.50
def seg(px, pz, pts, closed=False):
    pts = np.asarray(pts, float); d = np.full(px.shape, 1e9); n = len(pts); 
    for i in range(n if closed else n - 1):
        a, b = pts[i], pts[(i + 1) % n]; e = b - a; t = np.clip(((px - a[0]) * e[0] + (pz - a[1]) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(px - a[0] - e[0] * t, pz - a[1] - e[1] * t))
    return d
def poly(px, pz, pts):
    pts = np.asarray(pts, float); d = seg(px, pz, pts, True); ins = np.zeros(px.shape, bool); n = len(pts); j = n - 1
    for i in range(n):
        a, b = pts[i], pts[j]; c = ((a[1] > pz) != (b[1] > pz)) & (px < (b[0] - a[0]) * (pz - a[1]) / (b[1] - a[1] + 1e-12) + a[0]); ins ^= c; j = i
    return np.where(ins, -d, d)
DOOR = [(0.853, 0.600), (0.863, 0.80), (0.880, 1.10), (0.868, 1.215), (0.232, 1.700), (0.180, 1.7215), (-0.342, 1.7235), (-0.4145, 1.24), (-0.4085, 0.600)]
x = X0 + (np.arange(W) + 0.5) / W * (X1 - X0)
# side: z 0.50 .. 1.90
z = 0.50 + (np.arange(H) + 0.5) / H * 1.40; Xg, Zg = np.meshgrid(x, z); side = np.abs(poly(Xg, Zg, DOOR) - 0.050)
side = np.minimum(side, seg(Xg, Zg, [(1.930, 1.066), (1.975, 0.960), (1.982, 0.860), (1.968, 0.760)]))
# top: y 0 .. 0.98
y = (np.arange(H) + 0.5) / H * 0.98; Xg, Yg = np.meshgrid(x, y); xs = np.linspace(1.045, 2.44, 60); st = np.clip((xs - 2.0) / 0.4, 0, 1); st = st * st * (3 - 2 * st); yb = 0.772 - 0.020 * ((xs - 1.6) / 0.6) ** 2 - 0.030 * st
top = seg(Xg, Yg, np.c_[xs, yb]); top = np.minimum(top, seg(Xg, Yg, [(0.250, 0.582), (0.10, 0.596), (-0.30, 0.604), (-0.77, 0.600)]))
# front: y 0 .. 0.98 across, z 0.70 .. 1.30
y = (np.arange(W) + 0.5) / W * 0.98; z = 0.70 + (np.arange(H) + 0.5) / H * 0.60; Yg, Zg = np.meshgrid(y, z); front = seg(Yg, Zg, [(0, 1.147), (0.50, 1.147), (0.64, 1.151), (0.700, 1.163), (0.722, 1.180), (0.727, 1.21), (0.727, 1.30)])
R = 0.024; m = np.stack([np.clip(d / R, 0, 1) for d in (side, top, front)], -1); m = np.round(m * 255).astype(np.uint8); np.save(kit.WORK + '/lines.npy', m)
raw = b''.join(np.diff(m[..., c].astype(np.int16), axis=1, prepend=0).astype(np.uint8).tobytes() for c in range(3)); print(m.shape, len(zlib.compress(raw, 9)))
