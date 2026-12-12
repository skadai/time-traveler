"""Adult NPCs for the lamp-keeper demo, built with the same recipe as Irene (skin-modifier body + lathe shells,
vertex colours, toon-friendly flat shading) so they sit in the same style.
  soldier : Byzantine defender on the wall — mail shirt over a madder-red tunic, brown half-cloak, conical helmet with
            a nasal and aventail, a spear and a round shield. Actions: idle (guard), watch (leans on the parapet).
  worker  : townsman repairing the breach at night — brown tunic, felt cap, apron. Actions: idle, dig (shovelling loop),
            carry (basket on the shoulder, walking in place).
Run: blender -b -P npc.py -- <role> out.glb
"""
import bpy, bmesh, math, sys, random
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
ROLE = argv[0]; out = argv[1]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; scene.render.fps = 30
d = math.radians

def rgb(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x ** 2.2 for x in c) + (a,)
SKIN, SKIN_SH = rgb('#dcae88'), rgb('#c9967a')
HAIR = rgb('#2e2018'); EYE = rgb('#22170f'); WHITE = rgb('#f2eadc')
BOOT = rgb('#4e3824'); LEATHER = rgb('#6e4728'); WOOD = rgb('#8a6440'); STEEL = rgb('#9aa2ae'); STEEL_DK = rgb('#6f7682')
if ROLE == 'soldier':
    TUNIC, TUNIC_DK, HOSE = rgb('#9b3328'), rgb('#7a251d'), rgb('#5a4a3c')
    MAIL, CLOAK, CLOAK_IN = rgb('#8a8f98'), rgb('#6a4a30'), rgb('#523822')
    SHIELD, SHIELD_RIM = rgb('#8c2a22'), rgb('#c9a14a')
else:
    TUNIC, TUNIC_DK, HOSE = rgb('#8a6a46'), rgb('#6e5236'), rgb('#6a5c4a')
    APRON, CAP = rgb('#b8a684'), rgb('#7d3b2a')

objs = []
def link(o):
    scene.collection.objects.link(o); objs.append(o); return o
def paint(o, fn):
    m = o.data; ca = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in m.vertices: ca.data[v.index].color = fn(o.matrix_world @ v.co, v.normal)
def flat(c): return lambda p, n: c
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

# ---------------------------------------------------------------- body (adult man, ~1.74 m)
K = 1.15
J0 = {
    'pelvis': (0, 0, .80, .118), 'spine': (0, 0, .95, .11), 'chest': (0, .005, 1.11, .128), 'neck': (0, .005, 1.26, .05),
    'hip_l': (.08, 0, .77, .068), 'knee_l': (.085, .012, .43, .05), 'ankle_l': (.087, 0, .075, .041), 'toe_l': (.089, .115, .03, .037),
    'hip_r': (-.08, 0, .77, .068), 'knee_r': (-.085, .012, .43, .05), 'ankle_r': (-.087, 0, .075, .041), 'toe_r': (-.089, .115, .03, .037),
    'sh_l': (.175, 0, 1.19, .052), 'el_l': (.21, -.01, .95, .041), 'wr_l': (.23, .02, .74, .033), 'hand_l': (.235, .03, .66, .038),
    'sh_r': (-.175, 0, 1.19, .052), 'el_r': (-.21, -.01, .95, .041), 'wr_r': (-.23, .02, .74, .033), 'hand_r': (-.235, .03, .66, .038),
}
J = {k: (v[0] * K, v[1] * K, v[2] * K, v[3] * K) for k, v in J0.items()}
E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'),
     ('pelvis', 'hip_l'), ('hip_l', 'knee_l'), ('knee_l', 'ankle_l'), ('ankle_l', 'toe_l'),
     ('pelvis', 'hip_r'), ('hip_r', 'knee_r'), ('knee_r', 'ankle_r'), ('ankle_r', 'toe_r'),
     ('chest', 'sh_l'), ('sh_l', 'el_l'), ('el_l', 'wr_l'), ('wr_l', 'hand_l'),
     ('chest', 'sh_r'), ('sh_r', 'el_r'), ('el_r', 'wr_r'), ('wr_r', 'hand_r')]
names = list(J)
me = bpy.data.meshes.new('body'); me.from_pydata([J[n][:3] for n in names], [(names.index(a), names.index(b)) for a, b in E], [])
body = link(bpy.data.objects.new('NpcBody', me))
bpy.context.view_layer.objects.active = body; body.select_set(True)
sk = body.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True; sk.branch_smoothing = .5
for i, n in enumerate(names):
    r = J[n][3]; body.data.skin_vertices[0].data[i].radius = (r * (1.25 if n in ('pelvis', 'spine', 'chest') else 1), r)
