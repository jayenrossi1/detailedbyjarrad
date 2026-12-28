"""Pack the baked ute into one small binary: quantised, delta coded, deflated."""
import sys, pickle, zlib, json, struct, numpy as np, ctypes as C
import kit, meshoptimizer as mo
MATS = ['paint', 'gloss', 'plastic', 'steel', 'powder', 'sign', 'rubber', 'alloy', 'chrome', 'black', 'trim', 'seat', 'canvas', 'red', 'amber', 'tail', 'headlight', 'drl', 'foglight', 'lightbar', 'plate', 'screen', 'disc', 'glass', 'lens']
CLEAR = {'glass', 'lens'}
OUT = sys.argv[1] if len(sys.argv) > 1 else kit.SITE + '/tools/studio/assets/ute.bin'
parts, floor = pickle.load(open(kit.WORK + '/baked.pkl', 'rb'))
LMAX = np.array([0.42, 0.24, 0.24, 0.16, 0.16], np.float32)   # light channel scales
def octa(n):
    n = n / (np.abs(n).sum(1, keepdims=True) + 1e-12); x, y = n[:, 0].copy(), n[:, 1].copy(); m = n[:, 2] < 0
    sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1); x2 = np.where(m, (1 - np.abs(y)) * sx, x); y2 = np.where(m, (1 - np.abs(x)) * sy, y); return np.stack([x2, y2], 1)
def reorder(V, T):
    idx = np.ascontiguousarray(T.reshape(-1), np.uint32); d = np.empty_like(idx); mo.optimize_vertex_cache(d, idx, len(idx), len(V)); rm = np.full(len(V), -1, np.int64); c = 0; out = np.empty_like(d)
    for i, x in enumerate(d):
        if rm[x] < 0: rm[x] = c; c += 1
        out[i] = rm[x]
    order = np.empty(c, np.int64); order[rm[rm >= 0]] = np.flatnonzero(rm >= 0); return out.reshape(-1, 3).astype(np.int64), order
def lod(V, N, T, err, nw):
    if len(T) < 24: return T
    S, e = kit.simplify(V, N, T, 0, err, nw); return S if len(S) >= 4 else T
def cache(T, nv):
    idx = np.ascontiguousarray(T.reshape(-1), np.uint32); d = np.empty_like(idx); mo.optimize_vertex_cache(d, idx, len(idx), nv); return d.reshape(-1, 3).astype(np.int64)
STEP = 0.0002; streams = []; meta = {'mats': MATS, 'step': STEP, 'lmax': LMAX.tolist(), 'groups': {}}
def put(b): streams.append(b); return len(b)
def delta(a, bits=16):
    d = np.diff(np.r_[0, a.astype(np.int64)]); z = np.where(d >= 0, d * 2, -d * 2 - 1).astype(np.uint32); assert z.max() < 65536; return (z & 255).astype(np.uint8).tobytes() + ((z >> 8).astype(np.uint8).tobytes() if bits == 16 else b'')
def codes(T, base=0):
    """Index coding: distance back from the newest vertex, as bytes with an escape."""
    hi = 0; o = bytearray()
    for x in T.reshape(-1).tolist():
        k = hi - x
        if k == 0: hi += 1
        assert k >= 0
        while k >= 128: o.append((k & 127) | 128); k >>= 7
        o.append(k)
    return bytes(o)
def plain(T):
    """Second level of detail: signed deltas from the previous index."""
    d = np.diff(np.r_[0, T.reshape(-1)]); o = bytearray()
    for k in np.where(d >= 0, d * 2, -d * 2 - 1).tolist():
        while k >= 128: o.append((k & 127) | 128); k >>= 7
        o.append(k)
    return bytes(o)
