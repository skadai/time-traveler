import {
  BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group,
  MathUtils, Matrix4, Mesh, SphereGeometry, TorusGeometry, Vector3, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createToonMaterial } from '../render/toon'

export type HorseCoat = 'black' | 'grey'

export interface RiderRig {
  torso: Group
  scarfPivot: Group
  tailSegments: Group[]
  hooves: Mesh[]
  root: Group
  update(dt: number, speed: number, turn: number, jump: number, tired: number, reach?: number, carrying?: boolean): void
}

const boxGeo = new BoxGeometry()
const padGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.22)
const sphereGeo = new SphereGeometry(0.5, 16, 12)
const cylGeo = new CylinderGeometry(0.5, 0.5, 1, 10)
// Note: makeBone(origin, target) orients +Y downward toward target, so radiusTop sits at the LOWER joint!
const upperLegGeo = new CylinderGeometry(0.30, 0.56, 1, 10)
const lowerLegGeo = new CylinderGeometry(0.34, 0.45, 1, 10)
const hoofGeo = new CylinderGeometry(0.38, 0.52, 1, 10)
const earGeo = new CylinderGeometry(0.08, 0.45, 1, 6)
const ringGeo = new TorusGeometry(0.5, 0.11, 6, 14)
const upAxis = new Vector3(0, 1, 0)

function paint(
  color: number,
  shadowColor: number,
  shadowTint = 0.62,
  opts?: { side?: typeof DoubleSide; transparent?: boolean; opacity?: number },
) {
  return createToonMaterial({
    color,
    shadowColor,
    bands: 3,
    shadowTint,
    side: opts?.side,
    transparent: opts?.transparent,
    opacity: opts?.opacity,
  })
}

function addPart(
  parent: Group,
  geo: BufferGeometry,
  mat: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const m = new Mesh(geo, mat)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  parent.add(m)
  return m
}

function makeBone(parent: Group, mat: Material, widthX: number, widthZ: number, geo: BufferGeometry = padGeo) {
  const m = addPart(parent, geo, mat, 0, 0, 0, widthX, 1, widthZ)
  const dir = new Vector3()
  return (a: Vector3, b: Vector3) => {
    dir.subVectors(b, a)
    const len = Math.max(0.001, dir.length())
    m.position.lerpVectors(a, b, 0.5)
    m.scale.set(widthX, len, widthZ)
    m.quaternion.setFromUnitVectors(upAxis, dir.divideScalar(len))
  }
}

// Lofted elliptical cross-section builder for organic ligne-claire silhouettes
// (horse torso, arched neck, sculpted head, continuous mane & flowing scarf).
function loftProfile(
  rings: Array<[number, number, number, number, number]>, // [y, z, halfW, halfH, tiltX]
  segments = 12,
): BufferGeometry {
  const positions: number[] = []
  const indices: number[] = []
  for (let r = 0; r < rings.length; r++) {
    const [cy, cz, hw, hh, tilt] = rings[r]
    const ct = Math.cos(tilt)
    const st = Math.sin(tilt)
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2
      const lx = Math.sin(a) * hw
      const ly = Math.cos(a) * hh
      positions.push(lx, cy + ly * ct, cz + ly * st)
    }
    if (r === 0) continue
    const prev = (r - 1) * segments
    const cur = r * segments
    for (let s = 0; s < segments; s++) {
      const n = (s + 1) % segments
      indices.push(prev + s, cur + s, cur + n, prev + s, cur + n, prev + n)
    }
  }
  // End caps
  const firstCenter = positions.length / 3
  positions.push(0, rings[0][0], rings[0][1])
  for (let s = 0; s < segments; s++) {
    const n = (s + 1) % segments
    indices.push(firstCenter, n, s)
  }
  const lastRing = (rings.length - 1) * segments
  const lastCenter = positions.length / 3
  positions.push(0, rings[rings.length - 1][0], rings[rings.length - 1][1])
  for (let s = 0; s < segments; s++) {
    const n = (s + 1) % segments
    indices.push(lastCenter, lastRing + s, lastRing + n)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Sculpted Russian Orlov riding horse body: deep chest, arched withers, trim waist, muscular croup.
function buildHorseBarrelGeometry(): BufferGeometry {
  // Rings run from chest (-Z) to croup (+Z), tilted vertical (tilt = 0 -> ellipse in XY plane)
  return loftProfile(
    [
      [-0.03, -0.78, 0.14, 0.17, 0],
      [-0.01, -0.66, 0.26, 0.28, 0],
      [0.04, -0.46, 0.30, 0.33, 0],
      [0.06, -0.24, 0.28, 0.32, 0],
      [0.00, 0.02, 0.275, 0.285, 0],
      [0.03, 0.28, 0.285, 0.295, 0],
      [0.08, 0.54, 0.31, 0.315, 0],
      [0.05, 0.74, 0.25, 0.255, 0],
      [0.01, 0.86, 0.12, 0.14, 0],
    ],
    14,
  )
}

// Gracefully arched muscular horse neck rising from chest to poll.
function buildHorseNeckGeometry(): BufferGeometry {
  return loftProfile(
    [
      [-0.04, 0.08, 0.21, 0.27, 0.95],
      [0.14, -0.06, 0.175, 0.235, 0.85],
      [0.34, -0.19, 0.145, 0.195, 0.78],
      [0.52, -0.32, 0.12, 0.155, 0.72],
      [0.66, -0.43, 0.105, 0.125, 0.65],
    ],
    12,
  )
}

// Continuous sculpted horse mane flowing seamlessly along the neck crest.
function buildHorseManeGeometry(): BufferGeometry {
  return loftProfile(
    [
      [0.08, 0.14, 0.055, 0.085, 0.85],
      [0.24, 0.01, 0.068, 0.115, 0.78],
      [0.42, -0.12, 0.065, 0.115, 0.72],
      [0.58, -0.24, 0.058, 0.10, 0.65],
      [0.69, -0.36, 0.042, 0.072, 0.55],
    ],
    8,
  )
}

// Sculpted Russian horse head: cranium & strong jowl tapering cleanly downward toward velvet muzzle.
// Nose axis runs along (0, -0.75, -0.82), so cross-section normal tilt is NEGATIVE (-0.75 rad)
// to give full anatomical jaw/cheek depth from the side profile!
function buildHorseHeadGeometry(): BufferGeometry {
  return loftProfile(
    [
      [0.05, 0.04, 0.088, 0.095, -0.58],
      [0.00, -0.05, 0.122, 0.148, -0.68], // broad forehead + strong equine jowl
      [-0.08, -0.15, 0.104, 0.128, -0.74], // cheekbone & deep jaw
      [-0.18, -0.27, 0.078, 0.096, -0.78], // sculpted nasal bridge
      [-0.27, -0.37, 0.068, 0.084, -0.80], // nostrils
      [-0.33, -0.43, 0.052, 0.064, -0.82], // velvet muzzle tip
    ],
    12,
  )
}

// Analytical 2-bone IK solver: guarantees exact joint lengths and grounded hoof contact at y = 0.
const ikToTarget = new Vector3()
const ikFwd = new Vector3()
const ikNormal = new Vector3()

function solveTwoBoneIK(
  origin: Vector3,
  target: Vector3,
  len1: number,
  len2: number,
  bendHint: Vector3,
  outMid: Vector3,
) {
  ikToTarget.subVectors(target, origin)
  const rawDist = ikToTarget.length()
  const minD = Math.abs(len1 - len2) + 0.035
  const maxD = len1 + len2 - 0.008
  const d = MathUtils.clamp(rawDist, minD, maxD)
  if (rawDist > 1e-5) ikFwd.copy(ikToTarget).divideScalar(rawDist)
  else ikFwd.set(0, -1, 0)

  const cosA = MathUtils.clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1)
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA))

  const proj = bendHint.dot(ikFwd)
  ikNormal.copy(bendHint).addScaledVector(ikFwd, -proj)
  const nLen = ikNormal.length()
  if (nLen > 1e-5) ikNormal.divideScalar(nLen)
  else ikNormal.set(0, 0, -1)

  outMid
    .copy(origin)
    .addScaledVector(ikFwd, len1 * cosA)
    .addScaledVector(ikNormal, len1 * sinA)
}

