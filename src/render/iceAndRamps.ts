import {
  BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, type Scene,
} from 'three'
import { centerAt, elevation, type Feature } from '../world/course'
import { halfWidth, runOut } from '../world/ramps'

type Point = [number, number, number]

export interface RampSpec {
  distance: number
  lane: number
  runUp: number
}

// Shared hard-cel vertex-colour builder (same crisp ligne-claire idiom as ice-sculpture.ts).
class CelFaces {
  private points: number[] = []
  private colors: number[] = []
  private tint = new Color()

  tri(a: Point, b: Point, c: Point, color: number) {
    this.points.push(...a, ...b, ...c)
    this.tint.setHex(color)
    for (let i = 0; i < 3; i++) this.colors.push(this.tint.r, this.tint.g, this.tint.b)
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: number) {
    this.tri(a, b, c, color)
    this.tri(a, c, d, color)
  }

  mesh(): Mesh | null {
    if (!this.points.length) return null
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: true }))
    g.userData.snowSurface = true
    m.userData.keepMaterial = true
    return m
  }
}

function seeded(seed: number) {
  let s = (Math.floor(seed * 997) ^ 0x9e3779b9) >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 0x100000000
  }
}

function iceSurfacePoint(f: Feature, u: number, v: number, lift: number): Point {
  const dd = f.distance + (v - 0.5) * f.length
  const xx = centerAt(f.distance) + f.x + (u - 0.5) * f.width
  return [xx, elevation(xx, dd, false) + lift, -dd]
}

function addIceChip(
  faces: CelFaces,
  x: number,
  d: number,
  w: number,
  l: number,
  h: number,
  yaw: number,
) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const pt = (lx: number, ld: number, ly: number): Point => {
    const wx = x + lx * c - ld * s
    const wd = d + lx * s + ld * c
    return [wx, elevation(wx, wd, false) + ly, -wd]
  }
  const base: Point[] = [
    pt(-w, -l * 0.6, 0.01),
    pt(w, -l * 0.45, 0.01),
    pt(w * 0.85, l * 0.65, 0.01),
    pt(-w * 0.9, l * 0.55, 0.01),
  ]
  const top: Point[] = [
    pt(-w * 0.55, -l * 0.3, h * 0.85),
    pt(w * 0.62, -l * 0.22, h),
    pt(w * 0.48, l * 0.35, h * 0.72),
    pt(-w * 0.52, l * 0.32, h * 0.64),
  ]
  faces.quad(top[0], top[1], top[2], top[3], 0xdcf7fd)
  const sideColors = [0x4693b5, 0x6fc3dd, 0x2f6f9a, 0x8ad5e8]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    faces.quad(base[i], base[j], top[j], top[i], sideColors[i])
  }
}

// Subdivide a vector ribbon along (u0,v0)->(u1,v1) so it hugs terrain elevation smoothly
// without z-fighting or pixelated grid stair-steps.
function addIceRibbon(
  faces: CelFaces,
  f: Feature,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  halfW: number,
  color: number,
  lift: number,
  steps = 4,
) {
  const du = (u1 - u0) * f.width
  const dv = (v1 - v0) * f.length
  const len = Math.hypot(du, dv)
  if (len < 1e-4) return
  const nu = (-dv / len) * (halfW / f.width)
  const nv = (du / len) * (halfW / f.length)
  for (let s = 0; s < steps; s++) {
    const t0 = s / steps
    const t1 = (s + 1) / steps
    const ua = u0 + (u1 - u0) * t0
    const va = v0 + (v1 - v0) * t0
    const ub = u0 + (u1 - u0) * t1
    const vb = v0 + (v1 - v0) * t1
    faces.quad(
      iceSurfacePoint(f, ua - nu, va - nv, lift),
      iceSurfacePoint(f, ua + nu, va + nv, lift),
      iceSurfacePoint(f, ub + nu, vb + nv, lift),
      iceSurfacePoint(f, ub - nu, vb - nv, lift),
      color,
    )
  }
}

