import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage,
  Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, Sphere, Vector3, type Scene,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { centerAt, elevation, features, LENGTH, stormStart, tutorialGates, whiteoutStart } from './course'
import { ACTS, environmentAt } from '../story/acts'
import type { SolidProp } from '../player/deflect'

export const navigationSolids: SolidProp[] = []

const hazards = features.filter(f => f.kind === 'crevasse' || f.kind === 'ridge' || f.kind === 'crate' || f.kind === 'ice')
const rifts = hazards.filter(f => f.kind === 'crevasse')

// Steer the old supply route around the solid obstacles and onto the shallow
// end of each fissure. Ease into the turn well before the lip is in view.
export function routeOffset(d: number) {
  const wander = .57 * Math.sin(d / 19) + .34 * Math.sin(d / 7.6)
  let x = wander
  for (const f of hazards) {
    const gap = Math.abs(d - f.distance)
    const rift = f.kind === 'crevasse'
    const radius = rift ? 48 : f.kind === 'ice' ? 36 : 27
    if (gap >= radius) continue
    const side = f.x < 0 ? 1 : -1
    const clear = rift ? 6.4 : Math.max(0, f.width/2 + 1.55 - Math.abs(f.x))
    // A distant obstacle must not mask an upcoming turn around a fissure.
    if (clear === 0) continue
    const blend = .5 + .5 * Math.cos(Math.PI * gap / radius)
    x += (side * clear - wander) * blend
  }
  return x
}

export function sledgeTracks(from: number, until: number, offset: (d: number) => number, weathered = false) {
  const positions: number[] = [], indices: number[] = []
  const steps = Math.ceil((until - from) / .65)
  for (let i = 0; i <= steps; i++) {
    const d = from + (until - from) * i / steps
    const x = centerAt(d) + offset(d)
    // Wind fills in short stretches between the snow cairns.
    const wear = weathered ? Math.sin(d * .155) + .5 * Math.sin(d * .384) : 0
    const width = weathered ? .067 + .016 * wear : .05
    for (const side of [-1,1]) {
      const rail = x + .4 * side
      for (const edge of [rail-width, rail+width]) {
        positions.push(edge, elevation(edge, d) + .055, -d)
      }
    }
    if (i === 0 || wear < -1.13) continue
    for (const side of [0, 2]) {
      const a = (i-1) * 4 + side
      indices.push(a, a+1, a+4, a+1, a+5, a+4)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new Mesh(geometry, new MeshStandardMaterial({ name: 'track', color: weathered ? 0xa5b3c8 : 0xbdc9d6, roughness: 1 }))
}

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function normalizePiece(geo: BufferGeometry): BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  if (g.attributes.uv) g.deleteAttribute('uv')
  g.computeVertexNormals()
  return g
}

// Sculpt a bevelled, slightly irregular cut-snow block so every stacked course
// catches sunlit #F4F1EC snow ledges above #B9B4D6 lavender faces and crisp seam lines.
function cutSnowBlock(w: number, h: number, l: number, seed: number): BufferGeometry {
  const g = new BoxGeometry(w, h, l, 2, 1, 2).toNonIndexed()
  const pos = g.attributes.position
  const topTaper = 0.81 + hash(seed + 1.3) * 0.07
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    let y = pos.getY(i)
    let z = pos.getZ(i)
    const upper = y > 0 ? 1 : 0
    const shrink = upper ? topTaper : 1.03
    const cornerKey = Math.round(x * 13) * 31 + Math.round(y * 17) * 19 + Math.round(z * 11) * 7
    const jx = (hash(seed + cornerKey * 0.13) - 0.5) * 0.055 * w
    const jy = (hash(seed + cornerKey * 0.29) - 0.5) * 0.065 * h
    const jz = (hash(seed + cornerKey * 0.47) - 0.5) * 0.055 * l
    // Gently crown the top snow ledge so low polar sun lights each tier's upper bevel
    const crown = upper && Math.abs(x) < w * 0.22 && Math.abs(z) < l * 0.22 ? h * 0.18 : 0
    x = x * shrink + jx
    y = y + jy + crown
    z = z * shrink + jz
    pos.setXYZ(i, x, y, z)
  }
  if (g.attributes.uv) g.deleteAttribute('uv')
  g.computeVertexNormals()
  return g
}

