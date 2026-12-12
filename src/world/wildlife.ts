import { collideBody } from '../player/encounters'
import type { SkiState } from '../player/motion'
import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  SphereGeometry,
  type Material,
  type Scene,
} from 'three'
import { createToonMaterial, type ToonMaterialOptions } from '../render/toon'
import { centerAt, elevation } from './course'

type Species = 'penguin' | 'skua' | 'seal'

const unitSphere = new SphereGeometry(1, 14, 10)
const unitCyl = new CylinderGeometry(0.5, 0.5, 1, 10)
const unitRock = new DodecahedronGeometry(0.5, 0)
const matCache = new Map<string, Material>()

function toonMat(key: string, opts: ToonMaterialOptions): Material {
  let m = matCache.get(key)
  if (!m) {
    m = createToonMaterial({
      bands: 3,
      shadowTint: 0.58,
      indirectWeight: 0.34,
      rimStrength: 0.24,
      ...opts,
    })
    matCache.set(key, m)
  }
  return m
}

function shape(
  parent: Group,
  mat: Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  l: number,
  noOutline = false,
) {
  const mesh = new Mesh(unitSphere, mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, l)
  mesh.userData.keepMaterial = true
  if (noOutline) mesh.userData.noOutline = true
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

/** Loft an organic tapered silhouette along Z with dorsal/ventral vertex coloring. */
interface SealSlice {
  z: number
  y: number
  rx: number
  ryTop: number
  ryBot: number
  backHex: number
  bellyHex: number
}

function buildLoftedSealBody(slices: SealSlice[], radialSegments = 18): BufferGeometry {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const cBack = new Color()
  const cBelly = new Color()
  const cMix = new Color()
  const rings = slices.length

  for (let r = 0; r < rings; r++) {
    const s = slices[r]
    cBack.setHex(s.backHex)
    cBelly.setHex(s.bellyHex)
    for (let i = 0; i < radialSegments; i++) {
      const a = (i / radialSegments) * Math.PI * 2
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      const x = ca * s.rx
      const ry = sa >= 0 ? s.ryTop : s.ryBot
      const y = s.y + sa * ry
      positions.push(x, y, s.z)

      // Smooth countershading: silver-slate dorsal coat blending cleanly into cream-silver belly
      const bellyMix = Math.max(0, Math.min(1, 0.5 - sa * 0.72))
      // Subtle Weddell seal pale silver mottling along flanks (never dark muddy blobs)
      const mottle =
        Math.abs(ca) > 0.55 && sa > -0.25 && sa < 0.55
          ? 0.08 * Math.max(0, Math.sin(s.z * 9.5 + i * 2.1) * Math.cos(s.z * 5.2 - sa * 4))
          : 0
      cMix.copy(cBack).lerp(cBelly, bellyMix)
      colors.push(
        Math.min(1, cMix.r + mottle),
        Math.min(1, cMix.g + mottle),
        Math.min(1, cMix.b + mottle * 1.1),
      )
    }
  }

  for (let r = 0; r < rings - 1; r++) {
    const baseA = r * radialSegments
    const baseB = (r + 1) * radialSegments
    for (let i = 0; i < radialSegments; i++) {
      const next = (i + 1) % radialSegments
      // Outward CCW winding when z increases from -1.24 (nose) to +1.22 (tail)
      indices.push(baseA + i, baseB + next, baseB + i)
      indices.push(baseA + i, baseA + next, baseB + next)
    }
  }

  // Cap nose & tail cleanly so the mesh is completely watertight
  const noseCenterIdx = positions.length / 3
  const first = slices[0]
  positions.push(0, first.y, first.z - 0.04)
  cBack.setHex(first.backHex)
  colors.push(cBack.r, cBack.g, cBack.b)
  for (let i = 0; i < radialSegments; i++) {
    const next = (i + 1) % radialSegments
    indices.push(noseCenterIdx, next, i)
  }

  const tailCenterIdx = positions.length / 3
  const last = slices[rings - 1]
  const lastBase = (rings - 1) * radialSegments
  positions.push(0, last.y, last.z + 0.04)
  cBack.setHex(last.backHex)
  colors.push(cBack.r, cBack.g, cBack.b)
  for (let i = 0; i < radialSegments; i++) {
    const next = (i + 1) % radialSegments
    indices.push(tailCenterIdx, lastBase + i, lastBase + next)
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/** Build a sculpted beveled Antarctic blue-ice floe pan ringed by crisp faceted ice chunks & snow drifts. */
function buildIceFloe(): Group {
  const floe = new Group()

  const iceMat = toonMat('wildlife-floe-ice', {
    color: '#76C2DC',
    shadowColor: '#4E86AC',
    shadowTint: 0.48,
    surfaceEffect: 'blueIce',
    specularStrength: 0.36,
    specularPower: 22,
    rimStrength: 0.28,
    rimColor: '#EAF8FF',
    indirectWeight: 0.44,
  })
  const snowRimMat = toonMat('wildlife-floe-snow', {
    color: '#EEF3FA',
    shadowColor: '#B9C0DC',
    shadowTint: 0.5,
    surfaceEffect: 'snow',
    rimStrength: 0.14,
    indirectWeight: 0.4,
  })

  // Organic 10-sided irregular faceted glacial ice pan (outward-facing bevelled slab)
  const verts = 10
  const radii = [1.95, 1.78, 2.08, 2.32, 1.98, 1.82, 2.18, 2.24, 1.88, 2.02]
  const positions: number[] = []
  const indices: number[] = []
  const topY = 0.13
  const midY = 0.05
  const botY = -0.25

  // blueIce reads distance to the UV border as snow coverage. Map the
  // top rim to that border, leaving the centre and the cut sides blue.
  const uv = [0.5, 0.5]
  positions.push(0, topY + 0.015, 0)
  for (let ring = 0; ring < 3; ring++) {
    const scale = ring === 0 ? 0.86 : ring === 1 ? 1.0 : 1.05
    const y = ring === 0 ? topY : ring === 1 ? midY : botY
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2
      const rx = radii[i] * 0.82 * scale
      const rz = radii[i] * 1.16 * scale
      positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz)
      const reach = (ring === 0 ? 0.49 : 0.35) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
      uv.push(0.5 + reach * Math.cos(a), 0.5 + reach * Math.sin(a))
    }
  }

  for (let i = 0; i < verts; i++) {
    const next = (i + 1) % verts
    // As a increases from 0 -> 2π in XZ (cos a, sin a), (0, next, i) is CCW looking from +Y (normal +Y).
    // For the outward-facing bevel & skirt, (t0, t1, m1) and (t0, m1, m0) point outward!
    indices.push(0, 1 + next, 1 + i)
    const t0 = 1 + i
    const t1 = 1 + next
    const m0 = 1 + verts + i
    const m1 = 1 + verts + next
    indices.push(t0, t1, m1, t0, m1, m0)
    const b0 = 1 + verts * 2 + i
    const b1 = 1 + verts * 2 + next
    indices.push(m0, m1, b1, m0, b1, b0)
  }

  const panGeo = new BufferGeometry()
  panGeo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  panGeo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  panGeo.setIndex(indices)
  panGeo.computeVertexNormals()

  const panMesh = new Mesh(panGeo, iceMat)
  panMesh.userData.keepMaterial = true
  panMesh.receiveShadow = true
  floe.add(panMesh)

  // Angular faceted glacial ice chunks & drifted snow cushions softening the perimeter
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    const r = radii[i % radii.length]
    const sx = Math.cos(a) * r * 0.82
    const sz = Math.sin(a) * r * 1.12
    const chunk = new Mesh(unitRock, i % 2 === 0 ? snowRimMat : iceMat)
    chunk.position.set(sx, 0.05, sz)
    chunk.scale.set(0.85, 0.24, 0.56)
    chunk.rotation.set(0.08 * (i % 3 - 1), -a + 0.35, 0.05 * (i % 2 ? 1 : -1))
    chunk.userData.keepMaterial = true
    if (i % 2 === 0) chunk.userData.noOutline = true
    chunk.receiveShadow = true
    floe.add(chunk)
  }

  return floe
}

