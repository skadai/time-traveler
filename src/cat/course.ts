// World coordinates: the run heads north (-z). Both drawing and collision use the same survey.
export type HouseOpts = {
  w?: number
  pitch?: number
  n?: number
  chimney?: boolean
  stork?: boolean
  walk?: boolean
  dormer?: boolean
}
export type House = [x: number, z0: number, z1: number, eave: number, opts: HouseOpts]
export type Point = { x: number; z: number }
export type Surface = Point & { y: number }
export type Floor = {
  x0: number
  x1: number
  z0: number
  z1: number
  top: (x: number) => number
  kind: 'roof' | 'deck' | 'stone'
}
export type Obstacle = Surface & { radius: number; height: number }
export const A = -7,
  B = 7,
  START = { x: A, z: -3 },
  FINISH = -284
export const regions = [0, 64, 105, 148, 212, 253]
export const roofOf = (cx: number, eave: number, w = 8, pitch = 0.85) => ({
  hw: w / 2,
  ridge: eave + (w * pitch) / 2,
  top: (x: number) => eave + Math.max(0, w / 2 - Math.abs(x - cx)) * pitch,
})
export function chimneyOf(cx: number, z0: number, z1: number, eave: number, n: number, w = 8, pitch = 0.85) {
  const roof = roofOf(cx, eave, w, pitch)
  const z = z0 + (z1 - z0) * (0.28 + ((n * 37) % 40) / 100),
    x = cx + (n % 2 ? 1 : -1) * w * 0.37
  return { x, z, base: roof.top(x), top: roof.ridge + 1.25 }
}
const house = (start: number, end: number, y: number, n: number, pitch = 0.17, side = A, chimney = true): House => [
  side,
  -end,
  -start,
  y,
  { n, pitch, w: 8, stork: n === 3, chimney },
]
export const WALKABLE: House[] = [
  house(-2, 16, 9, 0),
  house(17.6, 34, 9.2, 3),
  house(35.5, 63, 9, 5, 0.12, A, false),
  house(35.5, 63, 9, 4, 0.12, B, false),
  house(64.5, 82, 8.7, 6),
  house(83.7, 105, 8.4, 2, 0.08, A, false),
  house(106.4, 125, 10.7, 7, 0.12, A, false),
  house(126.7, 144, 10.5, 8, 0.16),
  house(148.6, 166, 9.8, 1, 0.14),
  house(166, 196, 9.8, 9, 0.08, A, false),
  house(166, 196, 9.8, 5, 0.08, B, false),
  house(197.7, 212, 10.15, 3, 0.13),
  house(254, 272, 13, 1, 0.17),
  house(273.7, 291, 13, 8, 0.1, A, false),
]
export const floors: Floor[] = [],
  obstacles: Obstacle[] = []
for (const [x, z0, z1, eave, o] of WALKABLE) {
  const { w = 8, pitch = 0.85, n = 0 } = o,
    r = roofOf(x, eave, w, pitch)
  floors.push({ x0: x - w / 2, x1: x + w / 2, z0, z1, top: r.top, kind: 'roof' })
  if (o.chimney) {
    const c = chimneyOf(x, z0, z1, eave, n, w, pitch)
    obstacles.push({ x: c.x, z: c.z, y: c.base, radius: 0.69, height: c.top - c.base + (o.stork ? 1.3 : 0) })
  }
}
function deck(x0: number, x1: number, start: number, end: number, y: number, kind: Floor['kind'] = 'deck') {
  floors.push({ x0, x1, z0: -end, z1: -start, top: () => y, kind })
}
// A pair of timber crossings on each bank, a low-risk left bypass and a rising bell gallery.
deck(-3.2, 3.2, 36, 46, 9.06)
deck(-3.2, 3.2, 48, 60, 9.06)
deck(-11, -8.2, 142, 150, 10.33)
deck(-3.2, 3.2, 168, 193, 9.85)
for (let i = 0; i < 5; i++) {
  const x = A + [0, 1.35, -0.85, 1.1, 0][i]
  deck(x - 3.8, x + 3.8, 213.4 + 8 * i, 220 + 8 * i, 10.94 + i * 0.56, 'stone')
}
export function floorAt(x: number, z: number): Floor | undefined {
  return floors.find((f) => x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1)
}
export function height(x: number, z: number) {
  return floorAt(x, z)?.top(x) ?? 0
}
function at(x: number, d: number): Surface {
  return { x, z: -d, y: height(x, -d) }
}
export const finds = [at(4.4, 42), at(-9.25, 94), at(-4.75, 118), at(-1.35, 180), at(-8.65, 240)]
export const people = [
  { ...at(-4, 58), role: 'tambour' },
  { ...at(-10.25, 96), role: 'student' },
  { ...at(-3.75, 120), role: 'woman' },
  { ...at(-3.7, 184), role: 'washer' },
  { ...at(-4.25, 242), role: 'groom' },
  { ...at(-4.6, 184.6), role: 'student' },
]
for (const p of people) obstacles.push({ ...p, radius: 0.55, height: 1.92 })
for (const [x, d, radius] of [
  [0.1, 182, 0.29],
  [-3.35, 239, 0.39],
  [-10.9, 117, 0.18],
  [-3.25, 143, 0.18],
  [-10.9, 211, 0.18],
]) {
  obstacles.push({ ...at(x, d), radius, height: 4 })
}
export const patrol = (time: number) => at(A + Math.sin(time * 1.5) * 2.9, 88)
export const windowAt = at(A, 284)
export const checkpoints = WALKABLE.filter((h) => h[0] === A).map((h) => at(A, -h[2] + 2.6))
checkpoints.splice(-2, 0, at(A, 216), at(A, 232), at(A, 248))
