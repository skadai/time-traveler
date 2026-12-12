import { Color, PerspectiveCamera, Vector2, Vector3, type WebGLRenderer } from 'three'
import { OutlineCompositePass } from '../render/outline'
import { TOON_GLOBAL_UNIFORMS } from '../render/toon'
import { centerAt, elevation, LENGTH } from './course'
import { buildTentInterior } from './expedition-tent'

const smooth = (from: number, to: number, t: number) => {
  const n = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return n * n * (3 - 2 * n)
}

const WHITE_TINT = new Color('#FFFFFF')
const WARM_HAZE = new Color('#5A4440')

export function createDelivery(camera: PerspectiveCamera) {
  const interior = buildTentInterior()
  const inside = new PerspectiveCamera(camera.fov, camera.aspect, 0.04, 18)
  const origin = new Vector3()
  const target = new Vector3()
  const drawSize = new Vector2()
  // Doorway sits on the +Z face of the enlarged pyramid tent placed at LENGTH + 3
  const door = new Vector3(centerAt(LENGTH + 3), 0, -LENGTH - 1.18)
  door.y = elevation(door.x, LENGTH + 3) + 1.06

  let outlinePass: OutlineCompositePass | null = null
  let elapsed = 0
  let entered = false
  let spoken = false
  let complete: (() => void) | null = null
  let speak: () => void
  let motion = true
  let survivors: 1 | 2 | 3 = 3

  function ensureOutlinePass(renderer: WebGLRenderer): OutlineCompositePass {
    renderer.getDrawingBufferSize(drawSize)
    const w = Math.max(1, drawSize.x || window.innerWidth || 1280)
    const h = Math.max(1, drawSize.y || window.innerHeight || 720)
    if (!outlinePass) {
      outlinePass = new OutlineCompositePass(renderer, w, h, 4, 1.5)
      outlinePass.config.lineWidth = 1.35
      outlinePass.config.depthThreshold = 0.095
      outlinePass.config.normalThreshold = 0.155
      outlinePass.config.outlineOpacity = 0.9
      outlinePass.config.outlineEnabled = true
      outlinePass.config.beaconBloomMode = 1
    } else {
      outlinePass.resize(w, h)
    }
    return outlinePass
  }

  return {
    start(allowMotion: boolean, onSpeak: () => void, onComplete: () => void, rescued: 1 | 2 | 3 = 3) {
      elapsed = 0
      entered = true
      spoken = false
      speak = onSpeak
      complete = onComplete
      motion = allowMotion
      survivors = rescued
      origin.copy(camera.position)
    },
    reset() {
      entered = false
      complete = null
    },
    /** Returns true once the canvas walls enclose the camera and exterior weather is hidden. */
    render(dt: number, renderer: WebGLRenderer) {
      if (!entered) return false
      elapsed += dt
      if (elapsed < 1.35 && motion) {
        const approach = smooth(0, 1.35, elapsed)
        camera.position.lerpVectors(origin, door, approach)
        camera.position.y -= 0.18 * Math.sin(Math.PI * approach)
        camera.lookAt(target.set(door.x, door.y - 0.16, door.z - 2.1))
        return false
      }

      const reveal = motion ? smooth(1.35, 2.45, elapsed) : 1
      // Keep the two outer explorers in frame at narrow FOV and portrait ratios.
      inside.aspect = camera.aspect
      const retreat = .58 * (1 - smooth(.48, 1, inside.aspect))
      const minFov = 360 / Math.PI * Math.atan(1.63 / ((2.32 + retreat) * inside.aspect))
      inside.fov = Math.max(minFov, Math.min(76, camera.fov))
      inside.updateProjectionMatrix()
      inside.position.set(0.05, 0.96 + 0.24 * reveal, 1.98 - 0.38 * reveal + retreat)
      inside.lookAt(0, 0.48 + 0.28 * reveal, -0.92)

      // Living emotional beats synced to supply-determined survival outcome:
      // 3/3 -> Scott, Wilson & Bowers all lift toward the light;
      // 2/3 -> Wilson & Bowers rise while Scott rests weakly;
      // 1/3 -> Only Bowers rises toward the remaining tin while Scott & Wilson lie still.
      const lift = smooth(1.9, 3.05, elapsed)
      const sideLift = smooth(2.15, 3.3, elapsed)
      const scottFactor = survivors === 3 ? 1 : survivors === 2 ? 0.25 : 0.05
      const wilsonFactor = survivors >= 2 ? 1 : 0.08
      const bowersFactor = 1
      interior.centerHead.rotation.x = 0.56 - 0.64 * lift * scottFactor
      interior.centerArm.rotation.x = -0.14 * lift * scottFactor
      interior.leftHead.rotation.x = 0.36 - 0.38 * sideLift * wilsonFactor
      interior.leftHead.rotation.y = 0.12 * sideLift * wilsonFactor
      interior.rightHead.rotation.x = 0.34 - 0.38 * sideLift * bowersFactor
      interior.rightHead.rotation.y = -0.12 * sideLift * bowersFactor

      // Gentle oil-lantern flicker breathing warm amber light across the tent walls and faces
      const flicker = 1 + 0.06 * Math.sin(elapsed * 7.4) + 0.035 * Math.sin(elapsed * 13.7)
      const baseGlow = survivors === 3 ? 0.94 : survivors === 2 ? 0.78 : 0.58
      interior.lanternLight.intensity = baseGlow * flicker
      interior.lanternFlame.scale.set(0.19, 0.28 * (0.96 + 0.06 * flicker), 0.19)

      if (!spoken && elapsed >= 2.45) {
        spoken = true
        speak()
      }

      const lower = smooth(3.1, 4.6, elapsed)
      // Enter from below the frame. Keep the roll below the explorers' chins
      // even in portrait, where the camera retreats and used to clip the bag.
      const reach = 1 - lower
      interior.pack.visible = elapsed >= 3.1
      interior.pack.position.set(.16 + .25 * reach, .005 + .17 * reach, .16 + (1.16 + retreat) * reach)
      interior.pack.rotation.set(.2 * reach, -.22, -.14 * reach)
      interior.packShade.visible = lower > .84

      // Temporarily clear exterior whiteout/dusk global uniforms so interior toon cel materials
      // keep full warm lantern saturation and zero blizzard fog washing.
      const prevWhiteout = TOON_GLOBAL_UNIFORMS.uGlobalWhiteout.value
      const prevDaylight = TOON_GLOBAL_UNIFORMS.uGlobalDaylight.value
      const prevDirectTwilight = TOON_GLOBAL_UNIFORMS.uToonDirectTwilight.value
      TOON_GLOBAL_UNIFORMS.uGlobalWhiteout.value = 0
      TOON_GLOBAL_UNIFORMS.uGlobalDaylight.value = 1
      TOON_GLOBAL_UNIFORMS.uToonDirectTwilight.value = 0

      const pass = ensureOutlinePass(renderer)
      pass.render(renderer, interior.room, {
        camera: inside,
        fogDensity: 0,
        whiteout: 0,
        saturation: 1.0,
        whiteoutColor: WARM_HAZE,
        twilightTint: WHITE_TINT,
        speedLines: 0,
        time: elapsed,
      })

      TOON_GLOBAL_UNIFORMS.uGlobalWhiteout.value = prevWhiteout
      TOON_GLOBAL_UNIFORMS.uGlobalDaylight.value = prevDaylight
      TOON_GLOBAL_UNIFORMS.uToonDirectTwilight.value = prevDirectTwilight

      if (complete && elapsed >= 5.1) {
        const finish = complete
        complete = null
        finish()
      }
      return true
    },
  }
}
