import { Mesh, Vector3, type Scene } from 'three'
import { elevation } from './course'

// The rendered snow is triangular, sometimes several cm above or below the
// analytic slope. Bucket static world-space triangles once for paw contacts.
export function snowContact(scene: Scene) {
  const buckets = new Map<number, Array<(x: number, d: number) => number>>()
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  const cell = (v: number) => Math.floor(v / 3)
  for (const mesh of scene.children) {
    if (!(mesh instanceof Mesh) || !mesh.geometry.userData.snowSurface) continue
    const { index, attributes: { position } } = mesh.geometry
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      a.fromBufferAttribute(position, index ? index.getX(i) : i)
      b.fromBufferAttribute(position, index ? index.getX(i+1) : i+1)
      c.fromBufferAttribute(position, index ? index.getX(i+2) : i+2)
      const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x)
      if (x0 > 33 || x1 < -33) continue
      const d0 = -Math.max(a.z, b.z, c.z), d1 = -Math.min(a.z, b.z, c.z)
      const ax = a.x, ay = a.y, az = a.z
      b.sub(a)
      c.sub(a)
      const bx = b.x, by = b.y, bz = b.z, cx = c.x, cy = c.y, cz = c.z
      const det = bx*cz - bz*cx
      if (Math.abs(det) < 1e-8) continue
      const height = (x: number, d: number) => {
        if (x < x0 || x > x1 || d < d0 || d > d1) return -Infinity
        const u = ((x-ax)*cz + (d+az)*cx) / det
        const v = (-(d+az)*bx - (x-ax)*bz) / det
        return u >= -1e-6 && v >= -1e-6 && u+v <= 1.000001 ? ay + by*u + cy*v : -Infinity
      }
      for (let x=cell(x0); x<=cell(x1); x++) for (let z=cell(d0); z<=cell(d1); z++) {
        const id = z*256 + x
        if (!buckets.has(id)) buckets.set(id, [])
        buckets.get(id)!.push(height)
      }
    }
  }
  return (x: number, d: number) => {
    const candidates = buckets.get(cell(d)*256 + cell(x))
    let y = -Infinity
    if (candidates) for (const sample of candidates) y = Math.max(y, sample(x, d))
    return Number.isFinite(y) ? y : elevation(x, d)
  }
}
