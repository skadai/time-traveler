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
export type Obstacle = Surface & { radius: number; height: number; clearsAfter?: number }
export const A = -7,
  B = 7,
  START = { x: A, z: -3 },
  FINISH = -424
export const regions = [0, 64, 105, 148, 212, 253, 388]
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
  house(83.7, 105, 8.4, 5, 0.08, B, false),
  house(106.4, 125, 10.7, 7, 0.12, A, false),
  house(106.4, 125, 10.7, 6, 0.12, B, false),
  house(126.7, 144, 10.5, 8, 0.16),
  house(148.6, 166, 9.8, 1, 0.14),
  house(166, 196, 9.8, 9, 0.08, A, false),
  house(166, 196, 9.8, 5, 0.08, B, false),
  house(197.7, 212, 10.15, 3, 0.13),
  house(254, 272, 13, 1, 0.17),
  house(254, 272, 13, 6, 0.17, B, false),
  house(273.7, 292, 12.6, 8, 0.1, B),
  house(293.6, 311, 12, 7, 0.09, B, false),
  house(293.6, 311, 12, 3, 0.09, A, false),
  house(312.6, 328, 11.8, 9, 0.14),
  house(329.6, 349, 12.4, 8, 0.09, A, false),
  house(329.6, 349, 12.4, 2, 0.09, B, false),
  house(350.6, 367, 12.3, 6, 0.13, B),
  house(368.7, 386, 12.7, 4, 0.1, B, false),
  house(368.7, 386, 12.7, 5, 0.1, A, false),
  house(387.7, 407, 13, 3),
  house(408.7, 431, 13, 8, 0.1, A, false),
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
for (const [d, y] of [
  [88, 8.44],
  [99, 8.44],
  [111, 10.74],
  [121, 10.74],
  [265, 13.05],
  [303, 12.04],
  [341, 12.44],
  [378, 12.74],
]) {
  deck(-3.2, 3.2, d - 3.7, d + 3.7, y)
}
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
export const finds = [at(4.4, 42), at(8.7, 93), at(8.3, 116), at(-1.35, 180), at(-8.65, 240)]
export const people = [
  { ...at(-4, 58), role: 'tambour' },
  { ...at(-8.9, 100), role: 'student' },
  { ...at(-5.1, 122), role: 'woman' },
  { ...at(-6.6, 189), role: 'washer' },
  { ...at(-4.25, 242), role: 'groom' },
  { ...at(-5.56, 189.8), role: 'student' },
]
export const kittens = [at(-9.5, 28), at(7.4, 178), at(9.3, 284)]
export const dog = at(6.85, 114.5)
export const chorus = [at(7, 265), at(-7, 303), at(7, 341), at(-7, 378)]
// Ropes come down after each encounter. Leave room on the same roof to turn around.
export const ropes = [61, 103, 124.5, 194, 243.5, 270, 309, 347, 384]
export const returns = [
  at(A, 39),
  at(A, 85.5),
  at(A, 109),
  at(A, 173),
  at(A, 238.5),
  at(A, 258),
  at(B, 297),
  at(A, 333),
  at(B, 372),
  at(A, 381),
]
obstacles.push({ ...dog, radius: 0.48, height: 0.95 })
for (const [i, p] of people.entries())
  obstacles.push({ ...p, radius: 0.55, height: 1.92, clearsAfter: i === 5 ? 3 : i })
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
export const windowAt = at(A, -FINISH)
export const checkpoints = WALKABLE.filter((h) => h[0] === A || !WALKABLE.some((g) => g[0] === A && g[2] === h[2])).map(
  (h) => at(h[0], -h[2] + 2.6),
)
checkpoints.push(at(A, 216), at(A, 232), at(A, 248))
checkpoints.sort((a, b) => b.z - a.z)