// Multi-tier expedition snow cairn (1912 polar cut-block beacon):
// soft wind-drifted snow apron + 4 interlocking snow-block courses + wind-worn cornice cap.
function createCairnGeometry(variant: number): BufferGeometry {
  const pieces: BufferGeometry[] = []
  const baseSeed = 1912 + variant * 73

  // 1. Softly tapered wind-drifted snow skirt sunk below y=0 so the cairn settles cleanly on slopes.
  const plinth = new CylinderGeometry(0.68, 1.32, 0.36, 8, 1)
  const pPos = plinth.attributes.position
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i)
    const y = pPos.getY(i)
    const z = pPos.getZ(i)
    const ang = Math.atan2(z, x)
    const drift = 1 + 0.10 * Math.sin(ang * 2 + baseSeed) + 0.06 * Math.cos(ang * 3 - variant)
    const tail = x > 0 ? 1.09 : 0.97
    const upper = y > 0
    pPos.setXYZ(i, x * drift * tail, upper ? 0.18 : -0.20, z * drift)
  }
  pieces.push(normalizePiece(plinth))
  plinth.dispose()

  // 2. Interlocking hand-sawn snow block courses tapering to ~1.72 m height.
  const courses: Array<{
    y: number
    h: number
    blocks: Array<[number, number, number, number, number]> // [ox, oz, w, l, yaw]
  }> = variant === 0
    ? [
        {
          y: 0.34, h: 0.35,
          blocks: [
            [-0.36, 0.04, 0.72, 1.06, 0.06],
            [0.36, -0.04, 0.70, 1.02, -0.05],
          ],
        },
        {
          y: 0.67, h: 0.34,
          blocks: [
            [-0.03, -0.29, 1.16, 0.56, 0.04],
            [0.04, 0.28, 1.12, 0.56, -0.04],
          ],
        },
        {
          y: 0.99, h: 0.33,
          blocks: [
            [-0.24, 0.02, 0.50, 0.84, -0.05],
            [0.24, -0.02, 0.50, 0.82, 0.07],
          ],
        },
        {
          y: 1.29, h: 0.30,
          blocks: [[0.02, -0.01, 0.76, 0.68, 0.14]],
        },
      ]
    : [
        {
          y: 0.34, h: 0.36,
          blocks: [
            [0.0, -0.32, 1.32, 0.62, -0.04],
            [-0.04, 0.30, 1.26, 0.60, 0.05],
          ],
        },
        {
          y: 0.68, h: 0.34,
          blocks: [
            [-0.31, -0.02, 0.62, 0.96, 0.06],
            [0.31, 0.03, 0.60, 0.94, -0.07],
          ],
        },
        {
          y: 1.00, h: 0.32,
          blocks: [
            [0.02, -0.21, 0.94, 0.44, -0.04],
            [-0.02, 0.22, 0.90, 0.44, 0.06],
          ],
        },
        {
          y: 1.30, h: 0.30,
          blocks: [[-0.02, 0.02, 0.72, 0.66, -0.18]],
        },
      ]

  let blockIdx = 0
  for (const course of courses) {
    for (const [ox, oz, w, l, yaw] of course.blocks) {
      const blk = cutSnowBlock(w, course.h, l, baseSeed + blockIdx * 11.7)
      blk.rotateY(yaw)
      blk.translate(ox, course.y, oz)
      pieces.push(blk)
      blockIdx++
    }
  }

  // 3. Wind-sculpted rounded cap block crowning the cairn.
  const cap = new CylinderGeometry(0.18, 0.39, 0.28, 7, 1)
  cap.scale(1.08, 1, 0.92)
  cap.rotateZ(variant === 0 ? -0.07 : 0.06)
  cap.translate(variant === 0 ? 0.03 : -0.02, 1.56, 0.01)
  pieces.push(normalizePiece(cap))
  cap.dispose()

  const merged = mergeGeometries(pieces, false)!
  for (const p of pieces) p.dispose()
  merged.computeVertexNormals()
  return merged
}

