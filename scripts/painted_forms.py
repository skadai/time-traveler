"""Shared Y-up sculpting and baked vertex paint for the polar camp and Constantinople."""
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
