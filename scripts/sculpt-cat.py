"""Build Minette, the orange tabby cat, rig her and author her animations; export cat.glb.
Run with Blender 4.2: blender -b -P scripts/sculpt-cat.py -- /tmp/minette.glb
then gzip -9 -c /tmp/minette.glb > src/cat/minette.glb.gz (chapter 3 loads the gzipped file).
Blender is Z-up; the cat faces +Y so that after glTF export (Y-up) she faces -Z like the game camera expects.
"""
import bpy, bmesh, math, sys, random
from mathutils import Vector, Matrix, Euler

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/cat.glb'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30

ORANGE = (0.93, 0.52, 0.20, 1); STRIPE = (0.62, 0.27, 0.08, 1); CREAM = (0.98, 0.90, 0.78, 1)
PINK = (0.93, 0.62, 0.62, 1); EYE = (0.55, 0.80, 0.30, 1); DARK = (0.05, 0.04, 0.04, 1); WHITE = (1, 1, 1, 1)

# ---------------------------------------------------------------------------
# 1. Body from a skin-modifier skeleton (torso, legs, tail)
# ---------------------------------------------------------------------------
J = {  # joint name: (x, y, z, radius)
    'pelvis': (0, -.14, .215, .09), 'spine': (0, -.02, .228, .097), 'chest': (0, .1, .222, .093), 'neck': (0, .17, .27, .065),
    'fl_sh': (.052, .11, .16, .038), 'fl_el': (.056, .125, .09, .03), 'fl_pw': (.056, .14, .024, .031),
    'fr_sh': (-.052, .11, .16, .038), 'fr_el': (-.056, .125, .09, .03), 'fr_pw': (-.056, .14, .024, .031),
    'bl_hp': (.06, -.14, .17, .048), 'bl_kn': (.064, -.1, .105, .035), 'bl_hk': (.06, -.165, .06, .027), 'bl_pw': (.06, -.14, .024, .031),
    'br_hp': (-.06, -.14, .17, .048), 'br_kn': (-.064, -.1, .105, .035), 'br_hk': (-.06, -.165, .06, .027), 'br_pw': (-.06, -.14, .024, .031),
    't0': (0, -.22, .23, .034), 't1': (0, -.29, .27, .029), 't2': (0, -.34, .34, .026), 't3': (0, -.365, .42, .024), 't4': (0, -.37, .5, .021),
}
E = [('pelvis', 'spine'), ('spine', 'chest'), ('chest', 'neck'),
     ('chest', 'fl_sh'), ('fl_sh', 'fl_el'), ('fl_el', 'fl_pw'), ('chest', 'fr_sh'), ('fr_sh', 'fr_el'), ('fr_el', 'fr_pw'),
     ('pelvis', 'bl_hp'), ('bl_hp', 'bl_kn'), ('bl_kn', 'bl_hk'), ('bl_hk', 'bl_pw'),
     ('pelvis', 'br_hp'), ('br_hp', 'br_kn'), ('br_kn', 'br_hk'), ('br_hk', 'br_pw'),
     ('pelvis', 't0'), ('t0', 't1'), ('t1', 't2'), ('t2', 't3'), ('t3', 't4')]
names = list(J)
me = bpy.data.meshes.new('body'); me.from_pydata([J[n][:3] for n in names], [(names.index(a), names.index(b)) for a, b in E], [])
body = bpy.data.objects.new('CatBody', me); scene.collection.objects.link(body)
bpy.context.view_layer.objects.active = body; body.select_set(True)
skin = body.modifiers.new('skin', 'SKIN'); skin.use_smooth_shade = True; skin.branch_smoothing = .6
for i, n in enumerate(names):
    r = J[n][3]; body.data.skin_vertices[0].data[i].radius = (r, r * (1.15 if n in ('pelvis', 'spine', 'chest') else 1))
body.data.skin_vertices[0].data[names.index('pelvis')].use_root = True
sub = body.modifiers.new('sub', 'SUBSURF'); sub.levels = 2; sub.render_levels = 2
bpy.ops.object.convert(target='MESH')
bpy.ops.object.shade_smooth()

