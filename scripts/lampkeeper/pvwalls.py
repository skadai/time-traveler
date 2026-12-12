import bpy, sys
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0])
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_object_outline = True; sh.show_cavity = True
sc.render.resolution_x, sc.render.resolution_y = 960, 540
w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.3, 0.3, 0.45)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 24; cam.data.clip_end = 1000
# after import (Y-up glTF back to Z-up) coordinates match the original Blender scene
for i, (loc, tgt) in enumerate([((1.5, 2, 15.5), (-1, 30, 12.5)), ((-60, -30, 30), (-5, 60, 8)), ((25, 40, 25), (-5, 75, 10))]):
    cam.location = loc; dv = Vector(tgt) - Vector(loc); cam.rotation_euler = dv.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'/tmp/pw-{i}.png'; bpy.ops.render.render(write_still=True)
