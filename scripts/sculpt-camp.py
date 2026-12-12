"""Blender --background --factory-startup --python scripts/sculpt-camp.py

A small polar camp, in metres, Y up and +Z towards the door. Each object
is one paint batch in the local space of a joint in expedition-tent.ts.
"""
import gzip
import os
from math import cos, sin, pi, sqrt, copysign
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
verts, faces, dyes = [], [], []
TAU = 2 * pi
ink, leather, welt, copper = 0x302332, 0x513231, 0x844C33, 0xD0964C
wool, parchment, snow = 0xD5B289, 0xEED5A6, 0xF5E5CA
iron, enamel = 0x263044, 0xAECAD0


def ring(points, color):
    start = len(verts)
    for x, y, z in points:
        verts.append((x, -z, y))
        dyes.append(color)
    return list(range(start, len(verts)))


def stitch(rows, loop=False):
    if not loop:
        faces.extend([rows[0][::-1], rows[-1]])
    for a, b in zip(rows, rows[1:] + (rows[:1] if loop else [])):
        for i in range(len(a)):
            faces.append([a[i-1], a[i], b[i], b[i-1]])


def signed(x, power):
    return copysign(abs(x)**power, x)


def cut(color, profile, n=16, shape=1, pleat=0):
    """Tailor asymmetric sections. Keep the furrows continuous at the seams."""
    rows = []
    for j, (y, rx, rz, x, z) in enumerate(profile):
        path = []
        for i in range(n):
            a = TAU * i / n
            f = 1 + pleat * (cos(7*a + .26*j) + .38*cos(3*a - j*.4))
            path.append((x + rx*f*signed(sin(a), shape), y, z + rz*f*signed(cos(a), shape)))
        rows.append(ring(path, color))
    stitch(rows)


def pot(color, x, z, profile, n=16):
    cut(color, [(y, r, r, x, z) for y, r in profile], n)


def oval(c, x, y, z, w, h, d, n=10):
    cut(c, [(y+h*sin(a), w*cos(a), d*cos(a), x, z)
            for a in (-1.38, -.73, 0, .73, 1.38)], n)


def sweep(c, path, radius, n=8, flat=1, loop=False):
    """Parallel transport the cross section along sleeves, straps and brushstrokes."""
    pts = list(map(Vector, path))
    side = (pts[1]-pts[0]).orthogonal().normalized()
    rows = []
    for i, p in enumerate(pts):
        a = pts[i-1] if loop or i else p
        b = pts[(i+1) % len(pts)] if loop or i+1 < len(pts) else p
        forward = (b-a).normalized()
        normal = forward.cross(side).normalized()
        side = normal.cross(forward)
        r = radius[i] if isinstance(radius, list) else radius
        rows.append(ring([p + side*(r*cos(TAU*j/n)) + normal*(flat*r*sin(TAU*j/n))
                          for j in range(n)], c))
    stitch(rows, loop)


def panel(c, x, y, z, w, h, d, bevel=.006):
    b = min(bevel, w*.25, h*.25, d*.25)
    rows = []
    for dz, inset in [(-d/2, b), (-d/2+b, 0), (d/2-b, 0), (d/2, b)]:
        u, v = w/2-inset, h/2-inset
        rows.append(ring([(x+i, y+j, z+dz) for i, j in (
            (-u+b, -v), (u-b, -v), (u, -v+b), (u, v-b),
            (u-b, v), (-u+b, v), (-u, v-b), (-u, -v+b))], c))
    stitch(rows)


def finish(name, reach=.079):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.normal_update()
    for f in bm.faces:
        f.smooth = True
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle(0) < 1.06
    bm.to_mesh(me)
    bm.free()
    me.update()
    # Bake short-range occlusion in vertex paint. A warm bounce from the lamp
    # enters the left side of the folds, the doorway gives cool fill on the right.
    tree = BVHTree.FromPolygons(verts, faces)
    tint = me.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
    rays = []
    for i in range(16):
        f = (i+.5)/16
        rays.append((sqrt(f)*cos(i*2.39996), sqrt(f)*sin(i*2.39996), sqrt(1-f)))
    key = Vector((-.74, -.55, .39)).normalized()
    for v in me.vertices:
        up = v.normal.normalized()
        u = up.orthogonal().normalized()
        b = up.cross(u)
        start = v.co + up*.0014
        occlusion = 0
        for x, y, z in rays:
            d = tree.ray_cast(start, u*x+b*y+up*z, reach)[3]
            if d is not None:
                occlusion += 1-d/reach
        ambient = .86 - .47*occlusion/len(rays)
        sun = max(0, up.dot(key))
        color = dyes[v.index]
        tint.data[v.index].color_srgb = [
            min(1, ((color >> shift) & 255) / 255 * (ambient+lit*sun+sky*(1-sun)))
            for shift, lit, sky in [(16, .22, 0), (8, .14, .02), (0, .07, .11)]] + [1.]
    me.color_attributes.active_color = tint
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    print(name, len(verts), 'vertices')
    verts.clear()
    faces.clear()
    dyes.clear()