# ---------------------------------------------------------------------------
# 2. Head: sphere + muzzle + cheeks + ears + eyes + nose
# ---------------------------------------------------------------------------
OLDH = Vector((0, .27, .41)); NEWH = Vector((0, .235, .345)); K = 1.15
def add(op, name, loc, scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    loc = NEWH + (Vector(loc) - OLDH) * K
    for key in ('radius', 'radius1', 'depth'):
        if key in kw: kw[key] = kw[key] * K
    op(location=loc, **kw); o = bpy.context.active_object; o.name = name; o.scale = scale; o.rotation_euler = rot
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth(); return o
head = add(bpy.ops.mesh.primitive_uv_sphere_add, 'Head', (0, .27, .41), (1.08, 1.0, .92), radius=.085, segments=32, ring_count=20)
muzzle = add(bpy.ops.mesh.primitive_uv_sphere_add, 'Muzzle', (0, .34, .385), (1.15, .7, .7), radius=.04, segments=20, ring_count=12)
cheeks = [add(bpy.ops.mesh.primitive_uv_sphere_add, f'Cheek{s}', (s * .05, .3, .38), (1, .8, .8), radius=.045, segments=16, ring_count=10) for s in (1, -1)]
ears = []
for s in (1, -1):
    o = add(bpy.ops.mesh.primitive_cone_add, f'Ear{s}', (s * .05, .26, .49), (1, .75, 1), (math.radians(-8), math.radians(s * 18), 0), radius1=.038, depth=.075, vertices=12)
    ears.append(o)
    inner = add(bpy.ops.mesh.primitive_cone_add, f'EarIn{s}', (s * .05, .275, .485), (.65, .4, .8), (math.radians(-8), math.radians(s * 18), 0), radius1=.035, depth=.07, vertices=12)
    ears.append(inner); inner['col'] = PINK
eyes = []
for s in (1, -1):
    e = add(bpy.ops.mesh.primitive_uv_sphere_add, f'Eye{s}', (s * .036, .338, .43), (1, .5, 1.1), radius=.019, segments=16, ring_count=10); e['col'] = EYE; eyes.append(e)
    p = add(bpy.ops.mesh.primitive_uv_sphere_add, f'Pupil{s}', (s * .036, .346, .43), (.35, .3, 1.0), radius=.016, segments=12, ring_count=8); p['col'] = DARK; eyes.append(p)
    h = add(bpy.ops.mesh.primitive_uv_sphere_add, f'Glint{s}', (s * .03, .352, .438), (1, 1, 1), radius=.0045, segments=8, ring_count=6); h['col'] = WHITE; eyes.append(h)
nose = add(bpy.ops.mesh.primitive_uv_sphere_add, 'Nose', (0, .366, .402), (1.3, .7, .8), radius=.011, segments=12, ring_count=8); nose['col'] = PINK
muzzle['col'] = CREAM; [c.__setitem__('col', CREAM) for c in cheeks]

# ---------------------------------------------------------------------------
# 3. Vertex colours: orange base, cream belly/chest/paws/muzzle, darker tabby stripes
# ---------------------------------------------------------------------------
def paint(o, fn):
    m = o.data; ca = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in m.vertices: ca.data[v.index].color = fn(o.matrix_world @ v.co, v.normal)
def body_col(p, n):
    x, y, z = p
    if z < .05: return CREAM                                            # paws
    if n.z < -.45 and y > -.2: return CREAM                               # belly
    if y > .08 and n.y > .35 and z > .13: return CREAM                     # chest bib
    if y < -.35 and z > .46: return STRIPE                                 # tail tip
    if y < -.21:                                                          # tail rings
        return STRIPE if math.sin((z + abs(y)) * 70) > .55 else ORANGE
    if z < .15:                                                           # leg stripes (horizontal)
        return STRIPE if math.sin(z * 95) > .7 else ORANGE
    s = math.sin(y * 52 + math.sin(z * 30) * .8) + (.45 if n.z > .6 else 0) # back stripes wrapping the torso
    return STRIPE if s > .75 else ORANGE
paint(body, body_col)
def head_col(p, n):
    q = OLDH + (Vector(p) - NEWH) / K; x, y, z = q
    if n.y > .55 and z < .41: return CREAM
    if z > .44 and abs(x) < .03 and n.z > .3: return STRIPE if math.sin(y * 110) > 0 else ORANGE   # forehead "M"
    if z > .42 and abs(x) > .03 and abs(x) < .06 and n.z > .5: return STRIPE if math.sin(y * 90) > .3 else ORANGE
    return ORANGE
paint(head, head_col)
for o in ears:
    paint(o, (lambda c: (lambda p, n: c))(o.get('col', ORANGE)))
for o in [muzzle, nose] + cheeks + eyes:
    paint(o, (lambda c: (lambda p, n: c))(o['col']))
# join head parts into one mesh
bpy.ops.object.select_all(action='DESELECT')
for o in [head, muzzle, nose] + cheeks + ears + eyes: o.select_set(True)
bpy.context.view_layer.objects.active = head; bpy.ops.object.join()
mat = bpy.data.materials.new('CatMat'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .8
for o in (body, head): o.data.materials.clear(); o.data.materials.append(mat)
# whiskers as thin quads (separate mesh, parented to head bone)
wm = bpy.data.meshes.new('whisk'); verts = []; faces = []
for s in (1, -1):
    for k in range(3):
        a = (k - 1) * .18; base = NEWH + (Vector((s * .035, .35, .39 - k * .006)) - OLDH) * K; tip = base + Vector((s * .13, -.02, a * .12 + .01))
        i = len(verts); verts += [base, tip, tip + Vector((0, 0, .002)), base + Vector((0, 0, .002))]; faces.append((i, i + 1, i + 2, i + 3))
wm.from_pydata(verts, [], faces); whisk = bpy.data.objects.new('Whiskers', wm); scene.collection.objects.link(whisk)
wmat = bpy.data.materials.new('Whisker'); wmat.use_nodes = True; wmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1); wm.materials.append(wmat)

# ---------------------------------------------------------------------------
# 4. Armature
# ---------------------------------------------------------------------------
arm_data = bpy.data.armatures.new('CatRig'); rig = bpy.data.objects.new('CatRig', arm_data); scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
def bone(name, a, b, parent=None, connect=False):
    x = eb.new(name); x.head = Vector(a); x.tail = Vector(b)
    if parent: x.parent = eb[parent]; x.use_connect = connect
    return x
P = lambda n: J[n][:3]
bone('root', (0, -.02, .0), (0, .08, .0))
bone('hips', P('pelvis'), P('spine'), 'root')
bone('chest', P('spine'), P('chest'), 'hips', True)
bone('neck', P('chest'), P('neck'), 'chest', True)
bone('head', P('neck'), (0, .26, .39), 'neck', True)
for side in ('l', 'r'):
    k = 'fl' if side == 'l' else 'fr'
    bone(f'arm_{side}', P(f'{k}_sh'), P(f'{k}_el'), 'chest'); bone(f'forearm_{side}', P(f'{k}_el'), P(f'{k}_pw'), f'arm_{side}', True)
    k = 'bl' if side == 'l' else 'br'
    bone(f'thigh_{side}', P(f'{k}_hp'), P(f'{k}_kn'), 'hips'); bone(f'shin_{side}', P(f'{k}_kn'), P(f'{k}_hk'), f'thigh_{side}', True)
    bone(f'foot_{side}', P(f'{k}_hk'), P(f'{k}_pw'), f'shin_{side}', True)
prev = 'hips'; pts = ['pelvis', 't0', 't1', 't2', 't3', 't4']
for i in range(1, len(pts)):
    bone(f'tail{i}', P(pts[i - 1]) if i > 1 else P('t0'), P(pts[i]) if i > 1 else P('t1'), prev, i > 1); prev = f'tail{i}'
bpy.ops.object.mode_set(mode='OBJECT')
# skin body with automatic weights; head & whiskers follow the head bone rigidly
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for o in (head, whisk):
    vg = o.vertex_groups.new(name='head'); vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
    o.parent = rig; mod = o.modifiers.new('arm', 'ARMATURE'); mod.object = rig

# ---------------------------------------------------------------------------
# 5. Animations (pose-bone rotations, XYZ euler, radians)
# ---------------------------------------------------------------------------
pb = rig.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
rig.animation_data_create()
def action(name, frames, keys, loop=True):
    """keys: list of (frame, {bone: (rx, ry, rz)}, root_z)"""
    act = bpy.data.actions.new(name); rig.animation_data.action = act
    for b in pb: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0)
    for f, rots, rz in keys:
        for b in pb:
            r = rots.get(b.name, (0, 0, 0)); b.rotation_euler = Euler(r); b.keyframe_insert('rotation_euler', frame=f)
        pb['root'].location = (0, 0, rz); pb['root'].keyframe_insert('location', frame=f)
    act.use_fake_user = True
    track = rig.animation_data.nla_tracks.new(); track.name = name; track.strips.new(name, 1, act); rig.animation_data.action = None
    return act
