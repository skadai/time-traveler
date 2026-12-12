import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { Paint } from './paint'

type Point = [number, number, number]
type Row = [number, number, number, number?, number?]

function surface(p: Paint, c: number, positions: number[], count: number, open = false) {
  const indices: number[] = []
  for (let j = 0; j < positions.length / 3 - count; j++) {
    if (open && j % count === count - 1) continue
    const k = j % count === count - 1 ? j + 1 - count : j + 1
    indices.push(j, k, j + count, k, k + count, j + count)
  }
  // Closed ends matter on bent elbows and knees seen from below.
  if (!open) {
    const end = positions.length / 3 - count
    for (let i = 1; i < count - 1; i++) {
      indices.push(0, i + 1, i, end, end + i, end + i + 1)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  p.part(geo.toNonIndexed(), c, 0, 0, 0, 1, 1, 1)
}

// The hem ripples more than the waist. A nonzero opening leaves the front
// unstitched so a cloak can sit over a second costume.
export function tailor(p: Paint, c: number, rows: Row[], fold = 0, segments = 18, opening = 0) {
  const pos: number[] = []
  rows.forEach(([y, w, d, x = 0, z = 0], j) => {
    for (let i = 0; i < segments; i++) {
      const a = opening + i * (Math.PI * 2 - opening * 2) / (opening ? segments - 1 : segments)
      const f = 1 + fold * (1 - j / rows.length) * Math.cos(7 * a + j * .17)
      pos.push(x + Math.sin(a) * w * f, y, z + Math.cos(a) * d * f)
    }
  })
  surface(p, c, pos, segments, opening > 0)
}

// A single continuous strip, with the section normal parallel-transported
// along the bend. Width and thickness are independent for belts and cuffs.
export function sweep(p: Paint, c: number, path: Point[], radii: number[], depth = 1, segments = 8) {
  const pts = path.map(v => new Vector3(...v))
  const pos: number[] = []
  const tangent = new Vector3(), across = new Vector3(), normal = new Vector3(0, 0, 1)
  const tmp = new Vector3()
  for (let j = 0; j < pts.length; j++) {
    tangent.subVectors(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)]).normalize()
    if (Math.abs(tangent.dot(normal)) > .98) normal.set(0, 1, 0)
    across.crossVectors(tangent, normal).normalize()
    normal.crossVectors(across, tangent)
    for (let i = 0; i < segments; i++) {
      const a = i * Math.PI * 2 / segments
      tmp.copy(pts[j]).addScaledVector(across, radii[j] * Math.sin(a))
        .addScaledVector(normal, radii[j] * depth * Math.cos(a))
      pos.push(tmp.x, tmp.y, tmp.z)
    }
  }
  surface(p, c, pos, segments)
}

export function seam(p: Paint, c: number, size: number, ...path: Point[]) {
  const radius = size / 2
  sweep(p, c, path, path.map(() => radius), 1, 6)
}
