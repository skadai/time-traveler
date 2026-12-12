"""A 150 m stretch of the Theodosian land walls for the lamp-keeper demo. Exports walls.glb + layout.json.
Run: blender -b -P walls.py -- out.glb layout.json
Blender Z-up. The inner-wall walkway runs along +Y (y=0..150) at z=12; the Ottoman side is -X, the city is +X.
In three.js (Y-up after glTF export): three = (bx, bz, -by).
Hand-painted look: flat-shaded faces with per-face colour jitter (corner-domain vertex colours), red brick bands,
terracotta merlon caps, fake ambient occlusion near ground contacts. Ink outlines come from the game's outline pass.
"""
import bpy, bmesh, math, sys, random, json
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = args[0] if args else '/tmp/walls.glb'
layout_path = args[1] if len(args) > 1 else '/tmp/layout.json'
random.seed(1453)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def rgb(h):
    h = h.lstrip('#'); return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
LIME, LIME_DK, SLAB = rgb('#e6d8bd'), rgb('#cdbb9c'), rgb('#d8c7a6')
BRICK, TILE, EARTH, WOOD, IRON, BRONZE = rgb('#b4553f'), rgb('#c45c3e'), rgb('#8b6a4b'), rgb('#7a5634'), rgb('#3c3742'), rgb('#b9853f')
ROOF, PLASTER, GRASS, RUBBLE, MOAT = rgb('#b9604a'), rgb('#eadfca'), rgb('#7d7a55'), rgb('#bfae90'), rgb('#3f4a5e')

def lin(c): return tuple(x ** 2.2 for x in c) + (1.0,)
def jitter(c, k=.05, seed=None):
    r = random.Random(seed) if seed is not None else random
    f = 1 + (r.random() - .5) * 2 * k; t = (r.random() - .5) * k * .6
    return [min(1, max(0, c[0] * f + t)), min(1, max(0, c[1] * f)), min(1, max(0, c[2] * f - t))]

bm = bmesh.new()                       # everything static goes into one bmesh
col_layer = bm.loops.layers.float_color.new('Col')
def face_color(f, c):
    for l in f.loops: l[col_layer] = lin(c)

def box(x0, x1, y0, y1, z0, z1, color, skip=(), shade=None):
    """Axis-aligned box. color: rgb or fn(face_center, normal)->rgb. skip: subset of 'bottom','top','-x','+x','-y','+y'."""
    v = [bm.verts.new(p) for p in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]]
    faces = {'bottom': (0, 3, 2, 1), 'top': (4, 5, 6, 7), '-y': (0, 1, 5, 4), '+x': (1, 2, 6, 5), '+y': (2, 3, 7, 6), '-x': (3, 0, 4, 7)}
    made = []
    for k, idx in faces.items():
        if k in skip: continue
        f = bm.faces.new([v[i] for i in idx]); f.normal_update()
        c = color(f.calc_center_median(), f.normal) if callable(color) else jitter(color, .04)
        face_color(f, c); made.append(f)
    return made

def grid_wall(axis, fixed, a0, a1, z0, z1, normal_sign, cell=(1.25, .5), band_every=None, base=LIME):
    """A wall face made of block-sized quads (so each stone gets its own colour). axis 'x' or 'y' = along which the face spans."""
    nh = max(1, round((z1 - z0) / cell[1])); dz = (z1 - z0) / nh
    for r in range(nh):
        za, zb = z0 + r * dz, z0 + (r + 1) * dz
        brick = band_every and (r % band_every) == band_every - 1 and r < nh - 1
        off = (cell[0] / 2) * (r % 2)
        cuts = [a0] + [a0 + off + k * cell[0] for k in range(1, int((a1 - a0) / cell[0]) + 2) if a0 < a0 + off + k * cell[0] < a1] + [a1]
        for i in range(len(cuts) - 1):
            p, q = cuts[i], cuts[i + 1]
            if axis == 'y': pts = [(fixed, p, za), (fixed, q, za), (fixed, q, zb), (fixed, p, zb)]
            else: pts = [(p, fixed, za), (q, fixed, za), (q, fixed, zb), (p, fixed, zb)]
            if (normal_sign < 0) == (axis == 'y'): pts = pts[::-1]
            f = bm.faces.new([bm.verts.new(x) for x in pts]); f.normal_update()
            c = jitter(BRICK, .07) if brick else jitter(base, .06)
            if za < z0 + .8: c = [x * .82 for x in c]          # ground-contact darkening
            face_color(f, c)

