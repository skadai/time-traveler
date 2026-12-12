"""Irene, 14, lamp-keeper of the Theodosian walls (Constantinople, 28 May 1453).
Builds the body (skin-modifier skeleton), tunic, cloak, headscarf, braid, face, belt, pouch, oil jug and
the bronze oil lamp, rigs everything and authors idle / walk / run / crouch / pour. Exports irene.glb.
Run: blender -b -P irene.py -- out.glb
Blender is Z-up and Irene faces +Y; glTF export turns that into Y-up facing -Z.
Proportions and colours follow concepts-byz/C-irene.jpg (ochre tunic, faded blue headscarf, patched indigo cloak).
"""
import bpy, bmesh, math, sys, random
from mathutils import Vector, Euler

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/irene.glb'
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
d = math.radians

def rgb(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x ** 2.2 for x in c) + (a,)        # sRGB -> linear for vertex colours
SKIN, SKIN_SH = rgb('#f0c7a4'), rgb('#e3ad8a')
OCHRE, OCHRE_DK = rgb('#d39a3c'), rgb('#b97f2a')
CLOAK, CLOAK_IN, PATCH = rgb('#3b3a5e'), rgb('#2c2b47'), rgb('#4d4c78')
SCARF, SCARF_DK = rgb('#7f9cbd'), rgb('#6a86a8')
HAIR = rgb('#3a2418'); BOOT = rgb('#6b4a2e'); HOSE = rgb('#8a7a66'); LEATHER = rgb('#7a4f2c')
BRONZE = rgb('#b9853f'); CLAY = rgb('#b8643a'); EYE = rgb('#2a1c16'); WHITE = rgb('#fbf3e6'); LIP = rgb('#c77a6a'); FLAME = rgb('#ffd27a')

objs = []
def link(o):
    scene.collection.objects.link(o); objs.append(o); return o
def paint(o, fn):
    m = o.data; ca = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in m.vertices: ca.data[v.index].color = fn(o.matrix_world @ v.co, v.normal)
def flat(c): return lambda p, n: c
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

# ---------------------------------------------------------------- 1. body
J = {  # name: (x, y, z, radius)
    'pelvis': (0, 0, .80, .105), 'spine': (0, 0, .95, .095), 'chest': (0, .005, 1.11, .108), 'neck': (0, .005, 1.26, .042),
    'hip_l': (.075, 0, .77, .062), 'knee_l': (.08, .012, .43, .046), 'ankle_l': (.082, 0, .075, .038), 'toe_l': (.084, .11, .03, .034),
    'hip_r': (-.075, 0, .77, .062), 'knee_r': (-.08, .012, .43, .046), 'ankle_r': (-.082, 0, .075, .038), 'toe_r': (-.084, .11, .03, .034),
    'sh_l': (.155, 0, 1.19, .046), 'el_l': (.19, -.01, .95, .036), 'wr_l': (.21, .02, .74, .029), 'hand_l': (.215, .03, .66, .034),
    'sh_r': (-.155, 0, 1.19, .046), 'el_r': (-.19, -.01, .95, .036), 'wr_r': (-.21, .02, .74, .029), 'hand_r': (-.215, .03, .66, .034),
}
E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'),
     ('pelvis', 'hip_l'), ('hip_l', 'knee_l'), ('knee_l', 'ankle_l'), ('ankle_l', 'toe_l'),
     ('pelvis', 'hip_r'), ('hip_r', 'knee_r'), ('knee_r', 'ankle_r'), ('ankle_r', 'toe_r'),
     ('chest', 'sh_l'), ('sh_l', 'el_l'), ('el_l', 'wr_l'), ('wr_l', 'hand_l'),
     ('chest', 'sh_r'), ('sh_r', 'el_r'), ('el_r', 'wr_r'), ('wr_r', 'hand_r')]
names = list(J)
me = bpy.data.meshes.new('body'); me.from_pydata([J[n][:3] for n in names], [(names.index(a), names.index(b)) for a, b in E], [])
body = link(bpy.data.objects.new('IreneBody', me))
bpy.context.view_layer.objects.active = body; body.select_set(True)
sk = body.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True; sk.branch_smoothing = .5
for i, n in enumerate(names):
    r = J[n][3]; body.data.skin_vertices[0].data[i].radius = (r * (1.25 if n in ('pelvis', 'spine', 'chest') else 1), r)