def portrait(i, coat, scarf, hair):
    skin = [0xE9A470, 0xEAB280, 0xF2AF81][i]
    russet = 0xD98266
    cut(coat, [(-.024,.125,.15,0,-.02), (.042,.209,.205,0,-.012),
               (.182,.241,.234,0,-.032), (.31,.212,.205,0,-.049),
               (.409,.132,.144,.011,-.052), (.427,.035,.04,.02,-.049)], 21, 1, .032)
    # Blown fur: two offset, scalloped rings and a broken rim of pale tips.
    for j, tint in enumerate((0xAA7951, 0xE5C597)):
        pts, radii = [], []
        for k in range(54):
            a = TAU*k/54
            pts.append(((.212-.008*j)*sin(a), .173+.212*cos(a),
                        .077+.047*j+.012*sin(7*a)-.022*cos(a)))
            radii.append(.061+.012*cos(17*a+i)+.009*sin(9*a))
        sweep(tint, pts, radii, 9, loop=True)
    for k in range(19):
        a = TAU*k/19
        x, y = sin(a), cos(a)
        sweep(parchment if k%3 else wool,
              [(.171*x, .17+.176*y, .154), (.215*x, .17+.218*y, .166),
               (.262*x+.023*y, .17+.268*y-.025*x, .13)],
              [.011,.027+.007*sin(k*2),.002], 6)
    cut(hair, [(-.013,.062,.048,0,.139), (.049,.137,.101,0,.135),
               (.155,.166,.13,0,.117), (.276,.162,.11,0,.11), (.32,.055,.05,0,.085)])
    width = [1, .96, 1.07][i]
    cut(skin, [(y,w*width,d,0,z) for y,w,d,z in [
        (.013,.045,.068,.177), (.045,.10,.093,.158), (.113,.145,.112,.152),
        (.169,.149,.119,.139), (.244,.143,.126,.132), (.285,.109,.101,.123),
        (.313,.053,.043,.117)]], 20, .91)
    cut(scarf, [(.234,.16,.148,0,.112),(.257,.179,.16,0,.101),
                (.328,.16,.147,-.012,.084),(.381,.096,.098,-.021,.07),
                (.395,.026,.036,-.027,.058)], 22, 1, .027)
    cut(scarf, [(.222,.16,.152,0,.117),(.23,.175,.168,0,.113),
                (.275,.179,.167,0,.106),(.288,.16,.163,0,.104)], 32, 1, .024)
    sweep(wool, [(.074,.241,.272),(.096,.253,.256),(.115,.273,.244)], .005, 5)
    # Recessed lids, dark irises with a pin of lamplight, windburn and a crooked nose.
    for s in (-1,1):
        x = s*.062
        e = .168 + (.004 if i==2 else 0)
        sweep(russet, [(s*.067,.122,.244),(s*.089,.123,.24),(s*.115,.125,.216)],
              [.002,.012,.003], 8, .55)
        sweep(snow, [(s*.027,e,.256),(x,e,.255),(s*.097,e+.002,.232)],
              [.003,.017,.002], 8, .55)
        oval(ink, x+.007*(1-i),e,.264,.011,.016 if i!=0 else .012,.008)
        oval(snow, x+.007*(1-i)-.004,e+.005,.271,.004,.004,.002, 6)
        sweep(ink, [(s*.024,e+.003,.26),(x,e+.014,.261),(s*.101,e+.007,.232)],
              [.002,.006,.003], 6)
        sweep(hair, [(s*.018,.215+.003*(i-1)*s,.261),(x,.21,.251),
                     (s*.112,.195,.218)], [.009,.014,.003], 7)
    cut(0xE49565, [(.107,.016,.012,0,.26),(.118,.032,.023,0,.272),
                   (.137,.023,.029,0,.27),(.189,.011,.009,0,.249)], 9)
    # A short auburn beard, a pointed dark one, and swept whiskers on the younger face.
    length = [.026,.055,0][i]
    if i != 2:
        cut(hair, [(-length,.038,.034,.011,.203),(.018,.105,.06,0,.202),
                   (.062,.135,.066,0,.196),(.085,.122,.052,0,.183)], 20, 1, .058)
    for s in (-1,1):
        sweep(hair, [(s*.142,.171,.188),(s*.132,.105,.213),(s*.086,.057,.224),
                     (s*.04,.033,.219)], [.008,.024,.031,.012] if i!=2 else [.009,.015,.008,.001])
        sweep(hair, [(0,.097,.275),(s*.036,.094,.274),
                     (s*.074,.08,.262),(s*.108,.081 if i==2 else .056,.235)],
              [.012,.022,.019,.003], 8)
        for j in range(3 if i!=2 else 1):
            x = s*(.022+.03*j)
            sweep(0x946F57 if j==1 else 0xB79679, [(x,.049,.264-.009*j),
                  (x-.008*s,.034,.267-.009*j), (x*.88,.016+.007*j,.255-.01*j)],
                  [.001,.004,.001], 5)
    sweep(0x812F31 if i==2 else 0xDC9371, [(-.036,.068,.265),(0,.065,.273),(.033,.069,.265)],
          [.002,.006,.002])
    finish('Face'+str(i), .038)