L = 150.0; WALK = 12.0
layout = {'length': L, 'walkZ': WALK, 'walkX': [-2.25, 2.45], 'sconces': [], 'merlonGaps': [], 'towers': [], 'breach': None, 'props': []}

# ---------------------------------------------------------------- inner wall
TOWERS = [28.0, 78.0, 128.0]; TW = 10.0                  # tower centres along y, tower length along y
def in_tower(y, pad=0.0): return any(abs(y - t) < TW / 2 + pad for t in TOWERS)
segs = []; y = 0.0
for t in TOWERS + [L + TW]:
    segs.append((y, min(L, t - TW / 2))); y = t + TW / 2
for y0, y1 in segs:
    if y1 <= y0: continue
    box(-3, 3, y0, y1, 0, WALK, LIME, skip=('top', '-x', '+x', 'bottom'))
    grid_wall('y', -3, y0, y1, 0, WALK, -1, band_every=7)
    grid_wall('y', 3, y0, y1, 0, WALK, +1, band_every=7, base=LIME_DK)
    # walkway slabs
    ny = int((y1 - y0) / 1.1) + 1; nx = 5
    for i in range(ny):
        ya, yb = y0 + (y1 - y0) * i / ny, y0 + (y1 - y0) * (i + 1) / ny
        for j in range(nx):
            xa, xb = -3 + 6 * j / nx, -3 + 6 * (j + 1) / nx
            f = bm.faces.new([bm.verts.new(p) for p in [(xa, ya, WALK), (xb, ya, WALK), (xb, yb, WALK), (xa, yb, WALK)]])
            c = jitter(SLAB, .07)
            if j == 0 or j == nx - 1: c = [x * .9 for x in c]
            face_color(f, c)
    # outer parapet + merlons with terracotta caps (merlons are cover from the bombard)
    box(-3, -2.4, y0, y1, WALK, WALK + 1.15, LIME, skip=('bottom',))
    k = y0 + .5
    while k + 1.1 < y1 - .3:
        box(-3, -2.4, k, k + 1.1, WALK + 1.15, WALK + 2.35, LIME, skip=('bottom',))
        # cap: a small pitched roof
        a, b = k - .05, k + 1.15; zc = WALK + 2.35
        v = [bm.verts.new(p) for p in [(-3.08, a, zc), (-2.32, a, zc), (-2.32, b, zc), (-3.08, b, zc), (-2.7, a, zc + .28), (-2.7, b, zc + .28)]]
        for idx in [(0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5)]:
            f = bm.faces.new([v[i] for i in idx]); face_color(f, jitter(TILE, .06))
        layout['merlonGaps'].append(round(k - .35, 2))
        k += 1.85
    # inner (city-side) low parapet
    box(2.6, 3, y0, y1, WALK, WALK + .9, LIME_DK, skip=('bottom',))