interface CairnApex {
  d: number
  x: number
  apexY: number
  tip: Vector3
  axis: Vector3
  storm: boolean
}

function addCairns(scene: Scene): CairnApex[] {
  const distances: number[] = []
  for (let d = 37; d < LENGTH - 12;) {
    if ((d<1282||d>1374) && rifts.every(f => Math.abs(d - f.distance) > 16)) distances.push(d)
    const spacing = d < stormStart ? 56 : d < whiteoutStart ? 25 : 14
    d += spacing * (1 + .17 * Math.sin(d * .27))
  }

  // Pure sunlit snow tone so SceneToonStylizer applies the 3-band Moebius cel ramp & shadows.
  const snow = new MeshStandardMaterial({ color: 0xf4f1ec, flatShading: true, roughness: 0.96 })
  const geoA = createCairnGeometry(0)
  const geoB = createCairnGeometry(1)
  const matricesA: Matrix4[] = []
  const matricesB: Matrix4[] = []
  const stormStakes: CairnApex[] = []
  const pose = new Object3D()

  distances.forEach((d, i) => {
    const side = Math.sin(d * .12) < 0 ? -1 : 1
    const x = centerAt(d) + routeOffset(d) + side * (2.85 + Math.cos(d) * .6)
    const ground = elevation(x, d)
    const scale = .90 + .16 * Math.sin(d * .22)
    navigationSolids.push({ x, d, radius: 0.92 * scale, height: 1.65 * scale, kind: 'sign' })
    // Gentle terrain-normal tilt so the cairn settles naturally into the slope
    const slopeZ = (elevation(x, d + 1) - elevation(x, d - 1)) * 0.25
    const slopeX = (elevation(x + 1, d) - elevation(x - 1, d)) * 0.25
    pose.position.set(x, ground - 0.07, -d)
    pose.scale.set(scale, scale * (0.98 + 0.1 * Math.cos(d * 0.19)), scale)
    pose.rotation.set(
      Math.max(-0.14, Math.min(0.14, slopeZ)),
      d * 0.73 + i * 1.17,
      Math.max(-0.14, Math.min(0.14, -slopeX)),
    )
    pose.updateMatrix()
    if (i % 2 === 0) matricesA.push(pose.matrix.clone())
    else matricesB.push(pose.matrix.clone())

    const apexY = ground + 1.62 * pose.scale.y
    const storm = d >= stormStart
    if (storm || i % 3 === 1) {
      stormStakes.push({ d, x, apexY, tip: new Vector3(), axis: new Vector3(), storm })
    }
  })

  for (const [geo, mats] of [[geoA, matricesA], [geoB, matricesB]] as const) {
    if (!mats.length) {
      geo.dispose()
      continue
    }
    const inst = new InstancedMesh(geo, snow, mats.length)
    mats.forEach((m, idx) => inst.setMatrixAt(idx, m))
    inst.instanceMatrix.needsUpdate = true
    scene.add(inst)
  }

  // Short dark sighting sticks planted into storm cairns (and select mid-route cairns)
  // with a frosted pale-blue visibility band so silhouettes cut cleanly through whiteout.
  if (stormStakes.length) {
    const stakeGeo = new CylinderGeometry(0.024, 0.036, 1.05, 6, 1)
    const stakeMat = new MeshStandardMaterial({ color: 0x5c4232, flatShading: true, roughness: 0.95 })
    const bandGeo = new CylinderGeometry(0.038, 0.038, 0.16, 6, 1)
    const bandMat = new MeshBasicMaterial({ color: 0xc8d9e6, fog: true })
    const stakes = new InstancedMesh(stakeGeo, stakeMat, stormStakes.length)
    const stormOnly = stormStakes.filter(s => s.storm)
    const bands = new InstancedMesh(bandGeo, bandMat, Math.max(1, stormOnly.length))
    let bandIdx = 0
    stormStakes.forEach((s, i) => {
      const leanDir = Math.sin(s.d / 52) >= 0 ? 1 : -1
      const lean = (s.storm ? 0.08 : 0.04) * leanDir
      pose.position.set(s.x, s.apexY + 0.34, -s.d)
      pose.scale.setScalar(s.storm ? 1.08 : 0.78)
      pose.rotation.set(0.04 * Math.sin(s.d), s.d * 0.4, -lean)
      pose.updateMatrix()
      stakes.setMatrixAt(i, pose.matrix)
      s.tip.set(0, .48, 0).applyMatrix4(pose.matrix)
      s.axis.set(0, 1, 0).applyQuaternion(pose.quaternion)
      if (s.storm) {
        pose.scale.setScalar(1)
        pose.updateMatrix()
        bands.setMatrixAt(bandIdx++, pose.matrix)
      }
    })
    stakes.instanceMatrix.needsUpdate = true
    scene.add(stakes)
    if (stormOnly.length) {
      bands.count = stormOnly.length
      bands.instanceMatrix.needsUpdate = true
      scene.add(bands)
    } else {
      bandGeo.dispose()
      bandMat.dispose()
    }
  }

  return stormStakes
}