stat = {}
for g in ('half', 'one', 'wheel', 'caliper'):
    ps = [p for p in parts if p[2] == g]; ps.sort(key=lambda p: (p[1] in CLEAR, MATS.index(p[1]))); VV, NN, LL, AO, MT, TT, T1, TG = [], [], [], [], [], [], [], []; o = 0
    for nm, mat, _, V, N, T, L in ps:
        T2, order = reorder(V, T); V, N, L = V[order], N[order], L[order]; VV.append(V); NN.append(N); LL.append(L[:, :5]); AO.append(L[:, 5]); MT.append((MATS.index(mat), len(V)))
        if mat in CLEAR: TG.append(T2 + o)
        else:
            TT.append(T2 + o); small = np.ptp(V, axis=0).max() < 0.055; l = lod(V, N, T2, 0.0030 if mat != 'paint' else 0.0016, 0.012 if mat != 'paint' else 0.010); T1.append(cache(l, len(V)) + o)
        o += len(V)
    V = np.vstack(VV); N = np.vstack(NN); L = np.vstack(LL); ao = np.concatenate(AO); lo = V.min(0); q = np.round((V - lo) / STEP).astype(np.int64); on = np.round((octa(N) * 0.5 + 0.5) * 1023).astype(np.int64)
    lq = np.round(np.sqrt(np.clip(L / LMAX, 0, 1)) * 127).astype(np.int64); aq = np.round(np.sqrt(np.clip(ao, 0, 1)) * 127).astype(np.int64)
    m = {'nv': len(V), 'lo': [round(float(x), 5) for x in lo], 'runs': MT}
    S = []
    for a in range(3): S.append(delta(q[:, a]))
    for a in range(2): S.append(delta(on[:, a]))
    for a in range(5): S.append(delta(lq[:, a], 8))
    S.append(delta(aq, 8))
    A0, A1 = np.vstack(TT), np.vstack(T1); G = np.vstack(TG) if TG else np.zeros((0, 3), np.int64); m['nt'] = [len(A0), len(A1), len(G)]
    c0 = codes(A0); c1 = plain(A1); cg = plain(G) if len(G) else b''; m['ib'] = [len(c0), len(c1), len(cg)]; S += [c0, c1, cg]; blob = b''.join(S); put(blob); meta['groups'][g] = m; stat[g] = (len(V), len(A0), len(A1), len(G), len(blob), len(zlib.compress(blob, 9)))
fl = np.stack([np.clip(floor[..., 0] / 0.30, 0, 1), np.clip(floor[..., 5], 0, 1)], -1); fb = np.round(np.sqrt(fl) * 255).astype(np.uint8); meta['floor'] = [128, 80, -5, 5, -3.2, 3.2]; put(fb[..., 0].tobytes() + fb[..., 1].tobytes())
lines = np.load(kit.WORK + '/lines.npy'); meta['lines'] = [lines.shape[1], lines.shape[0]]
for c in range(3): put(np.diff(lines[..., c].astype(np.int16), axis=1, prepend=0).astype(np.uint8).tobytes())
NM = np.load(kit.WORK + '/normals.npy'); half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3)); meta['nmaps'] = []
for v in range(3):
    maps = [NM[v, :, :, c] if v == 0 else half(NM[v, :, :, c]) for c in range(2)]; meta['nmaps'].append([maps[0].shape[1], maps[0].shape[0]])
    for a in maps:
        q = np.round((np.clip(a, -1, 1) * 0.5 + 0.5) * 1023).astype(np.int64); p = np.zeros_like(q); p[1:, 1:] = q[1:, :-1] + q[:-1, 1:] - q[:-1, :-1]; p[0, 1:] = q[0, :-1]; p[1:, 0] = q[:-1, 0]; r = q - p; zz = np.where(r >= 0, r * 2, -r * 2 - 1); assert zz.max() < 65536
        put((zz & 255).astype(np.uint8).tobytes() + (zz >> 8).astype(np.uint8).tobytes())
head = json.dumps(meta, separators=(',', ':')).encode(); raw = struct.pack('<I', len(head)) + head + b''.join(streams)
co = zlib.compressobj(9, zlib.DEFLATED, -15, 9); z = co.compress(raw) + co.flush(); open(OUT, 'wb').write(z)
for k, v in stat.items(): print(k, 'verts %d tris %d lod %d glass %d raw %d deflated %d' % v)
print('raw', len(raw), 'file', len(z))