export function addBlueIcePatches(scene: Scene, iceFeatures: Feature[]) {
  if (!iceFeatures.length) return
  const faces = new CelFaces()

  for (const f of iceFeatures) {
    const rand = seeded(f.distance * 1.37 + f.x * 11.3)
    const nx = 6
    const nz = Math.max(10, Math.round(f.length / 1.15))

    // 1. Snow-cut perimeter bevel framing the exact rectangular collision footprint.
    const rimPadU = 0.28 / Math.max(f.width, 1)
    const rimPadV = 0.34 / Math.max(f.length, 1)
    const innerTop = (u: number, v: number) => iceSurfacePoint(f, u, v, 0.056)
    const outerBot = (u: number, v: number) => iceSurfacePoint(f, u, v, -0.01)

    for (let i = 0; i < nx; i++) {
      const u0 = i / nx
      const u1 = (i + 1) / nx
      faces.quad(innerTop(u0, 0), innerTop(u1, 0), outerBot(u1, -rimPadV), outerBot(u0, -rimPadV), 0x2b5d80)
      faces.quad(innerTop(u1, 1), innerTop(u0, 1), outerBot(u0, 1 + rimPadV), outerBot(u1, 1 + rimPadV), 0x89bad2)
    }
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz
      const v1 = (j + 1) / nz
      faces.quad(outerBot(-rimPadU, v0), innerTop(0, v0), innerTop(0, v1), outerBot(-rimPadU, v1), 0x438ead)
      faces.quad(innerTop(1, v0), outerBot(1 + rimPadU, v0), outerBot(1 + rimPadU, v1), innerTop(1, v1), 0x2a5a7d)
    }

    // 2. Clean, continuous vivid glacial-blue ice base plate (no checkerboard noise).
    //    Slightly brighter frost glaze on the outer 1-cell border, deep translucent cyan inside.
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz
      const v1 = (j + 1) / nz
      const isEndRow = j === 0 || j === nz - 1
      for (let i = 0; i < nx; i++) {
        const u0 = i / nx
        const u1 = (i + 1) / nx
        const isEdgeCol = i === 0 || i === nx - 1
        const color = isEndRow || isEdgeCol ? 0x8ad7ea : 0x5ab7d8
        faces.quad(innerTop(u0, v0), innerTop(u1, v0), innerTop(u1, v1), innerTop(u0, v1), color)
      }
    }

    // 3. Razor-sharp vector diagonal Moebius glare-ice reflection slashes & deep-blue core planes.
    //    Clean slanted ribbons read immediately as mirror-slick glare ice from 60m+ away.
    const slashAnchors = [0.16, 0.44, 0.72]
    for (let s = 0; s < slashAnchors.length; s++) {
      const vc = slashAnchors[s] + (rand() - 0.5) * 0.06
      const vStart = Math.max(0.05, vc - 0.14)
      const vEnd = Math.min(0.95, vc + 0.14)
      // Broad deep-blue depth plane paired alongside the bright specular reflection slash
      addIceRibbon(faces, f, 0.10, Math.max(0.05, vStart + 0.05), 0.90, Math.min(0.95, vEnd + 0.05), 0.42, 0x3b85ab, 0.061, 5)
      // Primary crisp white-cyan specular glare slash
      addIceRibbon(faces, f, 0.08, vStart, 0.92, vEnd, 0.24, 0xe2f9ff, 0.065, 5)
      // Thin parallel secondary glint line (signature ligne-claire glass/ice sheen)
      if (vEnd + 0.07 < 0.96) {
        addIceRibbon(faces, f, 0.16, vStart + 0.06, 0.84, vEnd + 0.06, 0.075, 0xf2fdff, 0.067, 4)
      }
    }

    // 4. Crisp geometric fracture web (deep blue-ink cracks + frosty highlight cheek).
    const crackCount = Math.max(3, Math.round(f.length / 4.2))
    for (let k = 0; k < crackCount; k++) {
      const startSide = k % 2 === 0 ? 0.03 : 0.97
      const endSide = 1 - startSide
      let u = startSide
      let v = Math.min(0.92, Math.max(0.08, (k + 0.35 + rand() * 0.35) / crackCount))
      const segs = 4
      for (let s = 0; s < segs; s++) {
        const t = (s + 1) / segs
        const nu = startSide + (endSide - startSide) * t + (s < segs - 1 ? (rand() - 0.5) * 0.12 : 0)
        const nv = Math.min(0.95, Math.max(0.05, v + (rand() - 0.45) * 0.15))
        const width = 0.075 * (1.15 - t * 0.42)
        addIceRibbon(faces, f, u + 0.014, v + 0.007, nu + 0.014, nv + 0.007, width * 0.72, 0xd8f6fd, 0.069, 2)
        addIceRibbon(faces, f, u, v, nu, nv, width, 0x204766, 0.073, 2)
        if (s === 1 || s === 2) {
          const fu = Math.min(0.94, Math.max(0.06, nu + (rand() - 0.5) * 0.34))
          const fv = Math.min(0.95, Math.max(0.05, nv + (rand() > 0.5 ? 1 : -1) * (0.08 + rand() * 0.09)))
          addIceRibbon(faces, f, nu, nv, fu, fv, width * 0.65, 0x2b597c, 0.072, 2)
        }
        u = nu
        v = nv
      }
    }

    // 5. Crisp dark-blue perimeter ink border inside the snow rim so rectangular bounds read unmistakably.
    addIceRibbon(faces, f, 0.015, 0.01, 0.985, 0.01, 0.06, 0x2a5778, 0.070, 5)
    addIceRibbon(faces, f, 0.015, 0.99, 0.985, 0.99, 0.06, 0x2a5778, 0.070, 5)
    addIceRibbon(faces, f, 0.015, 0.01, 0.015, 0.99, 0.055, 0x2a5778, 0.070, 8)
    addIceRibbon(faces, f, 0.985, 0.01, 0.985, 0.99, 0.055, 0x2a5778, 0.070, 8)

    // 6. Small low chipped ice-crust shards tucked along the outer left/right corners
    //    so the ice patch catches bold #3A3550 silhouette ink even at low grazing angles.
    for (const [side, vFrac] of [[-1, 0.16], [1, 0.28], [-1, 0.68], [1, 0.82]] as const) {
      const dd = f.distance + (vFrac - 0.5) * f.length
      const xx = centerAt(f.distance) + f.x + side * (f.width * 0.48 + 0.16)
      addIceChip(faces, xx, dd, 0.24 + rand() * 0.18, 0.32 + rand() * 0.24, 0.13 + rand() * 0.10, rand() * Math.PI)
    }
  }

  const mesh = faces.mesh()
  if (mesh) scene.add(mesh)
}

