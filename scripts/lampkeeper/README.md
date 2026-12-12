# Lamp-keeper demo (Constantinople, 1453): asset pipeline

The demo page is `lampkeeper/index.html`; its code is in `src/lampkeeper/` and its assets are in `public/lampkeeper/`.
Every asset is rebuilt from the scripts in this folder. Nothing in the 3D scene is hand-edited.

## Look recipe

This is the "chapter 1 look" that later chapters lost.

1. **Painted far layers, 3D near layers.**
   - Sky, enemy camp and city skyline are generated paintings (`bd/gen.py`), keyed and cropped by `bd/prep.py`.
   - They are mapped onto cylinder bands whose painted skyline sits at the player's eye level.
   - The ground between the walls and the painting is a ring tinted with the painting's own foreground colours.
2. **3D only where the player walks.**
   - Walls, towers, houses, props and characters are Blender scripts.
   - They use flat per-face vertex colours (one colour per stone), brick bands and terracotta caps.
   - There are no photo textures.
3. **Shading in three.js.**
   - A 3-band toon ramp with lavender/indigo night fill.
   - Warm point lights only where something burns, using a pool of 6 lights assigned to the nearest sources.
   - Ink outlines come from `src/render/outline.ts`.
4. **Characters share one rig.**
   - `irene.py` builds the player and `npc.py` builds the soldier and worker.
   - Both use the same bone names, a skin-modifier body and lathe-shell clothes.
   - Actions are exported as NLA tracks.

## Rebuild

```sh
B=~/opt/blender-4.2.5-linux-x64/blender     # Blender 4.2
$B -b -P irene.py -- irene.glb
$B -b -P npc.py -- soldier soldier.glb
$B -b -P npc.py -- worker worker.glb
$B -b -P walls.py -- walls.glb layout.json
python bd/gen.py      # PowerPack image generation (costs credits; outputs raw paintings)
python bd/prep.py ../../public/lampkeeper   # seam/keys/crops -> sky.webp camp.webp city.webp stone.jpg bands.json
cp *.glb layout.json ../../public/lampkeeper/
```

## Previews

- `preview.py` and `pvwalls.py` render Blender workbench previews of the characters and the walls.
- `shoot.py` takes Playwright screenshots of the running dev server, including timed sequences.
  It accepts the URL parameters `?play&at=<metres along the wall>&yaw=&pitch=&lit=<n>&fire=<s>`.
  A size such as `@390x844m` sets the viewport, and `~ms,ms` takes shots at several times.
