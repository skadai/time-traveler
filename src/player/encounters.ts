import { centerAt, EDGE, elevation } from '../world/course'
import { iceRecovery, type SkiState } from './motion'

export type BodyKind = 'walker' | 'penguin' | 'seal'
interface Body {
  position: { x: number; y: number; z: number }
  visible: boolean
}
const bounds = {
  walker: { radius: .79, height: 1.78 },
  penguin: { radius: .68, height: 1.22 },
  seal: { radius: 1.43, height: .92 },
}

// Bodies live in world coordinates. Test the skis against the actual animated
// positions each physics step, including slope height and jump clearance.
export function collideBody(s: SkiState, kind: BodyKind, body: Body) {
  if (!body.visible || s.recovery > 0) return
  const p = body.position
  const { radius, height } = bounds[kind]
  const ahead = -p.z - s.distance
  if (ahead > radius || ahead < -.18) return
  const x = centerAt(s.distance) + s.x
  const offset = x - p.x
  if (offset ** 2 + ahead ** 2 > radius ** 2 || elevation(x, s.distance) + s.altitude > p.y + height) return

  // Stop short of the body, slide sideways on the snow, then get back up.
  const side = Math.abs(s.x) > EDGE - 1.8 ? -Math.sign(s.x) : (Math.sign(offset) || 1)
  s.distance = Math.min(s.distance, -p.z - radius)
  s.knockback = side * 5
  s.speed = s.sideways = s.lift = s.altitude = s.flipTime = s.twistTime = 0
  s.queuedLip = -1
  s.rampFlight = false
  s.lastHit = undefined
  s.recovery = iceRecovery
  return kind
}
