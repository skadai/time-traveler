# The Lamp Keeper · 1453

The Vite entry is `/lampkeeper/`. Run `npm test`, `npm run build`, then `node scripts/trilogy.mjs`. The build produces a rescue route and the standalone game. The last command produces the four-game anthology. The pages are playable offline.

## Three acts

The story order is defined in `run.ts`, independently of the model IDs. The main route visits the wall, Hagia Sophia and Kerkoporta. The harbour is a separate practice scene. The former water relay remains in the regression tests. Keep earlier save keys isolated. Idle play on the wall now costs oil unless the player is inside a tower or holding C at the left parapet.

## Art

- `scripts/painted_forms.py` is the common profile, sweep and vertex-occlusion baker for the first and fourth chapters. The six portraits in `cast.py`, layered garments, joint pieces and lantern use it. `cast.ts` poses those parts. The ankle target is tied to displacement, fingers and grip share a pivot, and the cage compensates the parent rotations. The kitten shares the third chapter's exported mesh.
- `walls.py` builds the connected walkway and three vaulted towers, including their thresholds. `district.ts` puts the lanes, hillside roofs and domes, moat, fires, cypresses and tent rows on either side. The sky, distant horizon paintings and base stone texture are retained from the prototype.
- `places.ts` stages the tidal harbour, nave, relief route and escape. `world.ts` manages light sources. The offline edition uses the same outline pass as the regular game. The quick entry skips the pass.
- `panels.ts` contains the maps, choices, results and archive. Historical image credits are in `public/lampkeeper/archive/sources.txt`. The gate story is disputed. Characters, cargo and passenger routes are fictional.
- `voices.json` stores dialogue and translations. The original 33 macOS speech clips stay in `voices/`. The three Seed Audio 1.0 samples in `seed/` share the original cue IDs. Only the takes listed in `recordings.json` override in-game playback. The cover player can switch to the original voice and restart the same line.
- PowerPack delivered two music variants. `vespers.mp3` is a 76-second excerpt of A for Hagia Sophia. `vespers-b.mp3` is a 42-second preview of B. The build checks their inclusion in the quick route and standalone chapter. For A, crossfade seconds 71–72.5 into 1–2.5 with equal-power curves, continue through second 6 of the opening, and fade out the last 2.8 seconds for the audition. In the game the first pass starts at zero, then the music loops between seconds 3 and 73, inside the matched audio. The music clock pauses with the game and ducks during speech and sung responses. The rest of the score and the response notes use Web Audio.
- These are test takes. The Greek words for the age and falling stones need pronunciation review before a final voice pass.

## Rebuilding the active meshes

From the repository root with Blender 5.2, using the application's Blender binary on macOS if it isn't on PATH, run

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/lampkeeper/cast.py
blender -b --factory-startup --python-exit-code 1 -P scripts/lampkeeper/walls.py -- /tmp/lamp-walls.glb src/lampkeeper/layout.json
gzip -n -9 -c /tmp/lamp-walls.glb > public/lampkeeper/walls.glb.gz
blender -b --factory-startup --python-exit-code 1 -P scripts/lampkeeper/body.py
blender -b --factory-startup --python-exit-code 1 -P scripts/lampkeeper/props.py
python3 scripts/slim-glb.py public/lampkeeper/walls.glb.gz public/lampkeeper/walls.glb.gz
for f in costume props; do python3 scripts/slim-glb.py public/lampkeeper/$f.glb.gz public/lampkeeper/$f.glb.gz --quantize; done
python3 scripts/slim-glb.py public/lampkeeper/cast.glb.gz public/lampkeeper/cast.glb.gz --quantize --keep Portrait0,Portrait1,Portrait2,Portrait3,Portrait4,Portrait5,Cage,Wick
node scripts/check-lampkeeper.mjs
```

`body.py` tailors the skinned costume below the head and `props.py` the harbour ships and the book chest. `slim-glb.py` (needs numpy; uses zopfli when installed) drops normals, which the loaders rebuild, stores colours and skin weights in 8 bits and, for the cast and props, positions in 16 bits, and keeps only the cast parts `cast.ts` still uses. It keeps the chapter's first download about the size it was before the costume and ships were added.

The original prototype scripts for individual characters are archival. They are outside the build. No graphics generation services or credentials are required.

## Testing

`scripts/lampkeeper/ground.mjs` intersects the actual exported surface at 5 cm lateral intervals and verifies continuous 150 m paths and each of the six door thresholds. `scripts/check-lampkeeper.mjs` feeds the same controls as a player and checks different choices, moving deck jumps, the chant, water delivery, the final crossing, outcomes and failures. Timings are simulation time.

The Vite development server exposes `window.lamp` for scene diagnostics only. The release and offline builds remove this object. Test portrait, short landscape and desktop in the scene selector. Check the chart, turn back with the kitten, move around the blue books, crouch behind the left parapet, and shield the lamp by the moving lights. Check that practice does not overwrite the saved journey.