d = math.radians
def sweep(p, amp, duty, bias=0.):
    """Leg swing angle for phase p (0..1). Stance (0..duty) carries the foot back
    in a straight line; the swing (duty..1) brings it forward again with an ease."""
    p %= 1
    if p < duty:
        return d(bias + amp * (1 - 2 * p / duty))
    u = (p - duty) / (1 - duty)
    return d(bias - amp + 2 * amp * (0.5 - 0.5 * math.cos(math.pi * u)))
def lift(p, duty):
    """0 in stance, a single bump during the swing: folds the lower leg."""
    p %= 1
    return 0. if p < duty else math.sin(math.pi * (p - duty) / (1 - duty))
def gait(ph, phases, amp, duty, flex, spine, bob, head, tail):
    """phases: offsets for (back-left, back-right, front-left, front-right)."""
    bl, br, fl, fr = [(ph + o) % 1 for o in phases]
    w = 2 * math.pi
    pose = {
        'arm_l': (sweep(fl, amp[0], duty), 0, 0), 'forearm_l': (d(flex[0] * lift(fl, duty) - 4), 0, 0),
        'arm_r': (sweep(fr, amp[0], duty), 0, 0), 'forearm_r': (d(flex[0] * lift(fr, duty) - 4), 0, 0),
        # The back leg sign is mirrored: positive tucks the thigh forward.
        'thigh_l': (sweep(bl, amp[1], duty), 0, 0),
        'shin_l': (d(-flex[1] * lift(bl, duty)), 0, 0), 'foot_l': (d(flex[1] * .7 * lift(bl, duty)), 0, 0),
        'thigh_r': (sweep(br, amp[1], duty), 0, 0),
        'shin_r': (d(-flex[1] * lift(br, duty)), 0, 0), 'foot_r': (d(flex[1] * .7 * lift(br, duty)), 0, 0),
        # Spine flexes and extends once per stride; the head counters to stay level.
        'hips': (d(spine * math.sin(w * ph)), 0, 0), 'chest': (d(-spine * math.sin(w * ph)), 0, 0),
        'neck': (d(head * .5 * math.sin(w * ph)), 0, 0), 'head': (d(head * math.sin(w * ph + .4)), 0, 0),
        'tail1': (d(-18 + tail * .4 * math.sin(w * ph)), 0, 0), 'tail2': (d(-10 + tail * math.sin(w * ph - .6)), d(5 * math.cos(w * ph)), 0),
        'tail3': (d(-8 + tail * math.sin(w * ph - 1.2)), d(7 * math.cos(w * ph - .5)), 0),
        'tail4': (d(-4 + tail * .8 * math.sin(w * ph - 1.8)), d(9 * math.cos(w * ph - 1)), 0), 'tail5': (d(-2), d(6 * math.cos(w * ph - 1.5)), 0),
    }
    return pose, bob * (0.5 - 0.5 * math.cos(w * ph))
