# The Lamp Keeper · 1453

The normal Vite entry is `/lampkeeper/`. Both `/lampkeeper/quick/` and the downloadable edition are built from the same chapter by `npm run build`. Run `node scripts/trilogy.mjs` afterwards to build the four-game anthology. No media generation or account credentials are required.

## Mechanics and art

- `src/lampkeeper/run.ts` controls the clock, lamp oil, movement, deck landings, encounters, six activities, escort and finale. `node scripts/check-lampkeeper.mjs` drives the route from spawn using the same inputs as a player.
- `places.ts` constructs the harbour, nave, relief route and streets from instanced geometry. The wall, figures and painted horizons come from the original prototype. `world.ts` loads the compressed meshes, programmes their light rig and updates animation. Both render with the shared outline pass. Quick mode reduces pixel cost and skips the pass.
- `panels.ts` contains the maps, satchel, choices, results and archive. Image credits are in `public/lampkeeper/archive/sources.txt`. The role of the gate is disputed. The character, cargo, passengers and precise route are fictional.
- `voices.json` stores the original lines, Chinese and English translations. `record.py` uses macOS say with Melina, Alice and Yelda plus FFmpeg to recreate missing clips only. The in-game soundtrack is synthesized in Web Audio. No network TTS is involved.

## Rebuilding the original meshes

Keep the checked-in skyline, stone and sky textures. The historical generation scripts in `bd/` are outside the build. Run the following from this directory if geometry changes, with Blender 4.2 available as `blender`.

```sh
blender -b -P irene.py -- irene.glb
blender -b -P npc.py -- soldier soldier.glb
blender -b -P npc.py -- worker worker.glb
blender -b -P walls.py -- walls.glb layout.json
for name in irene soldier worker walls; do
  gzip -n -9 -c "$name.glb" > "../../public/lampkeeper/$name.glb.gz"
done
cp layout.json ../../src/lampkeeper/
```

The Vite dev server exposes `window.lamp` for scene diagnostics only. The release and offline builds remove this object. For visual QA use the title's scene selector. Check narrow portrait, low landscape and desktop sizes, including tapping the chart and returning, turning around on deck and retrying a leg.