function wrap01(v: number) {
  const r = v % 1
  return r < 0 ? r + 1 : r
}

interface LegRig {
  isFront: boolean
  side: number
  hipLocal: Vector3
  restX: number
  restZ: number
  len1: number
  len2: number
  bendHint: Vector3
  origin: Vector3
  mid: Vector3
  fetlock: Vector3
  hoofTop: Vector3
  hoofPos: Vector3
  upper: (a: Vector3, b: Vector3) => void
  lower: (a: Vector3, b: Vector3) => void
  pastern: (a: Vector3, b: Vector3) => void
  shoulderCap: Mesh
  jointCap: Mesh
  fetlockCap: Mesh
  hoof: Mesh
}

function createLeg(
  root: Group,
  isFront: boolean,
  side: number,
  upperMat: Material,
  lowerMat: Material,
  hoofMat: Material,
): LegRig {
  const restX = side * (isFront ? 0.195 : 0.205)
  const restZ = isFront ? -0.56 : 0.56
  const hipLocal = new Vector3(side * (isFront ? 0.19 : 0.20), isFront ? -0.04 : 0.03, isFront ? -0.52 : 0.53)

  const upperW = isFront ? 0.175 : 0.23
  const upperD = isFront ? 0.195 : 0.26
  const lowerW = 0.104
  const lowerD = 0.114

  const shoulderCap = addPart(root, sphereGeo, upperMat, 0, 0, 0, isFront ? 0.24 : 0.30, isFront ? 0.28 : 0.34, isFront ? 0.28 : 0.34)
  const upper = makeBone(root, upperMat, upperW, upperD, upperLegGeo)
  const lower = makeBone(root, lowerMat, lowerW, lowerD, lowerLegGeo)
  const pastern = makeBone(root, lowerMat, 0.084, 0.09, cylGeo)
  const jointCap = addPart(root, sphereGeo, upperMat, 0, 0, 0, isFront ? 0.125 : 0.14, isFront ? 0.13 : 0.15, isFront ? 0.135 : 0.15)
  const fetlockCap = addPart(root, sphereGeo, lowerMat, 0, 0, 0, 0.104, 0.098, 0.11)
  // Flat-bottomed tapered hoof (height 0.092 m -> bottom rests squarely at y = 0 when y = 0.046)
  const hoof = addPart(root, hoofGeo, hoofMat, restX, 0.046, restZ, 0.138, 0.092, 0.152)

  return {
    isFront,
    side,
    hipLocal,
    restX,
    restZ,
    len1: isFront ? 0.56 : 0.59,
    len2: isFront ? 0.51 : 0.55,
    // Front carpus/knee bends FORWARD (-Z); hind hock bends BACKWARD (+Z).
    bendHint: new Vector3(0, 0, isFront ? -1 : 1),
    origin: new Vector3(),
    mid: new Vector3(),
    fetlock: new Vector3(),
    hoofTop: new Vector3(),
    hoofPos: new Vector3(restX, 0, restZ),
    upper,
    lower,
    pastern,
    shoulderCap,
    jointCap,
    fetlockCap,
    hoof,
  }
}