# A rotary gallop: back pair, then front pair half a stride later. Short stance,
# long reach, the spine bunching and stretching and the body rising off the roof.
keys = []
for i in range(17):
    pose, z = gait(i / 16, (0, .08, .46, .54), (48, 44), .38, (70, 60), 9, .045, 7, 8)
    keys.append((1 + i, pose, z))
action('run', 17, keys)
# A four-beat walk: left hind, left fore, right hind, right fore.
keys = []
for i in range(25):
    pose, z = gait(i / 24, (0, .5, .25, .75), (24, 22), .62, (45, 38), 2.5, .008, 3, 5)
    keys.append((1 + i * 1, pose, z))
action('walk', 25, keys)
keys = []
for i in range(5):
    ph = i / 4; s = math.sin(ph * 2 * math.pi)
    keys.append((1 + i * 15, {'chest': (d(1.5 * s), 0, 0), 'head': (d(2 * s), d(4 * s), 0), 'tail1': (d(-35), 0, 0), 'tail2': (d(-15), d(15 * s), 0),
                              'tail3': (d(-10), d(20 * s), 0), 'tail4': (d(10), d(25 * s), 0), 'tail5': (d(15), d(15 * s), 0)}, 0))
action('idle', 61, keys)
crouch = {'hips': (d(-8), 0, 0), 'chest': (d(10), 0, 0), 'head': (d(-6), 0, 0), 'arm_l': (d(-30), 0, 0), 'forearm_l': (d(55), 0, 0), 'arm_r': (d(-30), 0, 0), 'forearm_r': (d(55), 0, 0),
          'thigh_l': (d(40), 0, 0), 'shin_l': (d(-60), 0, 0), 'foot_l': (d(35), 0, 0), 'thigh_r': (d(40), 0, 0), 'shin_r': (d(-60), 0, 0), 'foot_r': (d(35), 0, 0),
          'tail1': (d(5), 0, 0), 'tail2': (d(5), 0, 0)}
