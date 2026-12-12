import { centerAt, EDGE } from '../world/course'
import type { SkiState } from './motion'

export interface SolidProp {
  /** World-space X coordinate */
  x: number
  /** Positive distance down the course (-z) */
  d: number
  /** Horizontal collision radius (m) */
  radius: number
  /** Vertical clearance height (m) */
  height: number
  kind: 'sign' | 'crate'
}

const SKIER_RADIUS = 0.42

/**
 * Smoothly deflects the skier around solid roadside signposts, cairns, flagpoles,
 * and supply crates without clipping through them and without causing a fall.
 * Returns true if a deflection occurred on this physics step.
 */
export function deflectFromProps(s: SkiState, props: readonly SolidProp[]): boolean {
  if (s.recovery > 0) return false
  let deflected = false

  for (let i = 0; i < props.length; i++) {
    const p = props[i]
    const dz = s.distance - p.d
    const minDist = p.radius + SKIER_RADIUS
    if (Math.abs(dz) >= minDist) continue
    if (s.altitude >= p.height) continue

    const curWorldX = centerAt(s.distance) + s.x
    const dx = curWorldX - p.x
    const distSq = dx * dx + dz * dz
    if (distSq >= minDist * minDist) continue

    // Choose a clean lateral escape side away from the prop center (preferring course center near edges)
    let side = dx === 0 ? (s.x > 0 ? -1 : 1) : Math.sign(dx)
    if (Math.abs(s.x) > EDGE - 1.5) side = -Math.sign(s.x)

    // Project directly onto the exact circle perimeter (+1.5 cm margin) so head-on approaches never penetrate
    const clearance = minDist + 0.015
    const reqDx = Math.sqrt(Math.max(0, clearance * clearance - dz * dz))
    const desiredX = p.x - centerAt(s.distance) + side * reqDx
    s.x = Math.max(-EDGE, Math.min(EDGE, desiredX))

    // If course edge prevented full lateral push, resolve remaining overlap along distance
    const postDx = centerAt(s.distance) + s.x - p.x
    const postDistSq = postDx * postDx + dz * dz
    if (postDistSq < clearance * clearance) {
      const reqDz = Math.sqrt(Math.max(0, clearance * clearance - postDx * postDx))
      s.distance = p.d + (dz <= 0 ? -reqDz : reqDz)
    }

    // Gentle carve impulse around the obstacle — no fall, no knockback recovery lock
    const targetSide = side * Math.max(3.4, Math.abs(s.sideways))
    s.sideways = s.sideways * 0.4 + targetSide * 0.6
    s.speed = Math.max(2.6, s.speed * 0.96)
    deflected = true
  }

  return deflected
}