function addRampChevron(
  faces: CelFaces,
  rampPt: (lat: number, dd: number, lift?: number) => Point,
  apexD: number,
  halfSpan: number,
  backDrop: number,
  bandDepth: number,
  color: number,
  lift: number,
) {
  for (const side of [-1, 1]) {
    const segs = 4
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs
      const t1 = (s + 1) / segs
      const l0 = side * halfSpan * t0
      const l1 = side * halfSpan * t1
      const d0 = apexD - backDrop * t0
      const d1 = apexD - backDrop * t1
      faces.quad(
        rampPt(l0, d0 - bandDepth, lift),
        rampPt(l1, d1 - bandDepth, lift),
        rampPt(l1, d1, lift),
        rampPt(l0, d0, lift),
        color,
      )
    }
  }
}

export function addRampVisuals(scene: Scene, rampList: readonly RampSpec[]) {
  if (!rampList.length) return

  const faces = new CelFaces()
  const stakeMat = new MeshStandardMaterial({ color: 0x7a5036, flatShading: true, roughness: 0.94 })
  const stakeTipMat = new MeshStandardMaterial({ color: 0xd85c38, flatShading: true, roughness: 0.92 })
  const entryStakeGeo = new CylinderGeometry(0.025, 0.036, 0.95, 6)
  const entryTipGeo = new CylinderGeometry(0.032, 0.032, 0.24, 6)

  const nx = 24
  const nz = 36
  const totalW = halfWidth * 2 + 2.0
  for (const ramp of rampList) {
    const { runUp } = ramp
    const totalL = runUp + runOut
    const startD = ramp.distance - runUp
    const rampPt = (lat: number, dd: number, lift = 0.038): Point => {
      const xx = centerAt(dd) + ramp.lane + lat
      return [xx, elevation(xx, dd, true) + lift, -dd]
    }

    // 1. Clean high-resolution kicker surface (bright packed deck + shaded lavender side slopes & backside).
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz
      const v1 = (j + 1) / nz
      const d0 = startD + v0 * totalL
      const d1 = startD + v1 * totalL
      const dm = (d0 + d1) * 0.5
      const offset = dm - ramp.distance

      for (let i = 0; i < nx; i++) {
        const u0 = i / nx
        const u1 = (i + 1) / nx
        const lat0 = (u0 - 0.5) * totalW
        const lat1 = (u1 - 0.5) * totalW
        const latM = (lat0 + lat1) * 0.5
        const absLat = Math.abs(latM)

        const a = rampPt(lat0, d0)
        const b = rampPt(lat1, d0)
        const c = rampPt(lat1, d1)
        const d = rampPt(lat0, d1)

        let color = 0xf4f1ec
        const onDeck = absLat < halfWidth - 0.55
        const onBermSlope = absLat >= halfWidth - 0.55 && absLat < halfWidth + 0.15

        if (offset > 0.12) {
          color = onDeck ? (offset < 1.35 ? 0x878eb5 : 0xa5a9c9) : 0xb8bdd4
        } else if (onDeck) {
          color = 0xf9f6ef
        } else if (onBermSlope) {
          color = latM < 0 ? 0xa9a9ca : 0xdde3ec
        } else {
          color = 0xe8e8ee
        }

        faces.quad(a, b, c, d, color)
      }
    }

    // 2. Vector-crisp takeoff deck cues (zero grid stair-steps):
    //    - Twin carved launch ski-tracks leading straight to the crest
    //    - Crisp directional ochre chevron pointing up to the lip
    //    - Bold ochre takeoff apron + razor-sharp #3A3550 ink lip bar right at d = ramp.distance
    const deckW = halfWidth - 0.52
    for (const side of [-1, 1]) {
      const tLat = side * 0.42
      const trackSteps = 10
      for (let s = 0; s < trackSteps; s++) {
        const d0 = startD + 1.0 + (s / trackSteps) * (runUp - 1.9)
        const d1 = startD + 1.0 + ((s + 1) / trackSteps) * (runUp - 1.9)
        faces.quad(
          rampPt(tLat - 0.11, d0, 0.050),
          rampPt(tLat + 0.11, d0, 0.050),
          rampPt(tLat + 0.11, d1, 0.050),
          rampPt(tLat - 0.11, d1, 0.050),
          0xbac9dc,
        )
      }
    }

    // Clean vector chevron mid-ramp telegraphing the jump direction
    addRampChevron(faces, rampPt, ramp.distance - 2.35, 1.55, 1.35, 0.34, 0xc16a3e, 0.054)

    // Razor-sharp takeoff lip band right at the crest (sand -> rust -> dark ink crest edge)
    const lipBands: Array<[number, number, number]> = [
      [-1.12, -0.70, 0xe9b488],
      [-0.70, -0.22, 0xbf542f],
      [-0.22, 0.06, 0x3a3550],
    ]
    const lipSegs = 8
    for (const [o0, o1, col] of lipBands) {
      for (let s = 0; s < lipSegs; s++) {
        const l0 = -deckW + (s / lipSegs) * (deckW * 2)
        const l1 = -deckW + ((s + 1) / lipSegs) * (deckW * 2)
        faces.quad(
          rampPt(l0, ramp.distance + o0, 0.056),
          rampPt(l1, ramp.distance + o0, 0.056),
          rampPt(l1, ramp.distance + o1, 0.056),
          rampPt(l0, ramp.distance + o1, 0.056),
          col,
        )
      }
    }

    // 3. Sculpted flanking snow rails hugging the launch edges for a bold 3D silhouette from afar.
    for (const side of [-1, 1]) {
      const innerLat = side * (halfWidth - 0.25)
      const outerLat = side * (halfWidth + 0.48)
      const crestLat = side * (halfWidth + 0.08)
      const railSteps = 10
      let prev: Point[] | null = null
      for (let s = 0; s <= railSteps; s++) {
        const t = s / railSteps
        const dd = startD + 1.2 + t * (runUp - 0.8)
        const h = 0.28 * Math.sin(Math.min(1, t) * Math.PI * 0.82)
        const strip: Point[] = [
          rampPt(innerLat, dd, 0.02),
          rampPt(crestLat, dd, 0.04 + h),
          rampPt(outerLat, dd, 0.0),
        ]
        if (prev) {
          const innerCol = side < 0 ? 0xf6f3ec : 0xb5b3d4
          const outerCol = side < 0 ? 0xa3a1c5 : 0xece9e3
          faces.quad(prev[0], strip[0], strip[1], prev[1], innerCol)
          faces.quad(prev[1], strip[1], strip[2], prev[2], outerCol)
        }
        prev = strip
      }
    }

    // Low wooden markers leave the horizon clear of paired flags.
    for (const side of [-1, 1]) {
      const entryD = ramp.distance
      const entryX = centerAt(entryD) + ramp.lane + side * (halfWidth + 0.55)
      const entryY = elevation(entryX, entryD, true)
      const entryStake = new Mesh(entryStakeGeo, stakeMat)
      entryStake.position.set(entryX, entryY + 0.44, -entryD)
      entryStake.rotation.z = -side * 0.08
      const entryTip = new Mesh(entryTipGeo, stakeTipMat)
      entryTip.position.set(entryX + side * 0.03, entryY + 0.84, -entryD)
      entryTip.rotation.z = -side * 0.08
      scene.add(entryStake, entryTip)
    }
  }

  const mesh = faces.mesh()
  if (mesh) scene.add(mesh)
}