type FlagKind = 'depot' | 'site' | 'storm'

interface FlagSpec {
  d: number
  x: number
  z?: number
  axis?: Vector3
  baseY: number
  poleHeight: number
  kind: FlagKind
  darkCloth: boolean
  grounded: boolean
}

function flagSites(cairnStakes: CairnApex[]): FlagSpec[] {
  const sites: FlagSpec[] = [
    { d: 7, x: centerAt(7) - 3.25, baseY: 0, poleHeight: 3.35, kind: 'depot', darkCloth: true, grounded: true },
    { d: LENGTH - 3, x: centerAt(LENGTH - 3) + 3, baseY: 0, poleHeight: 3.35, kind: 'depot', darkCloth: true, grounded: true },
  ]
  for (const gate of tutorialGates) {
    if (gate.id === 'tutorial.jump') continue
    const x = centerAt(gate.distance) + gate.x + (gate.x < 0 ? -2.9 : 2.9)
    sites.push({ d: gate.distance, x, baseY: 0, poleHeight: 2.68, kind: 'site', darkCloth: false, grounded: true })
  }
  for (const rift of rifts) {
    const d = rift.distance - 14
    const x = centerAt(d) + routeOffset(d) + Math.sign(rift.x || 1) * 2.75
    sites.push({ d, x, baseY: 0, poleHeight: 2.68, kind: 'site', darkCloth: false, grounded: true })
  }
  for (const act of ACTS) {
    for (const trigger of act.triggers) {
      if (trigger.id === 'branch.sledge' || trigger.id === 'branch.footprints') {
        const d = trigger.at * LENGTH + 14
        const x = centerAt(d) + (trigger.id === 'branch.sledge' ? 5 : -5)
        sites.push({ d, x, baseY: 0, poleHeight: 2.75, kind: 'site', darkCloth: false, grounded: true })
      }
    }
  }
  for (const s of sites) s.baseY = elevation(s.x, s.d)

  // Add compact wind-whipped storm pennants atop alternate blizzard cairns
  // so the route stays unmistakably legible in Acts 5–6 even without the rescued husky.
  let stormCounter = 0
  for (const c of cairnStakes) {
    if (!c.storm) continue
    stormCounter++
    if (stormCounter % 2 !== 1) continue
    sites.push({
      d: c.d,
      x: c.tip.x,
      z: c.tip.z,
      baseY: c.tip.y,
      axis: c.axis,
      poleHeight: 0.08,
      kind: 'storm',
      darkCloth: stormCounter % 4 === 1,
      grounded: false,
    })
  }
  return sites
}