action('crouch', 11, [(1, crouch, -.07), (6, {**crouch, 'tail3': (0, d(10), 0)}, -.075), (11, crouch, -.07)])
air = {'hips': (d(4), 0, 0), 'chest': (d(-6), 0, 0), 'head': (d(8), 0, 0), 'arm_l': (d(55), 0, 0), 'forearm_l': (d(-10), 0, 0), 'arm_r': (d(50), 0, 0), 'forearm_r': (d(-10), 0, 0),
       'thigh_l': (d(-50), 0, 0), 'shin_l': (d(-5), 0, 0), 'foot_l': (d(-20), 0, 0), 'thigh_r': (d(-45), 0, 0), 'shin_r': (d(-5), 0, 0), 'foot_r': (d(-20), 0, 0),
       'tail1': (d(-5), 0, 0), 'tail2': (d(10), 0, 0), 'tail3': (d(10), 0, 0)}
action('jump', 11, [(1, air, 0), (6, {**air, 'tail4': (0, d(12), 0)}, 0), (11, air, 0)])
keys = []
for i in range(5):
    ph = i / 4; s = math.sin(ph * 2 * math.pi)
    keys.append((1 + i * 4, {'arm_l': (d(70 + 40 * s), 0, 0), 'forearm_l': (d(-20 * s), 0, 0), 'arm_r': (d(70 - 40 * s), 0, 0), 'forearm_r': (d(20 * s), 0, 0),
                             'thigh_l': (d(30 - 30 * s), 0, 0), 'thigh_r': (d(30 + 30 * s), 0, 0), 'tail1': (d(20), 0, 0)}, 0))
action('climb', 17, keys)

# ---------------------------------------------------------------------------
# 6. Export
# ---------------------------------------------------------------------------
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_skins=True, export_apply=False, export_vertex_color='ACTIVE', export_attributes=True, export_yup=True)
print('EXPORTED', out, len(body.data.vertices), len(head.data.vertices))