function penguin() {
  const inkMat = toonMat('wildlife-penguin-ink', {
    color: '#2E3B52',
    shadowColor: '#212A3E',
    shadowTint: 0.45,
    rimStrength: 0.28,
    rimColor: '#D8E5F8',
  })
  const ivoryMat = toonMat('wildlife-ivory', {
    color: '#F4EEDF',
    shadowColor: '#C5C2DC',
    shadowTint: 0.52,
  })
  const ochreMat = toonMat('wildlife-ochre', {
    color: '#EFAE52',
    shadowColor: '#C27E3E',
    shadowTint: 0.48,
  })

  const body = new Group()
  shape(body, inkMat, 0, 0.61, 0, 0.32, 0.58, 0.29)
  shape(body, ivoryMat, 0, 0.59, -0.19, 0.295, 0.5, 0.21)
  shape(body, inkMat, 0, 1.14, -0.05, 0.23, 0.25, 0.23)
  shape(body, ochreMat, 0, 1.12, -0.32, 0.064, 0.064, 0.17)
  for (const side of [-1, 1]) {
    shape(body, ochreMat, side * 0.15, 1.0, -0.17, 0.075, 0.115, 0.06)
    shape(body, inkMat, side * 0.34, 0.65, 0, 0.085, 0.34, 0.13).rotation.z = side * 0.24
    shape(body, inkMat, side * 0.14, 0.07, -0.07, 0.11, 0.065, 0.2)
  }
  return body
}

