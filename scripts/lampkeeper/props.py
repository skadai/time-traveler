"""Blender --background --factory-startup -P scripts/lampkeeper/props.py [-- out.glb]

Hero props for the harbour and the Kerkoporta run, painted like the cast (vertex colour + baked occlusion):

  Hull / HullBand   lapstrake hull with wales, bulwarks, stem and sternpost, rudder, aft cabin and bowsprit.
                    Normalised: x spans the deck width (1 = w), z the deck length (1 = length), y is metres.
                    The walkable deck is the rectangle |x| <= .5, |z| <= .5 at y = 0; nothing here rises
                    above it inside that rectangle except the bulwark rails at the sides. The bow points +z.
                    HullBand is the painted colour strake, tinted per ship.
  Sail / SailBand   square sail bellied by the wind, cloths, reef band, bolt rope and sheets. z is normalised
                    to the sail width; y and the belly (x) are metres. SailBand is the tinted band.
  Mast              pole, fighting top and truck, y in metres, foot at the deck.
  Yard              the yard with its lifts, normalised to its length along z.
  BookChest         the scribe's book chest Irene carries: planked oak, arched lid, iron straps, brass corners,
                    lock plate and a pair of leather carrying straps. Base on y = 0, width .87 along x.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from painted_forms import *  # noqa: F401,F403
from painted_forms import verts, faces, dyes, ring, stitch, cut, pot, oval, sweep, panel, finish

oak, oak_dk, oak_lt = 0x9A5A3E, 0x6C3A2E, 0xB9784E
tar, deckwood, ochre = 0x3D2A2C, 0xB38361, 0xD69D54
canvas, canvas_dk = 0xF3DEC0, 0xE2C7A4
brass, gold, rope = 0xBF7B39, 0xFFD57B, 0xC9A473

BOW, STERN, DEPTH = .2, .13, 1.55
ROUND = 1.            # how far the ends taper (1 = to a point); the jumpable deck hull keeps them blunt
SHEER = .55           # rise of the gunwale and bulwark toward bow and stern; flat on the deck hull


def station(z):
    """Hull section at normalised z (deck ends at +-.5): returns taper, sheer, keel depth."""
    over = (z - .5) / BOW if z > .5 else (-.5 - z) / STERN if z < -.5 else 0
    taper = sqrt(max(.015, 1 - (ROUND * over) ** 2))
    return taper, SHEER * over * over + .04, DEPTH * (1 - .55 * over * over), over


def shell_point(z, down, lift=0.):
    """down: 0 at the gunwale .. 1 at the keel; lift pushes the surface outward (normalised x)."""
    taper, sheer, keel, _ = station(z)
    y = sheer - keel * down ** 1.18
    x = (.5 + .014) * taper * (1 - .2 * down * down) * (1 - down ** 3.2) ** .5 + lift * taper
    return x, y


def build_hull(suffix, bow, stern, dressed, round_, sheer=.55):
    """Hull + HullBand. The harbour's jumpable ships use the 'Deck' pair: short blunt ends that stay inside
    the walkable rectangle, no sheer, no bowsprit and no stern cabin, so the gap and the landing marks stay in view."""
    global BOW, STERN, ROUND, SHEER
    BOW, STERN, ROUND, SHEER = bow, stern, round_, sheer
    verts.clear(); faces.clear(); dyes.clear()
    # ------------------------------------------------------------------ hull shell: lapstrake planks
    ZS = [(.5 + BOW) - (1 + BOW + STERN) * i / 72 for i in range(73)]
    STRAKES = 9
    rows = []
    for z in ZS:
        pts = []
        cols = []
        # starboard (x>0) from the gunwale down to the keel and back up port; each strake gets an outer
        # upper edge and an inset lower lap so the plank lines catch light and ink.
        half = []
        for k in range(STRAKES):
            for t, lap in ((0, .0), (.5, .004), (.94, .007)):
                half.append(((k + t) / STRAKES, lap, k))
        half.append((1, 0, STRAKES - 1))
        for d, lap, k in half:
            x, y = shell_point(z, d, lap)
            pts.append((x, y, z))
            cols.append(k)
        for d, lap, k in reversed(half[:-1]):
            x, y = shell_point(z, d, lap)
            pts.append((-x, y, z))
            cols.append(k)
        rows.append((pts, cols))


    def strake_colour(k, z):
        if k == 0:
            return oak_dk
        if k >= 6:
            return tar
        return [oak, oak_lt, oak, oak_lt, oak][k - 1] if k != 2 else 0xFFFFFF


    out_rows = []
    for pts, cols in rows:
        start = len(verts)
        for (x, y, z), k in zip(pts, cols):
            verts.append((x, -z, y))
            c = strake_colour(k, z)
            dyes.append(0xD69D54 if c == 0xFFFFFF else c)    # the band strake is re-tinted in HullBand
        out_rows.append(list(range(start, len(verts))))
    for a, b in zip(out_rows, out_rows[1:]):
        for i in range(len(a) - 1):
            faces.append([a[i], a[i + 1], b[i + 1], b[i]])

    # Bulwarks: inner face and cap rail along each side, beside the deck only (|z| <= .5 plus the ends).
    for s in (-1, 1):
        zs = [z for z in ZS]
        outer, inner, cap_o, cap_i = [], [], [], []
        for z in zs:
            taper, sheer, _, over = station(z)
            h = .3 + SHEER * over * over
            x = s * (.5 + .014) * taper
            outer.append(ring([(x, sheer, z)], oak))
            cap_o.append(ring([(x + s * .006 * taper, sheer + h, z)], oak_dk))
            cap_i.append(ring([(x - s * .02 * taper, sheer + h, z)], oak_dk))
            inner.append(ring([(x - s * .02 * taper, sheer - .02, z)], oak_lt))
        strip = [o + co + ci + i for o, co, ci, i in zip(outer, cap_o, cap_i, inner)]
        for a, b in zip(strip, strip[1:]):
            for i in range(3):
                faces.append([a[i], a[i + 1], b[i + 1], b[i]])

    # Wales: two heavy rubbing strakes with a flat face.
    for depth, c in ((.07, oak_dk), (.3, oak_dk)):
        seg = []
        for z in ZS[2:-2]:
            taper, sheer, keel, _ = station(z)
            d = (depth / keel) ** (1 / 1.18) if depth < keel else 1
            x, y = shell_point(z, d)
            r = []
            for dx, dy in ((0, .045), (.012, .035), (.012, -.035), (0, -.045)):
                r.append((x + dx * taper, y + dy, z))
            seg.append(r)
        for side in (1, -1):
            rr = [ring([(side * x, y, z) for x, y, z in r], c) for r in seg]
            for a, b in zip(rr, rr[1:]):
                for i in range(3):
                    faces.append([a[i], a[i + 1], b[i + 1], b[i]])
    # Fore and after decks over the overhangs.
    for lo, hi in ((.5, .5 + BOW), (-.5 - STERN, -.5)):
        rr = []
        n = 10
        for i in range(n + 1):
            z = lo + (hi - lo) * i / n
            taper, sheer, _, _ = station(z)
            x = (.5 + .014) * taper
            rr.append(ring([(-x, sheer - .03, z), (0, sheer - .03, z), (x, sheer - .03, z)], deckwood if i % 2 else 0xA66F4F))
        for a, b in zip(rr, rr[1:]):
            for i in range(2):
                faces.append([a[i], a[i + 1], b[i + 1], b[i]])
    # Details are built in metres on a nominal 5.3 x 13 m ship and then normalised, so a ship of that size
    # shows them undistorted and the harbour's 5-6 m by 11-15 m hulls stay close.
    SX, SZ = 5.3, 13.


    def metric(start):
        for n in range(start, len(verts)):
            x, y, z = verts[n]
            verts[n] = (x / SX, y / SZ, z)


    def at(z):                                       # normalised z -> metres
        return z * SZ


    s0 = len(verts)
    # Stem, sternpost, rudder and tiller rise above the deck ends, so only the dressed hulls carry them.
    if dressed:
        # Stem: a curved post continuing the bow up into a scroll.
        stem = [(0, -DEPTH * .4 * (1 - t) + 1.25 * t, at(.5 + BOW * (.985 + .17 * t * t))) for t in [i / 10 for i in range(11)]]
        sweep(oak_dk, stem, [.07, .085, .09, .09, .088, .085, .08, .075, .07, .065, .06], 8, .7)
        sweep(oak_dk, [stem[-1][:2] + (stem[-1][2],), (0, 1.42, stem[-1][2] - .12), (0, 1.36, stem[-1][2] - .26), (0, 1.25, stem[-1][2] - .2)],
              [.06, .05, .04, .03], 8, .7)
        oval(gold, 0, 1.2, stem[-1][2] - .02, .075, .06, .06, 8)
        # Sternpost and a broad rudder with its tiller.
        zs = at(-.5 - STERN)
        post = [(0, -DEPTH * .45 * (1 - t) + .95 * t, zs - .25 * t) for t in [i / 6 for i in range(7)]]
        sweep(oak_dk, post, .07, 8, .7)
        cut(oak, [(y, .05, .26 - .12 * (y + 1.4) / 2.0, 0, zs - .32) for y in (-1.4, -.9, -.2, .4)], 10, .6)
        sweep(tar, [(0, .5, zs - .3), (0, .6, zs + .9)], .03, 6)
    # Bowsprit
    if dressed:
        sweep(oak_lt, [(0, .45, at(.5 + BOW * .7)), (0, 1.35, at(.5 + BOW) + 2.0)], [.09, .06], 8)
    # Oar ports along the band.
    for i in range(14):
        z = -.45 + .9 * (i + .5) / 14
        taper, sheer, keel, _ = station(z)
        x, y = shell_point(z, (.2 / keel) ** (1 / 1.18))
        for side in (-1, 1):
            oval(tar, side * (x * SX + .02), y, at(z), .012, .075, .09, 8)
    # Aft cabin on the stern overhang with a lit window and a lantern bracket.
    if dressed:
        zc = at(-.5 - STERN * .5)
        panel(oak, 0, .58, zc, 2.6, .95, 1.2, .04)
        for k in range(5):
            panel(oak_lt if k % 2 else oak, -1.3 - .006, .2 + k * .18, zc, .02, .16, 1.15, .006)
            panel(oak_lt if k % 2 else oak, 1.3 + .006, .2 + k * .18, zc, .02, .16, 1.15, .006)
        panel(oak_dk, 0, 1.1, zc, 2.85, .1, 1.45, .03)
        panel(0xFFD27A, 0, .62, zc + .61, .5, .36, .02, .01)
        for x in (-.25, 0, .25):
            panel(oak_dk, x, .62, zc + .625, .04, .4, .02, .006)
        panel(oak_dk, 0, .62, zc + .625, .54, .04, .02, .006)
        sweep(tar, [(0, 1.15, zc - .3), (0, 1.75, zc - .3), (0, 1.8, zc - .05)], .03, 6)
    metric(s0)
    finish('Hull' + suffix, .03)

    # The colour strake on its own, tinted per ship (offset outward so it sits on the shell).
    band_rows = []
    for z in ZS:
        taper, sheer, keel, _ = station(z)
        r = []
        for t in (2 / STRAKES, 2.5 / STRAKES, 2.94 / STRAKES):
            x, y = shell_point(z, t, .0045)
            r.append((x, y, z))
        band_rows.append(r)
    for side in (1, -1):
        rr = [ring([(side * x, y, z) for x, y, z in r], 0xFFFFFF) for r in band_rows]
        for a, b in zip(rr, rr[1:]):
            for i in range(2):
                faces.append([a[i], a[i + 1], b[i + 1], b[i]])
    # painted roundels on the band
    s0 = len(verts)
    for i in range(9):
        z = -.44 + .88 * i / 8
        taper, sheer, keel, _ = station(z)
        x, y = shell_point(z, 2.45 / STRAKES, .006)
        for side in (-1, 1):
            oval(0xFFF0C8, side * (x * SX + .012), y, at(z), .012, .1, .1, 10)
    metric(s0)
    finish('HullBand' + suffix, .02)


build_hull('', .2, .13, True, 1.)
build_hull('Deck', .05, .05, False, .6, 0.)   # flat ends keep the landing marks in view

# ------------------------------------------------------------------ sail
LOW, TOP, BELLY = 2.55, 8.35, .82
NU, NV = 28, 22


def sail_point(u, v, out=0.):
    fill = sin(pi * u) * (.45 + .55 * sin(pi * (.15 + .85 * v)))
    x = -BELLY * fill - out
    y = LOW + (TOP - LOW) * v + .12 * (1 - v) * sin(pi * u) ** 2 * -1
    z = (u - .5) * (.92 + .08 * v) + .03 * (v - .5) * fill
    return x, y, z


rr = []
for j in range(NV + 1):
    v = j / NV
    pts, cs = [], []
    for i in range(NU + 1):
        u = i / NU
        pts.append(sail_point(u, v))
    cloth = [canvas if (i // 2) % 2 else canvas_dk for i in range(NU + 1)]
    start = len(verts)
    for (x, y, z), c in zip(pts, cloth):
        verts.append((x, -z, y))
        dyes.append(c)
    rr.append(list(range(start, len(verts))))
for a, b in zip(rr, rr[1:]):
    for i in range(NU):
        faces.append([a[i], a[i + 1], b[i + 1], b[i]])
# seams: thin raised lines between cloths and two reef bands with points
for i in range(2, NU, 2):
    sweep(canvas_dk, [sail_point(i / NU, j / 8, .006) for j in range(9)], .006, 4, .4)
for v in (.32, .44):
    sweep(canvas_dk, [sail_point(i / 14, v, .008) for i in range(15)], .012, 4, .4)
    for i in range(1, 14):
        x, y, z = sail_point(i / 14, v, .01)
        sweep(rope, [(x, y, z), (x - .02, y - .12, z)], .006, 4)
# bolt rope round the edges and the sheets to the deck corners
edge = [sail_point(0, j / 8) for j in range(9)] + [sail_point(i / 8, 1) for i in range(1, 9)] + \
       [sail_point(1, 1 - j / 8) for j in range(1, 9)] + [sail_point(1 - i / 8, 0) for i in range(1, 8)]
sweep(rope, edge, .018, 5, 1, loop=True)
finish('Sail', .2)
band = []
for j in range(7):
    v = .7 + .14 * j / 6
    band.append(ring([sail_point(i / NU, v, .004) for i in range(NU + 1)], 0xFFFFFF))
for a, b in zip(band, band[1:]):
    for i in range(NU):
        faces.append([a[i], a[i + 1], b[i + 1], b[i]])
x, y, z = sail_point(.5, .55, .006)
for k in range(2):  # a cross on the belly
    pts = [sail_point(.5, .42 + .22 * t / 6, .006) for t in range(7)] if k == 0 else \
          [sail_point(.4 + .2 * t / 6, .57, .006) for t in range(7)]
    sweep(0xFFFFFF, pts, .05, 4, .2)
finish('SailBand', .1)

# ------------------------------------------------------------------ mast, top and yard
pot(oak_dk, 0, 0, [(-.2, .14), (0, .13), (4, .11), (8.6, .085), (9.6, .07)], 14)
pot(oak, 0, 0, [(8.55, .05), (8.6, .42), (8.9, .45), (8.95, .40), (8.95, .05)], 18)
for i in range(12):
    a = TAU * i / 12
    pot(oak_dk, .43 * sin(a), .43 * cos(a), [(8.6, .018), (8.97, .018)], 6)
pot(gold, 0, 0, [(9.6, .07), (9.66, .1), (9.74, .07)], 12)
for y in (3.2, 5.6, 7.9):
    pot(tar, 0, 0, [(y, .125 - y * .005), (y + .06, .125 - y * .005)], 14)
finish('Mast', .2)
sweep(oak_dk, [(0, 0, -.5), (0, .02, -.25), (0, .03, 0), (0, .02, .25), (0, 0, .5)], [.04, .06, .07, .06, .04], 10)
for z in (-.46, .46):
    sweep(rope, [(0, 0, z), (0, .9, z * .3), (0, 1.25, 0)], .012, 4)
finish('Yard', .05)

# ------------------------------------------------------------------ book chest
W, H, D = .87, .38, .5
panel(oak, 0, H / 2 + .02, 0, W, H, D, .02)
for i in range(4):  # planks
    panel(oak_lt if i % 2 else oak, 0, .07 + i * .095, D / 2 + .002, W - .04, .085, .006, .003)
# arched lid
lid = []
for i in range(13):
    a = pi * (i / 12)
    lid.append((W / 2 * 1.01 * -cos(a) * 0 + 0, H + .02 + .12 * sin(a), D / 2 * cos(a)))
rr = []
for x in (-W / 2 - .01, -W / 2 + .01, W / 2 - .01, W / 2 + .01):
    rr.append(ring([(x, y, z) for _, y, z in lid], oak_dk if abs(x) > W / 2 - .005 else oak))
for a, b in zip(rr, rr[1:]):
    for i in range(12):
        faces.append([a[i], a[i + 1], b[i + 1], b[i]])
faces.append(rr[0][::-1])
faces.append(rr[-1])
# iron straps over lid and body, brass corners, lock
for x in (-.3, -.1, .1, .3):
    pts = [(x, .0, D / 2 + .012), (x, H + .02, D / 2 + .012)] + [(x, H + .02 + .132 * sin(pi * i / 8), (D / 2 + .012) * cos(pi * i / 8)) for i in range(1, 8)] + \
          [(x, H + .02, -D / 2 - .012), (x, .0, -D / 2 - .012)]
    sweep(iron, pts, .014, 4, .35)
for x in (-1, 1):
    for z in (-1, 1):
        for y in (.03, H):
            panel(brass, x * (W / 2 - .03), y, z * (D / 2 - .03), .085, .085, .085, .01)
panel(brass, 0, H - .02, D / 2 + .02, .12, .14, .02, .006)
oval(ink, 0, H - .03, D / 2 + .031, .015, .025, .005, 6)
panel(brass, 0, H + .1, D / 2 + .03, .08, .06, .02, .005)
# carrying straps (they cross the back of the chest, where it rests against her)
for x in (-.2, .2):
    sweep(leather, [(x, .05, -D / 2 - .02), (x, .3, -D / 2 - .03), (x * .7, .5, -D / 2 - .04), (x * .5, .52, -D / 2 - .14)], .022, 6, .3)
for x in (-.42, .42):
    pot(iron, x * 1.05, 0, [(.2, .02), (.26, .02)], 8)
finish('BookChest', .05)

# The planked shell is modelled densely; collapse it by half in place (the plank laps keep their lines),
# then make the distant copies from that.
for name in ('Hull', 'HullBand', 'HullDeck', 'HullBandDeck'):
    ob = bpy.data.objects[name]
    dec = ob.modifiers.new('half', 'DECIMATE')
    dec.ratio = .5
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier='half')

# Distant copies of the harbour's deck hull and of the sail (the strake and the single ending ship
# are light enough to keep), plus HullFar / MastFar silhouettes for the background fleets.
for name, ratio, tag in (('HullDeck', .4, 'Low'), ('Sail', .3, 'Low'), ('HullDeck', .1, 'Far'), ('Mast', .3, 'Far'), ('Sail', .12, 'Far')):
    src = bpy.data.objects[name]
    low = src.copy()
    low.data = src.data.copy()
    low.name = low.data.name = (name if tag == 'Low' else name.replace('Deck', '')) + tag
    bpy.context.collection.objects.link(low)
    dec = low.modifiers.new('lod', 'DECIMATE')
    dec.ratio = ratio
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.modifier_apply(modifier='lod')
    print(low.name, len(low.data.polygons), 'faces')

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else None
path = Path(out) if out else Path(__file__).resolve().parents[2] / 'public/lampkeeper/props.glb'
kw = dict(filepath=os.fspath(path), export_format='GLB', export_materials='NONE', export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
if not out:
    path.with_suffix('.glb.gz').write_bytes(gzip.compress(path.read_bytes(), mtime=0))
    path.unlink()
