import {
  AmbientLight, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Scene, PlaneGeometry, ShaderMaterial,
  SphereGeometry, TorusGeometry, Vector3, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import camp from './camp.glb.gz?url'
import { loadPaintedMeshes } from '../core/painted-meshes'
import { createToonMaterial } from '../render/toon'

const box = new BoxGeometry()
const padded = new RoundedBoxGeometry(1, 1, 1, 2, 0.18)
const round = new SphereGeometry(0.5, 16, 12)
const cyl = new CylinderGeometry(0.5, 0.5, 1, 8)
const ring = new TorusGeometry(0.5, 0.12, 6, 14)
const upAxis = new Vector3(0, 1, 0)

function placePart(
  parent: Group | Scene,
  geo: BufferGeometry,
  mat: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const mesh = new Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  parent.add(mesh)
  return mesh
}

function addRod(parent: Group | Scene, mat: Material, a: [number, number, number], b: [number, number, number], radius: number) {
  const va = new Vector3(...a)
  const vb = new Vector3(...b)
  const dir = vb.clone().sub(va)
  const len = dir.length()
  const m = placePart(parent, cyl, mat, 0, 0, 0, radius, len, radius)
  m.position.copy(va).lerp(vb, 0.5)
  m.quaternion.setFromUnitVectors(upAxis, dir.normalize())
  return m
}

function addLimb(parent: Group, mat: Material, width: number, a: Vector3, b: Vector3) {
  const dir = b.clone().sub(a)
  const mesh = placePart(parent, padded, mat, 0, 0, 0, width, dir.length(), width)
  mesh.position.lerpVectors(a, b, 0.5)
  mesh.quaternion.setFromUnitVectors(upAxis, dir.normalize())
  return mesh
}

function stdPaint(name: string, color: number, emissive = 0) {
  const m = new MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, emissive, side: DoubleSide })
  m.name = name
  return m
}

function toonPaint(color: number, shadowColor: number, opts?: { side?: typeof DoubleSide; shadowTint?: number }) {
  return createToonMaterial({
    color,
    shadowColor,
    bands: 3,
    shadowTint: opts?.shadowTint ?? 0.62,
    side: opts?.side,
  })
}