body.data.skin_vertices[0].data[names.index('pelvis')].use_root = True
sub = body.modifiers.new('sub', 'SUBSURF'); sub.levels = 2
bpy.ops.object.convert(target='MESH')
def body_col(p, n):
    x, y, z = p
    if z < .23: return BOOT                                        # boots up to mid-shin
    if z < .75 and abs(x) < .13: return HOSE                       # leggings (mostly under the tunic)
    if abs(x) > .19 and z < .76: return SKIN                       # hands
    if z > 1.24: return SKIN                                       # neck
    return OCHRE                                                   # torso + sleeves
paint(body, body_col)

# ---------------------------------------------------------------- helpers: lathe shells
def lathe(name, prof, seg=28, a0=0.0, a1=2 * math.pi, closed=True, ydepth=.85, ycenter=0.0):
    """prof: list of (z, r). Builds rings around Z; ellipse squashed in Y by ydepth."""
    bm = bmesh.new(); rings = []
    n = seg if closed else seg + 1
    for z, r in prof:
        ring = []
        for i in range(n):
            a = a0 + (a1 - a0) * i / seg
            ring.append(bm.verts.new((math.cos(a) * r, ycenter + math.sin(a) * r * ydepth, z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(seg):
            j = (i + 1) % n if closed else i + 1
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free()
    o = link(bpy.data.objects.new(name, m)); smooth(o); return o

# ---------------------------------------------------------------- 2. tunic (knee length, flared)
tunic = lathe('Tunic', [(1.20, .125), (1.12, .132), (1.0, .128), (.90, .124), (.86, .122), (.78, .148), (.62, .182), (.48, .214), (.37, .236)], seg=32)
def tunic_col(p, n):
    x, y, z = p
    if z < .395: return OCHRE_DK                                   # hem band
    if abs(z - .865) < .022: return LEATHER                        # belt
    if z > 1.16 and abs(x) < .05 and y > 0: return OCHRE_DK         # neckline slit
    return OCHRE
paint(tunic, tunic_col)

# ---------------------------------------------------------------- 3. cloak (open at the front, patched)
cl_prof = [(1.25, .118), (1.21, .168), (1.12, .19), (.95, .198), (.75, .212), (.58, .228), (.44, .242)]
cloak = lathe('Cloak', cl_prof, seg=30, a0=d(-218), a1=d(38), closed=False, ydepth=.8, ycenter=-.015)
patches = [(d(-140), .70, .08), (d(-60), .52, .07), (d(-200), .95, .06), (d(-95), 1.02, .05)]
def cloak_col(p, n):
    x, y, z = p; a = math.atan2(y / .82, x)
    for pa, pz, s in patches:
        da = (a - pa + math.pi) % (2 * math.pi) - math.pi
        if abs(da) * .25 < s and abs(z - pz) < s: return PATCH
    if z < .465: return CLOAK_IN
    return CLOAK
paint(cloak, cloak_col)
sol = cloak.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = .012

# ---------------------------------------------------------------- 4. head, face, headscarf, braid
bpy.ops.mesh.primitive_uv_sphere_add(radius=.1, segments=32, ring_count=20, location=(0, .012, 1.395))
head = bpy.context.active_object; head.name = 'Head'; head.scale = (.93, .98, 1.08); bpy.ops.object.transform_apply(scale=True); smooth(head); objs.append(head)
def head_col(p, n):
    x, y, z = p
    if n.y > .55 and abs(x) > .035 and abs(x) < .07 and abs(z - 1.375) < .018: return SKIN_SH      # cheeks
    return SKIN
paint(head, head_col)
def ell(name, loc, rad, scl, col, seg=14):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rad, segments=seg, ring_count=max(6, seg // 2), location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = scl; bpy.ops.object.transform_apply(scale=True); smooth(o); objs.append(o); paint(o, flat(col)); return o
face = []
for s in (1, -1):
    face.append(ell(f'EyeW{s}', (s * .036, .098, 1.405), .02, (1, .35, .9), WHITE))
    face.append(ell(f'Iris{s}', (s * .036, .104, 1.402), .0135, (1, .3, 1.15), EYE))
    face.append(ell(f'Glint{s}', (s * .031, .108, 1.41), .0035, (1, 1, 1), WHITE, 8))
    face.append(ell(f'Brow{s}', (s * .037, .097, 1.44), .019, (1.1, .2, .16), HAIR))
face.append(ell('Nose', (0, .108, 1.378), .011, (.8, .9, 1.1), SKIN_SH))
face.append(ell('Mouth', (0, .099, 1.338), .012, (1.4, .3, .3), LIP))
# headscarf: a hood shell with an oval face opening + a short drape over the shoulders
bpy.ops.mesh.primitive_uv_sphere_add(radius=.116, segments=32, ring_count=20, location=(0, -.006, 1.41))
scarf = bpy.context.active_object; scarf.name = 'Scarf'; scarf.scale = (.97, 1.06, 1.05); bpy.ops.object.transform_apply(scale=True); objs.append(scarf)
bm = bmesh.new(); bm.from_mesh(scarf.data)
cut = [f for f in bm.faces if (lambda c: c.y > .02 and ((c.x / .085) ** 2 + ((c.z - 1.385) / .095) ** 2) < 1)(f.calc_center_median())]
bmesh.ops.delete(bm, geom=cut, context='FACES')
low = [f for f in bm.faces if f.calc_center_median().z < 1.31]
bmesh.ops.delete(bm, geom=low, context='FACES'); bm.to_mesh(scarf.data); bm.free(); smooth(scarf)
sol2 = scarf.modifiers.new('sol', 'SOLIDIFY'); sol2.thickness = .01
drape = lathe('ScarfDrape', [(1.335, .118), (1.29, .136), (1.235, .172), (1.17, .198), (1.12, .204)], seg=30, ydepth=.85)
paint(scarf, lambda p, n: SCARF_DK if p.z < 1.33 or n.y > .6 else SCARF)
paint(drape, lambda p, n: SCARF_DK if p.z < 1.14 else SCARF)
braid = []
for i in range(7):
    t = i / 6; braid.append(ell(f'Braid{i}', (0, -.115 - .02 * t, 1.24 - .2 * t), .032 - .01 * t, (1, .9, 1.25), HAIR, 10))

# ---------------------------------------------------------------- 5. belt pouch, oil jug, strap, lamp
bpy.ops.mesh.primitive_cube_add(size=1, location=(.13, .055, .81)); pouch = bpy.context.active_object; pouch.name = 'Pouch'
pouch.scale = (.06, .045, .075); bpy.ops.object.transform_apply(scale=True)
bev = pouch.modifiers.new('bev', 'BEVEL'); bev.width = .012; bev.segments = 2; bpy.ops.object.modifier_apply(modifier='bev'); objs.append(pouch); paint(pouch, flat(LEATHER))
jug = ell('Jug', (-.155, -.03, .79), .055, (1, 1, 1.15), CLAY, 16)
jugneck = ell('JugNeck', (-.155, -.03, .86), .022, (1, 1, 1.4), CLAY, 10)
strap = lathe('Strap', [(1.2, .14), (1.18, .14)], seg=24, ydepth=.8)          # placeholder ring, re-shaped below
bm = bmesh.new(); bm.from_mesh(strap.data); bm.clear(); bm.to_mesh(strap.data); bm.free()
# diagonal strap from the left shoulder to the right hip (a thin ribbon over the tunic)
sv = []; sf = []
pts = [(.12, .09, 1.19), (.06, .125, 1.08), (-.02, .14, .97), (-.1, .12, .88), (-.15, .03, .83)]
for i, (x, y, z) in enumerate(pts):
    sv += [(x, y, z + .016), (x, y, z - .016)]
    if i: sf.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
strap.data.from_pydata(sv, [], sf); paint(strap, flat(LEATHER))
sol3 = strap.modifiers.new('sol', 'SOLIDIFY'); sol3.thickness = .006
# the bronze oil lamp, held in the right hand: a boat-shaped body with a nozzle, a ring handle and a foot
HAND_R = Vector(J['hand_r'][:3])
LAMP = HAND_R + Vector((0, .05, .025))
lamp_parts = []
lamp_parts.append(ell('LampBody', LAMP, .04, (1, 1.5, .55), BRONZE, 18))
lamp_parts.append(ell('LampNozzle', LAMP + Vector((0, .07, .008)), .018, (1, 1.4, .7), BRONZE, 10))
lamp_parts.append(ell('LampFoot', LAMP + Vector((0, 0, -.022)), .025, (1, 1, .35), BRONZE, 12))
bpy.ops.mesh.primitive_torus_add(major_radius=.018, minor_radius=.0045, location=LAMP + Vector((0, -.055, .015)), rotation=(0, d(90), 0))
h = bpy.context.active_object; h.name = 'LampHandle'; objs.append(h); paint(h, flat(BRONZE)); lamp_parts.append(h)
flame = ell('Flame', LAMP + Vector((0, .088, .032)), .014, (1, 1, 2.1), FLAME, 10)

# ---------------------------------------------------------------- 6. join rigid parts by bone
def join(parts, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = name
    for p in parts[1:]:
        if p in objs: objs.remove(p)
    return o
for o in [cloak, scarf, strap]:
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='sol')
headgrp = join([head] + face + [scarf], 'IreneHead')
lamp = join(lamp_parts, 'Lamp')
gear = join([pouch, jug, jugneck, strap], 'Gear')
braidobj = join(braid, 'Braid')

# ---------------------------------------------------------------- 7. material (vertex colour) + flame material
mat = bpy.data.materials.new('IreneMat'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .85
fmat = bpy.data.materials.new('FlameMat'); fmat.use_nodes = True
fb = fmat.node_tree.nodes['Principled BSDF']; fb.inputs['Base Color'].default_value = FLAME; fb.inputs['Emission Color'].default_value = FLAME; fb.inputs['Emission Strength'].default_value = 4
for o in [body, tunic, cloak, drape, headgrp, lamp, gear, braidobj]:
    o.data.materials.clear(); o.data.materials.append(mat)
flame.data.materials.clear(); flame.data.materials.append(fmat)

# ---------------------------------------------------------------- 8. armature
arm = bpy.data.armatures.new('IreneRig'); rig = bpy.data.objects.new('IreneRig', arm); scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
eb = arm.edit_bones
def bone(name, a, b, parent=None, connect=False):
    x = eb.new(name); x.head = Vector(a); x.tail = Vector(b); x.roll = 0
    if parent: x.parent = eb[parent]; x.use_connect = connect
    return x
P = lambda n: J[n][:3]
bone('root', (0, 0, 0), (0, .15, 0))
bone('hips', P('pelvis'), P('spine'), 'root')
bone('chest', P('spine'), P('chest'), 'hips', True)
bone('neck', P('chest'), P('neck'), 'chest', True)
bone('head', P('neck'), (0, .01, 1.52), 'neck', True)
for s in ('l', 'r'):
    bone(f'arm_{s}', P(f'sh_{s}'), P(f'el_{s}'), 'chest'); bone(f'forearm_{s}', P(f'el_{s}'), P(f'wr_{s}'), f'arm_{s}', True)
    bone(f'hand_{s}', P(f'wr_{s}'), P(f'hand_{s}'), f'forearm_{s}', True)
    bone(f'thigh_{s}', P(f'hip_{s}'), P(f'knee_{s}'), 'hips'); bone(f'shin_{s}', P(f'knee_{s}'), P(f'ankle_{s}'), f'thigh_{s}', True)
    bone(f'foot_{s}', P(f'ankle_{s}'), P(f'toe_{s}'), f'shin_{s}', True)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def skin_manual(o, fn):
    """fn(world_pos) -> {bone: weight}; assigns vertex groups and an armature modifier."""
    groups = {}
    for v in o.data.vertices:
        for b, w in fn(o.matrix_world @ v.co).items():
            if w <= 1e-3: continue
            if b not in groups: groups[b] = o.vertex_groups.new(name=b)
            groups[b].add([v.index], w, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('arm', 'ARMATURE'); m.object = rig
def skirt(k):
    def fn(p):
        x, y, z = p
        if z > 1.0: return {'chest': 1.0}
        if z > .86: t = (z - .86) / .14; return {'chest': t, 'hips': 1 - t}
        w = clamp((.80 - z) / .42) * k; sx = clamp(.5 + x / .16)
        return {'hips': 1 - w, 'thigh_l': w * sx, 'thigh_r': w * (1 - sx)}
    return fn
skin_manual(tunic, skirt(.75))
skin_manual(cloak, lambda p: {'chest': 1.0} if p[2] > 1.05 else skirt(.35)(p))
skin_manual(drape, lambda p: {'neck': .5, 'chest': .5})
skin_manual(headgrp, lambda p: {'head': 1.0})
skin_manual(braidobj, lambda p: {'head': clamp((p[2] - 1.12) / .14), 'chest': 1 - clamp((p[2] - 1.12) / .14)})
skin_manual(gear, lambda p: {'hips': 1.0} if p[2] < .95 else {'chest': 1.0})
skin_manual(lamp, lambda p: {'hand_r': 1.0})
skin_manual(flame, lambda p: {'hand_r': 1.0})

# ---------------------------------------------------------------- 9. animations
pb = rig.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
rig.animation_data_create()
def action(name, keys):
    """keys: list of (frame, {bone: (rx, ry, rz)}, root_z)"""
    act = bpy.data.actions.new(name); rig.animation_data.action = act
    for f, rots, rz in keys:
        for b in pb:
            b.rotation_euler = Euler(rots.get(b.name, (0, 0, 0))); b.keyframe_insert('rotation_euler', frame=f)
        pb['root'].location = (0, 0, rz); pb['root'].keyframe_insert('location', frame=f)
    act.use_fake_user = True
    tr = rig.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); rig.animation_data.action = None
# Bones point along +Y of their own frame; legs and arms hang down, so local X ~ world X:
# positive X rotation swings a limb backward for bones pointing down? We verified with previews: use LIMB_FWD sign.
FWD = 1.0      # rotation sign that swings a downward-pointing limb forward (toward +Y)
KNEE = -1.0    # rotation sign that bends the knee (foot goes back)
ELBOW = -1.0   # rotation sign that bends the elbow (hand comes forward/up)
LAMP_ARM = {'arm_r': (d(FWD * 12), 0, d(8)), 'forearm_r': (d(ELBOW * -78), d(-20), 0), 'hand_r': (d(FWD * -60), 0, 0)}
def gait(ph, stride, lift, bob, lean):
    s = math.sin(ph * 2 * math.pi); c = math.cos(ph * 2 * math.pi)
    r = {
        'thigh_l': (d(FWD * stride * s), 0, 0), 'thigh_r': (d(-FWD * stride * s), 0, 0),
        'shin_l': (d(KNEE * lift * max(0, -c)), 0, 0), 'shin_r': (d(KNEE * lift * max(0, c)), 0, 0),
        'foot_l': (d(FWD * -8 * s), 0, 0), 'foot_r': (d(FWD * 8 * s), 0, 0),
        'arm_l': (d(-FWD * stride * .8 * s), 0, d(4)), 'forearm_l': (d(ELBOW * -(12 + 10 * max(0, s))), 0, 0),
        'hips': (d(FWD * -lean), d(4 * s), 0), 'chest': (d(FWD * -lean * .5), d(-6 * s), 0), 'head': (d(FWD * lean * .8), d(3 * s), 0),
    }
    r.update(LAMP_ARM)
    return r, -bob * abs(s)
action('walk', [(1 + i * 4, *gait(i / 8, 24, 38, .018, 3)) for i in range(9)])
action('run', [(1 + i * 2, *gait(i / 8, 40, 75, .03, 9)) for i in range(9)])
idle = []
for i in range(5):
    s = math.sin(i / 4 * 2 * math.pi)
    r = {'chest': (d(1.2 * s), 0, 0), 'head': (d(-1.5 * s), d(5 * s), 0), 'arm_l': (0, 0, d(5)), 'forearm_l': (d(ELBOW * -10), 0, 0)}
    r.update(LAMP_ARM); idle.append((1 + i * 20, r, 0))
action('idle', idle)
crouch = {'hips': (d(FWD * -28), 0, 0), 'chest': (d(FWD * -18), 0, 0), 'head': (d(FWD * 14), 0, 0),
          'thigh_l': (d(FWD * 95), 0, d(-6)), 'shin_l': (d(KNEE * 120), 0, 0), 'foot_l': (d(FWD * -30), 0, 0),
          'thigh_r': (d(FWD * 80), 0, d(6)), 'shin_r': (d(KNEE * 115), 0, 0), 'foot_r': (d(FWD * -25), 0, 0),
          'arm_r': (d(FWD * 30), 0, d(10)), 'forearm_r': (d(ELBOW * -80), 0, 0),
          'arm_l': (d(FWD * 55), 0, d(-30)), 'forearm_l': (d(ELBOW * -95), 0, 0)}           # left arm pulls the cloak over the lamp
action('crouch', [(1, crouch, -.36), (15, {**crouch, 'chest': (d(FWD * -20), 0, 0)}, -.37), (29, crouch, -.36)])
pour = []
for i, k in enumerate([0, 1, 1, 1, 0]):
    pour.append((1 + i * 10, {'arm_r': (d(FWD * (12 + 45 * k)), 0, d(8)), 'forearm_r': (d(ELBOW * -(78 - 40 * k)), d(-20), 0), 'hand_r': (d(FWD * (-60 + 45 * k)), 0, 0),
                              'arm_l': (d(FWD * 25 * k), 0, 0), 'forearm_l': (d(ELBOW * -60 * k), 0, 0), 'chest': (d(FWD * -6 * k), 0, 0), 'head': (d(FWD * 10 * k), 0, 0)}, 0))
action('pour', pour)

# ---------------------------------------------------------------- 10. export
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_apply=False, export_vertex_color='ACTIVE', export_attributes=True, export_yup=True)
print('EXPORTED', out, sum(len(o.data.vertices) for o in scene.objects if o.type == 'MESH'), 'verts')