def quilt(i, color):
    # One continuous, gathered footbox per sleeping bag, rolled at the waist.
    rows = []
    for j, (z, w, h, y) in enumerate([(-.234,.16,.114,.172),(-.15,.34,.187,.202),
            (.05,.359,.196,.211),(.22,.344,.195,.221),(.33,.351,.215,.228),
            (.439,.335,.202,.213),(.52,.32,.176,.186),(.63,.311,.154,.167),
            (.73,.317,.166,.17),(.832,.276,.149,.162),(.883,.208,.095,.153),
            (.904,.109,.038,.143)]):
        path = []
        for k in range(28):
            a = k*TAU/28
            r = 1 + .042*cos(7*a+j*.75+i) + .019*sin(11*a-j*.59)
            dy = h*r*signed(cos(a),.84)
            path.append((w*r*sin(a), max(.005,y+dy-.043*max(0,cos(a*6))*max(dy,0)),
                         z+.024*sin(3*a+i+j*.57)))
        rows.append(ring(path,color))
    stitch(rows)
    # Stitch along the actual padded surface, including its wrinkles.
    def surface(j, k, lift):
        x, z, y = verts[rows[j][k]]
        a = k*TAU/28
        return (x+lift*sin(a), y+lift*cos(a), -z)

    for k in (5, -5):
        sweep(welt, [surface(j,k,.004) for j in range(2,11)],.006,6)
    for j in (6, 8):
        sweep(leather, [surface(j,k,.006) for k in range(28)], .014, 7, loop=True)
        x,y,z = surface(j,-1,.021)
        panel(copper,x,y,z,.056,.013,.043)
        panel(leather,x,y+.006,z,.034,.008,.022)
    finish('Quilt'+str(i))


def sleeve(i, s, coat):
    hand = [[(s*.109,.229,.425)]*2,
            [(-.181,.184,.419),(.113,.218,.473)],
            [(-.212,.313,.413),(.177,.167,.388)]][i][int(s>0)]
    x,y,z = hand
    elbow = Vector((s*.348, .24 if i!=2 or s==1 else .292, .176))
    wrist = Vector((x+s*.063,y+.023,z-.085))
    wrist_dir = Vector(hand)-wrist
    sweep(coat, [(s*.19,.47,-.029),(s*.248,.466,.012),(s*.295,.41,.056),
                 (s*.318,.321,.105), elbow, elbow.lerp(wrist,.24),
                 elbow.lerp(wrist,.55), elbow.lerp(wrist,.72), wrist],
          [.084,.117,.12,.101,.115,.117,.097,.106,.084], 13)
    sweep(wool, [wrist-.19*wrist_dir, wrist+.08*wrist_dir, wrist+.28*wrist_dir],
          [.088,.093,.08], 12)
    sweep(leather, [wrist+.09*wrist_dir, wrist+.42*wrist_dir, hand,
                    Vector(hand)+wrist_dir*.41], [.064,.078,.075,.045], 11)
    sweep(welt, [(x+s*.021,y+.038,z-.053),(x-.031*s,y+.068,z-.015),
                 (x-.063*s,y+.058,z+.029)], [.026,.031,.019], 8)
    for j in (-1,0,1):
        sweep(welt, [(x+.014*j,y+.034,z+.059),(x+.014*j-s*.021,y+.007,z+.076),
                     (x+.014*j-s*.03,y-.021,z+.064)], [.002,.004,.001], 5)
    if i==1 and s==1:
        sweep(copper, [(.066,.167,.543),(.159,.382,.422)], .009)
        sweep(ink, [(.056,.13,.555),(.067,.17,.541)], [.001,.01])