// Build one curved/taut triangular gore panel for a 6-sided Scott polar pyramid tent.
function buildPyramidGore(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  height: number,
  sag = 0.14,
  insetTop = 0.08,
): BufferGeometry {
  const rows = sag < 0 ? 12 : 5
  const cols = sag < 0 ? 28 : 4
  const positions: number[] = []
  const indices: number[] = []
  const mx = (ax + bx) * 0.5
  const mz = (az + bz) * 0.5
  const mLen = Math.hypot(mx, mz) || 1
  const inX = -mx / mLen
  const inZ = -mz / mLen

  for (let r = 0; r <= rows; r++) {
    const v = r / rows // 0 = base, 1 = apex
    const y = v * height
    const topFactor = 1 - v * (1 - insetTop)
    for (let c = 0; c <= cols; c++) {
      const u = c / cols
      const baseX = ax + (bx - ax) * u
      const baseZ = az + (bz - az) * u
      // Subtle taut wind-sag inward across the middle of each canvas panel
      const sagAmount = sag * Math.sin(Math.PI * v) * Math.sin(Math.PI * u)
      const fold = sag < 0 ? .042 * Math.sin(Math.PI * u) * (1 - v)
        * (Math.cos(11 * Math.PI * u + v) + .52 * Math.cos(21 * Math.PI * u - 3 * v)) : 0
      const x = baseX * topFactor + inX * (sagAmount + fold)
      const z = baseZ * topFactor + inZ * (sagAmount + fold)
      positions.push(x, y, z)
    }
  }
  const stride = cols + 1
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i0 = r * stride + c
      const i1 = i0 + 1
      const i2 = i0 + stride
      const i3 = i2 + 1
      indices.push(i0, i1, i3, i0, i3, i2)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// ============================================================================
// 1. EXTERIOR 1912 SCOTT PYRAMID EXPEDITION TENT (Start Depot & Destination)
//    - Larger monumental silhouette (base diameter ~4.7m, peak ~3.45m) matching
//      art/concepts/01-depot.jpg & 06-last500.jpg.
//    - Preserves `leftFlap` / `rightFlap` names and `canvas` / `tentLight`
//      material hooks for landmarks.ts & SceneToonStylizer.
// ============================================================================
export function createExpeditionTent(): Group {
  const g = new Group()
  const canvasMat = stdPaint('canvas', 0xc9ae84)
  const capMat = stdPaint('leather', 0x6f5544)
  const woodMat = stdPaint('wood', 0x7f5136)
  const ropeMat = stdPaint('leather', 0x463938)
  const snowBlockMat = stdPaint('snow', 0xf4f1ec)
  const lightMat = stdPaint('tentLight', 0xffbf66, 0xee8532)
  const ironMat = stdPaint('iron', 0x474a54)

  const sides = 6
  const baseR = 2.38
  const peakH = 3.45
  const corners: Array<[number, number]> = []
  // Offset by +30deg so face 0 sits squarely across +Z (facing the approaching skier!)
  for (let i = 0; i < sides; i++) {
    const ang = ((i + 0.5) / sides) * Math.PI * 2
    corners.push([Math.sin(ang) * baseR, Math.cos(ang) * baseR])
  }

  // 1. Five solid canvas pyramid wall gores (skipping the front +Z doorway gore index 5->0).
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides
    const [ax, az] = corners[i]
    const [bx, bz] = corners[next]
    const isFrontFace = i === sides - 1
    if (isFrontFace) {
      // Upper triangle above doorway (y = 2.05..3.45) + narrow left/right cheek triangles
      const upperGeo = new BufferGeometry()
      const tDoor = 0.58
      const lx = ax * (1 - tDoor), lz = az * (1 - tDoor)
      const rx = bx * (1 - tDoor), rz = bz * (1 - tDoor)
      const doorY = tDoor * peakH
      upperGeo.setAttribute(
        'position',
        new Float32BufferAttribute([
          lx, doorY, lz,
          rx, doorY, rz,
          0, peakH, 0,
          // Left & right doorway cheek walls
          ax, 0, az,
          ax * 0.56, 0, az,
          lx, doorY, lz,
          bx * 0.56, 0, bz,
          bx, 0, bz,
          rx, doorY, rz,
        ], 3),
      )
      upperGeo.computeVertexNormals()
      g.add(new Mesh(upperGeo, canvasMat))
    } else {
      g.add(new Mesh(buildPyramidGore(ax, az, bx, bz, peakH, 0.13), canvasMat))
    }
  }

  // 2. Reinforced canvas-and-leather apex cap + crossed external bamboo/ash pole tips.
  const cap = placePart(g, new CylinderGeometry(0.08, 0.56, 0.68, 6), capMat, 0, peakH - 0.24, 0, 1, 1, 1)
  cap.rotation.y = Math.PI / 6
  for (let i = 0; i < sides; i++) {
    const [cx, cz] = corners[i]
    // Slightly proud exterior pole ridge from base corner through apex crossing
    addRod(g, woodMat, [cx * 1.01, -0.05, cz * 1.01], [-cx * 0.08, peakH + 0.24, -cz * 0.08], 0.085)
    // Taut dark guy-ropes staked into snow pegs around the tent
    const pegX = cx * 1.62
    const pegZ = cz * 1.62
    addRod(g, ropeMat, [cx * 0.44, peakH * 0.58, cz * 0.44], [pegX, 0.08, pegZ], 0.026)
    addRod(g, woodMat, [pegX * 0.98, -0.05, pegZ * 0.98], [pegX * 1.04, 0.34, pegZ * 1.04], 0.055)
  }

  // 3. Stitched horizontal storm-reinforcement seam ring mid-way up the pyramid.
  const seamH = peakH * 0.44
  const seamScale = 1 - 0.44 * 0.92
  for (let i = 0; i < sides - 1; i++) {
    const [ax, az] = corners[i]
    const [bx, bz] = corners[(i + 1) % sides]
    addRod(g, capMat, [ax * seamScale, seamH, az * seamScale], [bx * seamScale, seamH, bz * seamScale], 0.042)
  }

  // 4. Cut snow blocks anchoring the tent valance skirt (faithful to art/concepts/01-depot.jpg).
  for (let i = 0; i < 11; i++) {
    const ang = 0.48 + (i / 10) * (Math.PI * 2 - 0.96)
    const r = baseR * (0.94 + 0.07 * Math.sin(i * 2.1))
    const blk = placePart(
      g,
      padded,
      snowBlockMat,
      Math.sin(ang) * r,
      0.16,
      Math.cos(ang) * r,
      0.56 + (i % 3) * 0.12,
      0.34 + (i % 2) * 0.08,
      0.44,
    )
    blk.rotation.y = ang + 0.2 * Math.sin(i)
  }

  // 5. Warm glowing interior doorway core (recessed slightly inside the front opening).
  const doorGlow = new BufferGeometry()
  doorGlow.setAttribute(
    'position',
    new Float32BufferAttribute([
      -0.78, 0.02, 1.56,
      0.78, 0.02, 1.56,
      0.42, 2.02, 0.78,
      -0.78, 0.02, 1.56,
      0.42, 2.02, 0.78,
      -0.42, 2.02, 0.78,
    ], 3),
  )
  doorGlow.computeVertexNormals()
  g.add(new Mesh(doorGlow, lightMat))

  // 6. Sculpted parted doorway flaps (keeping exact names `leftFlap`/`rightFlap`
  //    compatible with landmarks.ts setTentOpen: x = ±0.51 -> ±0.84, rotZ = ∓0.25 -> ∓0.60).
  //    Each flap tapers to a narrow apex at top so rotating open swings the bottom curtain
  //    gracefully outward without corners poking past the pyramid ridge!
  const frontSlopeX = -0.52
  for (const side of [-1, 1] as const) {
    const flapGroup = new Group()
    flapGroup.name = side === 1 ? 'rightFlap' : 'leftFlap'
    flapGroup.position.set(side * 0.51, 1.02, 1.56)
    flapGroup.rotation.set(frontSlopeX, 0, -side * 0.25)

    const flapGeo = new BufferGeometry()
    const innerBot = -side * 0.44
    const outerBot = side * 0.22
    const apexX = -side * 0.08
    flapGeo.setAttribute(
      'position',
      new Float32BufferAttribute([
        innerBot, -1.02, 0.05,
        outerBot, -1.02, -0.02,
        apexX, 0.96, 0.01,
      ], 3),
    )
    flapGeo.computeVertexNormals()
    flapGroup.add(new Mesh(flapGeo, canvasMat))
    addRod(g, capMat, [side * 0.62, 0.02, 2.04], [side * 0.48, 2.02, 0.88], 0.045)
    g.add(flapGroup)
  }

  // 7. Hanging exterior brass/iron storm lantern right beside the doorway entrance.
  const lanternX = 0.88
  const lanternY = 1.38
  const lanternZ = 1.66
  addRod(g, ironMat, [0.56, 2.02, 0.96], [lanternX, lanternY + 0.24, lanternZ], 0.022)
  placePart(g, cyl, ironMat, lanternX, lanternY + 0.22, lanternZ, 0.26, 0.08, 0.26)
  placePart(g, cyl, lightMat, lanternX, lanternY, lanternZ, 0.20, 0.34, 0.20)
  placePart(g, cyl, ironMat, lanternX, lanternY - 0.20, lanternZ, 0.28, 0.10, 0.28)

  return g
}

