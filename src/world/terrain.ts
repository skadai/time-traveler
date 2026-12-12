import {
  BoxGeometry, Color, ConeGeometry, DirectionalLight,
  Fog, HemisphereLight, InstancedMesh, Mesh, MeshStandardMaterial, Object3D,
  PlaneGeometry, IcosahedronGeometry, type Scene, type PerspectiveCamera,
} from 'three'
import { ramps } from './ramps'
import { carvedPass, sculptPlain, iceShelves, woodenSkis } from './ice-sculpture'
import { addBlueIcePatches, addRampVisuals } from '../render/iceAndRamps'
import { campTent } from './props'
import { LENGTH, centerAt, elevation, features } from './course'

const palette = { snow: 0xf4f1ec, powder: 0xc2c5d8, ice: 0x6fc3dd, wood: 0x8a5a3b, flag: 0xc0583a }

function mat(color: number) {
  return new MeshStandardMaterial({ color, flatShading: true, roughness: 0.95 })
}

// Each patch uses the same height function as the skier, including ice and powder surfaces.
function snowPatch(x: number, d: number, w: number, l: number, nx: number, nz: number, lift = 0) {
  const geometry = new PlaneGeometry(w, l, nx, nz)
  geometry.rotateX(-Math.PI / 2)
  const positions = geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const xx = x + positions.getX(i)
    const dd = d - positions.getZ(i)
    // Only the fine overlay should form the jump. Sampling the lip on the
    // 6 m base grid creates a second, wider ridge that swallows the ski tails.
    positions.setXYZ(i, xx, elevation(xx, dd, lift > 0) + lift, -dd)
  }
  geometry.userData.snowSurface = true
  geometry.computeVertexNormals()
  return geometry
}

export function addCourse(scene: Scene, camera: PerspectiveCamera) {
  scene.fog = new Fog(0xc9d8e8, 75, 280)
  scene.background = new Color(0xc9d8e8)
  scene.add(new HemisphereLight(0xf3f7ff, 0x8993b3, 2.25))
  const sun = new DirectionalLight(0xfff5eb, 1.6)
  sun.position.set(-12, 5, -8)
  scene.add(sun)

  const snow = mat(palette.snow)
  const fissures = features.filter(f => f.kind === 'crevasse')
  const icePatches = features.filter(f => f.kind === 'ice')
  const cuts = [-128, LENGTH + 280, ...fissures.flatMap(f => [f.distance-16, f.distance+16])].sort((a,b)=>a-b)
  for (let i=1; i<cuts.length; i++) {
    const fissure = fissures.find(f=>f.distance-16 === cuts[i-1])
    if (fissure) {
      const pass = carvedPass(fissure)
      pass.geometry.userData.snowSurface = true
      scene.add(pass)
      continue
    }
    for (let start=cuts[i-1]; start<cuts[i]; start+=128) {
      const size = Math.min(128, cuts[i]-start)
      scene.add(new Mesh(snowPatch(0, start+size/2, 384, size, 64, Math.ceil(size/1.5)), snow))
    }
  }
  sculptPlain(scene)
  iceShelves(scene)
  // Low wind-carved drifts give the eye a nearby reference for speed and sideways motion.
  const drifts = new InstancedMesh(new IcosahedronGeometry(1, 0), mat(0xd1dbe6), 1600)
  const pose = new Object3D()
  for (let i = 0; i < drifts.count; i++) {
    const d = i * 2.1 - 20
    const x = centerAt(d) + 33 * Math.sin(i * 9.2)
    pose.position.set(x, elevation(x, d) - 0.05, -d)
    pose.scale.set(1.3 + i % 3, 0.15 + (i % 4) * 0.018, 0.5)
    pose.rotation.y = 0.33
    pose.updateMatrix()
    const overHazard = fissures.some(f => Math.abs(f.distance - d) < 16)
      || icePatches.some(f => Math.abs(f.distance - d) < f.length * 0.55 + 2.2 && Math.abs(x - (centerAt(f.distance) + f.x)) < f.width * 0.55 + 2.6)
      || ramps.some(r => d > r.distance - r.runUp - 2 && d < r.distance + 8 && Math.abs(x - (centerAt(d) + r.lane)) < 6)
    if (overHazard) pose.matrix.makeScale(0, 0, 0)
    drifts.setMatrixAt(i, pose.matrix)
  }
  scene.add(drifts)
  const cliffs = new InstancedMesh(new IcosahedronGeometry(1, 0), mat(0xb9c5da), 68)
  for (let i = 0; i < cliffs.count; i++) {
    const d = i * 52 - 60
    const x = (i % 2 ? -1 : 1) * (91 + 20 * Math.sin(i))
    pose.position.set(x, elevation(x, d) - 2, -d)
    pose.scale.set(24 + i % 10, 7 + 3 * Math.sin(i), 42)
    pose.rotation.y = i * 0.7
    pose.updateMatrix()
    cliffs.setMatrixAt(i, pose.matrix)
  }
  scene.add(cliffs)
  // Sculpted snow kicker ramps with warm takeoff lips and low stakes.
  addRampVisuals(scene, ramps)
  // Cracked glacial blue-ice hazards honouring each feature's rectangular collision footprint.
  addBlueIcePatches(scene, icePatches)

  const wood = mat(palette.wood)
  const ridge = mat(0xd4d0df)
  const powder = mat(palette.powder)

  for (const f of features) {
    const x = centerAt(f.distance) + f.x
    if (f.kind === 'crevasse' || f.kind === 'ice') continue
    if (f.kind === 'powder') {
      scene.add(new Mesh(snowPatch(x, f.distance, f.width, f.length, 5, 12, .035), powder))
      continue
    }
    const geometry = f.kind === 'crate' ? new BoxGeometry(1, 1, 1) : new ConeGeometry(0.5, 1, 5)
    const solid = new Mesh(geometry, f.kind === 'crate' ? wood : ridge)
    solid.scale.set(f.width, f.height, f.length)
    solid.position.set(x, elevation(x, f.distance) + f.height / 2, -f.distance)
    scene.add(solid)
  }
  const depot = campTent()
  const depotX = centerAt(7) - 5
  depot.position.set(depotX, elevation(depotX, 7), -7)
  scene.add(depot)

  const skis = woodenSkis()
  camera.add(skis)
  return skis
}