body.data.skin_vertices[0].data[names.index('pelvis')].use_root = True
sub = body.modifiers.new('sub', 'SUBSURF'); sub.levels = 2
bpy.ops.object.convert(target='MESH')
def body_col(p, n):
    x, y, z = p
    if z < .27 * K: return BOOT
    if z < .75 * K and abs(x) < .14 * K: return HOSE
    if abs(x) > .215 * K and z < .76 * K: return SKIN
    if z > 1.24 * K: return SKIN
    return MAIL if ROLE == 'soldier' and z > .9 * K else TUNIC
paint(body, body_col)

def lathe(name, prof, seg=28, a0=0.0, a1=2 * math.pi, closed=True, ydepth=.85, ycenter=0.0):
    bm = bmesh.new(); rings = []
    n = seg if closed else seg + 1
    for z, r in prof:
        rings.append([bm.verts.new((math.cos(a0 + (a1 - a0) * i / seg) * r * K, (ycenter + math.sin(a0 + (a1 - a0) * i / seg) * r * ydepth) * K, z * K)) for i in range(n)])
    for k in range(len(rings) - 1):
        for i in range(seg):
            j = (i + 1) % n if closed else i + 1
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free()
    o = link(bpy.data.objects.new(name, m)); smooth(o); return o
def ell(name, loc, rad, scl, col, seg=14):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=rad * K, segments=seg, ring_count=max(6, seg // 2), location=Vector(loc) * K)
    o = bpy.context.active_object; o.name = name; o.scale = scl; bpy.ops.object.transform_apply(scale=True); smooth(o); objs.append(o); paint(o, flat(col)); return o
def cyl(name, a, b, r, col, seg=8):
    a, b = Vector(a), Vector(b); v = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=v.length, vertices=seg, location=(a + b) / 2)
    o = bpy.context.active_object; o.name = name; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(v.normalized())
    bpy.ops.object.transform_apply(rotation=True); objs.append(o); paint(o, flat(col)); return o

# ---------------------------------------------------------------- tunic / mail
tun_prof = [(1.22, .14), (1.12, .148), (1.0, .144), (.9, .138), (.86, .136), (.78, .16), (.62, .19), (.5, .205)]
tunic = lathe('Tunic', tun_prof, seg=32)
def tunic_col(p, n):
    z = p.z / K
    if abs(z - .865) < .025: return LEATHER
    if ROLE == 'soldier': return TUNIC_DK if z < .53 else (TUNIC if z < .7 else MAIL)
    return TUNIC_DK if z < .53 else TUNIC
paint(tunic, tunic_col)
extra = []
if ROLE == 'soldier':
    cloak = lathe('Cloak', [(1.25, .13), (1.2, .18), (1.1, .2), (.95, .205), (.8, .21), (.68, .215)], seg=26, a0=d(-205), a1=d(25), closed=False, ydepth=.8, ycenter=-.02)
    paint(cloak, lambda p, n: CLOAK_IN if p.z / K < .7 else CLOAK)
    sol = cloak.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = .012
    bpy.context.view_layer.objects.active = cloak; bpy.ops.object.select_all(action='DESELECT'); cloak.select_set(True); bpy.ops.object.modifier_apply(modifier='sol')
else:
    apron = lathe('Apron', [(.92, .15), (.86, .152), (.7, .17), (.52, .19)], seg=16, a0=d(40), a1=d(140), closed=False, ydepth=.95)
    paint(apron, flat(APRON)); cloak = apron

# ---------------------------------------------------------------- head
bpy.ops.mesh.primitive_uv_sphere_add(radius=.105 * K, segments=32, ring_count=20, location=Vector((0, .012, 1.40)) * K)
head = bpy.context.active_object; head.name = 'Head'; head.scale = (.92, .98, 1.1); bpy.ops.object.transform_apply(scale=True); smooth(head); objs.append(head)
paint(head, lambda p, n: SKIN_SH if (n.y > .5 and p.z / K < 1.355) else SKIN)
face = []
for s in (1, -1):
    face.append(ell(f'EyeW{s}', (s * .037, .1, 1.41), .017, (1, .35, .8), WHITE))
    face.append(ell(f'Iris{s}', (s * .037, .105, 1.408), .011, (1, .3, 1.1), EYE))
    face.append(ell(f'Brow{s}', (s * .038, .1, 1.44), .021, (1.1, .25, .2), HAIR))
