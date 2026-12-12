// Minette, the tabby: Blender-built (scripts/sculpt-cat.py), skinned, five NLA clips.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import file from './minette.glb.gz?url'
import { pigment } from '../winter/pigment'
import { contact } from '../pardon/finish'
import { Paint } from '../pardon/paint'
import { meshOf } from './town'

export type Clip = 'run' | 'idle' | 'crouch' | 'jump' | 'climb'

export async function loadMinette() {
  const data = await fetch(file)
  const bytes = new Uint8Array(await data.arrayBuffer())
  // A dev server may already have applied Content-Encoding: gzip.
  const raw = bytes[0] === 31 && bytes[1] === 139
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : bytes.buffer
  const gltf = await new GLTFLoader().parseAsync(raw, '')
  const root = new T.Group(), model = gltf.scene
  const fur = pigment('rig')
  model.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    if (o.name.toLowerCase().includes('whisk')) o.material = new T.MeshBasicMaterial({ color: 0xfff8ee, side: T.DoubleSide })
    else { o.material = fur; o.castShadow = true; o.receiveShadow = true }
    o.frustumCulled = false
  })
  root.add(model)
  const shadow = contact(.42); shadow.position.y = .02; root.add(shadow)
  // A warm key light keeps the small cat readable against the night roofs.
  const key = new T.PointLight(0xffe2b8, 2.2, 3.2, 1.5); key.position.set(.4, 1.1, .9); root.add(key)
  const p = new Paint(); p.pole(0xe9d3a0, 0, 0, 0, .035, .5); p.o(0xb9884f, 0, .25, 0, .05, .05, .05); p.o(0xb9884f, 0, -.25, 0, .05, .05, .05)
  const stick = meshOf(p, pigment('detail')); stick.rotation.z = Math.PI / 2; stick.position.set(0, .3, -.36); stick.visible = false; root.add(stick)

  const mixer = new T.AnimationMixer(model), actions = new Map<string, T.AnimationAction>()
  for (const c of gltf.animations) actions.set(c.name, mixer.clipAction(c))
  let current = ''
  function play(name: Clip, speed = 1) {
    const a = actions.get(name); if (!a) return
    a.timeScale = speed
    if (current === name) return
    a.reset().setEffectiveWeight(1).fadeIn(.12).play()
    actions.get(current)?.fadeOut(.12)
    current = name
  }
  play('idle')
  return { root, stick, shadow, mixer, play, clips: [...actions.keys()] }
}
export type Minette = Awaited<ReturnType<typeof loadMinette>>
