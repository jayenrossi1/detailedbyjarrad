"""Exact body normals from the modelling functions, seen from the side, the top and the front."""
import sys, numpy as np, zlib, time
import kit
W, H = 1024, 448; X0, X1 = -0.90, 2.50; t0 = time.time()
def march(P, d, tmax):
    """Walk from outside until the skin is met; returns the point and whether it hit."""
    t = np.zeros(len(P)); hit = np.zeros(len(P), bool); act = np.arange(len(P)); f0 = np.full(len(P), 1.0)
    for _ in range(90):
        if not len(act): break
        f = kit.ev('skin', P[act] + d * t[act][:, None]); done = f < 2e-5; hit[act[done]] = True; t[act] += np.maximum(np.where(done, 0, f * 0.7), 0); act = act[(~done) & (t[act] < tmax)]
    return P + d * t[:, None], hit
x = X0 + (np.arange(W) + 0.5) / W * (X1 - X0); out = []
def fill(n, hit):
    """Carry the nearest known value outwards so filtering never picks up a gap."""
    from scipy import ndimage as nd
    i = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); return n[i[0], i[1]]
views = []
z = 0.50 + (np.arange(H) + 0.5) / H * 1.40; A, B = np.meshgrid(x, z); views.append((np.c_[A.ravel(), np.full(A.size, 1.05), B.ravel()], np.array([0, -1.0, 0]), 1.05, (0, 2)))
y = (np.arange(H) + 0.5) / H * 0.98; A, B = np.meshgrid(x, y); views.append((np.c_[A.ravel(), B.ravel(), np.full(A.size, 1.95)], np.array([0, 0, -1.0]), 1.4, (0, 1)))
y = (np.arange(W) + 0.5) / W * 0.98; z = 0.70 + (np.arange(H) + 0.5) / H * 0.60; A, B = np.meshgrid(y, z); views.append((np.c_[np.full(A.size, 2.55), A.ravel(), B.ravel()], np.array([-1.0, 0, 0]), 1.6, (1, 2)))
for P, d, tm, ax in views:
    q, h = march(P, d, tm); n = np.zeros_like(q); n[h] = kit.grad('skin', q[h]); n = fill(n.reshape(H, W, 3), h.reshape(H, W)); out.append(n[..., ax]); print(h.mean().round(3), round(time.time() - t0, 1))
N = np.stack(out)  # 3, H, W, 2
np.save(kit.WORK + '/normals.npy', N)
for bits, res in ((10, 1), (11, 1), (9, 1)):
    q = np.round((np.clip(N, -1, 1) * 0.5 + 0.5) * (2 ** bits - 1)).astype(np.int64); tot = 0
    for v in range(3):
        for c in range(2):
            a = q[v, :, :, c]; p = np.zeros_like(a); p[1:, 1:] = a[1:, :-1] + a[:-1, 1:] - a[:-1, :-1]; p[0, 1:] = a[0, :-1]; p[1:, 0] = a[:-1, 0]; r = a - p; zz = np.where(r >= 0, r * 2, -r * 2 - 1); assert zz.max() < 65536
            b = (zz & 255).astype(np.uint8).tobytes() + (zz >> 8).astype(np.uint8).tobytes(); tot += len(zlib.compress(b, 9))
    print(bits, 'bits', tot)
