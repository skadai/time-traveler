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
segs = []; y = -36.0
for t in TOWERS + [L + 74]:
    segs.append((y, t - TW / 2)); y = t + TW / 2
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
    k = y0 + .5 if y0>=0 else .5-19*1.85
    while k + 1.1 < y1 - .3:
        if any(abs(k+.55-guide)<1.31 for guide in (41,55,94,115,137)):
            k+=1.85
            continue
        box(-3,-2.4,k,k+1.1,WALK+1.15,WALK+2.35,LIME,skip=('bottom',))
        box(-3.07,-2.33,k-.044,k+1.144,WALK+2.35,WALK+2.47,LIME_DK)
        box(-3.05,-2.35,k-.024,k+1.124,WALK+2.47,WALK+2.57,SLAB)
        layout['merlonGaps'].append(round(k - .35, 2))
        k += 1.85
    # inner (city-side) low parapet
    box(2.6, 3, y0, y1, WALK, WALK + .86, LIME_DK, skip=('bottom',))
    box(2.53,3.07,y0,y1,WALK+.86,WALK+.98,SLAB)
    box(-3.02,-2.36,y0,y1,WALK+.92,WALK+1.03,BRICK)
    for x in (-2.39,2.56):
        box(x-.075,x+.075,y0,y1,WALK,WALK+.15,LIME_DK)


# ---------------------------------------------------------------- towers (hollow, walkway passes through)
for t in TOWERS:
    y0, y1 = t - TW / 2, t + TW / 2; x0, x1 = -8.5, 3.6; H = 21.0
    layout['towers'].append({'y': t, 'y0': y0, 'y1': y1})
    # lower solid body up to the walk
    box(x0, x1, y0, y1, 0, WALK, LIME, skip=('top', 'bottom', '-x', '+x', '-y', '+y'))
    grid_wall('y', x0, y0, y1, 0, H, -1, band_every=6)                  # outer face (towards the enemy)
    grid_wall('y', x1, y0, y1, 0, H, +1, band_every=6, base=LIME_DK)
    # A single solid threshold from portal to portal. The vault intrados
    # and each ring of voussoirs follow the same semicircle.
    box(-2.1,2.1,y0,y1,WALK-.32,WALK,[c*.86 for c in SLAB])
    for xa,xb in [(x0,-2.1),(2.1,x1)]:
        box(xa,xb,y0+.001,y1-.001,WALK,15.13,[c*.72 for c in LIME])
    def quad(loop,col):
        f=bm.faces.new([bm.verts.new(p) for p in loop]);face_color(f,col)
    def pt(a,r,at):return (r*math.cos(a),at,15.1+r*math.sin(a))
    for yy,sgn in ((y0,-1),(y1,1)):
        for xa,xb in [(x0,-2.1),(2.1,x1)]:
            grid_wall('x',yy,xa,xb,0,H,sgn,band_every=6)
        grid_wall('x',yy,-2.1,2.1,0,WALK,sgn,band_every=6)
        grid_wall('x',yy,-2.1,2.1,18,H,sgn,band_every=6)
        for idx in range(17):
            a=idx*math.pi/17;b=(idx+1)*math.pi/17
            p,q=pt(a,2.1,yy),pt(b,2.1,yy)
            quad([p,q,(q[0],yy,18),(p[0],yy,18)],jitter(LIME,.06))
            for r,R,c in [(2.1,2.55,BRICK if idx%2 else SLAB),(2.55,2.67,LIME_DK),(2.67,2.76,BRICK)]:
                front=yy+sgn*(.24 if idx==8 and r==2.1 else .135)
                quad([pt(a,r,front),pt(a,R,front),pt(b,R,front),pt(b,r,front)],jitter(c,.08))
                for h in [r,R]:
                    quad([pt(a,h,yy),pt(a,h,front),pt(b,h,front),pt(b,h,yy)],LIME_DK)
            if sgn<0:
                quad([pt(a,2.1,y0),pt(b,2.1,y0),pt(b,2.1,y1),pt(a,2.1,y1)],jitter(LIME_DK,.08))
        for side in (-1,1):
            x=side*2.407
            for j in range(7):
                box(x-.312,x+.312,yy-.141,yy+.141,WALK+j*.44,WALK+(j+1)*.44,BRICK if j%2 else SLAB)
            for h in (12,14.94):box(x-.368,x+.368,yy-.193,yy+.193,h,h+.18,LIME_DK)
        for h in (18,20.68):
            box(x0-.12,x1+.12,yy-.18,yy+.18,h,h+.16,BRICK)
            box(x0-.19,x1+.19,yy-.22,yy+.22,h+.16,h+.29,SLAB)
        for x in (-6.65,-5.02,-3.39,-1.76,0,1.76):
            box(x-.27,x+.27,yy-.031,yy+.031,18.78,20.03,IRON)
            for dx in (-.36,.36):box(x+dx-.09,x+dx+.09,yy-.077,yy+.077,18.69,20.12,LIME_DK)
            for h in (18.61,20.03):box(x-.51,x+.51,yy-.1,yy+.1,h,h+.124,SLAB)
    for yp in (y0+.41,t,y1-.41):
        for side in (-1,1):
            x=side*2.065
            box(x-.093,x+.093,yp-.19,yp+.19,WALK,15.1,LIME_DK)
        for j in range(17):
            a=j*math.pi/17;b=(j+1)*math.pi/17
            for r in (1.97,):
                quad([pt(a,r,yp-.19),pt(b,r,yp-.19),pt(b,r,yp+.19),pt(a,r,yp+.19)],SLAB if j%2 else BRICK)
                for yy in (yp-.19,yp+.19):
                    quad([pt(a,r,yy),pt(b,r,yy),pt(b,2.11,yy),pt(a,2.11,yy)],LIME_DK)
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
box(-17, -3, -36, L+69, 0, 2.0, EARTH, skip=('bottom', '-y', '+y', '-x', '+x'))
for i in range(30):                                   # tufts / stones on the terrace
    x, y = random.uniform(-16, -4), random.uniform(0, L)
    box(x, x + random.uniform(.3, .9), y, y + random.uniform(.3, .9), 2.0, 2.0 + random.uniform(.15, .4), jitter(RUBBLE, .1))