face.append(ell('Nose', (0, .113, 1.385), .014, (.75, 1, 1.3), SKIN_SH))
face.append(ell('Beard', (0, .07, 1.322), .072, (1, .72, .55), rgb('#4a3424'), 16))       # short dark beard around the jaw
face.append(ell('Mouth', (0, .109, 1.345), .012, (1.4, .3, .3), rgb('#7a3d30')))
if ROLE == 'soldier':
    helm = lathe('Helm', [(1.43, .118), (1.47, .116), (1.52, .1), (1.56, .072), (1.6, .035), (1.625, .006)], seg=24, ydepth=.98)
    paint(helm, lambda p, n: STEEL if n.z > .2 else STEEL_DK)
    rim = lathe('HelmRim', [(1.425, .122), (1.445, .122)], seg=24, ydepth=.98); paint(rim, flat(STEEL_DK))
    nasal = cyl('Nasal', Vector((0, .118, 1.44)) * K, Vector((0, .123, 1.37)) * K, .009 * K, STEEL_DK, 6)
    avent = lathe('Aventail', [(1.43, .12), (1.36, .128), (1.28, .14), (1.24, .16)], seg=24, a0=d(-200), a1=d(20), closed=False, ydepth=.95)
    paint(avent, flat(MAIL))
    hat = [helm, rim, nasal, avent]
else:
    cap = lathe('Cap', [(1.43, .113), (1.47, .112), (1.51, .095), (1.54, .06), (1.553, .01)], seg=20, ydepth=.98); paint(cap, flat(CAP))
    hat = [cap]
for o in hat:
    for p in o.data.polygons: p.use_smooth = True

# ---------------------------------------------------------------- props
HR = Vector(J['hand_r'][:3]); HL = Vector(J['hand_l'][:3])
prop_r, prop_l = [], []
if ROLE == 'soldier':
    prop_r.append(cyl('Shaft', HR + Vector((0, .05, -.75)), HR + Vector((0, .05, 1.35)), .016, WOOD))
    bpy.ops.mesh.primitive_cone_add(radius1=.03, radius2=0, depth=.24, vertices=4, location=HR + Vector((0, .05, 1.47)))
    tip = bpy.context.active_object; tip.name = 'Spearhead'; objs.append(tip); paint(tip, flat(STEEL)); prop_r.append(tip)
    bpy.ops.mesh.primitive_cylinder_add(radius=.3, depth=.035, vertices=24, location=HL + Vector((.07, .02, .22)), rotation=(0, d(90), 0))
    sh = bpy.context.active_object; sh.name = 'Shield'; objs.append(sh)
    paint(sh, lambda p, n: SHIELD_RIM if (Vector((p.y, p.z)) - Vector((HL.y + .02, HL.z + .22))).length > .26 or (Vector((p.y, p.z)) - Vector((HL.y + .02, HL.z + .22))).length < .05 else SHIELD)
    prop_l.append(sh)
else:
    prop_r.append(cyl('Handle', HR + Vector((0, .04, .25)), HR + Vector((0, .1, -.75)), .017, WOOD))
    bpy.ops.mesh.primitive_cube_add(size=1, location=HR + Vector((0, .115, -.86))); bl = bpy.context.active_object; bl.name = 'Blade'
    bl.scale = (.2, .03, .24); bpy.ops.object.transform_apply(scale=True); objs.append(bl); paint(bl, flat(STEEL_DK)); prop_r.append(bl)

