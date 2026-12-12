"""Render preview frames of irene.glb: blender -b -P preview.py -- irene.glb outprefix "anim:frame:view,..." """
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; glb, pre, specs = a[0], a[1], a[2].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
sc = bpy.context.scene
rig = next(o for o in sc.objects if o.type == 'ARMATURE'); rig.animation_data_create()
for t in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(t)
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'
sh.show_object_outline = True; sh.object_outline_color = (0.05, 0.03, 0.02); sh.show_cavity = True
sc.render.resolution_x, sc.render.resolution_y = 420, 600
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.85, 0.8, 0.7)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
# glTF import is Y-up converted back to Blender Z-up; character faces -Y after import round trip? detect from lamp
views = {'front': Vector((0, 3.2, 1.0)), 'side': Vector((-3.2, 0, 1.0)), '34': Vector((-2.3, 2.3, 1.2)), 'back': Vector((0, -3.2, 1.0))}
for i, s in enumerate(specs):
    anim, fr, view = s.split(':')
    rig.animation_data.action = next(a for a in bpy.data.actions if a.name.startswith(anim + '_')); sc.frame_set(int(fr))
    cam.location = views[view]; dvec = Vector((0, 0, .78)) - cam.location; cam.rotation_euler = dvec.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{pre}-{i:02d}.png'; bpy.ops.render.render(write_still=True)