// ============================================================================
// 2. Tent interior. Keep a lightweight procedural cast for offline play and
// devices without gzip streams. The painted cast uses these exact joint frames.
// ============================================================================

interface ExplorerSpec {
  coat: number
  coatShadow: number
  hood: number
  hoodShadow: number
  bag: number
  bagShadow: number
  accent: number
  accentShadow: number
  skin: number
  skinShadow: number
  beard: number
  beardShadow: number
  yaw: number
  headTiltX: number
  torsoLeanZ?: number
  torsoPitch?: number
  scale?: number
  holdingMug?: boolean
  writingDiary?: boolean
  handRaised?: boolean
}

function buildExplorer(spec: ExplorerSpec) {
  const body = new Group()
  if (spec.scale) body.scale.setScalar(spec.scale)
  const coatMat = toonPaint(spec.coat, spec.coatShadow)
  const hoodMat = toonPaint(spec.hood, spec.hoodShadow)
  const bagMat = toonPaint(spec.bag, spec.bagShadow)
  const accentMat = toonPaint(spec.accent, spec.accentShadow)
  const skinMat = toonPaint(spec.skin, spec.skinShadow)
  const beardMat = toonPaint(spec.beard, spec.beardShadow)
  const leatherMat = toonPaint(0x4b3529, 0x2e2124)
  const inkMat = toonPaint(0x322938, 0x221c28)
  const enamelMat = toonPaint(0xd0dae2, 0x8793ab)

  // Thick reindeer-fur / wool polar sleeping bag wrapping lower legs & waist
  const bagBase = placePart(body, padded, bagMat, 0, 0.17, 0.32, 0.72, 0.34, 0.96)
  bagBase.rotation.x = 0.08
  placePart(body, padded, hoodMat, 0, 0.32, 0.02, 0.68, 0.14, 0.50).rotation.x = -0.18
  for (const side of [-1, 1]) {
    const knee = placePart(body, padded, bagMat, side * 0.18, 0.26, 0.38, 0.30, 0.26, 0.56)
    knee.rotation.set(0.24, side * 0.12, 0)
    const boot = placePart(body, padded, leatherMat, side * 0.19, 0.14, 0.74, 0.22, 0.22, 0.34)
    boot.rotation.x = -0.25
  }

  // Torso hunched gently inside thick windproof Burberry parka
  const torso = new Group()
  torso.position.set(0, 0.36, -0.02)
  torso.rotation.set(spec.torsoPitch ?? 0.16, 0, spec.torsoLeanZ ?? 0)
  body.add(torso)

  placePart(torso, padded, coatMat, 0, 0.30, 0, 0.58, 0.62, 0.42)
  placePart(torso, padded, accentMat, 0, 0.10, 0.02, 0.60, 0.12, 0.44)
  placePart(torso, padded, hoodMat, 0, 0.56, 0.04, 0.54, 0.18, 0.44)
  placePart(torso, padded, accentMat, 0, 0.51, 0.18, 0.40, 0.14, 0.16)
  const scarfTail = placePart(torso, padded, accentMat, 0.14, 0.35, 0.23, 0.12, 0.28, 0.06)
  scarfTail.rotation.z = 0.14

  // Articulated arms with smooth rounded shoulder & elbow caps
  const rightArm = new Group()
  torso.add(rightArm)
  for (const side of [-1, 1]) {
    const shoulder = new Vector3(side * 0.27, 0.48, 0.02)
    const elbow = new Vector3(
      side * 0.35,
      spec.handRaised && side === -1 ? 0.30 : 0.24,
      spec.holdingMug ? 0.24 : spec.handRaised && side === -1 ? 0.22 : 0.15,
    )
    const hand = spec.holdingMug
      ? new Vector3(side * 0.11, 0.20, 0.37)
      : spec.writingDiary && side === 1
        ? new Vector3(0.24, 0.04, 0.38)
        : spec.handRaised && side === -1
          ? new Vector3(-0.22, 0.24, 0.38)
          : new Vector3(side * 0.22, 0.10, 0.32)

    const parentGroup = side === 1 ? rightArm : torso
    placePart(parentGroup, round, coatMat, shoulder.x, shoulder.y, shoulder.z, 0.21, 0.21, 0.21)
    addLimb(parentGroup, coatMat, 0.18, shoulder, elbow)
    placePart(parentGroup, round, coatMat, elbow.x, elbow.y, elbow.z, 0.175, 0.175, 0.175)
    addLimb(parentGroup, coatMat, 0.155, elbow, hand)
    placePart(parentGroup, cyl, hoodMat, hand.x, hand.y + 0.02, hand.z - 0.04, 0.17, 0.08, 0.17)
    placePart(parentGroup, padded, leatherMat, hand.x, hand.y, hand.z + 0.05, 0.14, 0.13, 0.16)
  }

  if (spec.holdingMug) {
    placePart(torso, cyl, enamelMat, 0, 0.22, 0.41, 0.13, 0.15, 0.13)
  }

  // Sculpted ligne-claire head with fur-lined parka hood, brows, nose bridge & frosted beard
  const head = new Group()
  head.position.set(0, 0.64, 0.04)
  torso.add(head)

  // Outer windproof hood shell
  placePart(head, round, coatMat, 0, 0.15, -0.04, 0.50, 0.50, 0.48)
  // Thick cream/wolf fur ruff framing the face
  const ruff = placePart(head, ring, hoodMat, 0, 0.15, 0.11, 0.44, 0.46, 0.34)
  ruff.rotation.x = 0.06
  // Inner knit balaclava / cap edge
  placePart(head, round, accentMat, 0, 0.22, 0.04, 0.39, 0.34, 0.37)
  // Face plane (sculpted oval)
  placePart(head, round, skinMat, 0, 0.13, 0.11, 0.31, 0.34, 0.27)
  // Nose bridge
  placePart(head, padded, skinMat, 0, 0.12, 0.24, 0.055, 0.085, 0.065)
  // Weathered polar beard & moustache
  placePart(head, padded, beardMat, 0, 0.03, 0.19, 0.24, 0.13, 0.14)
  placePart(head, padded, beardMat, 0, 0.075, 0.23, 0.15, 0.045, 0.06)
  // Expressive tired eyes & furrowed brows
  for (const sx of [-1, 1]) {
    placePart(head, padded, inkMat, sx * 0.068, 0.165, 0.236, 0.042, 0.022, 0.02)
    const brow = placePart(head, padded, beardMat, sx * 0.072, 0.196, 0.232, 0.066, 0.022, 0.026)
    brow.rotation.z = -sx * 0.12
  }

  head.rotation.x = spec.headTiltX
  body.rotation.y = spec.yaw
  return { body, torso, head, rightArm }
}