BREACH = (60.0, 71.0)
layout['breach'] = {'y0': BREACH[0], 'y1': BREACH[1]}
for y0, y1 in ((-36, L+69),):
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
box(-24, -21, -36, L+69, 0, 1.6, LIME_DK, skip=('bottom', '-y', '+y'))
box(-38.5,-38,-36,L+69,-3,.62,EARTH)
box(-38,-24,-36,L+69,-3,-1.25,MOAT)
layout['windows']=[]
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
    else: continue
    layout['props'].append({'kind': kind, 'x': x, 'y': y})

# lamp sconces on the inner face of the outer parapet (between merlons) — these are Irene's lamps
SC = [10.5, 21.0, 45.5, 57.0, 66.5, 92.0, 108.0, 119.5]
for i, y in enumerate(SC):
    y = [11.25,20.5,46.1,57.2,66.45,92.4,108,119.5][i]
    box(-2.4,-1.98,y-.06,y+.06,WALK+.83,WALK+1.03,IRON)
    box(-2.09,-1.94,y-.063,y+.063,WALK+1.01,WALK+1.23,BRONZE)
    layout['sconces'].append({'id': i, 'x': -2.0, 'y': y, 'z': WALK + 1.25})

# ---------------------------------------------------------------- build objects
me = bpy.data.meshes.new('Walls'); bm.normal_update(); bm.to_mesh(me); bm.free()
walls = bpy.data.objects.new('Walls', me); scene.collection.objects.link(walls)
for p in me.polygons: p.use_smooth = False
mat = bpy.data.materials.new('WallMat'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .95
me.materials.append(mat)
me.color_attributes.active_color = me.color_attributes['Col']
# a bronze lamp bowl used for every sconce (cloned in three.js)
bm2 = bmesh.new(); cl2 = bm2.loops.layers.float_color.new('Col')
bmesh.ops.create_uvsphere(bm2, u_segments=14, v_segments=8, radius=.16)
for v in bm2.verts: v.co.z *= .45; v.co.y *= 1.35
for f in bm2.faces:
    for l in f.loops: l[cl2] = lin(BRONZE)
m2 = bpy.data.meshes.new('SconceLamp'); bm2.to_mesh(m2); bm2.free(); m2.materials.append(mat)
m2.color_attributes.active_color = m2.color_attributes['Col']
lamp = bpy.data.objects.new('SconceLamp', m2); scene.collection.objects.link(lamp); lamp.location = (0, -200, 0)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_attributes=False, export_materials='NONE', export_yup=True, export_normals=True)
json.dump(layout, open(layout_path, 'w'), indent=1)
print('EXPORTED', out, len(me.vertices), 'verts', len(me.polygons), 'faces')
