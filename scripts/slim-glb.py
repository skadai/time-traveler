"""Shrink a painted .glb.gz for download without changing what is drawn.

usage: python3 scripts/slim-glb.py <in.glb.gz> <out.glb.gz> [--keep Name,Name,...] [--quantize]

  * NORMAL is dropped; the loaders rebuild it with computeVertexNormals (vertices on hard edges are
    already split by the exporter, so the shading matches).
  * COLOR_0 becomes normalised UNSIGNED_BYTE (the baked occlusion is 8-bit anyway).
  * WEIGHTS_0 becomes normalised UNSIGNED_BYTE, rounded so every vertex still sums to exactly 255.
  * --keep drops every mesh not named in the list (their nodes stay, empty).
  * --quantize stores POSITION as normalised SHORT per primitive; the primitive's extras.q holds the
    scale and offset that restoreSlim() in src/core/painted-meshes.ts applies on load (sub-millimetre
    for props a few metres across). Only for files read through restoreSlim, so not the walls.
Positions, indices, joints, skins and animations are copied untouched. Output is gzip, through zopfli
(pip install zopfli) when it is installed.
"""
import sys, gzip, json, struct
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
keep = None
if '--keep' in sys.argv: keep = set(sys.argv[sys.argv.index('--keep') + 1].split(','))
quantize = '--quantize' in sys.argv

raw = gzip.open(src).read()
jlen = struct.unpack('<I', raw[12:16])[0]
g = json.loads(raw[20:20 + jlen])
blen = struct.unpack('<I', raw[20 + jlen:24 + jlen])[0]
bin_ = raw[28 + jlen:28 + jlen + blen]

DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]
    dt = np.dtype(DT[a['componentType']]); n = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = v.get('byteStride', dt.itemsize * n)
    if stride == dt.itemsize * n:
        return np.frombuffer(bin_, dt, n * a['count'], off).reshape(a['count'], n)
    return np.vstack([np.frombuffer(bin_, dt, n, off + k * stride) for k in range(a['count'])])


out, views, accs, memo = bytearray(), [], [], {}


def emit(arr, a, target=None, stride=None, **extra):
    arr = np.ascontiguousarray(arr)
    while len(out) % 4: out.append(0)
    view = {'buffer': 0, 'byteOffset': len(out), 'byteLength': arr.nbytes}
    if target: view['target'] = target
    if stride: view['byteStride'] = stride
    out.extend(arr.tobytes()); views.append(view)
    acc = {k: a[k] for k in ('type', 'count', 'min', 'max', 'normalized', 'componentType') if k in a}
    acc.update(extra); acc['bufferView'] = len(views) - 1
    accs.append(acc); return len(accs) - 1


def copy(i, target=None):
    if i not in memo: memo[i] = emit(read(i), g['accessors'][i], target)
    return memo[i]


meshes, remap = [], {}
for mi, m in enumerate(g['meshes']):
    if keep is not None and m.get('name') not in keep: continue
    for p in m['primitives']:
        attrs = {}
        for name, i in p['attributes'].items():
            a = g['accessors'][i]
            if name == 'NORMAL': continue
            if name == 'POSITION' and quantize and a['componentType'] == 5126:
                v = read(i).astype(np.float64)
                lo, hi = v.min(0), v.max(0)
                half = np.maximum((hi - lo) / 2, 1e-9); mid = (hi + lo) / 2
                q = np.clip(np.round((v - mid) / half * 32767), -32767, 32767).astype(np.int16)
                q4 = np.zeros((len(q), 4), np.int16); q4[:, :3] = q          # rows padded to 8 bytes
                attrs[name] = emit(q4, a, 34962, 8, componentType=5122, normalized=True,
                                   min=[-1.0, -1.0, -1.0], max=[1.0, 1.0, 1.0])
                p.setdefault('extras', {})['q'] = [*map(float, half), *map(float, mid)]
                continue
            if name.startswith('COLOR_'):
                c = read(i).astype(np.float64)
                if a['componentType'] != 5126: c /= np.iinfo(DT[a['componentType']]).max
                c = np.clip(np.round(c * 255), 0, 255).astype(np.uint8)
                attrs[name] = emit(c, a, 34962, componentType=5121, normalized=True)
            elif name.startswith('WEIGHTS_'):
                w = read(i).astype(np.float64)
                if a['componentType'] != 5126: w /= np.iinfo(DT[a['componentType']]).max
                w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
                q = np.floor(w * 255).astype(np.int64)
                rest = 255 - q.sum(1)                       # hand the rounding remainder to the largest weights
                order = np.argsort(-(w * 255 - q), 1)
                for k in range(4): q[np.arange(len(q)), order[:, k]] += (rest > k)
                attrs[name] = emit(q.astype(np.uint8), a, 34962, componentType=5121, normalized=True)
            else:
                attrs[name] = copy(i, 34962)
        p['attributes'] = attrs
        if 'indices' in p: p['indices'] = copy(p['indices'], 34963)
        for t in p.get('targets', []):
            for k in list(t): t[k] = copy(t[k], 34962)
    remap[mi] = len(meshes); meshes.append(m)
for n in g.get('nodes', []):
    if 'mesh' in n:
        if n['mesh'] in remap: n['mesh'] = remap[n['mesh']]
        else: del n['mesh']; n.pop('skin', None)
for s in g.get('skins', []):
    if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = copy(s['inverseBindMatrices'])
for an in g.get('animations', []):
    for sm in an['samplers']: sm['input'] = copy(sm['input']); sm['output'] = copy(sm['output'])
g['meshes'], g['accessors'], g['bufferViews'] = meshes, accs, views
while len(out) % 4: out.append(0)
g['buffers'] = [{'byteLength': len(out)}]
js = json.dumps(g, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js \
    + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out)
try:                                    # zopfli writes ordinary gzip, about 7% smaller than level 9
    import zopfli.gzip
    open(dst, 'wb').write(zopfli.gzip.compress(glb, numiterations=15))
except ImportError:
    gzip.open(dst, 'wb', 9).write(glb)
print(f'{src}: {len(raw)} -> {len(glb)} bytes raw')