def jacket(i, coat, scarf):
    cut(coat, [(-.066,.229,.169,0,0), (.056,.301,.217,0,0),
               (.135,.254,.202,0,0),(.185,.283,.221,0,0),
               (.277,.276,.23,0,0),(.392,.293,.219,0,0),(.476,.285,.212,0,-.017),
               (.542,.212,.17,0,-.01),(.601,.158,.138,0,0)], 26, .91, .043)
    cut(leather, [(.082,.292,.219,0,0),(.145,.284,.222,0,0)], 18)
    panel(copper,0,.121,.232,.084,.047,.019)
    panel(leather,0,.121,.242,.058,.032,.012)
    sweep(welt,[(-.028,.154,.222),(-.021,.307,.237),(-.035,.49,.216)],.011)
    for j in range(3):
        y = .215+.093*j
        sweep(wool, [(-.059,y,.23),(.049,y+.013,.237-j*.005)],.009)
        oval(copper,.039,y+.014,.244-j*.005,.017,.013,.009)
    cut(wool, [(.49,.22,.193,0,.021),(.537,.269,.227,0,.008),
               (.616,.285,.213,0,-.012),(.68,.197,.166,0,-.019)],22,1,.052)
    cut(scarf, [(.431,.211,.179,-.013,.071),(.493,.271,.228,0,.064),
                (.542,.274,.238,0,.06),(.612,.203,.166,0,.079)],20,1,.044)
    sweep(scarf, [(-.21,.523,.154),(-.133,.498,.257),(.01,.481,.281),(.16,.529,.239),
                  (.211,.603,.163)], [.042,.059,.047,.062,.039], 10)
    cut(scarf, [(.213,.058,.025,.172,.219),(.309,.069,.035,.155,.222),
                (.436,.059,.038,.141,.237),(.516,.067,.045,.109,.231)],14,1,.041)
    for j in range(2):
        sweep(wool, [(.122,.24+j*.026,.241),(.166,.234+j*.026,.25),
                     (.215,.245+j*.026,.24)],.005)
    sleeve(i,-1,coat)
    if i==0:
        pot(enamel,0,.46,[(.161,.056),(.17,.069),(.304,.076),(.312,.068),(.294,.066)])
        pot(iron,0,.46,[(.294,.066),(.298,.067)])
        pot(iron,0,.46,[(.295,.077),(.305,.079),(.31,.075),(.31,.069)])
        sweep(enamel, [(.064,.283,.49),(.108,.282,.508),(.112,.239,.51),(.074,.218,.498)],.011)
    if i==1:
        for s in (-1,1):
            panel(leather,.107*s,.127,.459,.219,.029,.255)
            panel(parchment,.104*s,.146,.459,.201,.018,.24)
            for j in range(7):
                panel(0x966C52,.105*s,.156,.398+j*.021,.13+.029*sin(j*9),.003,.003)
        sweep(welt,[(0,.155,.36),(0,.155,.582),(.005,.122,.6),(.014,.062,.621)],.006)
    finish('Jacket'+str(i))
    sleeve(i,1,coat)
    finish('Sleeve'+str(i))


for number, (coat, scarf, beard, bag) in enumerate([
        (0x49665B,0x956133,0x67412D,0x5D544C),
        (0xAE6B38,0x334961,0x503431,0x685142),
        (0x405674,0xB43925,0x763B22,0x514858)]):
    portrait(number, coat, scarf, beard)
    quilt(number, bag)
    jacket(number, coat, scarf)


# Weathered canvas rucksack. Buckles stand proud of the roll and flap.
cut(0xA76A39,[(.017,.222,.155,0,0),(.055,.283,.211,0,0),(.211,.281,.21,0,0),
              (.333,.266,.188,0,0),(.37,.19,.158,0,0)],24,.48,.025)
cut(0xC2874D,[(.306,.281,.223,0,0),(.335,.303,.239,0,0),
              (.407,.284,.207,0,-.018),(.436,.217,.171,0,-.03)],24,.45,.017)
