import ctypes as C, numpy as np, meshoptimizer as mo, time, os
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, '..', 'build'); SITE = os.path.join(HERE, '..', '..', '..')   # scratch files, and the site itself
L = C.CDLL(os.path.join(WORK, 'parts.so'))
dp = C.POINTER(C.c_double)
def pid(name):
    i = L.part_index(name.encode()); assert i >= 0, name; return i
def mesh(name, h):
    v = C.POINTER(C.c_float)(); t = C.POINTER(C.c_int)(); nv = C.c_int(); nt = C.c_int()
    L.part_mesh(pid(name), C.c_double(h), C.byref(v), C.byref(nv), C.byref(t), C.byref(nt))
    V = np.ctypeslib.as_array(v, (nv.value, 3)).copy(); T = np.ctypeslib.as_array(t, (nt.value, 3)).copy()
    L.mem_free(v); L.mem_free(t); return V, T
def grad(name, P):
    P = np.ascontiguousarray(P, np.float64); o = np.empty_like(P); L.part_grad(pid(name), P.ctypes.data_as(dp), len(P), o.ctypes.data_as(dp)); return o
def ev(name, P):
    P = np.ascontiguousarray(P, np.float64); o = np.empty(len(P)); L.part_eval(pid(name), P.ctypes.data_as(dp), len(P), o.ctypes.data_as(dp)); return o
def classify(P):
    P = np.ascontiguousarray(P, np.float64); o = np.empty(len(P), np.int32); L.cab_classify(P.ctypes.data_as(dp), len(P), o.ctypes.data_as(C.POINTER(C.c_int))); return o
def compact(V, T):
    u, inv = np.unique(T, return_inverse=True); return V[u], inv.reshape(-1, 3).astype(np.int32), u
from meshoptimizer._loader import lib as _ml
_sw = _ml.meshopt_simplifyWithAttributes
_sw.restype = C.c_size_t
_sw.argtypes = [C.c_void_p, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_float, C.c_uint, C.c_void_p]
def simplify(V, N, T, target, err=1e-3, nw=0.5, lock=None):
    """Quadric simplification that also protects the surface normals. err is in metres."""
    V = np.ascontiguousarray(V, np.float32); N = np.ascontiguousarray(N, np.float32); idx = np.ascontiguousarray(np.asarray(T).reshape(-1), np.uint32)
    dst = np.empty_like(idx); re = np.zeros(1, np.float32); w = np.array([nw] * 3, np.float32); lk = None if lock is None else np.ascontiguousarray(lock, np.uint8)
    n = _sw(dst.ctypes.data, idx.ctypes.data, len(idx), V.ctypes.data, len(V), 12, N.ctypes.data, 12, w.ctypes.data, 3, lk.ctypes.data if lk is not None else None, int(target) * 3, err, mo.SIMPLIFY_ERROR_ABSOLUTE, re.ctypes.data)
    return dst[:n].reshape(-1, 3).astype(np.int32), float(re[0])