// Tapered 6-sided bamboo pole with node rings, top/bottom flag lashings, and optional snow collar.
function createBambooPole(height: number, grounded: boolean, bambooMat: MeshStandardMaterial, lashingMat: MeshStandardMaterial, snowMat: MeshStandardMaterial): Object3D {
  const pivot = new Object3D()

  // Bamboo shaft + subtle node rings merged into one draw call
  const shaftPieces: BufferGeometry[] = []
  const topR = grounded ? 0.028 : 0.022
  const botR = grounded ? 0.048 : 0.032
  const shaft = new CylinderGeometry(topR, botR, height, 6, 1)
  shaft.translate(0, height * 0.5, 0)
  shaftPieces.push(normalizePiece(shaft))
  shaft.dispose()

  const nodeStep = 0.54
  for (let ny = nodeStep; ny < height - 0.25; ny += nodeStep) {
    const t = ny / height
    const r = botR + (topR - botR) * t
    const node = new CylinderGeometry(r * 1.24, r * 1.24, 0.045, 6, 1)
    node.translate(0, ny, 0)
    shaftPieces.push(normalizePiece(node))
    node.dispose()
  }
  const mergedShaft = mergeGeometries(shaftPieces, false)!
  for (const p of shaftPieces) p.dispose()
  pivot.add(new Mesh(mergedShaft, bambooMat))

  // Dark hemp rope lashing bands near the flag hoist ties
  const hoistSpan = height > 3 ? 0.80 : 0.56
  const lashPieces: BufferGeometry[] = []
  for (const ly of [height - 0.08, height - 0.08 - hoistSpan]) {
    const ring = new CylinderGeometry(topR * 1.48, topR * 1.48, 0.055, 6, 1)
    ring.translate(0, ly, 0)
    lashPieces.push(normalizePiece(ring))
    ring.dispose()
  }
  const mergedLash = mergeGeometries(lashPieces, false)!
  for (const p of lashPieces) p.dispose()
  pivot.add(new Mesh(mergedLash, lashingMat))

  if (grounded) {
    const collar = new CylinderGeometry(0.11, 0.34, 0.22, 7, 1)
    collar.translate(0, 0.06, 0)
    pivot.add(new Mesh(normalizePiece(collar), snowMat))
    collar.dispose()
  }

  return pivot
}

interface FlagActor {
  pole: Object3D | null
  mesh: Mesh
  geometry: PlaneGeometry
  d: number
  poleHeight: number
  windSpeed: number
  crossSign: number
  baseCross: number
  kind: FlagKind
  length: number
  hoist: number
  seed: number
}