# ---------------------------------------------------------------- towers (hollow, walkway passes through)
for t in TOWERS:
    y0, y1 = t - TW / 2, t + TW / 2; x0, x1 = -8.5, 3.6; H = 21.0
    layout['towers'].append({'y': t, 'y0': y0, 'y1': y1})
    # lower solid body up to the walk
    box(x0, x1, y0, y1, 0, WALK, LIME, skip=('top', 'bottom', '-x', '+x', '-y', '+y'))
    grid_wall('y', x0, y0, y1, 0, H, -1, band_every=6)                  # outer face (towards the enemy)
    grid_wall('y', x1, y0, y1, 0, H, +1, band_every=6, base=LIME_DK)
    for yy, sgn in ((y0, -1), (y1, +1)):
        # side faces with a door opening at walk level (x -2..2.2, z 12..15.4)
        grid_wall('x', yy, x0, -2.0, 0, H, sgn, band_every=6)
        grid_wall('x', yy, 2.2, x1, 0, H, sgn, band_every=6)
        grid_wall('x', yy, -2.0, 2.2, 0, WALK, sgn, band_every=6)
        grid_wall('x', yy, -2.0, 2.2, WALK + 3.4, H, sgn, band_every=6)
        # door reveal
        d = .9 * (-sgn)
        box(-2.0, 2.2, min(yy, yy + d), max(yy, yy + d), WALK + 3.4, WALK + 3.6, LIME_DK)
    # interior: floor, ceiling, dark inner walls
    box(-2.0, 2.2, y0 + .9, y1 - .9, WALK - .01, WALK, [c * .7 for c in SLAB], skip=('bottom',))
    box(x0 + .9, x1 - .9, y0 + .9, y1 - .9, WALK + 3.4, WALK + 3.7, [c * .5 for c in LIME], skip=('top',))
    box(x0 + .9, -2.0, y0 + .9, y1 - .9, WALK, WALK + 3.4, [c * .55 for c in LIME], skip=('bottom', 'top'))
    box(2.2, x1 - .9, y0 + .9, y1 - .9, WALK, WALK + 3.4, [c * .55 for c in LIME], skip=('bottom', 'top'))
    # roof + crenellation
    box(x0, x1, y0, y1, H - .3, H, LIME_DK, skip=('bottom',))
    for i in range(6):
        xx = x0 + .2 + i * (x1 - x0 - .4) / 5.5
        for yy in (y0, y1 - .5):
            box(xx, xx + 1.0, yy, yy + .5, H, H + 1.2, LIME, skip=('bottom',))
    for i in range(5):
        yy = y0 + .3 + i * (TW - .6) / 4.6
        box(x0, x0 + .5, yy, yy + 1.0, H, H + 1.2, LIME, skip=('bottom',))
    # arrow slits (dark) on the outer face
    for zz in (WALK + 1.5, WALK + 5.5):
        for yy in (t - 2.5, t + 2.5):
            box(x0 - .02, x0, yy - .18, yy + .18, zz, zz + 1.4, [.12, .1, .14])

# ---------------------------------------------------------------- peribolos terrace, outer wall, moat, plain
box(-17, -3, 0, L, 0, 2.0, EARTH, skip=('bottom', '-y', '+y', '-x', '+x'))
for i in range(30):                                   # tufts / stones on the terrace
    x, y = random.uniform(-16, -4), random.uniform(0, L)
    box(x, x + random.uniform(.3, .9), y, y + random.uniform(.3, .9), 2.0, 2.0 + random.uniform(.15, .4), jitter(RUBBLE, .1))
BREACH = (60.0, 71.0)
layout['breach'] = {'y0': BREACH[0], 'y1': BREACH[1]}
for y0, y1 in ((0, BREACH[0]), (BREACH[1], L)):
    box(-20, -17, y0, y1, 0, 7.5, LIME, skip=('bottom', '-x', '+x'))
    grid_wall('y', -20, y0, y1, 0, 7.5, -1, band_every=7)
    grid_wall('y', -17, y0, y1, 2.0, 7.5, +1, band_every=7, base=LIME_DK)
    k = y0 + .5
    while k + 1.0 < y1:
        box(-20, -19.5, k, k + 1.0, 7.5, 8.6, LIME, skip=('bottom',)); k += 1.8
for t in (35.0, 105.0):                                 # small outer towers
    box(-24, -17, t - 3.5, t + 3.5, 0, 11, LIME, skip=('bottom', '-x', '+x'))
    grid_wall('y', -24, t - 3.5, t + 3.5, 0, 11, -1, band_every=6)
    box(-24, -17, t - 3.5, t + 3.5, 10.8, 11, LIME_DK, skip=('bottom', '-x', '+x', '-y', '+y'))
# the breach: rubble mound, a stockade of earth barrels and timber, scaffold poles
for i in range(70):
    x = random.uniform(-21, -16); y = random.uniform(BREACH[0] - .5, BREACH[1] + .5)
    h = 2.5 * math.exp(-((y - sum(BREACH) / 2) / 4) ** 2) + random.uniform(0, 1.5)
    s = random.uniform(.5, 1.3)
    box(x, x + s, y, y + s * random.uniform(.7, 1.3), max(0, h - s), h, jitter(RUBBLE, .1))
for i in range(9):
    y = BREACH[0] + 1 + i * 1.1
    for lvl in range(2 if i % 3 else 3):
        cx, cz = -15.5, 2.0 + lvl * 1.15
        bpy_dummy = None
        r = .48; segs_ = 10
        ring0 = [bm.verts.new((cx + r * math.cos(a * 2 * math.pi / segs_), y + r * math.sin(a * 2 * math.pi / segs_), cz)) for a in range(segs_)]
        ring1 = [bm.verts.new((cx + r * math.cos(a * 2 * math.pi / segs_), y + r * math.sin(a * 2 * math.pi / segs_), cz + 1.05)) for a in range(segs_)]
        for a in range(segs_):
            f = bm.faces.new((ring0[a], ring0[(a + 1) % segs_], ring1[(a + 1) % segs_], ring1[a])); face_color(f, jitter(WOOD, .08))
        f = bm.faces.new(ring1); face_color(f, jitter(EARTH, .05))