function skua() {
  const bodyMat = toonMat('wildlife-skua-body', { color: '#786557', shadowColor: '#4E4656' })
  const headMat = toonMat('wildlife-skua-head', { color: '#917D69', shadowColor: '#5F5563' })
  const darkMat = toonMat('wildlife-skua-dark', { color: '#453F4B', shadowColor: '#2E2C3E' })
  const ivoryMat = toonMat('wildlife-ivory', { color: '#F4EEDF', shadowColor: '#C5C2DC' })

  const body = new Group()
  shape(body, bodyMat, 0, 0, 0, 0.18, 0.17, 0.53)
  shape(body, headMat, 0, 0.1, -0.38, 0.145, 0.15, 0.18)
  shape(body, darkMat, 0, 0.08, -0.55, 0.065, 0.06, 0.15)
  shape(body, darkMat, 0, 0, 0.44, 0.17, 0.05, 0.3)
  const wings = [-1, 1].map((side) => {
    const wing = new Group()
    body.add(wing)
    shape(wing, bodyMat, side * 0.37, 0.025, 0, 0.47, 0.072, 0.22)
    shape(wing, darkMat, side * 0.91, 0, 0.11, 0.48, 0.045, 0.15).rotation.y = -side * 0.32
    shape(wing, ivoryMat, side * 0.75, -0.03, 0.055, 0.16, 0.025, 0.12)
    return wing
  })
  return { body, wings }
}