export function addNavigation(scene: Scene) {
  navigationSolids.length = 0
  const cairnStakes = addCairns(scene)
  scene.add(sledgeTracks(0,1294,routeOffset,true),sledgeTracks(1370,LENGTH,routeOffset,true))

  const bambooMat = new MeshStandardMaterial({ color: 0x8b6240, flatShading: true, roughness: 0.92 })
  const lashingMat = new MeshStandardMaterial({ color: 0x473a35, flatShading: true, roughness: 0.95 })
  const snowCollarMat = new MeshStandardMaterial({ color: 0xf4f1ec, flatShading: true, roughness: 0.96 })
  // Charcoal-black depot canvas (#342F40 lights to crisp slate-charcoal vs deep ink folds)
  const blackCloth = new MeshStandardMaterial({ color: 0x353042, side: DoubleSide, roughness: 0.95 })
  // Warm expedition vermilion-rust pennant so sunlit cloth billows pop against cool snow
  const rustCloth = new MeshStandardMaterial({ color: 0xd85c38, side: DoubleSide, roughness: 0.95 })

  const columns = 14
  const rows = 5
  const actors: FlagActor[] = flagSites(cairnStakes).map(spec => {
    let pole: Object3D | null = null
    const baseZ = spec.z ?? -spec.d
    if (spec.grounded) {
      pole = createBambooPole(spec.poleHeight, true, bambooMat, lashingMat, snowCollarMat)
      pole.position.set(spec.x, spec.baseY - 0.04, baseZ)
      scene.add(pole)
      navigationSolids.push({ x: spec.x, d: spec.d, radius: 0.36, height: spec.poleHeight, kind: 'sign' })
    }

    const geometry = new PlaneGeometry(1, 1, columns, rows)
    const position = geometry.getAttribute('position')
    if (position instanceof BufferAttribute) position.setUsage(DynamicDrawUsage)
    geometry.boundingSphere = new Sphere(new Vector3(), 2.4)

    const mesh = new Mesh(geometry, spec.darkCloth ? blackCloth : rustCloth)
    mesh.position.set(spec.x, spec.baseY + spec.poleHeight - 0.08, baseZ)
    if (spec.axis) mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), spec.axis)
    scene.add(mesh)

    const windSpeed = environmentAt(spec.d / LENGTH).windStrength
    const crossWave = Math.sin(spec.d / 52)
    // Keep a gentle Antarctic katabatic cross-breeze even in calm Act 1 so flags
    // always stream visibly across the frame instead of hanging flat toward the camera.
    const crossSign = (Math.abs(crossWave) > 0.14 ? Math.sign(crossWave) : Math.sin(spec.d / 52 + 0.85) >= 0 ? 1 : -1)
    const baseCross = windSpeed * crossWave + crossSign * (windSpeed < 1.2 ? 0.95 : 0.45)

    const length = spec.kind === 'depot' ? 1.54 : spec.kind === 'site' ? 1.28 : 0.92
    const hoist = spec.kind === 'depot' ? 0.80 : spec.kind === 'site' ? 0.56 : 0.40

    return {
      pole,
      mesh,
      geometry,
      d: spec.d,
      poleHeight: spec.poleHeight,
      windSpeed,
      crossSign,
      baseCross,
      kind: spec.kind,
      length,
      hoist,
      seed: spec.d * 0.47 + hash(spec.d) * 6.283,
    }
  })

  let elapsed = 0
  let initialized = false

  function update(dt: number, distance: number) {
    elapsed += dt
    // Non-zero baseline phase gives ?shot= and the start screen an expressive mid-billow pose.
    const t = elapsed + 2.35

    for (const f of actors) {
      if (initialized && (f.d < distance - 18 || f.d > distance + 280)) continue

      // Layered Antarctic gusts: slow swirl + medium squall pulse + sharp snap
      const gustSlow = Math.sin(t * 1.32 + f.seed)
      const gustMed = Math.sin(t * 2.88 + f.seed * 1.63)
      const gustSnap = Math.sin(t * 5.75 + f.seed * 2.27)
      const strength = Math.min(
        1,
        Math.max(0.16, 0.22 + f.windSpeed * 0.105 + 0.14 * gustSlow + 0.08 * gustMed + 0.03 * gustSnap),
      )

      // Stream predominantly across the camera view (broadside) while swinging naturally with gusts.
      const wx = f.baseCross + f.crossSign * (0.36 * gustSlow + 0.22 * gustMed)
      const wz = 0.44 + 0.24 * Math.cos(f.d * 0.09) + 0.20 * Math.sin(t * 0.95 + f.seed * 0.7)
      const baseYaw = Math.atan2(wx, wz)
      const swingYaw = (0.16 * gustSlow + 0.08 * gustMed) * (0.45 + 0.55 * strength)
      const yaw = baseYaw + swingYaw
      const dx = Math.sin(yaw)
      const dz = Math.cos(yaw)
      // Perpendicular horizontal vector for billowing fabric waves
      const px = dz
      const pz = -dx

      // Flex grounded bamboo pole gently downwind and keep the flag hoist attached to its tip.
      if (f.pole) {
        const lean = (0.016 + 0.052 * strength) + 0.014 * strength * gustMed
        f.pole.rotation.set(lean * dz, 0, -lean * dx)
        // Keep both ties on the pole even when it bends in a gust.
        f.mesh.quaternion.copy(f.pole.quaternion)
        f.mesh.position.set(0, f.poleHeight - .08, 0).applyQuaternion(f.pole.quaternion).add(f.pole.position)
      }

      const rate = 4.5 + f.windSpeed * 0.92 + 0.9 * strength
      const position = f.geometry.attributes.position
      const droopFactor = Math.pow(1 - strength, 1.45) * 0.44 * f.length
      const tautScale = 0.80 + 0.20 * strength

      for (let j = 0; j <= rows; j++) {
        const v = j / rows // 0 = top hoist, 1 = bottom hoist
        for (let i = 0; i <= columns; i++) {
          const u = i / columns // 0 = pinned at pole, 1 = free fly tip

          // Distinct silhouette per flag type:
          // - depot: broad rectangular banner with a subtle weathered swallowtail notch
          // - site / storm: crisp tapered expedition pennant
          let uEff = u
          let vTopOffset = 0
          let vHeight = f.hoist
          if (f.kind === 'depot') {
            vHeight = f.hoist * (1 - 0.07 * u)
            vTopOffset = 0.03 * f.hoist * u
            if (u > 0.80) {
              const notch = ((u - 0.80) / 0.20) * (1 - Math.abs(v - 0.5) * 2)
              uEff = u - 0.11 * notch
            }
          } else {
            const taper = 1 - 0.72 * Math.pow(u, 1.05)
            vHeight = f.hoist * taper
            // Lift bottom edge smoothly so the pennant streams cleanly
            vTopOffset = f.hoist * 0.14 * u
          }

          const envAmp = Math.pow(uEff, 1.22)
          // Diagonal travelling folds sweep from top hoist toward bottom trailing edge
          // with pronounced S-curve billows so low polar sun lights alternate wave crests.
          const p1 = uEff * 7.6 - t * rate + f.seed - 0.72 * v
          const p2 = uEff * 14.8 - t * rate * 1.68 + f.seed * 1.87 + 0.45 * v
          const p3 = uEff * 22.4 - t * rate * 2.45 + f.seed * 2.71

          const wave =
            Math.sin(p1) +
            0.38 * Math.sin(p2) +
            0.18 * strength * uEff * Math.sin(p3)
          const ripple = envAmp * (0.145 + 0.21 * strength) * wave

          const droop = droopFactor * Math.pow(uEff, 1.55)
          const vWhip =
            envAmp * (0.048 + 0.095 * strength) * Math.cos(p1 * 1.04 + 0.55) +
            envAmp * 0.036 * strength * Math.sin(p2)

          // Preserve approximate cloth arc-length so billows feel like heavy canvas, not rubber
          const along = Math.max(
            0,
            uEff * f.length * tautScale - 0.16 * (ripple * ripple + droop * droop * 0.35),
          )
          const yLocal = -(vTopOffset + v * vHeight + droop) + vWhip

          position.setXYZ(
            j * (columns + 1) + i,
            along * dx + ripple * px,
            yLocal,
            along * dz + ripple * pz,
          )
        }
      }
      position.needsUpdate = true
      f.geometry.computeVertexNormals()
    }
    initialized = true
  }

  update(0, 0)
  return update
}
