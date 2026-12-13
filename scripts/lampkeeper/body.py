"""Blender --background --factory-startup -P scripts/lampkeeper/body.py [-- out.glb]

One continuous, skinned costume for the Constantinople cast. The six portraits and the lantern stay in
cast.py; this file tailors everything below the head as a single mesh: tunic with a pleated skirt and hem
trim, sleeves that bend at the elbow, leggings that bend at the knee, boots with soles, shawl, belt and
satchel, and the wind cape. Vertices are laid out in the rest pose of `Actor` (cast.ts), torso-local, +Z
facing forward, and are weighted to bones named after the Actor joints:

    torso, hem, armN/armP, elbowN/elbowP, hipN/hipP, kneeN/kneeP, ankleN/ankleP

(N is the joint on the -X side, `limbs[0]`, P the +X side.) cast.ts binds these weights to its own joint
groups, so its procedural walk, crouch, reach and lamp grip drive a single deforming body instead of
rigid tubes. Four material slots carry the tint used per persona: coat, shawl, cape and plain.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from painted_forms import *  # noqa: F401,F403  (resets the scene)
from painted_forms import verts, faces, dyes, ring, stitch, signed, cut, pot, oval, sweep, panel, finish

gold, brass, ivory, garnet = 0xFFD57B, 0xBF7B39, 0xFFE8BD, 0x892E38
blue, sea = 0x264675, 0x388899
skin, hose = 0xF6B384, 0x47333C
LINEN = 0xFFEDDC

ARM, HIP = (.206, 1.193, 0), (.107, .785, 0)
ELBOW_DROP, KNEE_DROP, ANKLE_DROP = .272, .373, .33
HEM = (0, 1.24, -.118)


def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def lerp_rows(keys, steps):
    """Catmull-Rom through key rows (tuples of floats); `steps` samples per span."""
    out = []
    k = [keys[0]] + list(keys) + [keys[-1]]
    for i in range(1, len(k) - 2):
        p0, p1, p2, p3 = k[i - 1], k[i], k[i + 1], k[i + 2]
        for s in range(steps):
            t = s / steps
            out.append(tuple(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
                             for a, b, c, d in zip(p0, p1, p2, p3)))
    out.append(tuple(keys[-1]))
    return out


def fold(a, y, amount):
    """Soft cloth folds: a few deep, irregular furrows rather than a regular star."""
    return 1 + amount * (.62 * cos(7 * a + 1.3 * y) + .28 * cos(11 * a - 2.1 * y + .7) + .22 * cos(3 * a + .4))


def tailor(rows, n, shape=1., colors=None, loop=False):
    """rows: (y, rx, rz, x, z, pleat). colors: per-row colour or a single colour."""
    out = []
    for j, (y, rx, rz, x, z, pl) in enumerate(rows):
        c = colors[j] if isinstance(colors, list) else colors
        path = []
        for i in range(n):
            a = TAU * i / n
            f = fold(a, y * 6, pl)
            path.append((x + rx * f * signed(sin(a), shape), y, z + rz * f * signed(cos(a), shape)))
        out.append(ring(path, c))
    stitch(out, loop)
    return out


def offset(dx, dy, dz, start=0, mirror=False):
    """Move geometry built in joint-local glTF space into the torso rest pose."""
    for i in range(start, len(verts)):
        x, y, z = verts[i]                      # Blender space (x, -zg, yg)
        verts[i] = ((-x if mirror else x) + dx, y - dz, z + dy)


parts = {}                                      # object name -> (material, weight function on glTF coords)


def done(name, material, weigh, reach=.06):
    finish(name, reach)
    parts[name] = (material, weigh)


def chain(y, joints):
    """joints: list of (bone, start, end) going down a limb; returns normalised weights."""
    w, carry = {}, 1.
    for k, (bone, a, b) in enumerate(joints):
        t = smooth(a, b, y) if k else 1
        if k:
            w[joints[k - 1][0]] = carry * (1 - t)
            carry *= t
    w[joints[-1][0]] = carry
    return {b: v for b, v in w.items() if v > 1e-3}


# ------------------------------------------------------------------ tunic and skirt (coat tint)
ROBE = [  # y, rx, rz, x, z, pleat
    (.505, .274, .214, 0, -.02, .05), (.55, .265, .205, 0, -.019, .048), (.64, .247, .19, 0, -.015, .04),
    (.75, .224, .17, 0, -.008, .026), (.86, .199, .151, 0, 0, .01), (.93, .181, .136, 0, 0, .003),
    (1.02, .186, .133, 0, .004, .003), (1.11, .205, .139, 0, .007, .002), (1.19, .222, .134, 0, -.004, .0),
    (1.245, .213, .126, 0, -.015, 0), (1.276, .16, .1, 0, -.01, 0), (1.292, .1, .074, 0, -.006, 0)]
rows = lerp_rows(ROBE, 3)
inner = [(.63, .2, .15, 0, -.02, .03), (.512, .262, .202, 0, -.02, .05)]
tailor(inner + rows, 56, 1, LINEN)
done('Tunic', 'coat', lambda x, y, z: (lambda t: {'torso': 1 - .45 * t, 'hipN': .45 * t * min(1, max(0, .5 - x / .3)),
                                                     'hipP': .45 * t * min(1, max(0, .5 + x / .3))})(smooth(.92, .58, y)))

# ------------------------------------------------------------------ trim that follows the skirt folds (plain)
def trim(y0, h, color, lift=.005):
    rs = []
    for y in (y0, y0 + h * .5, y0 + h):
        r = next(r for r in lerp_rows(ROBE, 12) if r[0] >= y)
        rs.append((y, r[1] + lift, r[2] + lift, r[3], r[4], r[5]))
    tailor(rs, 56, 1, color, loop=False)


trim(.507, .018, brass)
trim(.53, .03, garnet, .006)
trim(.563, .008, gold)
for k in range(14):                              # embroidered roundels on the hem band
    a = TAU * (k + .5) / 14
    r = next(r for r in lerp_rows(ROBE, 12) if r[0] >= .545)
    f = fold(a, .545 * 6, r[5])
    oval(gold, r[1] * f * sin(a) * 1.035, .545, r[4] + r[2] * f * cos(a) * 1.035, .009, .011, .006, 6)
done('Trim', 'plain', lambda x, y, z: {'torso': .55, 'hipN': .225 * (1 if x < 0 else .6), 'hipP': .225 * (1 if x > 0 else .6)})

# front placket and buttons, collar
panel(ivory, 0, 1.07, .142, .05, .27, .01, .004)
for i in range(5):
    oval(gold, 0, .985 + i * .055, .149, .011, .012, .008, 7)
sweep(ivory, [(-.1, 1.287, .03), (-.06, 1.27, .075), (0, 1.262, .092), (.06, 1.27, .075), (.1, 1.287, .03)], [.008, .014, .015, .014, .008], 8)
pot(skin, 0, -.005, [(1.205, .062), (1.32, .066), (1.4, .062)], 20)
done('Collar', 'plain', lambda x, y, z: {'torso': 1})

# ------------------------------------------------------------------ belt, strap and satchel (plain)
start = len(verts)
belt = lerp_rows(ROBE, 12)
for y0, h, c, lift in [(.885, .085, leather, .02), (.927, .011, welt, .028)]:
    r = next(r for r in belt if r[0] >= y0 + h / 2)
    tailor([(y0, r[1] + lift, r[2] + lift, 0, r[4], 0), (y0 + h * .5, r[1] + lift + .003, r[2] + lift + .003, 0, r[4], 0),
            (y0 + h, r[1] + lift, r[2] + lift, 0, r[4], 0)], 40, 1, c)
panel(brass, 0, .928, .172, .075, .062, .018)
panel(leather, 0, .928, .182, .05, .04, .012)
sweep(leather, [(-.193, .898, .09), (-.109, 1.02, .139), (.041, 1.151, .144), (.138, 1.254, .106), (.147, 1.284, -.011),
                (.113, 1.263, -.137), (-.053, 1.104, -.156), (-.161, .931, -.117)], .026, 8, .38)
# satchel on the left hip: rounded body, flap, buckle, stitching
cut(welt, [(.75, .062, .036, -.235, .02), (.77, .074, .042, -.235, .02), (.86, .078, .045, -.235, .02),
           (.9, .072, .04, -.235, .02), (.905, .03, .02, -.235, .02)], 18, .55)
cut(leather, [(.80, .078, .048, -.235, .028), (.815, .082, .05, -.235, .03), (.905, .079, .047, -.235, .025)], 18, .55)
oval(brass, -.235, .815, .078, .013, .015, .008, 7)
done('Belt', 'plain', lambda x, y, z: {'torso': 1})

# ------------------------------------------------------------------ shawl (shawl tint) and pin
tailor(lerp_rows([(1.13, .292, .168, 0, -.022, .05), (1.19, .302, .17, 0, -.022, .045), (1.25, .272, .162, 0, -.023, .03),
                  (1.3, .2, .155, 0, -.028, .015), (1.338, .14, .136, 0, -.035, 0), (1.352, .118, .12, 0, -.036, 0)], 2),
       44, 1, 0xFFEEE4)
sweep(0xFFF6DA, [(-.24, 1.23, .09), (-.13, 1.19, .14), (.035, 1.18, .156), (.15, 1.2, .13), (.23, 1.245, .085)],
      [.012, .034, .028, .02, .011], 10)
sweep(0xFFEEE4, [(.14, 1.2, .13), (.17, 1.1, .155), (.18, 1.0, .152), (.19, .93, .146)], [.03, .028, .024, .016], 9, .35)
done('Shawl', 'shawl', lambda x, y, z: {'torso': 1})
oval(gold, .132, 1.18, .158, .039, .041, .016)
oval(sea, .132, 1.18, .172, .025, .027, .009)
done('Pin', 'plain', lambda x, y, z: {'torso': 1})

# ------------------------------------------------------------------ sleeves (coat tint), one tube from shoulder to cuff
SLEEVE = [(.07, .05, .05, 0, 0, 0), (.04, .083, .086, 0, 0, .01), (-.02, .095, .097, 0, 0, .02), (-.1, .091, .092, 0, .004, .025),
          (-.19, .085, .085, 0, .006, .02), (-.272, .079, .08, 0, .008, .015), (-.33, .078, .077, 0, .01, .02),
          (-.4, .077, .074, 0, .012, .03), (-.45, .084, .079, 0, .014, .035), (-.472, .087, .081, 0, .014, .035)]
for side, tag in ((-1, 'N'), (1, 'P')):
    s0 = len(verts)
    rows = lerp_rows(SLEEVE, 3)
    tailor(rows + [(-.475, .074, .07, 0, .014, .02), (-.44, .058, .056, 0, .012, 0)], 24, 1, LINEN)
    offset(side * ARM[0], ARM[1], ARM[2], s0)
    done('Sleeve' + tag, 'coat', lambda x, y, z, t=tag: chain(y - ARM[1], [('torso', 0, 0), ('arm' + t, .04, -.075), ('elbow' + t, -.235, -.31)]))
    # cuff band (plain)
    s0 = len(verts)
    tailor([(-.474, .09, .084, 0, .014, 0), (-.462, .093, .087, 0, .014, 0), (-.45, .089, .083, 0, .014, 0)], 24, 1, gold)
    offset(side * ARM[0], ARM[1], ARM[2], s0)
    done('Cuff' + tag, 'plain', lambda x, y, z, t=tag: {'elbow' + t: 1})

# ------------------------------------------------------------------ hands (plain), as cast.py, bracer below the cuff
for side, tag in ((-1, 'N'), (1, 'P')):
    s0 = len(verts)
    pot(leather, 0, 0, [(-.285, .063), (-.21, .069), (-.183, .079)])
    for y in [-.27, -.214, -.2]:
        band_rows = [(y, .077, .077, 0, 0), (y + .005, .08, .08, 0, 0), (y + .01, .077, .077, 0, 0)]
        cut(brass, band_rows, 24)
    oval(skin, 0, -.321, .012, .056, .083, .052)
    oval(0xE3A376, .032, -.314, .055, .025, .044, .026)
    for i in range(3):
        oval(skin, .032 - i * .029, -.351, .036, .018, .038, .033, 7)
    offset(side * ARM[0], ARM[1] - ELBOW_DROP, ARM[2], s0, mirror=side > 0)
    done('Hand' + tag, 'plain', lambda x, y, z, t=tag: {'elbow' + t: 1})

# ------------------------------------------------------------------ leggings and boots (plain)
for side, tag in ((-1, 'N'), (1, 'P')):
    s0 = len(verts)
    LEG = [(.87, .06, .06, 0, 0, 0), (.83, .096, .096, 0, 0, 0), (.74, .104, .1, 0, .004, .006), (.62, .097, .093, 0, .006, .008),
           (.5, .088, .084, 0, .008, .01), (.44, .079, .077, 0, .01, .006), (.41, .075, .075, 0, .012, .004),
           (.37, .077, .078, 0, .006, .006), (.31, .082, .083, 0, 0, .008), (.2, .072, .07, 0, -.004, .006),
           (.12, .058, .058, 0, 0, 0), (.1, .03, .03, 0, 0, 0)]
    tailor(lerp_rows(LEG, 3), 20, 1, hose)
    offset(side * HIP[0], 0, 0, s0)
    legw = lambda x, y, z, t=tag: chain(y, [('torso', 0, 0), ('hip' + t, .84, .72), ('knee' + t, .455, .375), ('ankle' + t, .14, .07)])
    done('Leg' + tag, 'plain', legw)
    s0 = len(verts)
    BOOT = [(0, .08, .146, 0, .042, 0), (.014, .087, .154, 0, .044, 0), (.026, .091, .156, 0, .043, 0),
            (.05, .089, .14, 0, .034, 0), (.085, .08, .1, 0, .016, 0), (.12, .074, .078, 0, .004, .01),
            (.18, .079, .08, 0, 0, .014), (.25, .086, .086, 0, 0, .016), (.3, .093, .093, 0, 0, .012),
            (.318, .099, .099, 0, 0, .01), (.322, .09, .09, 0, 0, 0), (.29, .074, .074, 0, 0, 0)]
    rows = lerp_rows(BOOT, 2)
    cols = [ink if r[0] < .012 else welt if r[0] < .03 else leather for r in rows]
    tailor(rows, 24, .83, cols)
    for y, c, h in [(.12, welt, .014), (.205, brass, .01), (.296, welt, .014)]:
        tailor([(y, .077 + y * .03, .078 + y * .03, 0, 0, 0), (y + h / 2, .081 + y * .03, .082 + y * .03, 0, 0, 0),
                (y + h, .078 + y * .03, .079 + y * .03, 0, 0, 0)], 24, 1, c)
    offset(side * HIP[0], 0, 0, s0)
    done('Boot' + tag, 'plain', lambda x, y, z, t=tag: chain(y, [('knee' + t, 0, 0), ('ankle' + t, .2, .11)]))

# ------------------------------------------------------------------ cape on the hem joint (cape tint), denser cloth
s0 = len(verts)
crow = []
for y in [0, -.06, -.135, -.22, -.302, -.42, -.54, -.64, -.724, -.75, -.775, -.806]:
    a = -y
    crow.append(ring([(k / 24 * (.214 + .11 * a), y + .045 * a * (k / 24) ** 2,
                       -.028 - .16 * a - .11 * a * a + .072 * (k / 24) ** 2 + .022 * sin(2.56 * k / 2 + a) * (.4 + a))
                      for k in range(-24, 25)], blue))
for u, v in zip(crow, crow[1:]):
    for i in range(48):
        faces.append([u[i], u[i + 1], v[i + 1], v[i]])
for y in [-.703, -.767]:
    a = -y
    sweep(gold, [(k / 24 * (.214 + .11 * a), y + .045 * a * (k / 24) ** 2,
                  -.04 - .16 * a - .11 * a * a + .072 * (k / 24) ** 2 + .022 * sin(2.56 * k / 2 + a) * (.4 + a)) for k in range(-24, 25)],
          .007, 5)
for s in (-1, 1):
    sweep(brass, [(0, -.214, -.095), (s * .078, -.329, -.124), (0, -.448, -.162)], .01)
oval(gold, 0, -.332, -.134, .023, .045, .009)
offset(*HEM, s0)
done('Cape', 'cape', lambda x, y, z: (lambda t: {'torso': 1 - t, 'hem': t})(smooth(HEM[1], HEM[1] - .16, y)), .08)

# ------------------------------------------------------------------ materials, weights, armature, export
mats = {}
for m in ('coat', 'shawl', 'cape', 'plain'):
    mats[m] = bpy.data.materials.new(m)
bones = {'torso': (0, .785, 0), 'hem': HEM}
for tag, s in (('N', -1), ('P', 1)):
    bones['arm' + tag] = (s * ARM[0], ARM[1], 0)
    bones['elbow' + tag] = (s * ARM[0], ARM[1] - ELBOW_DROP, 0)
    bones['hip' + tag] = (s * HIP[0], HIP[1], 0)
    bones['knee' + tag] = (s * HIP[0], HIP[1] - KNEE_DROP, 0)
    bones['ankle' + tag] = (s * HIP[0], HIP[1] - KNEE_DROP - ANKLE_DROP, 0)

objs = []
for name, (mat, weigh) in parts.items():
    ob = bpy.data.objects[name]
    ob.data.materials.append(mats[mat])
    groups = {}
    for v in ob.data.vertices:
        x, y, z = v.co.x, v.co.z, -v.co.y
        w = weigh(x, y, z)
        tot = sum(w.values())
        for b, val in w.items():
            if b not in groups:
                groups[b] = ob.vertex_groups.new(name=b)
            groups[b].add([v.index], val / tot, 'REPLACE')
    objs.append(ob)

bpy.ops.object.select_all(action='DESELECT')
for ob in objs:
    ob.select_set(True)
bpy.context.view_layer.objects.active = objs[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = body.data.name = 'Costume'

# Crowd level of detail: the same tailoring collapsed to about a third of the faces. Weights and
# painted colour survive the collapse; Irene keeps the full costume, everyone else wears this one.
low = body.copy()
low.data = body.data.copy()
low.name = low.data.name = 'CostumeLow'
bpy.context.collection.objects.link(low)
dec = low.modifiers.new('lod', 'DECIMATE')
dec.ratio = .34
bpy.context.view_layer.objects.active = low
bpy.ops.object.modifier_apply(modifier='lod')

arm = bpy.data.armatures.new('CastRig')
rig = bpy.data.objects.new('CastRig', arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
eb = {}
for name, (x, y, z) in bones.items():
    b = arm.edit_bones.new(name)
    b.head = (x, -z, y)
    b.tail = (x, -z, y - .06)
    eb[name] = b
for name, b in eb.items():
    if name != 'torso':
        b.parent = eb['torso'] if name in ('hem',) or name[:-1] in ('arm', 'hip') else \
            eb[{'elbow': 'arm', 'knee': 'hip', 'ankle': 'knee'}[name[:-1]] + name[-1]]
bpy.ops.object.mode_set(mode='OBJECT')
for ob in (body, low):
    ob.parent = rig
    mod = ob.modifiers.new('rig', 'ARMATURE')
    mod.object = rig
    print(ob.name, len(ob.data.vertices), 'vertices', len(ob.data.polygons), 'faces')

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else None
path = Path(out) if out else Path(__file__).resolve().parents[2] / 'public/lampkeeper/costume.glb'
kw = dict(filepath=os.fspath(path), export_format='GLB', export_skins=True, export_animations=False, export_yup=True,
          export_materials='EXPORT')
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
if not out:
    path.with_suffix('.glb.gz').write_bytes(gzip.compress(path.read_bytes(), mtime=0))
    path.unlink()