/** Sculpted Antarctic Weddell seal with streamlined lofted body, countershaded silver-cream coat, flippers & expressive face. */
function seal() {
  const body = new Group()

  const sealBodyMat = toonMat('wildlife-seal-body', {
    color: '#FFFFFF',
    vertexColors: true,
    shadowColor: '#8B98B8',
    shadowTint: 0.44,
    rimStrength: 0.34,
    rimColor: '#F6E7D4',
    indirectWeight: 0.42,
  })
  const flipperMat = toonMat('wildlife-seal-flipper', {
    color: '#6C7D8D',
    shadowColor: '#4F5C74',
    shadowTint: 0.48,
    rimStrength: 0.26,
    rimColor: '#E8E3DC',
    indirectWeight: 0.38,
  })
  const muzzleMat = toonMat('wildlife-seal-muzzle', {
    color: '#D5D8D6',
    shadowColor: '#9EA8BE',
    shadowTint: 0.45,
    indirectWeight: 0.42,
  })
  const darkFeatureMat = toonMat('wildlife-seal-dark', {
    color: '#272C3A',
    shadowColor: '#1E2230',
    shadowTint: 0.3,
  })
  const eyeGlintMat = toonMat('wildlife-seal-glint', {
    color: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowTint: 0,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.45,
  })

  // Continuous streamlined Weddell seal loft along Z (nose at -1.25, tail base at +1.22; flat belly rests cleanly at y = 0)
  const backSilver = 0x8296a8
  const headSilver = 0x94a7b8
  const bellyCream = 0xeae6dc
  const torsoGeo = buildLoftedSealBody([
    { z: -1.25, y: 0.56, rx: 0.1, ryTop: 0.08, ryBot: 0.07, backHex: 0xcbd1d4, bellyHex: 0xe2e0d9 },
    { z: -1.12, y: 0.6, rx: 0.21, ryTop: 0.17, ryBot: 0.12, backHex: 0xb2bec8, bellyHex: 0xe6e4dc },
    { z: -0.94, y: 0.63, rx: 0.3, ryTop: 0.27, ryBot: 0.2, backHex: headSilver, bellyHex: bellyCream },
    { z: -0.72, y: 0.55, rx: 0.35, ryTop: 0.28, ryBot: 0.24, backHex: headSilver, bellyHex: bellyCream },
    { z: -0.46, y: 0.44, rx: 0.45, ryTop: 0.34, ryBot: 0.33, backHex: backSilver, bellyHex: bellyCream },
    { z: -0.12, y: 0.4, rx: 0.55, ryTop: 0.39, ryBot: 0.36, backHex: backSilver, bellyHex: bellyCream },
    { z: 0.26, y: 0.37, rx: 0.51, ryTop: 0.36, ryBot: 0.33, backHex: backSilver, bellyHex: bellyCream },
    { z: 0.64, y: 0.31, rx: 0.38, ryTop: 0.28, ryBot: 0.26, backHex: 0x7b8fa2, bellyHex: 0xdddcd4 },
    { z: 0.98, y: 0.23, rx: 0.24, ryTop: 0.19, ryBot: 0.18, backHex: 0x72869a, bellyHex: 0xcfd2cc },
    { z: 1.22, y: 0.18, rx: 0.12, ryTop: 0.11, ryBot: 0.1, backHex: 0x697c90, bellyHex: 0x9aa9b4 },
  ])
  const torsoMesh = new Mesh(torsoGeo, sealBodyMat)
  torsoMesh.userData.keepMaterial = true
  torsoMesh.castShadow = true
  torsoMesh.receiveShadow = true
  body.add(torsoMesh)

  // Soft whisker pads + dark button nose + expressive eyes nestled cleanly into the skull
  for (const side of [-1, 1]) {
    shape(body, muzzleMat, side * 0.082, 0.55, -1.2, 0.105, 0.075, 0.1, true)
    shape(body, darkFeatureMat, side * 0.205, 0.705, -1.03, 0.052, 0.056, 0.048, true)
    shape(body, eyeGlintMat, side * 0.228, 0.725, -1.06, 0.017, 0.019, 0.015, true)

    // Whiskers (3 delicate pale strands per side, no outline)
    for (let w = 0; w < 3; w++) {
      const whisker = new Mesh(unitCyl, muzzleMat)
      whisker.scale.set(0.009, 0.18, 0.009)
      whisker.position.set(side * 0.185, 0.535 + (w - 1) * 0.025, -1.19 + w * 0.012)
      whisker.rotation.set(0.08 * (w - 1), side * 0.22, side * (Math.PI / 2 - 0.14 * (w - 1)))
      whisker.userData.keepMaterial = true
      whisker.userData.noOutline = true
      body.add(whisker)
    }

    // Swept-back pectoral fore-flippers resting naturally along the ice
    const foreFlipper = shape(body, flipperMat, side * 0.5, 0.13, -0.34, 0.34, 0.075, 0.19)
    foreFlipper.rotation.set(0.08, side * 0.56, -side * 0.16)

    // Twin flared hind tail flippers (classic seal V-tail silhouette)
    const hindFlipper = shape(body, flipperMat, side * 0.19, 0.15, 1.36, 0.17, 0.085, 0.36)
    hindFlipper.rotation.set(-0.08, side * 0.42, -side * 0.14)
  }
  shape(body, darkFeatureMat, 0, 0.605, -1.265, 0.068, 0.048, 0.045, true)

  return body
}