panel(0x92502B,0,.156,.218,.31,.211,.119,.026)
panel(0xC38244,0,.221,.263,.32,.091,.053,.019)
panel(leather,0,.188,.294,.036,.083,.017)
oval(copper,0,.177,.306,.011,.011,.008)
sweep(0x496260,[(-.317,.494,-.079),(-.303,.494,-.079),(.30,.494,-.079),
                (.32,.494,-.079)],[.081,.102,.098,.08],16)
for s in (-1,1):
    x = s*.198
    sweep(leather,[(x,.494-.105*cos(a),-.079+.105*sin(a)) for a in
                   [j*TAU/18 for j in range(18)]],.019,8,loop=True)
    sweep(leather,[(x,.023,.112),(x,.048,.192),(x,.154,.211),(x,.295,.219),
                   (x,.329,.231),(x,.391,.21),(x,.433,.14),(x,.442,-.03)],.023)
    panel(copper,x,.272,.237,.071,.064,.021)
    panel(leather,x,.272,.249,.048,.04,.013)
    panel(copper,x,.276,.259,.009,.031,.01)
    panel(welt,x,.198,.234,.044,.089,.024)
    for j in range(2):
        oval(ink,x,.177+j*.023,.247,.004,.004,.003,6)
finish('Provisions')


def crate(x, z, h):
    for k in range(4):
        panel(0x915732 if k%2 else 0xA56638,x,(k+.5)*h/4,z,.563,h/4-.004,.431)
    for s in (-1,1):
        panel(welt,x+s*.217,h/2,z+.217,.068,h,.023)
        for j in (.043,h-.043):
            oval(iron,x+s*.217,j,z+.23,.009,.009,.006)
        panel(leather,x+s*.217,h+.003,z,.068,.012,.447)


crate(-1.24,.14,.32)
crate(1.45,-.37,.38)
# Lantern, bell and bail. The flame is animated separately by delivery.ts.
x,z = -1.18,.18
pot(iron,x,z,[(.33,.135),(.36,.14),(.39,.124),(.412,.091),(.46,.085),(.49,.119)])
pot(copper,x,z,[(.365,.135),(.374,.135)])
pot(iron,x,z,[(.751,.111),(.769,.15),(.786,.153),(.794,.112),(.83,.076),(.878,.072)])
pot(copper,x,z,[(.79,.134),(.798,.134)])
pot(iron,x,z,[(.872,.087),(.883,.091),(.897,.032)])
for s in (-1,1):
    sweep(iron,[(x+s*.083,.408,z),(x+s*.14,.502,z),(x+s*.153,.72,z),
                (x+s*.098,.801,z)],[.016,.018,.014,.017])
    sweep(copper,[(x+s*.104,.474,z+.063),(x+s*.068,.536,z+.106),(x-s*.068,.699,z+.106),(x-s*.081,.766,z+.066)],.006,6)
sweep(iron,[(x+.159*cos(a),.738+.273*sin(a),z-.037*sin(a))
            for a in [k*pi/16 for k in range(17)]],.008)
# Primus and billy with sooted lip and wire grips.
x,z = -.508,.115
pot(0xB27634,x,z,[(.016,.099),(.027,.137),(.086,.142),(.117,.107),(.121,.063),(.143,.038)])
pot(iron,x,z,[(.122,.031),(.15,.052),(.166,.058)])
pot(copper,x,z,[(.14,.066),(.151,.076)])
for k in range(3):
    a = k*TAU/3+.32
    sweep(iron, [(x+r*sin(a),y,z+r*cos(a)) for r,y in
                 [(.166,.007),(.149,.13),(.138,.176),(.08,.185)]],.01)
pot(iron,x,z,[(.174,.092),(.189,.116),(.305,.121),(.309,.125),(.323,.128)])
pot(enamel,x,z,[(.319,.127),(.326,.127),(.344,.03)])
oval(leather,x,.351,z,.034,.018,.026)
sweep(iron,[(x-.108,.285,z),(x-.181,.299,z),(x-.192,.23,z),(x-.104,.22,z)],.009)
finish('Camp')

path = Path(__file__).resolve().parents[1] / 'src/world/camp.glb'
bpy.ops.export_scene.gltf(filepath=os.fspath(path), export_format='GLB', export_materials='NONE',
                          export_vertex_color='ACTIVE', export_yup=True)
path.with_suffix('.glb.gz').write_bytes(gzip.compress(path.read_bytes(), mtime=0))
path.unlink()