function buildSupplyPack(): Group {
  const pack = new Group()
  // Matte weathered canvas tones stay crisp & saturated under warm lantern light without over-blooming
  const canvasMain = toonPaint(0xa97648, 0x6f4b38)
  const canvasTop = toonPaint(0xc2925e, 0x865d43)
  const leather = toonPaint(0x483125, 0x2b1f23)
  const brass = toonPaint(0xdba85a, 0x9b6e35)
  const wool = toonPaint(0x526a66, 0x344649)

  // Match skier.ts's iconic expedition canvas rucksack & rolled wool blanket
  placePart(pack, padded, canvasMain, 0, 0.24, 0, 0.56, 0.40, 0.44)
  placePart(pack, padded, canvasTop, 0, 0.40, 0.02, 0.60, 0.18, 0.48)
  placePart(pack, padded, canvasMain, 0, 0.22, 0.22, 0.36, 0.20, 0.12)
  placePart(pack, cyl, wool, 0, 0.11, -0.25, 0.18, 0.62, 0.18).rotation.z = Math.PI / 2
  for (const side of [-1, 1]) {
    placePart(pack, box, leather, side * 0.17, 0.25, 0, 0.048, 0.46, 0.50)
    placePart(pack, box, brass, side * 0.17, 0.30, 0.245, 0.07, 0.065, 0.025)
    placePart(pack, cyl, leather, side * 0.18, 0.11, -0.25, 0.20, 0.045, 0.20).rotation.z = Math.PI / 2
  }
  return pack
}

