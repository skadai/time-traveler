import { features, type Feature } from '../world/course'
import type { SkiState } from './motion'

// The collision hull extends 20 cm past either side of a solid obstacle.
const solids = features.filter(f => f.kind === 'crate' || f.kind === 'ridge')
export function createClosePassJudge() {
  const resolved = new Set<Feature>()
  let tracking: Feature | undefined
  let closest = Infinity
  let clean = true
  function reset() {
    resolved.clear()
    tracking = undefined
  }
  function update(s: SkiState): boolean {
    if (tracking && s.distance > tracking.distance + tracking.length / 2) {
      resolved.add(tracking)
      tracking = undefined
      return clean && closest <= .9
    }
    if (!tracking) {
      tracking = solids.find(f => Math.abs(s.distance - f.distance) <= f.length / 2 && !resolved.has(f))
      if (!tracking) return false
      closest = Infinity
      clean = true
    }
    const gap = Math.abs(s.x - tracking.x) - (tracking.width / 2 + .2)
    closest = Math.min(closest, gap)
    if (s.lastHit === tracking || gap <= 0 || s.altitude > .03 || s.speed < 8) clean = false
    return false
  }
  return { update, reset }
}