export function createWildlife(scene: Scene) {
  const flock = Array.from({ length: 5 }, penguin)
  const bird = skua()
  // The parent carries the original gameplay bounds. Animate only its sculpted child.
  const sleeper = new Group()
  const sealModel = seal()
  sleeper.add(sealModel)
  const ice = buildIceFloe()
  const encounters = [
    { species: 'penguin', at: 282, actors: flock },
    { species: 'skua', at: 464, actors: [bird.body] },
    { species: 'seal', at: 838, actors: [sleeper] },
  ] as const
  const sites = encounters.map((encounter) => {
    const root = new Group()
    root.add(...encounter.actors)
    if (encounter.species === 'seal') root.add(ice)
    scene.add(root)
    return { ...encounter, root, age: 0, escape: 0, startled: false }
  })
  function place(actor: Group, lane: number, d: number, up: number) {
    const x = centerAt(d) + lane
    actor.position.set(x, elevation(x, d) + up, -d)
  }
  function reset() {
    for (const site of sites) {
      site.root.visible = false
      site.age = site.escape = 0
      site.startled = false
    }
  }
  reset()
  function update(distance: number, lane: number, dt: number) {
    for (const site of sites) {
      const ahead = site.at - distance
      site.root.visible = ahead < 90 && ahead > -25
      if (!site.root.visible) continue
      site.age += dt
      if (site.startled) site.escape = Math.min(4, site.escape + dt)
      const t = site.age
      const e = site.escape
      for (const [i, actor] of site.actors.entries()) {
        let x: number
        let d: number
        if (site.species === 'penguin') {
          const side = i % 2 ? -1 : 1
          x = Math.min(11, -6 + i * 1.05 + t * 1.1) + side * e * (3.6 + i * 0.18)
          d = site.at + (i % 3) * 1.24 + e * (1.3 + i * 0.16)
          const stride = t * (site.startled ? 12 : 6) + i * 2
          actor.rotation.set(
            -Math.min(0.45, e),
            -Math.atan2(site.startled ? side * 3.6 : 1, site.startled ? -1.2 : -0.7),
            Math.sin(stride) * 0.1,
          )
          place(actor, x, d, 0.055 * Math.abs(Math.sin(stride)))
        } else if (site.species === 'skua') {
          x = 8 * Math.cos(t * 0.32) - e * 3.8
          d = site.at + 4 * Math.sin(t * 0.5) + e * 5
          const height = 3.8 + 0.7 * Math.sin(t * 0.8) + e * 1.45
          place(actor, x, d, height)
          actor.rotation.y = -Math.atan2(
            -2.56 * Math.sin(t * 0.32) - (site.startled ? 3.8 : 0),
            2 * Math.cos(t * 0.5) + (site.startled ? 5 : 0),
          )
          bird.wings.forEach((wing, j) => {
            wing.rotation.z = (j ? 1 : -1) * (0.13 + 0.25 * Math.sin(t * 5))
          })
        } else {
          x = 4.2 + e * 2.9
          d = site.at + e * 1.15
          place(ice, 4.2, site.at, 0.02)
          const collisionBase = 0.36 + 0.11 * Math.sin(e * 9)
          place(actor, x, d, collisionBase)
          // Let the belly settle onto snow as the seal slides over the edge of the floe.
          const onIce = 1 - Math.min(1, Math.max(0, (e - 0.28) / 0.44))
          const floeHeight = ice.position.y + 0.13 - (actor.position.y - collisionBase)
          const scoot = 0.065 * Math.abs(Math.sin(e * 8.5))
          sealModel.position.y = onIce * floeHeight + scoot - collisionBase
          sealModel.rotation.set(
            0.025 * Math.sin(t * 1.8) + (e > 0.01 ? 0.09 * Math.sin(e * 8.5) : 0),
            -1.95 - 0.12 * e,
            0,
          )
        }
        if (!site.startled && Math.hypot(d - distance, x - lane) < 16) {
          site.startled = true
          window.dispatchEvent(new CustomEvent<{ species: Species }>('ski:wildlife', { detail: { species: site.species } }))
        }
      }
    }
  }
  function collide(s: SkiState) {
    for (const site of sites) {
      if (!site.root.visible || site.species === 'skua') continue
      for (const actor of site.actors) {
        const kind = collideBody(s, site.species, actor)
        if (kind) return kind
      }
    }
  }
  return { update, reset, collide }
}