# ---------------------------------------------------------------- join + materials
def join(parts, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = name
    for p in parts[1:]:
        if p in objs: objs.remove(p)
    return o
headgrp = join([head] + face + hat, 'NpcHead')
pr = join(prop_r, 'PropR')
pl = join(prop_l, 'PropL') if prop_l else None
mat = bpy.data.materials.new('NpcMat'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
for o in [body, tunic, cloak, headgrp, pr] + ([pl] if pl else []):
    o.data.materials.clear(); o.data.materials.append(mat)

# ---------------------------------------------------------------- rig (same bone names as Irene)
arm = bpy.data.armatures.new('NpcRig'); rig = bpy.data.objects.new('NpcRig', arm); scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
eb = arm.edit_bones
def bone(name, a, b, parent=None, connect=False):
    x = eb.new(name); x.head = Vector(a); x.tail = Vector(b); x.roll = 0
    if parent: x.parent = eb[parent]; x.use_connect = connect
P = lambda n: J[n][:3]
bone('root', (0, 0, 0), (0, .15, 0)); bone('hips', P('pelvis'), P('spine'), 'root'); bone('chest', P('spine'), P('chest'), 'hips', True)
bone('neck', P('chest'), P('neck'), 'chest', True); bone('head', P('neck'), (0, .01, 1.52 * K), 'neck', True)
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
    groups = {}
    for v in o.data.vertices:
        for b, w in fn(o.matrix_world @ v.co).items():
            if w <= 1e-3: continue
            if b not in groups: groups[b] = o.vertex_groups.new(name=b)
            groups[b].add([v.index], w, 'REPLACE')
    o.parent = rig; m = o.modifiers.new('arm', 'ARMATURE'); m.object = rig
def skirt(k):
    def fn(p):
        x, y, z = p[0] / K, p[1] / K, p[2] / K
        if z > 1.0: return {'chest': 1.0}
        if z > .86: t = (z - .86) / .14; return {'chest': t, 'hips': 1 - t}
        w = clamp((.80 - z) / .42) * k; sx = clamp(.5 + x / .16)
        return {'hips': 1 - w, 'thigh_l': w * sx, 'thigh_r': w * (1 - sx)}
    return fn
skin_manual(tunic, skirt(.75))
skin_manual(cloak, (lambda p: {'chest': 1.0} if p[2] / K > 1.05 else skirt(.35)(p)) if ROLE == 'soldier' else skirt(.6))
skin_manual(headgrp, lambda p: {'head': 1.0} if p[2] / K > 1.3 else {'head': .6, 'neck': .4})
skin_manual(pr, lambda p: {'hand_r': 1.0})
if pl: skin_manual(pl, lambda p: {'forearm_l': 1.0})

# ---------------------------------------------------------------- actions
pb = rig.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
rig.animation_data_create()
def action(name, keys):
    act = bpy.data.actions.new(name); rig.animation_data.action = act
    for f, rots, rz in keys:
        for b in pb:
            b.rotation_euler = Euler(rots.get(b.name, (0, 0, 0))); b.keyframe_insert('rotation_euler', frame=f)
        pb['root'].location = (0, 0, rz); pb['root'].keyframe_insert('location', frame=f)
    act.use_fake_user = True
    tr = rig.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); rig.animation_data.action = None
FWD, KNEE, ELBOW = 1.0, -1.0, -1.0
if ROLE == 'soldier':
    HOLD = {'arm_r': (d(FWD * 8), 0, d(6)), 'forearm_r': (d(ELBOW * -70), 0, 0), 'hand_r': (d(FWD * -62), 0, 0),
            'arm_l': (d(FWD * 10), 0, d(-8)), 'forearm_l': (d(ELBOW * -80), d(30), 0)}
    keys = []
    for i in range(5):
        s = math.sin(i / 4 * 2 * math.pi)
        keys.append((1 + i * 24, {**HOLD, 'chest': (d(1 * s), 0, 0), 'head': (d(-1.5 * s), d(10 * s), 0)}, 0))
    action('idle', keys)
    keys = []
    for i in range(5):                       # leaning forward on the parapet, scanning the camp
        s = math.sin(i / 4 * 2 * math.pi)
        keys.append((1 + i * 30, {**HOLD, 'hips': (d(FWD * -8), 0, 0), 'chest': (d(FWD * -12), d(6 * s), 0), 'head': (d(FWD * 10), d(18 * s), 0),
                                  'thigh_l': (d(FWD * 8), 0, 0), 'thigh_r': (d(FWD * 18), 0, 0), 'shin_r': (d(KNEE * 14), 0, 0)}, 0))
    action('watch', keys)
else:
    keys = []
    for i in range(5):
        s = math.sin(i / 4 * 2 * math.pi)
        keys.append((1 + i * 24, {'arm_r': (d(FWD * 15), 0, d(4)), 'forearm_r': (d(ELBOW * -30), 0, 0), 'chest': (d(1.5 * s), 0, 0), 'head': (d(-2 * s), d(8 * s), 0)}, 0))
    action('idle', keys)
    def dig(k):                              # k: 0 = blade down in the rubble, 1 = lifted & thrown
        return {'hips': (d(FWD * -(25 - 10 * k)), 0, d(10 * k)), 'chest': (d(FWD * -(20 - 15 * k)), d(-15 * k), 0), 'head': (d(FWD * (20 - 10 * k)), 0, 0),
                'thigh_l': (d(FWD * (30 + 25 - 10 * k)), 0, 0), 'shin_l': (d(KNEE * 40), 0, 0), 'thigh_r': (d(FWD * (-5 + 25 - 10 * k)), 0, 0), 'shin_r': (d(KNEE * 20), 0, 0),
                'arm_r': (d(FWD * (35 + 40 * k)), 0, d(10)), 'forearm_r': (d(ELBOW * -(20 + 30 * k)), 0, 0),
                'arm_l': (d(FWD * (55 + 30 * k)), 0, d(-20)), 'forearm_l': (d(ELBOW * -(30 + 20 * k)), 0, 0)}
    action('dig', [(1, dig(0), -.12), (14, dig(.35), -.1), (26, dig(1), -.04), (38, dig(.2), -.1), (48, dig(0), -.12)])

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_apply=False, export_vertex_color='ACTIVE', export_attributes=True, export_yup=True)
print('EXPORTED', out, sum(len(o.data.vertices) for o in scene.objects if o.type == 'MESH'), 'verts')