for i in range(6):                                      # stockade stakes
    y = BREACH[0] + .5 + i * 2
    box(-17.6, -17.3, y, y + .3, 2.0, 6.5 + random.uniform(-.5, .5), jitter(WOOD, .1))
for yy in (BREACH[0] - .3, BREACH[1] + .3):             # scaffold poles + plank
    for xx in (-21.5, -18.5):
        box(xx, xx + .2, yy, yy + .2, 0, 9, jitter(WOOD, .05))
    box(-21.6, -18.3, yy - .3, yy + .5, 6.0, 6.15, jitter(WOOD, .05))
layout['props'].append({'kind': 'breach-work', 'x': -15.5, 'y': sum(BREACH) / 2})
# moat + scarp, then the plain
box(-24, -21, 0, L, 0, 1.6, LIME_DK, skip=('bottom', '-y', '+y'))
box(-38, -24, 0, L, -3.0, -2.9, MOAT, skip=('bottom', '-y', '+y', '-x', '+x'))
box(-38.5, -38, 0, L, -3, 0, EARTH, skip=('bottom', '-y', '+y'))
# city-side ground strip and a few houses close to the wall (the painted backdrop carries the rest)
box(3, 34, 0, L, -.05, 0, [c * .55 for c in GRASS], skip=('bottom', '-y', '+y', '-x', '+x'))
# ---------------------------------------------------------------- the City below the wall: plastered houses with gabled
# terracotta roofs (seen from above, like the concept), alleys between them; some windows lit (rendered in three.js)
layout['windows'] = []
WALLS_H = [rgb('#e8d9bc'), rgb('#dcc6a0'), rgb('#e2cfae'), rgb('#cfb48e'), rgb('#e9e0cc')]
def gable(x0, x1, y0, y1, z0, ridge_along_y, color):
    """Roof prism over the rectangle at height z0 with 0.35 m eaves overhang."""
    e = .35; x0 -= e; x1 += e; y0 -= e; y1 += e
    if ridge_along_y:
        h = (x1 - x0) * .32; xm = (x0 + x1) / 2
        P = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (xm, y0, z0 + h), (xm, y1, z0 + h)]
        F = [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5)]
    else:
        h = (y1 - y0) * .32; ym = (y0 + y1) / 2
        P = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, ym, z0 + h), (x1, ym, z0 + h)]
        F = [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5)]
    v = [bm.verts.new(p) for p in P]
    for i, idx in enumerate(F):
        f = bm.faces.new([v[k] for k in idx]); f.normal_update()
        face_color(f, jitter(color if i < 2 else WALLS_H[0], .05))
    under = bm.faces.new([v[3], v[2], v[1], v[0]]); face_color(under, [c * .5 for c in color])
y = 1.0
while y < L - 4:
    x = 6.0 + random.uniform(0, 1.5)
    dy = random.uniform(5, 8)
    while x < 33:
        dx = random.uniform(5, 8.5)
        if random.random() < .82:
            hh = random.uniform(4, 7.5) - (1.2 if x < 9 else 0)
            wc = random.choice(WALLS_H); y0, y1 = y + random.uniform(0, .6), y + dy - random.uniform(.5, 1.2)
            box(x, x + dx - .9, y0, y1, 0, hh, lambda c, n, wc=wc: [k * (.86 if abs(n.x) > .5 else 1) for k in jitter(wc, .05)], skip=('bottom', 'top'))
            gable(x, x + dx - .9, y0, y1, hh, random.random() < .5, jitter(ROOF, .12))
            for k in range(random.randint(0, 2)):                 # windows on the west face (towards the wall/player)
                wy = random.uniform(y0 + .8, y1 - .8); wz = random.uniform(1.6, hh - 1.0)
                lit = random.random() < .45
                box(x - .02, x, wy - .35, wy + .35, wz - .45, wz + .45, [.18, .13, .1], skip=('bottom', 'top', '+x', '-y', '+y'))
                if lit: layout['windows'].append({'x': round(x - .05, 2), 'y': round(wy, 2), 'z': round(wz, 2)})
        x += dx
    y += dy
