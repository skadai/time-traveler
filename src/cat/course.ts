// The rooftop route through Petite France as pure data: collision boxes, roof heightfields and
// the places where things happen. town.ts dresses it; run.ts moves the cat over it.
export type Solid = { x0: number, x1: number, z0: number, z1: number, bottom: number, top: (x: number, z: number) => number, kind: 'box' | 'roof' }
export type Pad = { top: number, z0: number, z1: number }
export type HouseOpts = { w?: number, pitch?: number, n?: number, chimney?: boolean, stork?: boolean, walk?: boolean, dormer?: boolean }
export type House = [x: number, z0: number, z1: number, eave: number, opts: HouseOpts]

// Row A (x -7) on the left bank and row B (x +7) on the right; the canal runs between x -3 and 3 towards -z.
export const A = -7, B = 7
export const WALKABLE: House[] = [
  [A, -10, .5, 7, { n: 0 }], [A, -19, -11.2, 7.5, { n: 3 }], [A, -29, -21, 9.6, { n: 5, stork: true }],
  [A, -40, -30.5, 6.6, { n: 2 }], [A, -52, -43, 7, { n: 7 }],
  [A, -66, -58, 7.5, { n: 4 }], // the drummer's house; the 6 m gap before it needs a big jump
  [B, -42, -30, 7, { n: 1 }], [B, -53, -44, 7.3, { n: 6 }], [B, -64, -54.6, 8, { n: 8 }],
  [A, -139, -123, 10.5, { n: 9, chimney: false }], // Rouget's house
  [A, -122, -111.5, 8.6, { n: 2 }],
]
export const PLANKS: [z: number, y: number][] = [[-48.5, 7.6], [-60.2, 7.95]]
export const BALCONY = { x0: -3, x1: -1.7, z0: -63.5, z1: -59.5, y: 4.8 }
// Chimney stacks a sprint hop apart: 8.2 m/s for 0.6 s is one beat at 100 BPM.
export const STACK_TOPS = [8.6, 8.9, 9.2, 8.9, 9.4, 9.7, 9.4, 9.9, 10.2]
export const STACK_START = -67.4, STACK_STEP = 4.9
export const SILL = { x0: -3.6, x1: -2.4, z0: -132.2, z1: -129.8, y0: 10.3, y1: 10.6 }
export const STICK = { x: B, y: 7.3 + 4 * .85 + .35, z: -49.5 }
export const DRUMMER = { x: -2.35, y: 5.6, z: -61.5 }
export const WINDOW = { x: -3, y: 10.6, z: -131 }
export const START = { x: A, z: -2 }
export const CHECKPOINTS = [-30.6, -44, -58.5, -80, -97, -112]

export function roofOf(cx: number, eave: number, w = 8, pitch = .85) {
  const hw = w / 2
  return { hw, ridge: eave + hw * pitch, top: (x: number) => eave + Math.max(0, hw - Math.abs(x - cx)) * pitch }
}
export function chimneyOf(cx: number, z0: number, z1: number, eave: number, n: number, w = 8, pitch = .85) {
  const { hw, ridge } = roofOf(cx, eave, w, pitch)
  const z = z0 + (z1 - z0) * (.3 + ((n * 37) % 40) / 100), x = cx + (n % 2 ? 1.1 : -1.1)
  return { x, z, base: eave + (hw - Math.abs(x - cx)) * pitch, top: ridge + 1.25 }
}

export function makeCourse() {
  const solids: Solid[] = [], pads: Pad[] = []
  const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => solids.push({ x0, x1, z0, z1, bottom: y0, top: () => y1, kind: 'box' })
  for (const [cx, z0, z1, eave, o] of WALKABLE) {
    const w = o.w ?? 8, pitch = o.pitch ?? .85, roof = roofOf(cx, eave, w, pitch)
    solids.push({ x0: cx - roof.hw, x1: cx + roof.hw, z0, z1, bottom: 0, kind: 'roof', top: roof.top })
    if (o.chimney !== false) { const c = chimneyOf(cx, z0, z1, eave, o.n ?? 0, w, pitch); box(c.x - .45, c.x + .45, c.z - .45, c.z + .45, c.base - .6, c.top) }
  }
  for (const [z, y] of PLANKS) box(-3.6, 3.6, z - .22, z + .22, y - .18, y)
  box(BALCONY.x0, BALCONY.x1, BALCONY.z0, BALCONY.z1, BALCONY.y - .2, BALCONY.y)
  STACK_TOPS.forEach((y, i) => {
    const z1 = STACK_START - i * STACK_STEP, z0 = z1 - 3
    box(A - 1.1, A + 1.1, z0, z1, 0, y); pads.push({ top: y, z0, z1 })
  })
  box(SILL.x0, SILL.x1, SILL.z0, SILL.z1, SILL.y0, SILL.y1)
  return { solids, pads }
}

/** Highest walkable top under (x, z) that is not above maxY. */
export function surfaceAt(solids: Solid[], x: number, z: number, maxY: number) {
  let best: number | null = null
  for (const s of solids) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue
    const top = s.top(x, z); if (top <= maxY && (best === null || top > best)) best = top
  }
  return best
}
/** Top of a solid that blocks a cat standing at height y, or 0. */
export function blockedAt(solids: Solid[], x: number, z: number, y: number) {
  const r = .18
  for (const s of solids) {
    if (x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r) continue
    const top = s.top(Math.min(s.x1, Math.max(s.x0, x)), z)
    if (top > y + .38 && s.bottom < y + .3) return top
  }
  return 0
}
