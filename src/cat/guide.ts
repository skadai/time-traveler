// Waypoints are shared by the pocket map and the gold trail on the tiles.
import { A, B, chorus, kittens, finds, patrol, floors, type Point } from './course'
import type { Run } from './run'
import { t } from '../core/language'
import { names, tokens } from './text'

export function path(r: Run) {
  const q = r.quest,
    d = -r.z,
    dest = r.target,
    carrying = r.bag[q]
  const route: Point[] = []
  const step = (x: number, dist: number) => route.push({ x, z: -dist })
  // Connect each roof to the centre of a safe crossing, including the return trip.
  if (q < 3) {
    const [out, back] = [
      [41, 54],
      [88, 99],
      [111, 121],
    ][q]
    const crossing = carrying ? back : out
    const from = carrying ? B : A,
      to = -from
    // Luc can accept the drumstick while the cat is still on the first bridge.
    // Only the left bank continues north to Poster Street.
    if (q === 1 && d <= 63 && r.x > -3) {
      const at = d < 47 ? Math.min(45, Math.max(37, d)) : Math.min(59, Math.max(49, d))
      if (at !== d && r.x >= 3) step(B, at)
      step(A, at)
      step(A, out)
      step(3.5, out)
    } else if (r.x * Math.sign(to) < 3) {
      if (r.x * Math.sign(from) >= 3) {
        if (d < crossing - 2.3 || d > crossing + 2.3) step(from, crossing)
      } else if (Math.abs(d - crossing) > 3.7) {
        // Already on a different bridge. Finish traversing it instead of pointing into water.
        step(Math.sign(to) * 3.5, d)
        return [...route, dest]
      }
      step(Math.sign(to) * 3.5, crossing)
    }
  } else if (q === 3 && d < 170) step(A, 173)
  else if (q === 4 && d < 231) step(A, 232)
  else if (q >= 5 && q < 5 + chorus.length) {
    const from = -dest.x
    if (r.x * Math.sign(from) > 3 && Math.abs(dest.z - r.z) > 2.3) step(from, -dest.z)
  }
  return [...route, dest]
}

export function destination(r: Run) {
  const q = r.quest
  if (q < 5) return t(...(r.bag[q] ? names[q] : tokens[q]))
  if (q < 9) return t('Choir ', '合唱 ') + (q - 4) + '/4'
  return t('Attic', '阁楼')
}

const gold = '#ffd47b'
export function drawMap(canvas: HTMLCanvasElement, r: Run) {
  const c = canvas.getContext('2d')!
  const w = 180,
    h = 174
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  const x = (v: number) => 90 + v * 6.35,
    y = (v: number) => Math.max(64, Math.min(130, 95 + (r.z - r.target.z) * 3.5)) + (v - r.z) * 3.65
  c.fillStyle = '#15172aff'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#24435a'
  c.fillRect(x(-2.8), 0, 35.56, h)
  for (let i = 0; i < 10; i++) {
    c.fillStyle = '#59809266'
    c.fillRect(80 + (i % 3) * 5, i * 21 + ((-r.z * 3.65) % 21) - 21, 8, 1.3)
  }
  for (const f of floors) {
    if (y(f.z1) < 0 || y(f.z0) > h) continue
    c.fillStyle = f.kind === 'deck' ? '#aa7952' : f.kind === 'stone' ? '#8e7776' : '#774c48'
    c.strokeStyle = f.kind === 'deck' ? '#ffd595' : '#c48e7d'
    c.lineWidth = 1.3
    const box = [x(f.x0), y(f.z0), x(f.x1) - x(f.x0), y(f.z1) - y(f.z0)] as const
    c.fillRect(...box)
    c.strokeRect(...box)
    if (f.kind === 'roof') {
      c.fillStyle = '#ffdab828'
      c.fillRect(box[0], box[1], box[2] / 2, box[3])
    }
  }
  const dot = (p: Point, size: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x(p.x), y(p.z), size, 0, Math.PI * 2)
    c.fill()
  }
  for (const [i, p] of kittens.entries()) {
    if (r.rescued[i]) continue
    dot(p, 9, '#143441')
    dot(p, 6, '#89f7db')
    for (const sign of [-1, 1]) dot({ x: p.x + 0.61 * sign, z: p.z - 1.2 }, 2.66, '#89f7db')
  }
  dot(patrol(r.time), 6, '#fc5349')
  for (const [i, p] of finds.entries()) if (!r.bag[i]) dot(p, 3.3, gold)
  c.beginPath()
  c.moveTo(x(r.x), y(r.z))
  for (const p of path(r)) c.lineTo(x(p.x), y(p.z))
  c.lineWidth = 3.5
  c.strokeStyle = gold
  c.setLineDash([3.5, 4])
  c.stroke()
  c.setLineDash([])
  const p = r.target,
    py = y(p.z)
  c.save()
  c.translate(x(p.x), Math.min(h - 13, Math.max(13, py)))
  c.lineWidth = 2
  c.strokeStyle = '#4e221b'
  c.fillStyle = gold
  c.beginPath()
  c.moveTo(0, -11)
  c.lineTo(9, 0)
  c.lineTo(0, 11)
  c.lineTo(-9, 0)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#522f19'
  c.font = 'bold 13px system-ui'
  c.textAlign = 'center'
  c.fillText(py < 10 ? '↑' : py > h - 10 ? '↓' : r.bag[r.quest] ? '!' : '♪', 0, 4)
  c.restore()
  dot(r, 9.5, '#14182b')
  dot(r, 7, '#fffbe0')
  c.translate(x(r.x), y(r.z))
  c.rotate(-r.yaw)
  c.fillStyle = '#fffbe0'
  c.beginPath()
  c.moveTo(0, -16)
  c.lineTo(5, -8)
  c.lineTo(-5, -8)
  c.fill()
}