/**
 * 1849 Imperial Russian winter courier mounted on a black or dapple-grey Orlov riding horse.
 * Metric units, Y-up, facing -Z, origin (0, 0, 0) at the ground center of the four hooves.
 */
export function createRider(coat: HorseCoat): RiderRig {
  const root = new Group()
  root.name = coat === 'black' ? 'ImperialCourierBlack' : 'ImperialCourierGrey'

  const isGrey = coat === 'grey'
  const horseMain = isGrey ? paint(0xd8dde5, 0x929db6, 0.62) : paint(0x323442, 0x1c1d28, 0.68)
  const horseLegLower = isGrey ? paint(0x697286, 0x3f465a, 0.64) : paint(0x272834, 0x151621, 0.68)
  const maneMat = isGrey ? paint(0x747d90, 0x464e62, 0.64) : paint(0x20212c, 0x13141c, 0.7)
  const hoofMat = paint(0x292731, 0x17161f, 0.7)
  const blazeMat = paint(0xeae4da, 0xb5b2c5, 0.56)
  const eyeMat = paint(0x1a1822, 0x100f18, 0.7)

  const saddleLeather = paint(0x885435, 0x543225, 0.64)
  const tackDark = paint(0x473127, 0x2a1d1f, 0.66)
  const saddleCloth = isGrey ? paint(0x8e3b33, 0x582327, 0.64) : paint(0x9a3d33, 0x602529, 0.64)
  const clothTrim = paint(0xd6b479, 0x9b7b4e, 0.58)
  const brassMat = paint(0xe2b761, 0x9f7536, 0.56)

  // 1849 Imperial Russian winter courier uniform (deep charcoal-navy shinel greatcoat, astrakhan fur hat)
  const greatcoat = paint(0x364252, 0x212939, 0.66, { side: DoubleSide })
  const capeMat = paint(0x2d3847, 0x1b2231, 0.66, { side: DoubleSide })
  const furHatMat = paint(0x292932, 0x181821, 0.68)
  const capCrownMat = paint(0x455770, 0x2a364b, 0.64)
  const collarFur = paint(0x454048, 0x292630, 0.66)
  const hairMat = paint(0x3d302a, 0x251d1f, 0.68)
  const bootMat = paint(0x25232c, 0x15141d, 0.7)
  const skinMat = paint(0xe2b38f, 0xa37364, 0.58)
  const scarfMat = paint(0xaa3d33, 0x692427, 0.62, { side: DoubleSide })
  const paperMat = paint(0xf4ede0, 0xc3bbb4, 0.55)
  const sealMat = paint(0xc9352b, 0x822022, 0.6)
  const frostMat = paint(0xeef4fb, 0xc4d0e6, 0.45, { transparent: true, opacity: 0.48 })

  // --------------------------------------------------------------------------
  // 1. LOFTED SCULPTED HORSE BARREL, CHEST, CROUP & CAVALRY TACK
  // --------------------------------------------------------------------------
  const body = new Group()
  const restBodyY = 1.24
  body.position.set(0, restBodyY, 0)
  root.add(body)

  body.add(new Mesh(buildHorseBarrelGeometry(), horseMain))

  // Saddle blanket, girth strap, sculpted cavalry saddle & rolled winter coat behind cantle
  addPart(body, padGeo, clothTrim, 0, 0.21, 0.02, 0.62, 0.18, 0.78)
  addPart(body, padGeo, saddleCloth, 0, 0.225, 0.02, 0.60, 0.17, 0.73)
  addPart(body, padGeo, tackDark, 0, -0.01, -0.14, 0.58, 0.59, 0.105)
  addPart(body, padGeo, saddleLeather, 0, 0.285, 0.01, 0.44, 0.13, 0.52)
  addPart(body, padGeo, saddleLeather, 0, 0.34, -0.22, 0.36, 0.16, 0.14).rotation.x = 0.25
  addPart(body, padGeo, saddleLeather, 0, 0.36, 0.24, 0.38, 0.17, 0.14).rotation.x = -0.3
  addPart(body, cylGeo, capeMat, 0, 0.345, 0.36, 0.17, 0.54, 0.17).rotation.z = Math.PI / 2
  for (const side of [-1, 1]) {
    addPart(body, padGeo, saddleLeather, side * 0.29, 0.08, -0.02, 0.06, 0.38, 0.34).rotation.z = side * 0.12
    addPart(body, cylGeo, tackDark, side * 0.15, 0.345, 0.36, 0.185, 0.04, 0.185).rotation.z = Math.PI / 2
  }

  // --------------------------------------------------------------------------
  // 2. LOFTED ARCHED NECK, CONTINUOUS MANE, SCULPTED HEAD, EARS & BRIDLE
  // --------------------------------------------------------------------------
  const neckPivot = new Group()
  neckPivot.position.set(0, 0.10, -0.54)
  body.add(neckPivot)

  neckPivot.add(new Mesh(buildHorseNeckGeometry(), horseMain))
  const maneMesh = new Mesh(buildHorseManeGeometry(), maneMat)
  maneMesh.position.set(0.03, 0, 0)
  neckPivot.add(maneMesh)

  // Sculpted horse head pivot at the poll (nose slopes cleanly downward & forward along -Z/-Y!)
  const headPivot = new Group()
  headPivot.position.set(0, 0.65, -0.43)
  neckPivot.add(headPivot)

  headPivot.add(new Mesh(buildHorseHeadGeometry(), horseMain))
  // Forelock tuft sweeping neatly down between the ears
  addPart(headPivot, padGeo, maneMat, 0, 0.09, -0.09, 0.065, 0.11, 0.075).rotation.x = 0.62
  // Subtle white forehead star/blaze flush along the bridge of the black horse's nose
  if (!isGrey) {
    const blaze = addPart(headPivot, padGeo, blazeMat, 0, -0.06, -0.215, 0.042, 0.16, 0.022)
    blaze.rotation.x = -0.82
  }

  // Articulated tapered equine ears & alert eyes placed cleanly on the cheek plane
  const ears: Group[] = []
  for (const side of [-1, 1]) {
    const earGroup = new Group()
    earGroup.position.set(side * 0.072, 0.10, 0.01)
    addPart(earGroup, earGeo, horseMain, 0, 0.075, 0, 0.062, 0.16, 0.068)
    headPivot.add(earGroup)
    ears.push(earGroup)
    addPart(headPivot, sphereGeo, eyeMat, side * 0.102, -0.01, -0.145, 0.044, 0.044, 0.044)
  }

  // Flush leather bridle (browband, cheek straps, noseband) + brass bit rings
  addPart(headPivot, padGeo, tackDark, 0, 0.06, -0.125, 0.21, 0.028, 0.065).rotation.x = -0.68
  addPart(headPivot, padGeo, tackDark, 0, -0.22, -0.32, 0.165, 0.036, 0.185).rotation.x = -0.78
  const bitAnchors: Group[] = []
  for (const side of [-1, 1]) {
    const cheek = addPart(headPivot, padGeo, tackDark, side * 0.094, -0.11, -0.21, 0.024, 0.30, 0.028)
    cheek.rotation.x = 0.78
    const bitAnchor = new Group()
    bitAnchor.position.set(side * 0.092, -0.28, -0.35)
    addPart(bitAnchor, ringGeo, brassMat, 0, 0, 0, 0.068, 0.068, 0.068).rotation.y = Math.PI / 2
    headPivot.add(bitAnchor)
    bitAnchors.push(bitAnchor)
  }

  // Subtle translucent cold-air winter breath puffs from the nostrils
  const breathPuffs: Mesh[] = []
  for (const side of [-1, 1]) {
    const puff = addPart(headPivot, sphereGeo, frostMat, side * 0.045, -0.31, -0.46, 0.06, 0.05, 0.08)
    puff.userData.noOutline = true
    breathPuffs.push(puff)
  }

  // --------------------------------------------------------------------------
  // 3. FLOWING 5-SEGMENT TAPERED BACKWARD-STREAMING HORSE TAIL
  // --------------------------------------------------------------------------
  const tailSegments: Group[] = []
  let tailParent: Group = body
  const tailDims: Array<[number, number, number, number, number]> = [
    [0, 0.12, 0.80, 0.13, 0.22],
    [0, -0.16, 0.02, 0.16, 0.25],
    [0, -0.20, 0.01, 0.145, 0.25],
    [0, -0.20, 0.01, 0.11, 0.24],
    [0, -0.19, 0.01, 0.065, 0.22],
  ]
  for (const [tx, ty, tz, w, h] of tailDims) {
    const seg = new Group()
    seg.position.set(tx, ty, tz)
    addPart(seg, sphereGeo, maneMat, 0, -h * 0.45, 0, w, h * 1.18, w * 1.15)
    tailParent.add(seg)
    tailSegments.push(seg)
    tailParent = seg
  }

  // --------------------------------------------------------------------------
  // 4. FOUR ARTICULATED IK LEGS (GROUNDED HOOVES AT Y = 0)
  // --------------------------------------------------------------------------
  const legs: LegRig[] = [
    createLeg(root, true, -1, horseMain, horseLegLower, hoofMat),  // 0: LF
    createLeg(root, true, 1, horseMain, horseLegLower, hoofMat),   // 1: RF
    createLeg(root, false, -1, horseMain, horseLegLower, hoofMat), // 2: LH
    createLeg(root, false, 1, horseMain, horseLegLower, hoofMat),  // 3: RH
  ]

  // --------------------------------------------------------------------------
  // 5. 1849 IMPERIAL RUSSIAN WINTER COURIER (MOUNTED IN SADDLE)
  // --------------------------------------------------------------------------
  const riderRoot = new Group()
  riderRoot.position.set(0, 0.34, 0.0)
  body.add(riderRoot)

  addPart(riderRoot, padGeo, greatcoat, 0, 0.06, 0.0, 0.38, 0.18, 0.34)
  for (const side of [-1, 1]) {
    const thigh = addPart(riderRoot, padGeo, greatcoat, side * 0.24, -0.10, -0.09, 0.155, 0.36, 0.175)
    thigh.rotation.set(-0.52, 0, side * 0.18)
    const calf = addPart(riderRoot, padGeo, bootMat, side * 0.28, -0.37, -0.08, 0.132, 0.38, 0.145)
    calf.rotation.set(0.32, 0, -side * 0.05)
    const bootFoot = addPart(riderRoot, padGeo, bootMat, side * 0.28, -0.54, -0.15, 0.122, 0.11, 0.25)
    bootFoot.rotation.x = 0.08
    addPart(riderRoot, boxGeo, tackDark, side * 0.285, -0.26, -0.10, 0.024, 0.52, 0.03)
    addPart(riderRoot, ringGeo, brassMat, side * 0.28, -0.56, -0.14, 0.12, 0.12, 0.08)
  }

  // Full split riding greatcoat tails draping over the horse's hindquarters (matching sheet.jpg Panel 2)
  const coatTails: Group[] = []
  for (const side of [-1, 1]) {
    const tail = new Group()
    tail.position.set(side * 0.16, 0.08, 0.14)
    const panel = addPart(tail, padGeo, greatcoat, side * 0.05, -0.22, 0.22, 0.30, 0.54, 0.065)
    panel.rotation.set(0.76, side * 0.22, side * 0.14)
    riderRoot.add(tail)
    coatTails.push(tail)
  }

  // Rider upper torso (leans dynamically forward into gallop/jump and banks into turns)
  const torso = new Group()
  torso.position.set(0, 0.12, 0.0)
  riderRoot.add(torso)

  addPart(torso, padGeo, greatcoat, 0, 0.27, 0.0, 0.46, 0.56, 0.30)
  addPart(torso, padGeo, capeMat, 0, 0.42, 0.01, 0.58, 0.27, 0.36)
  addPart(torso, padGeo, collarFur, 0, 0.565, 0.0, 0.42, 0.14, 0.35)
  addPart(torso, padGeo, scarfMat, 0, 0.54, -0.02, 0.33, 0.09, 0.30)
  addPart(torso, padGeo, tackDark, 0, 0.11, 0.0, 0.48, 0.075, 0.32)
  addPart(torso, boxGeo, brassMat, 0, 0.11, -0.165, 0.08, 0.065, 0.02)
  for (const side of [-1, 1]) {
    addPart(torso, padGeo, brassMat, side * 0.255, 0.55, 0.0, 0.125, 0.045, 0.16)
  }
  const crossStrap = addPart(torso, boxGeo, tackDark, 0, 0.30, 0.0, 0.055, 0.64, 0.33)
  crossStrap.rotation.z = 0.58

  // Hip dispatch satchel holding the cream parchment Imperial reprieve & crimson wax seal
  const satchel = new Group()
  satchel.position.set(0.25, 0.06, 0.08)
  satchel.rotation.y = 0.35
  addPart(satchel, padGeo, saddleLeather, 0, 0, 0, 0.12, 0.24, 0.28)
  addPart(satchel, padGeo, tackDark, 0, 0.06, 0, 0.13, 0.11, 0.29)
  addPart(satchel, boxGeo, paperMat, 0.02, 0.14, 0.02, 0.035, 0.13, 0.18).rotation.z = -0.12
  addPart(satchel, cylGeo, sealMat, 0.045, 0.14, 0.02, 0.055, 0.018, 0.055).rotation.z = Math.PI / 2
  torso.add(satchel)

  // Seamless curved crimson scarf ribbon anchored directly inside the fur collar
  const scarfPivot = new Group()
  scarfPivot.position.set(-0.14, 0.52, 0.12)
  torso.add(scarfPivot)
  const scarfGeo = loftProfile(
    [
      [0.0, 0.0, 0.065, 0.024, 0],
      [-0.02, 0.16, 0.068, 0.022, 0.12],
      [-0.06, 0.34, 0.064, 0.020, 0.18],
      [-0.09, 0.52, 0.056, 0.018, 0.15],
      [-0.10, 0.66, 0.040, 0.014, 0.10],
    ],
    8,
  )
  scarfPivot.add(new Mesh(scarfGeo, scarfMat))

  // Rider head with dark hair at back/sides + tall astrakhan fur winter cap & brass Imperial cockade
  const riderHead = new Group()
  riderHead.position.set(0, 0.63, -0.01)
  torso.add(riderHead)
  addPart(riderHead, sphereGeo, skinMat, 0, 0.11, -0.03, 0.24, 0.26, 0.24)
  addPart(riderHead, sphereGeo, hairMat, 0, 0.12, 0.02, 0.255, 0.265, 0.245) // hair covering back of head
  addPart(riderHead, padGeo, skinMat, 0, 0.10, -0.15, 0.046, 0.065, 0.048) // nose
  addPart(riderHead, cylGeo, furHatMat, 0, 0.25, -0.01, 0.31, 0.21, 0.31)
  addPart(riderHead, cylGeo, capCrownMat, 0, 0.35, -0.01, 0.25, 0.06, 0.25)
  addPart(riderHead, cylGeo, brassMat, 0, 0.25, -0.158, 0.06, 0.02, 0.06).rotation.x = Math.PI / 2

  // Articulated rider arms + gloved hands holding the reins
  const riderArms: Array<{
    side: number
    shoulder: Vector3
    elbow: Vector3
    hand: Vector3
    upper: (a: Vector3, b: Vector3) => void
    forearm: (a: Vector3, b: Vector3) => void
    elbowCap: Mesh
    glove: Mesh
  }> = []
  for (const side of [-1, 1]) {
    const shoulder = new Vector3(side * 0.255, 0.47, -0.01)
    const elbow = new Vector3(side * 0.31, 0.25, -0.10)
    const hand = new Vector3(side * 0.16, 0.20, -0.34)
    addPart(torso, sphereGeo, capeMat, shoulder.x, shoulder.y, shoulder.z, 0.175, 0.175, 0.175)
    const upper = makeBone(torso, greatcoat, 0.145, 0.145, padGeo)
    const elbowCap = addPart(torso, sphereGeo, greatcoat, elbow.x, elbow.y, elbow.z, 0.14, 0.14, 0.14)
    const forearm = makeBone(torso, greatcoat, 0.125, 0.125, padGeo)
    const glove = addPart(torso, padGeo, tackDark, hand.x, hand.y, hand.z, 0.105, 0.10, 0.125)
    riderArms.push({ side, shoulder, elbow, hand, upper, forearm, elbowCap, glove })
  }

  // Dynamic 2-segment leather reins connecting bit rings to rider's gloved hands in root space
  const reinBones = [0, 1].map(() => ({
    front: makeBone(root, tackDark, 0.02, 0.02, cylGeo),
    back: makeBone(root, tackDark, 0.02, 0.02, cylGeo),
  }))

  // --------------------------------------------------------------------------
  // 6. GAIT & KINEMATICS STATE (Walk -> Trot -> Gallop + Turn + Jump + Tired)
  // --------------------------------------------------------------------------
  let cycle = 0
  let idleTime = 0
  let smoothSpeed = 0
  let smoothTurn = 0
  let smoothJump = 0
  let smoothTired = 0

  const tmpBit = new Vector3()
  const tmpHand = new Vector3()
  const tmpMidRein = new Vector3()
  const tmpMat = new Matrix4()
  const tmpHeadToRoot = new Matrix4()
  const tmpTorsoToRoot = new Matrix4()

  // Phase offsets per leg [LF, RF, LH, RH]:
  const walkPhases = [0.25, 0.75, 0.0, 0.5]
  const trotPhases = [0.0, 0.5, 0.5, 0.0]
  const gallopPhases = [0.45, 0.64, 0.0, 0.18]

  function update(dt: number, speed: number, turn: number, jump: number, tired: number, reach=0, carrying=true) {
    const safeDt = MathUtils.clamp(dt || 0, 0, 0.08)
    const targetSpeed = MathUtils.clamp(speed || 0, 0, 15)
    const targetTurn = MathUtils.clamp(turn || 0, -1, 1)
    const targetJump = MathUtils.clamp(jump || 0, 0, 1)
    const targetTired = MathUtils.clamp(tired || 0, 0, 1)

    if (safeDt === 0) {
      smoothSpeed = targetSpeed
      smoothTurn = targetTurn
      smoothJump = targetJump
      smoothTired = targetTired
    } else {
      const k = 1 - Math.exp(-safeDt * 12)
      smoothSpeed += (targetSpeed - smoothSpeed) * k
      smoothTurn += (targetTurn - smoothTurn) * k
      smoothJump += (targetJump - smoothJump) * (1 - Math.exp(-safeDt * 16))
      smoothTired += (targetTired - smoothTired) * (1 - Math.exp(-safeDt * 6))
    }

    idleTime += safeDt

    const moveBlend = MathUtils.smoothstep(smoothSpeed, 0.15, 0.85)
    const trotWeight = MathUtils.smoothstep(smoothSpeed, 3.2, 5.2) * (1 - MathUtils.smoothstep(smoothSpeed, 7.2, 9.2))
    const gallopWeight = MathUtils.smoothstep(smoothSpeed, 7.2, 9.5)
    const walkWeight = Math.max(0, 1 - trotWeight - gallopWeight)

    const strideFreq =
      smoothSpeed < 0.2
        ? 0
        : (0.95 + smoothSpeed * 0.145) * (1 - 0.10 * smoothTired)
    cycle = wrap01(cycle + safeDt * strideFreq * (1 - 0.55 * smoothJump))

    const twoPi = Math.PI * 2
    const breathFreq = 1.65 + smoothTired * 1.9 + smoothSpeed * 0.16
    const breath = Math.sin(idleTime * breathFreq)
    const trotBounce = Math.abs(Math.sin(cycle * twoPi)) * 0.055 * trotWeight
    const gallopBounce = Math.sin(cycle * twoPi - 0.4) * 0.082 * gallopWeight
    const walkBounce = Math.sin(cycle * twoPi * 2) * 0.018 * walkWeight
    const groundedFactor = 1 - smoothJump

    const bodyBob =
      (walkBounce + trotBounce + gallopBounce) * moveBlend * groundedFactor +
      breath * (0.008 + 0.015 * smoothTired) * (1 - moveBlend * 0.5) -
      0.03 * smoothTired * moveBlend
    const gallopRock = Math.sin(cycle * twoPi + 0.35) * (0.105 * gallopWeight + 0.025 * trotWeight) * moveBlend
    const jumpPitch = smoothJump * (0.28 - 0.16 * smoothJump)
    const bankRoll = -smoothTurn * (0.06 + 0.20 * MathUtils.clamp(smoothSpeed / 12, 0, 1)) * (1 - 0.3 * smoothJump)

    body.position.set(smoothTurn * 0.03 * moveBlend, restBodyY + bodyBob, 0)
    body.rotation.set(
      gallopRock * groundedFactor + jumpPitch,
      -smoothTurn * 0.09 * moveBlend,
      bankRoll,
      'YXZ',
    )

    // Neck & head carriage: proud arch at rest/trot, stretched forward in gallop, dropped when tired
    const neckBob =
      (Math.sin(cycle * twoPi + 1.1) * 0.13 * gallopWeight +
        Math.sin(cycle * twoPi * 2) * 0.042 * walkWeight) *
        moveBlend *
        groundedFactor +
      Math.sin(idleTime * 1.1) * 0.022 * (1 - moveBlend)
    const tiredDrop = smoothTired * 0.26
    const gallopStretch = gallopWeight * 0.18 * moveBlend
    neckPivot.rotation.set(
      -(gallopStretch + tiredDrop + smoothJump * 0.22) + neckBob,
      -smoothTurn * 0.28,
      smoothTurn * 0.08,
      'YXZ',
    )
    headPivot.rotation.set(
      0.05 + gallopStretch * 0.45 - smoothTired * 0.08 - neckBob * 0.55 + smoothJump * 0.16,
      -smoothTurn * 0.22,
      0,
      'YXZ',
    )

    for (const [idx, ear] of ears.entries()) {
      const side = idx === 0 ? -1 : 1
      const twitch = Math.sin(idleTime * 2.3 + side * 2.1) * 0.05 * (1 - moveBlend)
      ear.rotation.set(-0.14 + smoothTired * 0.65 + twitch, side * 0.14, side * (0.12 + smoothTired * 0.24))
    }

    // Subtle mane sway with speed
    maneMesh.rotation.z = Math.sin(idleTime * (4.8 + smoothSpeed * 0.65)) * (0.02 + smoothSpeed * 0.005)

    // Subtle translucent winter frost breath puffs from nostrils
    const breathCycle = wrap01(idleTime * (0.48 + smoothTired * 0.55 + smoothSpeed * 0.04))
    const puffLife = Math.sin(Math.min(1, breathCycle * 1.35) * Math.PI)
    const puffScale = (0.015 + 0.085 * smoothTired + 0.025 * MathUtils.clamp(smoothSpeed / 12, 0, 1)) * puffLife
    for (const [idx, puff] of breathPuffs.entries()) {
      const side = idx === 0 ? -1 : 1
      puff.visible = puffScale > 0.014
      if (puff.visible) {
        puff.position.set(
          side * (0.048 + breathCycle * 0.05),
          -0.31 + breathCycle * 0.06,
          -0.46 - breathCycle * 0.14,
        )
        puff.scale.set(puffScale, puffScale * 0.85, puffScale * 1.15)
      }
    }

    // NEGATIVE X rotation lifts the hanging -Y tail cleanly BACKWARD (+Z) behind the croup!
    const tailLift = 0.34 + MathUtils.clamp(smoothSpeed / 13, 0, 1) * 0.78 + smoothJump * 0.28 - smoothTired * 0.24
    for (let i = 0; i < tailSegments.length; i++) {
      const wave = Math.sin(idleTime * (3.0 + smoothSpeed * 0.68) - i * 0.85)
      const swish = Math.sin(idleTime * 1.45 - i * 0.55) * (0.11 * (1 - moveBlend) + 0.05 * moveBlend)
      tailSegments[i].rotation.x = i === 0 ? -(tailLift + wave * 0.07) : 0.14 + wave * (0.08 + 0.03 * i)
      tailSegments[i].rotation.z = swish - smoothTurn * 0.12
    }

    // ------------------------------------------------------------------------
    // UPDATE ALL 4 IK LEGS WITH GUARANTEED GROUNDED STANCE AT Y = 0
    // ------------------------------------------------------------------------
    body.updateMatrix()

    const strideHalfZ =
      (0.30 * walkWeight + 0.44 * trotWeight + 0.62 * gallopWeight) *
      moveBlend *
      (1 - 0.14 * smoothTired)
    const swingLiftH =
      (0.14 * walkWeight + 0.23 * trotWeight + 0.34 * gallopWeight) *
      moveBlend *
      (1 - 0.15 * smoothTired)
    const stanceDuty = 0.66 * walkWeight + 0.48 * trotWeight + 0.34 * gallopWeight

    for (let idx = 0; idx < legs.length; idx++) {
      const leg = legs[idx]
      leg.origin.copy(leg.hipLocal).applyMatrix4(body.matrix)
      leg.shoulderCap.position.copy(leg.origin)

      const phaseOffset =
        walkPhases[idx] * walkWeight + trotPhases[idx] * trotWeight + gallopPhases[idx] * gallopWeight
      const ph = wrap01(cycle + phaseOffset)

      let hoofZ = leg.restZ
      let hoofY = 0
      const hoofX = leg.restX + smoothTurn * (leg.isFront ? -0.05 : 0.04) * moveBlend

      if (moveBlend > 0.005) {
        if (ph < stanceDuty) {
          // WEIGHT-BEARING STANCE PHASE: hoof locked squarely on y = 0!
          const u = ph / stanceDuty
          hoofZ = leg.restZ - strideHalfZ * (1 - 2 * u)
          hoofY = 0
        } else {
          // SWING PHASE: snappy equine knee/hock lift forward
          const u = (ph - stanceDuty) / (1 - stanceDuty)
          const smoothU = u * u * (3 - 2 * u)
          hoofZ = leg.restZ + strideHalfZ * (1 - 2 * smoothU)
          hoofY = Math.sin(Math.PI * u) ** 0.85 * swingLiftH
        }
      }

      if (smoothJump > 0.001) {
        const jumpTargetZ = leg.isFront ? leg.restZ - 0.04 : leg.restZ + 0.44
        const jumpTargetY = leg.isFront ? 0.46 : 0.24
        hoofZ = MathUtils.lerp(hoofZ, jumpTargetZ, smoothJump)
        hoofY = MathUtils.lerp(hoofY, jumpTargetY, smoothJump)
      }

      hoofY = Math.max(0, hoofY)
      leg.hoofPos.set(hoofX, hoofY, hoofZ)

      const hoofPitch =
        hoofY < 0.015
          ? 0
          : leg.isFront
            ? Math.min(0.85, hoofY * 1.9 + smoothJump * 0.4)
            : -Math.min(0.65, hoofY * 1.3 + smoothJump * 0.25)

      leg.hoof.position.set(hoofX, hoofY + 0.046, hoofZ)
      leg.hoof.rotation.set(hoofPitch, 0, 0)

      leg.hoofTop.set(hoofX, hoofY + 0.086, hoofZ)
      leg.fetlock.set(
        hoofX,
        hoofY + 0.182,
        hoofZ + (leg.isFront ? 0.055 : 0.05) + Math.sin(hoofPitch) * 0.04,
      )

      solveTwoBoneIK(leg.origin, leg.fetlock, leg.len1, leg.len2, leg.bendHint, leg.mid)

      leg.upper(leg.origin, leg.mid)
      leg.lower(leg.mid, leg.fetlock)
      leg.pastern(leg.fetlock, leg.hoofTop)
      leg.jointCap.position.copy(leg.mid)
      leg.fetlockCap.position.copy(leg.fetlock)
    }

    // ------------------------------------------------------------------------
    // RIDER POSTURE, ARMS, COAT TAILS, SCARF & DYNAMIC REINS
    // ------------------------------------------------------------------------
    const racingCrouch = MathUtils.clamp((smoothSpeed - 5.0) / 9.0, 0, 1)
    const trotPost = Math.max(0, Math.sin(cycle * twoPi)) * 0.055 * trotWeight * moveBlend * groundedFactor
    const gallopSeat = Math.sin(cycle * twoPi - 0.3) * 0.035 * gallopWeight * moveBlend * groundedFactor
    riderRoot.position.y = 0.34 + trotPost + gallopSeat + smoothJump * 0.12

    const urgeBob = Math.sin(cycle * twoPi + 0.6) * (0.065 * gallopWeight + 0.05 * smoothTired * moveBlend) * groundedFactor
    const torsoPitch = -(0.06 + 0.34 * racingCrouch + 0.24 * smoothJump + 0.16 * smoothTired * moveBlend) + urgeBob
    satchel.children[2].visible=satchel.children[3].visible=carrying
    torso.rotation.set(torsoPitch-.18*Math.abs(reach), -smoothTurn * 0.14, -smoothTurn * 0.18-.62*reach, 'YXZ')
    riderHead.rotation.set(-torsoPitch * 0.72, -smoothTurn * 0.22, smoothTurn * 0.08, 'YXZ')

    for (const [idx, tail] of coatTails.entries()) {
      const side = idx === 0 ? -1 : 1
      const flutter = Math.sin(idleTime * (4.2 + smoothSpeed * 0.7) + side * 1.4) * (0.03 + 0.08 * racingCrouch)
      tail.rotation.set(0.08 + racingCrouch * 0.26 + smoothJump * 0.24 + flutter, 0, side * (0.04 + racingCrouch * 0.08))
    }

    const scarfWave = Math.sin(idleTime * (5.2 + smoothSpeed * 0.85))
    scarfPivot.rotation.set(
      0.10 + racingCrouch * 0.26 + smoothJump * 0.22 + scarfWave * 0.08,
      -0.28 - smoothTurn * 0.22 + Math.cos(idleTime * (4.6 + smoothSpeed * 0.7)) * 0.12,
      scarfWave * 0.06,
    )

    for (const arm of riderArms) {
      const insidePull = arm.side * smoothTurn > 0 ? Math.abs(smoothTurn) * 0.08 : 0
      const handFollowZ = -0.34 - racingCrouch * 0.10 - smoothJump * 0.08 + insidePull - neckBob * 0.22
      const handFollowY = 0.21 - racingCrouch * 0.06 + smoothJump * 0.04 + insidePull * 0.25
      arm.hand.set(arm.side * (0.14 + insidePull * 0.35), handFollowY, handFollowZ)
      arm.elbow.set(
        arm.side * (0.29 + racingCrouch * 0.04),
        0.25 - racingCrouch * 0.04,
        -0.08 + insidePull * 0.5,
      )
      if (arm.side * reach > 0) {
        const amount = Math.abs(reach)
        arm.hand.x += reach * .61
        arm.hand.y -= amount * .15
        arm.elbow.x += reach * .18
        arm.elbow.y -= amount * .075
      }
      arm.upper(arm.shoulder, arm.elbow)
      arm.elbowCap.position.copy(arm.elbow)
      arm.forearm(arm.elbow, arm.hand)
      arm.glove.position.copy(arm.hand)
    }

    // Dynamic 2-segment leather reins purely in root-local space (zero world-matrix dependency)
    neckPivot.updateMatrix()
    headPivot.updateMatrix()
    riderRoot.updateMatrix()
    torso.updateMatrix()
    tmpMat.multiplyMatrices(body.matrix, neckPivot.matrix)
    tmpHeadToRoot.multiplyMatrices(tmpMat, headPivot.matrix)
    tmpMat.multiplyMatrices(body.matrix, riderRoot.matrix)
    tmpTorsoToRoot.multiplyMatrices(tmpMat, torso.matrix)

    const slack = (1 - Math.min(1, racingCrouch + Math.abs(smoothTurn) * 0.6 + smoothJump)) * 0.075
    for (let i = 0; i < 2; i++) {
      tmpBit.copy(bitAnchors[i].position).applyMatrix4(tmpHeadToRoot)
      tmpHand.copy(riderArms[i].hand).applyMatrix4(tmpTorsoToRoot)
      tmpMidRein.lerpVectors(tmpBit, tmpHand, 0.5)
      tmpMidRein.y -= slack
      reinBones[i].front(tmpBit, tmpMidRein)
      reinBones[i].back(tmpMidRein, tmpHand)
    }
  }

  update(0, 0, 0, 0, 0)
  return { root, update, torso, scarfPivot, tailSegments, hooves: legs.map(l=>l.hoof) }
}