# ---------------------------------------------------------------- walkway props
def barrel(x, y, z, r=.42, h=.95, c=WOOD):
    n = 10
    r0 = [bm.verts.new((x + r * math.cos(a * 2 * math.pi / n), y + r * math.sin(a * 2 * math.pi / n), z)) for a in range(n)]
    rm = [bm.verts.new((x + r * 1.12 * math.cos(a * 2 * math.pi / n), y + r * 1.12 * math.sin(a * 2 * math.pi / n), z + h / 2)) for a in range(n)]
    r1 = [bm.verts.new((x + r * math.cos(a * 2 * math.pi / n), y + r * math.sin(a * 2 * math.pi / n), z + h)) for a in range(n)]
    cc = jitter(c, .08)
    for a in range(n):
        b = (a + 1) % n
        face_color(bm.faces.new((r0[a], r0[b], rm[b], rm[a])), cc); face_color(bm.faces.new((rm[a], rm[b], r1[b], r1[a])), cc)
    face_color(bm.faces.new(r1), [x * .8 for x in cc])
props = [('barrel', 1.9, 6), ('barrel', 1.8, 7.1), ('crate', 1.8, 15), ('barrel', 1.9, 40), ('crate', 1.7, 52), ('crate', 1.9, 53.2), ('barrel', -1.5, 88),
         ('barrel', 1.9, 99), ('crate', 1.8, 112), ('barrel', 1.9, 141), ('crate', 1.7, 142.3), ('brazier', 1.9, 20), ('brazier', 1.9, 64), ('brazier', 1.9, 117),
         ('spears', 2.35, 47), ('spears', 2.35, 104)]
for kind, x, y in props:
    if kind == 'barrel': barrel(x, y, WALK)
    elif kind == 'crate': box(x - .45, x + .45, y - .45, y + .45, WALK, WALK + .8, jitter(WOOD, .1), skip=('bottom',))
    elif kind == 'brazier':
        box(x - .05, x + .05, y - .05, y + .05, WALK, WALK + .9, IRON); box(x - .35, x + .35, y - .35, y + .35, WALK + .9, WALK + 1.15, IRON, skip=('top',))
    elif kind == 'spears':
        for i in range(5): box(x - .04, x + .04, y + i * .25, y + i * .25 + .06, WALK, WALK + 2.6, jitter(WOOD, .1))
    layout['props'].append({'kind': kind, 'x': x, 'y': y})

# lamp sconces on the inner face of the outer parapet (between merlons) — these are Irene's lamps
SC = [10.5, 21.0, 45.5, 57.0, 66.5, 92.0, 108.0, 119.5]
for i, y in enumerate(SC):
    g = min(layout['merlonGaps'], key=lambda gy: abs(gy - y)); y = g
    box(-2.4, -2.1, y - .05, y + .05, WALK + .9, WALK + 1.2, IRON)
    layout['sconces'].append({'id': i, 'x': -2.0, 'y': y, 'z': WALK + 1.25})

# ---------------------------------------------------------------- build objects
me = bpy.data.meshes.new('Walls'); bm.normal_update(); bm.to_mesh(me); bm.free()
walls = bpy.data.objects.new('Walls', me); scene.collection.objects.link(walls)
for p in me.polygons: p.use_smooth = False
mat = bpy.data.materials.new('WallMat'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .95
me.materials.append(mat)
# a bronze lamp bowl used for every sconce (cloned in three.js)
bm2 = bmesh.new(); cl2 = bm2.loops.layers.float_color.new('Col')
bmesh.ops.create_uvsphere(bm2, u_segments=14, v_segments=8, radius=.16)
for v in bm2.verts: v.co.z *= .45; v.co.y *= 1.35
for f in bm2.faces:
    for l in f.loops: l[cl2] = lin(BRONZE)
m2 = bpy.data.meshes.new('SconceLamp'); bm2.to_mesh(m2); bm2.free(); m2.materials.append(mat)
lamp = bpy.data.objects.new('SconceLamp', m2); scene.collection.objects.link(lamp); lamp.location = (0, -200, 0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_attributes=True, export_yup=True, export_normals=True)
json.dump(layout, open(layout_path, 'w'), indent=1)
print('EXPORTED', out, len(me.vertices), 'verts', len(me.polygons), 'faces')
