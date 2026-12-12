// Minette, the tabby: Blender-built (scripts/sculpt-cat.py), skinned, five NLA clips.
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import file from './minette.glb.gz?url'
import { pigment } from '../winter/pigment'
import { contact } from '../pardon/finish'
import { Paint } from '../pardon/paint'
import { meshOf } from './town'

export type Clip = 'run' | 'idle' | 'crouch' | 'jump' | 'climb'

export async function loadMinette() {
  const data = await fetch(file)
  if (!data.ok) throw Error('Cat model ' + data.status)
  const bytes = new Uint8Array(await data.arrayBuffer())
  // A dev server may already have applied Content-Encoding: gzip.
  const raw =
    bytes[0] === 31 && bytes[1] === 139
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      : bytes.buffer
  const gltf = await new GLTFLoader().parseAsync(raw, '')
  const root = new T.Group(),
    model = gltf.scene
  const fur = pigment('rig')
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    if (o.name.toLowerCase().includes('whisk'))
      o.material = new T.MeshBasicMaterial({ color: 0xfff8ee, side: T.DoubleSide })
    else {
      o.material = fur
      o.castShadow = true
      o.receiveShadow = true
    }
    o.frustumCulled = false
  })
  // The original skin ends at the neck pivot. A tapered ruff on that bone stays
  // joined to both the rigid head and the shoulder blades throughout all five clips.
  const neck = model.getObjectByName('neck')!
  const ruff = new Paint()
  ruff.o(0xdb8b47, 0, 0.062, 0, 0.157, 0.245, 0.159)
  ruff.o(0xffebcc, 0, 0.052, -0.025, 0.131, 0.208, 0.136)
  ruff.pole(0x952e22, 0, 0.056, 0, 0.17, 0.036)
  ruff.pole(0xca492b, 0, 0.068, 0, 0.171, 0.008)
  ruff.o(0xf7bd62, 0, 0.037, -0.093, 0.042, 0.047, 0.042)
  neck.add(meshOf(ruff, fur))
  const knot = new Paint()
  knot.o(0xbf3823, 0, 0.05, 0.081, 0.052, 0.058, 0.052)
  for (const side of [-1, 1])
    knot.b(side === 1 ? 0xd34729 : 0x9e2619, side * 0.034, -0.011, 0.113, 0.039, 0.164, 0.014, -0.35, 0, side * 0.42)
  neck.add(meshOf(knot, fur))
  root.add(model)
  const shadow = contact(0.54)
  // A warm key light keeps the small cat readable against the night roofs.
  const key = new T.PointLight(0xffe2b8, 1.5, 3.2, 1.5)
  key.position.set(0.4, 1.1, 0.9)
  root.add(key)
  const p = new Paint()
  p.pole(0xe9d3a0, 0, 0, 0, 0.035, 0.5)
  p.o(0xb9884f, 0, 0.25, 0, 0.05, 0.05, 0.05)
  p.o(0xb9884f, 0, -0.25, 0, 0.05, 0.05, 0.05)
  const stick = meshOf(p, pigment('detail'))
  stick.rotation.z = Math.PI / 2
  stick.visible = false
  // Small mouth-sized keepsakes distinguish a delivery from an uncollected item.
  const carry = [stick]
  for (let k = 1; k <= 4; k++) {
    const piece = new Paint()
    if (k === 3) {
      for (const side of [-1, 1])
        piece.b(side === 1 ? 0x265799 : 0xba2e22, side * 0.041, -0.083, 0, 0.056, 0.18, 0.015, 0, 0, side * 0.31)
      ;[0x255394, 0xfff4d5, 0xc03d22].forEach((c, i) =>
        piece.o(c, 0, 0, -i * 0.018, 0.18 - 0.045 * i, 0.18 - 0.045 * i, 0.035),
      )
    } else {
      piece.pole(0xffe1b2, 0, 0, 0, 0.07, k === 4 ? 0.21 : 0.31)
      if (k === 4) piece.pole(0x281c24, 0, 0.12, 0, 0.014, 0.039)
      else {
        piece.pole(k === 1 ? 0xb63626 : 0x283b5d, 0, 0.065, 0, 0.077, 0.035)
        piece.pole(0x7c502a, 0, -0.157, 0, 0.044, 0.006)
      }
    }
    const parcel = meshOf(piece, pigment('detail'))
    if (k !== 3) parcel.rotation.z = Math.PI / 2
    parcel.visible = false
    carry.push(parcel)
  }
  // Anchor parcels to the lower muzzle in bind pose. Skinning moves this
  // bone independently of the root during the run, crouch and climb.
  const mouth = new T.Group()
  mouth.name = 'mouth'
  // Local to the exported rig. The nose vertices are centred at
  // (0,.158,-.101) in bone space. Offset down to the lower jaw.
  model.getObjectByName('head')!.attach(mouth)
  mouth.position.set(0,.134,-.118)
  for (const prop of carry) {
    prop.position.set(0,0,0)
    mouth.add(prop)
  }

  const mixer = new T.AnimationMixer(model),
    actions = new Map<string, T.AnimationAction>()
  for (const c of gltf.animations) actions.set(c.name, mixer.clipAction(c))
  let current = ''
  function play(name: Clip, speed = 1) {
    const a = actions.get(name)
    if (!a) return
    a.timeScale = speed
    if (current === name) return
    a.reset().setEffectiveWeight(1).fadeIn(0.12).play()
    actions.get(current)?.fadeOut(0.12)
    current = name
  }
  play('idle')
  function kitten() {
    const skin = clone(model)
    skin.getObjectByName('mouth')?.removeFromParent()
    const animate = new T.AnimationMixer(skin)
    animate.clipAction(gltf.animations.find((a) => a.name === 'idle')!).play()
    return { skin, animate }
  }
  return { root, carry, shadow, mixer, play, kitten, clips: [...actions.keys()] }
}
export type Minette = Awaited<ReturnType<typeof loadMinette>>