// One shared, soft contact ellipse. Exclude it from the depth/ink prepass.
const shadePlane = new PlaneGeometry(1, 1)
const shadePaint = new ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec2 v;
    void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v;
    void main(){gl_FragColor=vec4(.036,.018,.04,.78*(1.-smoothstep(.16,.5,length(v))));}`,
})

function ground(parent: Group | Scene, x: number, z: number, w: number, d: number) {
  const shadow = placePart(parent, shadePlane, shadePaint, x, .007, z, w, d, 1)
  shadow.rotation.x = -Math.PI / 2
  shadow.userData.noOutline = true
  return shadow
}

// Resolve all pieces before touching the live scene. A failed or slow download
// must leave both the rescue choreography and the original props intact.
async function dressCamp(room: Scene, cast: ReturnType<typeof buildExplorer>[], pack: Group, props: Group) {
  const model = await loadPaintedMeshes(camp)
  const paint = createToonMaterial({
    color: 0xffffff, shadowColor: 0x322837, shadowTint: .085, bands: 3, vertexColors: true,
  })
  function part(name: string) {
    const mesh = model(name)
    mesh.material = paint
    return mesh
  }
  const outfits = cast.map((_, i) => ({
    quilt: part('Quilt' + i), jacket: part('Jacket' + i),
    face: part('Face' + i), sleeve: part('Sleeve' + i),
  }))
  const gear = part('Camp')
  const supplies = part('Provisions')
  cast.forEach(({body, torso, head, rightArm}, i) => {
    const {quilt, jacket, face, sleeve} = outfits[i]
    body.clear().add(quilt, torso)
    torso.clear().add(jacket, head, rightArm)
    head.clear().add(face)
    rightArm.clear().add(sleeve)
    ground(body, 0, .336, 1.22, 1.82)
  })
  props.clear().add(gear)
  pack.clear().add(supplies)
  ground(room, -1.24, .14, .98, .74)
  ground(room, 1.45, -.37, 1.04, .77)
  ground(room, -.508, .115, .61, .49)
}

export interface TentInteriorRig {
  room: Scene
  pack: Group
  packShade: Mesh
  centerHead: Group
  centerArm: Group
  leftHead: Group
  rightHead: Group
  lanternLight: PointLight
  lanternFlame: Mesh
}

export function buildTentInterior(): TentInteriorRig {
  const room = new Scene()
  room.background = new Color(0x4b3838)

  const lining = createToonMaterial({
    color: 0xffffff, shadowColor: 0x452e39, shadowTint: .18, bands: 3,
    side: DoubleSide, vertexColors: true,
  })
  const woodPole = toonPaint(0x7c5137, 0x452d2a)
  const floorMat = toonPaint(0x5c4940, 0x332637)
  const frostEdgeMat = toonPaint(0x848295, 0x474463)
  const ironMat = toonPaint(0x47454d, 0x2b2834)
  const brassMat = toonPaint(0xe8b962, 0x9b6d33)
  const crateMat = toonPaint(0x9a6a44, 0x5c3e32)
  const paperMat = toonPaint(0xf3ebd9, 0xbab0a8)

  // 1. 6-sided converging Scott Pyramid Tent interior matching the exterior geometry!
  //    Leave the front +Z doorway panel open behind the camera so the entrance frames cleanly.
  const sides = 6
  const baseR = 3.05
  const peakH = 3.85
  const corners: Array<[number, number]> = []
  for (let i = 0; i < sides; i++) {
    const ang = ((i + 0.5) / sides) * Math.PI * 2
    corners.push([Math.sin(ang) * baseR, Math.cos(ang) * baseR])
  }

  for (let i = 0; i < sides; i++) {
    const [ax, az] = corners[i]
    const [bx, bz] = corners[(i + 1) % sides]
    // Keep front +Z doorway panel (i === sides - 1) open behind the entering camera
    if (i !== sides - 1) {
      const panel = buildPyramidGore(ax, az, bx, bz, peakH, -0.10)
      const position = panel.getAttribute('position')
      const dye: number[] = []
      const lamp = new Color(0xb56e3d)
      for (let j = 0; j < position.count; j++) {
        const x = position.getX(j), y = position.getY(j), z = position.getZ(j)
        const distance = Math.hypot(x+1.18, (y-.69)*1.52, (z-.18)*.59)
        const shade = new Color(i % 2 ? 0x61404a : 0x755050)
        shade.lerp(lamp, Math.min(1, 1.52/(distance*distance+.57)))
        const ripple = .095*Math.sin(13*x + 16*z + 3*y) + .034*Math.sin(26*x - 19*z)
        shade.multiplyScalar((.45+.55*Math.min(1,y*1.25))*(1+ripple))
        dye.push(shade.r, shade.g, shade.b)
      }
      panel.setAttribute('color', new Float32BufferAttribute(dye, 3))
      room.add(new Mesh(panel, lining))
      const s = 0.56
      addRod(room, woodPole, [ax * s, peakH * 0.44, az * s], [bx * s, peakH * 0.44, bz * s], 0.036)
    }
    // Interior ash tent poles converging to the iron apex ring
    addRod(room, woodPole, [ax * 0.96, -0.05, az * 0.96], [0, peakH - 0.12, 0], 0.095)
  }
  // Iron apex ring holding the 6 converging tent poles
  placePart(room, ring, ironMat, 0, peakH - 0.25, 0, 0.36, 0.36, 0.36).rotation.x = Math.PI / 2

  // Groundsheet floor + drifted snow rim tucked around the inner tent valance
  placePart(room, new CylinderGeometry(baseR * 1.05, baseR * 1.05, 0.16, 6), floorMat, 0, -0.08, 0, 1, 1, 1).rotation.y = Math.PI / 6
  placePart(room, new TorusGeometry(baseR * 0.90, 0.16, 5, 12), frostEdgeMat, 0, 0.03, 0, 1, 1, 1).rotation.x = Math.PI / 2

  // 2. Three explorers with natural, non-uniform human postures
  const wilson = buildExplorer({
    coat: 0x5d7166, coatShadow: 0x384648,
    hood: 0xe3d3b8, hoodShadow: 0x998c82,
    bag: 0x5c534d, bagShadow: 0x3b353c,
    accent: 0x7b654e, accentShadow: 0x4a3d3b,
    skin: 0xdfa983, skinShadow: 0x9d6d5e,
    beard: 0x5b4539, beardShadow: 0x382a2a,
    yaw: 0.40, headTiltX: 0.34,
    torsoLeanZ: -0.09, torsoPitch: 0.19, scale: 0.97,
    holdingMug: true,
  })
  wilson.body.position.set(-0.98, 0, -0.78)
  room.add(wilson.body)

  const scott = buildExplorer({
    coat: 0xb68251, coatShadow: 0x77503d,
    hood: 0xedd9bc, hoodShadow: 0xa99280,
    bag: 0x6b5648, bagShadow: 0x423539,
    accent: 0x4c5866, accentShadow: 0x2f3747,
    skin: 0xe0ac86, skinShadow: 0x9e6f60,
    beard: 0x4f3d33, beardShadow: 0x312527,
    yaw: -0.03, headTiltX: 0.58,
    torsoLeanZ: 0.03, torsoPitch: 0.14, scale: 1.04,
    writingDiary: true,
  })
  scott.body.position.set(0.0, 0, -1.20)
  room.add(scott.body)

  const bowers = buildExplorer({
    coat: 0x4e6078, coatShadow: 0x313d52,
    hood: 0xd9c7ad, hoodShadow: 0x92847d,
    bag: 0x574f4c, bagShadow: 0x38333b,
    accent: 0xc25538, accentShadow: 0x783538,
    skin: 0xdfab88, skinShadow: 0x9e7061,
    beard: 0x684837, beardShadow: 0x412d2b,
    yaw: -0.44, headTiltX: 0.30,
    torsoLeanZ: 0.08, torsoPitch: 0.23, scale: 0.93,
    handRaised: true,
  })
  bowers.body.position.set(0.98, 0, -0.74)
  room.add(bowers.body)

  const props = new Group()
  room.add(props)
  // 3. Authentic 1912 camp storytelling props (hurricane lantern, Primus stove, Scott's open diary, ration crate)
  // Wooden ration crate on left supporting the glowing brass hurricane lantern
  placePart(props, padded, crateMat, -1.24, 0.16, 0.14, 0.54, 0.32, 0.42).rotation.y = 0.28

  // Glowing brass hurricane lantern (MeshBasicMaterial with HDR warm colour > 1.0 triggers crisp bloom in OutlineCompositePass!)
  const lanternGroup = new Group()
  lanternGroup.position.set(-1.18, 0.32, 0.18)
  room.add(lanternGroup)
  placePart(props, cyl, ironMat, -1.18, .41, .18, 0.28, 0.18, 0.28)
  const flameMat = new MeshBasicMaterial({ color: new Color(1.45, 1.02, 0.46) })
  const lanternFlame = placePart(lanternGroup, cyl, flameMat, 0, 0.30, 0, 0.19, 0.28, 0.19)
  placePart(props, cyl, ironMat, -1.18, .80, .18, 0.28, 0.08, 0.28)
  placePart(props, cyl, brassMat, -1.18, .88, .18, 0.15, 0.09, 0.15)
  for (const side of [-1, 1]) {
    addRod(props, brassMat, [-1.18 + side * 0.13, .47, .18], [-1.18 + side * 0.13, .80, .18], 0.022)
  }

  // Brass Primus kerosene stove + blackened billy pot in center-left foreground
  placePart(props, cyl, brassMat, -0.46, 0.09, 0.10, 0.28, 0.18, 0.28)
  placePart(props, cyl, ironMat, -0.46, 0.24, 0.10, 0.23, 0.14, 0.23)

  // Open expedition journal resting beside Captain Scott
  const diary = new Group()
  diary.position.set(0.32, 0.025, -0.52)
  diary.rotation.y = -0.32
  placePart(diary, box, toonPaint(0x5d3d30, 0x392625), 0, 0, 0, 0.34, 0.025, 0.24)
  placePart(diary, box, paperMat, -0.075, 0.018, 0, 0.14, 0.018, 0.21)
  placePart(diary, box, paperMat, 0.075, 0.018, 0, 0.14, 0.018, 0.21)
  props.add(diary)

  // Spare provision crate tucked along the back-right wall
  placePart(props, padded, crateMat, 1.38, 0.20, -0.22, 0.56, 0.40, 0.44).rotation.y = -0.42

  // 4. Balanced warm lantern lighting so 3-band cel shading stays rich & matte without clipping
  const lanternLight = new PointLight(0xffa747, 0.85, 6, 2)
  lanternLight.position.set(-1.12, 0.78, 0.42)
  // Primary directional key from the lantern's front-left hemisphere sculpts crisp cel planes
  const key = new DirectionalLight(0xffdcb0, 0.82)
  key.position.set(-1.8, 1.35, 2.2)
  const amb = new AmbientLight(0x887484, 0.58)
  room.add(lanternLight, key, amb)

  // 5. Rescuer's lowering expedition supply pack
  const pack = buildSupplyPack()
  pack.visible = false
  room.add(pack)
  const packShade = ground(room, .16, .16, 1.08, .86)
  void dressCamp(room, [wilson, scott, bowers], pack, props)
    .catch(error => console.warn('Using the procedural camp', error))

  return {
    room,
    pack,
    packShade,
    centerHead: scott.head,
    centerArm: scott.rightArm,
    leftHead: wilson.head,
    rightHead: bowers.head,
    lanternLight,
    lanternFlame,
  }
}
