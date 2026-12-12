import { t } from '../core/language'
import { lipHeight, ramps, runOut } from './ramps'
import { ACTS } from '../story/acts'

// Metres along the playable graybox. Five narrative miles are compressed to this length.
export const LENGTH = 1600
export const EDGE = 12

// Give each tutorial cue about two seconds of approach at normal cruise speed.
const tutorialOffsets: Record<string, number> = { 'tutorial.steer': 4, 'tutorial.jump': 0, 'tutorial.brake': -3 }
export const tutorialGates = ACTS[0].triggers
  .filter(cue => cue.id in tutorialOffsets)
  .map(cue => ({ id: cue.id, distance: cue.at * LENGTH + 28, x: tutorialOffsets[cue.id] }))

export function centerAt(distance: number) {
  return 6 * Math.sin(distance / 70) + 9 * Math.sin(distance / 153)
}


// Rounded, asymmetric bowls. The uphill shoulder feeds the next lip.
export const bowls = [[112,177,217,12],[466,520,566,9],[596,626,652,6],[746,812,854,13],[1008,1050,1085,7],[1384,1448,1520,12]]
export function relief(d:number){
  for(const [start,bottom,end,drop] of bowls){
    if(d<=start||d>=end)continue
    const t=d<=bottom?(d-start)/(bottom-start):(end-d)/(end-bottom)
    return -drop*t*t*(3-2*t)
  }
  return 0
}
export function elevation(x: number, distance: number, includeRamp = true) {
  const ramp = includeRamp && ramps.find(r => distance > r.distance - r.runUp && distance < r.distance + runOut)
  const lip = ramp ? lipHeight(distance - ramp.distance, x - centerAt(distance) - ramp.lane, ramp) : 0
  return relief(distance) + lip - 0.025 * distance + 1.6 * Math.sin(distance / 47) + 0.65 * Math.cos(distance / 17 + x / 19)
    + 0.24 * Math.sin(distance / 8 - x / 11) + 0.002 * Math.min(x * x, 600)
}

export interface Feature {
  kind: 'ridge' | 'crate' | 'powder' | 'ice' | 'crevasse'
  x: number
  distance: number
  width: number
  length: number
  height: number
}

export const stormStart = ACTS[4].range[0] * LENGTH
export const whiteoutStart = ACTS[5].range[0] * LENGTH

export const features: Feature[] = []
// Keep takeoffs, landings, the rescue fork and the final approach clear.
function hazard(kind: Feature['kind'], distance: number, x: number, width = 5, length = 1.8) {
  const height = kind === 'crate' ? .95 : kind === 'ridge' ? .55 : .05
  features.push({ kind, distance, x, width, length, height })
}
hazard('powder', 126, 6, 5, 12)
hazard('ridge', 178, -2)
hazard('ridge', 306, 2)
hazard('powder', 365, -4, 5, 10)
hazard('ridge', 415, -1)
hazard('crate', 451, 1.1, 1.6)
hazard('crate', 513, -1.5, 1.6)
hazard('crate', 589, -3, 1.6)
hazard('crevasse', 720, -1, 5, 3)
hazard('crevasse', 863, 1, 5, 3)
hazard('crevasse', 995, -1, 5, 3)

// Give each hazard a clear run-in and leave the centre lane open for the guide dog.
const stormFeatures: Feature[] = []
for (let d = stormStart + 56, i = 0; d < LENGTH - 85; i++) {
  const whiteout = d >= whiteoutStart
  const powder = whiteout || i % 3 === 2
  const f: Feature = { distance: d, x: i % 2 ? -6 : 6, kind: powder ? 'powder' : 'ridge',
    width: 5, length: powder ? 12 : 2, height: powder ? .05 : .55 }
  stormFeatures.push(f)
  d += whiteout ? 84 : 72
}
features.push(...stormFeatures)

// Alternate safe shoulders. The gaps leave room to change line before
// the next hazard, and each blue sheet can also be cleared at cruising speed.
for (const [distance, x, width, length] of [
  [148, .7, 5, 5], [262, -1, 6, 5], [342, 1.5, 7, 5],
  [479, -.7, 6, 5], [768, 1.8, 7, 5], [814, -.8, 6, 5],
  [951, .9, 6, 5], [1052, -1.3, 6, 5], [1240, .9, 6, 5],
]) features.push({ kind: 'ice', distance, x, width, length, height: .05 })
features.sort((a, b) => a.distance - b.distance)

export function iceOffset(f: Feature, d: number) {
  return f.x + centerAt(f.distance) - centerAt(d)
}

export function stormWarning(distance: number) {
  if (distance < stormStart) return ''
  const range = distance < whiteoutStart ? 36 : 20
  const f = stormFeatures.find(f => {
    const ahead = f.distance - f.length / 2 - distance
    return ahead >= 0 && ahead <= range
  })
  if (!f) return ''
  const obstacle = f.kind === 'ridge' ? t('Ridge','雪脊') : t('Deep snow','深雪')
  return t(obstacle + (f.x < 0 ? ' left' : ' right') + ' · Keep centre',
    (f.x < 0 ? '左侧' : '右侧') + obstacle + ' · 中间可通行')
}

// Cross-section of a transverse fissure at a world-space x. A tapered tip leaves
// a skiable shelf on the opposite side. Rendering and fall detection share it.
export function riftSection(f: Feature, x: number) {
  const u = (x - centerAt(f.distance) - f.x) * (f.x < 0 ? -1 : 1)
  const span = Math.max(0, Math.min(1, (u + 3.5) / 5, (66 - u) / 12))
  const centre = f.distance + .10 * Math.min(66, Math.max(-4, u)) + 1.2 * Math.sin(u * .41)
  const half = span * (2.5 + .85 * Math.sin(u * .65) + .5 * Math.cos(u * 1.3))
  return { near: centre - half, far: centre + half, depth: span * (5.8 + 1.1 * Math.cos(u * .48)) }
}
