import { costume, foundryBell, groundActor, handLamp } from './cast'
// Street scenes and the final chamber use the same portrait, tailoring and paint as The Pardon.
import * as T from 'three'
import { Paint, gold, wood, ball, low } from '../pardon/paint'
import { npc } from '../pardon/people'
import { pigment } from '../winter/pigment'
import { meshOf } from './town'
import { restingHusky } from '../world/sledge-wreck'
import { path } from './guide'
import {
  A,
  WALKABLE,
  chorus,
  dog,
  height,
  ropes,
  floors,
  chimneyOf,
  finds,
  patrol,
  people,
  type Surface,
} from './course'
import type { Run } from './run'

const ivory = 0xffeaca,
  oak = 0x613628,
  blue = 0x23569b,
  red = 0xc53725
const ink = pigment('detail')
const mesh = (p: Paint) => meshOf(p, ink)
const place = (obj: T.Object3D, p: Surface) => obj.position.set(p.x, p.y, p.z)
function token(k: number) {
  const p = new Paint()
  if (!k) {
    p.b(0xf9bf66, 0, 0, 0, 0.085, 0.83, 0.085, 0, 0, -0.66)
    p.o(ivory, 0.26, 0.33, 0, 0.15, 0.15, 0.15)
  } else if (k <= 2) {
    p.b(ivory, 0, 0, 0, 0.55, 0.71, 0.05)
    for (let i = 0; i < 5; i++) p.b(oak, 0, 0.16 - i * 0.075, 0.031, 0.43, 0.015, 0.014)
    if (k === 1) {
      for (let i = 0; i < 3; i++) p.b([blue, ivory, red][i], (i - 1) * 0.16, 0.26, 0.04, 0.16, 0.073, 0.02)
      p.o(red, 0.14, -0.23, 0.036, 0.13, 0.13, 0.053)
    } else
      for (let i = 0; i < 3; i++) {
        p.o(oak, -0.17 + i * 0.13, 0.05 * (i - 2), 0.04, 0.074, 0.052, 0.017)
        p.b(oak, -0.14 + i * 0.13, 0.05 * i, 0.04, 0.016, 0.22, 0.02)
      }
  } else if (k === 3) {
    for (const s of [-1, 1]) p.b(s < 0 ? blue : red, s * 0.115, -0.17, 0, 0.14, 0.54, 0.06, 0, 0, s * 0.24)
    for (let i = 0; i < 3; i++) p.o([blue, ivory, red][i], 0, 0.12, i * 0.055, 0.51 - 0.14 * i, 0.51 - 0.14 * i, 0.14)
  } else {
    p.pole(ivory, 0, 0, 0, 0.19, 0.52)
    p.pole(gold, 0, -0.26, 0, 0.38, 0.064)
    p.o(0xffac21, 0, 0.38, 0, 0.12, 0.26, 0.13)
  }
  return mesh(p)
}
function pennant(x: number, y: number, z: number) {
  const g = new T.PlaneGeometry(1.85, 0.89, 14, 12)
  const attr = g.getAttribute('position'),
    rgb = []
  for (let i = 0; i < attr.count; i++)
    rgb.push(...new T.Color(Math.floor(i / 15) < 4 ? blue : Math.floor(i / 15) < 9 ? ivory : red).toArray())
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const flag = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  flag.position.set(x + 0.925, y, z)
  return {
    flag,
    wave(t: number) {
      for (let i = 0; i < attr.count; i++) {
        const f = attr.getX(i) + 0.925,
          phase = f * 4.1 - t * 4 + z
        attr.setZ(i, f * (0.16 * Math.sin(phase + i * 0.005) + 0.04 * Math.sin(phase * 2)))
        attr.setY(i, 0.445 - Math.floor(i / 15) * 0.074 + f * (0.049 * Math.cos(phase) - 0.06))
      }
      attr.needsUpdate = true
      g.computeVertexNormals()
    },
  }
}
export function night(scene: T.Scene) {
  const street = new T.Group()
  scene.add(street)
  const decor = new Paint()
  const crowd = people.map((p, k) => {
    const actor = npc(k + 1, p.role)
    costume(actor, p.role)
    place(actor, p)
    actor.rotation.y = p.x < A ? 0.79 : -0.74
    actor.scale.setScalar(k === 0 ? 0.85 : 0.97)
    street.add(actor)
    return actor
  })
  const hound = restingHusky()
  place(hound, dog)
  hound.rotation.y = -2.1
  hound.scale.setScalar(1.16)
  street.add(hound)
  const ribbon = token(3)
  ribbon.scale.setScalar(0.54)
  street.add(ribbon)
  const singers = chorus.flatMap((p, i) =>
    [-1, 0, 1].map((s) => {
      const g = npc(2 + i + s, ['woman', 'student', 'groom', 'tambour'][i])
      const x = p.x + Math.sign(p.x) * (2.35 + 0.43 * (1 - Math.abs(s))),
        z = p.z + s * 1.25
      g.position.set(x, height(x, z), z)
      g.rotation.y = -Math.sign(p.x) * 1.14
      groundActor(g)
      street.add(g)
      return { i, g }
    }),
  )
  const barriers = ropes.map((d) => {
    const p = new Paint()
    for (const f of floors) {
      if (f.z0 > -d || f.z1 < -d) continue
      const cx = (f.x0 + f.x1) / 2,
        w = f.x1 - f.x0,
        y = f.top(cx)
      for (const x of [f.x0 + 0.04, f.x1 - 0.04]) {
        p.pole(oak, x, y + 0.36, -d, 0.09, 2.35)
        p.o(gold, x, y + 1.55, -d, 0.17, 0.2, 0.17)
      }
      for (let k = 0; k < 12; k++) {
        const x = cx + ((k - 5.5) * w) / 12
        p.b([blue, ivory, red][k % 3], x, y + 0.86 + 0.25 * ((k - 5.5) / 6) ** 2, -d, w / 12 + 0.02, 0.2, 0.052)
      }
    }
    const m = mesh(p)
    street.add(m)
    return m
  })
  const guides = Array.from({ length: 13 }, () => {
    const g = new T.Mesh(new T.OctahedronGeometry(0.082), new T.MeshBasicMaterial({ color: 0xffdd87 }))
    street.add(g)
    return g
  })
  const beacon = new T.Mesh(new T.OctahedronGeometry(0.22), new T.MeshBasicMaterial({ color: 0xffdc79 }))
  beacon.scale.set(1, 1.65, 1)
  street.add(beacon)
  const watch = npc(4, 'guard')
  street.add(watch)
  const lamp = new T.PointLight(0xffa145, 7, 5)
  street.add(lamp)
  const followHand = handLamp(watch,lamp)
  const pool = new T.Mesh(
    new T.CircleGeometry(1.15, 32),
    new T.MeshBasicMaterial({ color: 0xff9b3e, transparent: true, opacity: 0.34, depthWrite: false }),
  )
  pool.rotation.x = -Math.PI / 2
  street.add(pool)
  const ring = new T.RingGeometry(0.44, 0.47, 40)
  const markers = finds.map((p, k) => {
    const item = token(k)
    place(item, p)
    street.add(item)
    const hoop = new T.Mesh(ring, new T.MeshBasicMaterial({ color: 0xffdc8e, side: T.DoubleSide }))
    const grade = Math.atan2(height(p.x+.05,p.z)-height(p.x-.05,p.z),.1)
    hoop.rotation.set(-Math.PI/2,0,grade,'ZXY')
    hoop.position.set(p.x, p.y + 0.065, p.z)
    street.add(hoop)
    const gleam = new T.Mesh(new T.OctahedronGeometry(0.105), new T.MeshBasicMaterial({ color: 0xffe7a3 }))
    gleam.scale.y = 1.6
    street.add(gleam)
    return { item, hoop, gleam }
  })
  const flags = [
    [-10.84, 9, -9],
    [-3.1, 9.12, -30],
    [3.2, 9.1, -50],
    [-3, 8.5, -90],
    [-10.9, 10.7, -117],
    [-3.25, 10.5, -143],
    [2.8, 9.9, -185],
    [-10.9, 10.2, -211],
    [-3.5, 13, -261],
    [10.9, 12.6, -280],
    [-10.9, 12, -307],
    [10.9, 12.4, -344],
    [-10.9, 12.7, -381],
    [-11, 13, -420],
  ].map(([x, y, z]) => {
    decor.pole(oak, x, y + 0.84, z, 0.07, 3.65)
    decor.o(gold, x, y + 2.76, z, 0.17, 0.2, 0.17)
    const f = pennant(x, y + 2.13, z)
    street.add(f.flag)
    return f
  })
  // Broadsides on the wall. The quay has a mast, rigging and coils of rope.
  decor.b(oak, 10.94, 9.55, -94, 0.16, 2.64, 4.2)
  for (let k = 0; k < 3; k++) {
    const z = -95.3 + k * 1.3
    decor.b(ivory, 10.85, 9.64, z, 0.04, 1.46, 1.03, 0.05 * k)
    for (let i = 0; i < 6; i++) decor.b(i === 0 ? red : oak, 10.82, 10.14 - 0.16 * i, z, 0.03, i ? 0.028 : 0.11, 0.76)
  }
  decor.pole(wood, 0.1, 11.8, -182, 0.21, 4.1)
  decor.b(oak, 0.1, 13.48, -182, 5, 0.13, 0.16)
  for (const s of [-1, 1]) {
    decor.b(0xd6bc8a, 0.1 + s * 1.47, 11.62, -182, 0.037, 4.7, 0.037, 0, 0, s * 0.67)
    decor.b(ivory, 0.1 + s, 12.68, -182, 1.8, 1.35, 0.057, 0, 0, s * 0.04)
  }
  // A covered lookout and a brass bell above the final terraces.
  for (const x of [-12, -3.35]) {
    decor.b(0xa57759, x, 14, -239, 0.42, 6.6, 0.6)
    decor.b(0xe7c098, x, 16.87, -239, 0.72, 0.23, 0.81)
  }
  decor.b(oak, -7.68, 17.12, -239, 9.6, 0.29, 0.5)
  decor.pole(0x6f4631, -7.7, 16.55, -239, 0.11, 0.92)
  foundryBell(decor)
  // Shop lanterns on the eaves, with warm trim.
  for (const [x, z0, z1, e, o] of WALKABLE) {
    for (const s of [-1, 1]) {
      const xx = x + s * 3.98,
        z = z0 + 1.2
      decor.pole(oak, xx, e + 0.39, z, 0.075, 0.8)
      decor.b(0xffb040, xx, e + 0.88, z, 0.23, 0.37, 0.23)
      decor.b(0x433338, xx, e + 1.1, z, 0.3, 0.088, 0.3)
    }
  }
  street.add(meshOf(decor, pigment('glass')))
  const chimneys = WALKABLE.filter((h) => h[4].chimney).map(([x, z0, z1, y, o]) =>
    chimneyOf(x, z0, z1, y, o.n!, 8, o.pitch),
  )
  const smoke = new T.InstancedMesh(
    ball,
    new T.MeshBasicMaterial({ color: 0xd5cad2, transparent: true, opacity: 0.084, depthWrite: false }),
    chimneys.length * 8,
  )
  smoke.frustumCulled = false
  street.add(smoke)
  const puff = new T.Object3D()
  const lampKey = new T.PointLight(0xffc17a, 6, 6, 1.6)
  street.add(lampKey)
  const chamber = atticRoom(scene)
  function update(r: Run, t: number, beat: number, finale: number, title: boolean) {
    const inside = finale >= 0
    chamber.group.visible = inside
    street.visible = !inside
    if (inside) {
      chamber.play(r, finale)
      return
    }
    hound.visible = Math.abs(dog.z - r.z) < 25
    hound.rotation.y = -2.1 + 0.19 * Math.sin(t * (r.metDog ? 3 : 1))
    ribbon.visible = r.quest > 3
    if (r.keepsake) ribbon.position.set(0.12, 13.12, -181.84)
    else if (ribbon.visible) {
      ribbon.position.set(-.091,1.207,.183)
      crowd[5].localToWorld(ribbon.position)
      ribbon.quaternion.copy(crowd[5].quaternion)
    }
    singers.forEach(({ i, g }) => {
      g.visible = Math.abs(g.position.z - r.z) < 32
      if (g.visible) groundActor(g)
      if (g.visible) g.userData.pose(t, 0, r.quest > 5 + i ? 0.64 + 0.23 * Math.sin(beat * Math.PI) : 0.11)
    })
    barriers.forEach((m, i) => (m.visible = !r.talking && r.quest <= i && Math.abs(r.z + ropes[i]) < 36))
    const focus = r.target
    const close = Math.hypot(focus.x - r.x, focus.z - r.z) < 32
    beacon.visible = !r.talking && close && (r.bag[r.quest] || r.quest >= 5)
    beacon.position.set(focus.x, focus.y + (r.quest >= 5 ? 1.4 : 2.5) + 0.15 * Math.sin(4 * t), focus.z)
    beacon.rotation.y = t * 2
    const route = [r, ...path(r)]
    const seg = route.slice(1).map((p, i) => Math.hypot(route[i].x - p.x, route[i].z - p.z))
    guides.forEach((g, i) => {
      g.visible = false
      if (r.talking || title) return
      let d = 0.85 + i * 1.22 + (t % 1) * 1.22
      let j = 0
      while (j < seg.length && d >= seg[j]) d -= seg[j++]
      if (j === seg.length) return
      const a = route[j],
        b = route[j + 1],
        f = d / seg[j]
      const x = a.x + (b.x - a.x) * f,
        z = a.z + (b.z - a.z) * f
      const y = height(x, z)
      if (!y) return
      g.visible = true
      g.position.set(x, y + 0.145 + 0.06 * Math.sin(i + t * 3), z)
      g.rotation.y = t
    })
    for (const f of flags) if (Math.abs(f.flag.position.z - r.z) < 85) f.wave(t)
    for (let i = 0; i < smoke.count; i++) {
      const c = chimneys[i >> 3],
        u = (((i % 8) + t * 0.84) % 8) / 8
      puff.position.set(
        c.x + u * u * 2 + 0.16 * Math.sin(i + t),
        c.top + 0.16 + u * 3.5,
        c.z + 0.25 * Math.cos(3 * u + t),
      )
      puff.scale.setScalar(0.26 + u * 0.89)
      puff.updateMatrix()
      smoke.setMatrixAt(i, puff.matrix)
    }
    smoke.instanceMatrix.needsUpdate = true
    crowd.forEach((g, k) => {
      g.visible = Math.abs(g.position.z - r.z) < 26
      // The crowd parts after the exchange so a departing cat cannot be trapped.
      const left = r.quest > (k === 5 ? 3 : k)
      const x = left ? [-3.45, -10, -3.55, -9.6, -3.85, -8.55][k] : people[k].x
      g.position.x = x
      g.position.y = height(x, g.position.z)
      if (g.visible && k === r.quest) g.rotation.y = Math.atan2(r.x - g.position.x, r.z - g.position.z)
      if (g.visible) groundActor(g)
      if (g.visible) {
        g.userData.pose(k ? t : (beat * Math.PI) / 14, 0, k === 0 ? 0 : 0.24 + 0.19 * Math.sin(t + k))
        const face = g.userData.portrait
        if (face && k === r.quest) {
          const distance = Math.hypot(r.x-x, r.z-g.position.z)
          const attention = 1-T.MathUtils.smoothstep(distance,2,5.5)
          face.rotation.x += (.348 + .045*Math.sin(t*2.9))*attention
          face.rotation.y *= 1-.75*attention
        }
      }
    })
    const guard = patrol(r.time)
    place(watch, guard)
    watch.visible = Math.abs(r.z - guard.z) < 25
    watch.rotation.y = Math.cos(r.time * 1.5) > 0 ? 1.3 : -1.3
    watch.userData.pose(r.time * 1.4, Math.abs(Math.cos(r.time * 1.5)), 0.62)
    groundActor(watch)
    followHand()
    pool.visible = watch.visible
    const road = floors.find(f=>guard.x>=f.x0 && guard.x<=f.x1 && guard.z>=f.z0 && guard.z<=f.z1)
    const grade = road ? Math.atan2(road.top(guard.x+.05)-road.top(guard.x-.05),.1) : 0
    pool.rotation.set(-Math.PI/2,0,grade,'ZXY')
    pool.position.set(guard.x, guard.y + 0.095, guard.z)
    pool.material.opacity = r.caught ? 0.09 : 0.3
    markers.forEach(({ item, hoop, gleam }, k) => {
      const p = finds[k]
      item.visible = hoop.visible = gleam.visible = !r.bag[k] && Math.abs(p.z - r.z) < 48
      if (!item.visible) return
      item.position.y = p.y + (k === 3 ? 1.51 : 0.62) + 0.095 * Math.sin(t * 2.3)
      item.rotation.y = 0.65 * Math.sin(t * 2.3)
      gleam.position.copy(item.position)
      gleam.position.y += 0.75
      gleam.rotation.y = t * 2
      hoop.scale.setScalar(1.1 + 0.23 * Math.cos(beat * Math.PI * 2))
    })
    lampKey.position.set(focus.x, focus.y + 1.75, focus.z + 0.95)
    lampKey.intensity = close ? (r.talking ? 4.65 : 8) : 0
  }
  return { update, chamber }
}

function atticRoom(scene: T.Scene) {
  const group = new T.Group()
  group.position.set(80, 20, 0)
  scene.add(group)
  const p = new Paint()
  // Close all six faces. A tall phone sees above the tie beam and below the desk.
  p.b(0xce935b, 0, 2.65, -1.1, 12, 6, 0.2)
  p.b(0x301c19, 0, 5.48, 6, 12, 0.22, 16)
  p.b(0x432720, 0, 2.65, 14, 12, 6, 0.2)
  p.b(0x40251f, 0, -0.13, 6, 12, 0.22, 16)
  for (let j = 0; j < 43; j++) p.b([0x66402b, 0x583625, 0x69402c][j % 3], 0, -0.05, -0.88 + j * 0.34, 12, 0.1, 0.333)
  for (const side of [-1, 1]) {
    p.b(0x9e6239, side * 5.94, 2.65, 6, 0.22, 6, 16)
    for (let i = 0; i < 12; i++) {
      const x = side * (i + 0.5) * 0.49
      p.b([0x784329, 0x713e29, 0x673a24][i % 3], x, 5.12 - Math.abs(x) * 0.55, 6, 0.55, 0.105, 15, 0, 0, -side * 0.503)
    }
    for (const z of [-0.65, 1.25, 3.5, 6, 9]) p.b(0x462517, side * 2.96, 3.35, z, 6.88, 0.2, 0.21, 0, 0, -side * 0.503)
  }
  p.b(0x402015, 0, 4.94, 6, 0.24, 0.3, 15)
  p.b(oak, 0, 3.1, -0.83, 11.9, 0.21, 0.24)
  for (let i = -4; i <= 4; i++) p.o(0xaa7540, i * 1.16, 3.1, -0.69, 0.059, 0.059, 0.02)
  // Striped woven runner and the desk's carved feet.
  p.b(0x7f3428, 0, 0.007, 2.09, 4.95, 0.012, 2.55)
  for (const s of [-1, 1]) {
    p.b(oak, s * 2.15, 0.22, 1.13, 0.24, 0.44, 0.26)
    for (let i = 0; i < 3; i++) {
      const col = i === 1 ? 0x493240 : 0xc99652
      p.b(col, s * (2.38 - i * 0.068), 0.016, 2.09, 0.045, 0.006, 2.44)
      p.b(col, 0, 0.016, 2.09 + s * (1.19 - i * 0.068), 4.78, 0.006, 0.045)
    }
  }
  for (let i = -6; i <= 6; i++)
    for (const z of [1.58, 2.23, 2.88]) p.b(0xae6741, i * 0.31, 0.016, z, 0.123, 0.006, 0.123, 0, 0.78, 0)
  p.b(0x5e3529, 0, 0.45, 1.17, 4.6, 0.78, 0.12)
  p.b(0x8c5b36, 0, 0.72, 1.25, 4.6, 0.046, 0.08)
  for (let k = -3; k <= 3; k++) {
    p.b(0x714937, k * 0.62, 0.49, 1.235, 0.567, 0.342, 0.07)
    p.o(gold, k * 0.62, 0.49, 1.29, 0.092, 0.092, 0.082)
  }
  for (let k = -4; k <= 4; k++) p.b(oak, k * 1.16, 2.67, -0.96, 0.1, 5.5, 0.1)
  for (const side of [-1, 1]) p.b(oak, side * 1.5, 2, -0.89, 0.17, 4, 0.16, 0, 0, side * 0.83)
  p.b(oak, 1.1, 1.8, -0.82, 1.72, 2.18, 0.16)
  p.b(0x31486a, 1.1, 1.8, -0.72, 1.55, 2, 0.04)
  for (let i = 0; i < 17; i++)
    p.o(0xffedc2, 0.43 + ((i * 0.241) % 1.36), 1.51 + ((i * 0.35) % 1.24), -0.692, 0.016, 0.016, 0.008)
  for (const y of [0.79, 2.8]) p.b(oak, 1.1, y, -0.63, 1.85, 0.1, 0.23)
  for (let k = 0; k < 4; k++) p.b(oak, 0.35 + k * 0.5, 1.8, -0.67, 0.046, 2, 0.05)
  for (let k = 0; k < 3; k++) p.b(oak, 1.1, 1.15 + k * 0.68, -0.67, 1.54, 0.05, 0.05)
  p.b(0x865233, 0, 0.85, 0.65, 4.7, 0.18, 1.24)
  for (let k = 0; k < 4; k++) p.b(0xac774d, 0, 0.945, 0.16 + k * 0.31, 4.7, 0.02, 0.3)
  for (let k = 0; k < 5; k++)
    p.b([red, oak, blue, oak, red][k], -1.35, 0.99 + k * 0.095, 0.27, 0.56, 0.09, 0.4, 0, k * 0.2)
  for (const x of [-0.24, 0.28]) {
    p.b(ivory, x, 0.97, 0.66, 0.526, 0.018, 0.59)
    for (let j = 0; j < 15; j++)
      p.b(0x60312a, x, 0.981, 0.46 + j * 0.026 + Math.floor(j / 5) * 0.031, 0.43, 0.002, 0.004)
  }
  p.pole(0x2c3341, 0.74, 1.05, 0.52, 0.15, 0.21)
  p.pole(0xa78559, .74, 1.157, .52, .169, .024)
  p.pole(0x241623, .74, 1.175, .52, .112, .023)
  p.pole(gold, -0.93, 1.04, 0.72, 0.19, 0.18)
  p.pole(ivory, -0.93, 1.26, 0.72, 0.093, 0.35)
  group.add(mesh(p))
  const composer = npc(1, 'rouget')
  costume(composer,'rouget')
  composer.position.set(-0.17, 0, -0.13)
  group.add(composer)
  const light = new T.PointLight(0xffb34b, 4, 5, 1.6)
  light.position.set(-0.93, 1.55, 0.72)
  const flame = new T.Mesh(new T.OctahedronGeometry(0.05), new T.MeshBasicMaterial({ color: 0xfff7bb }))
  flame.scale.y = 2.1
  light.add(flame)
  group.add(light)
  const gifts = finds.map((_, i) => {
    const g = token(i)
    g.scale.setScalar(0.45)
    g.position.set(-0.59 + i * 0.295, 1.015, 1.11)
    g.rotation.x = i === 4 ? 0 : -Math.PI / 2
    if (i === 4) g.position.y = 1.1
    group.add(g)
    return g
  })
  // The nib traces the same staff coordinates used to reveal each note.
  // Invert the shoulder transform to aim the grip. Place the quill between
  // those two points every frame so it cannot detach as Rouget leans.
  const hand = new Paint()
  hand.b(0x47332c, 0, .18, 0, .012, .36, .012)
  hand.part(low, 0xb58955, 0, .026, 0, .022,.06,.017)
  for (let i=0;i<12;i++) {
    const w=.009+.033*Math.sin(i/12*Math.PI)
    for (const side of [-1,1])
      hand.part(ball,side<0?0xe1ba81:0xffedc7,side*w*.43,.249+i*.013,.001,.78*w,.051,.008,0,0,-side*.55)
  }
  hand.b(0xffecd1,0,.325,0,.006,.19,.008)
  const quill = mesh(hand)
  quill.name='quill'
  group.add(quill)
  const arm:T.Object3D = composer.userData.hand
  const grip = new T.Vector3(.014,-.606,.15)
  const axis = grip.clone().normalize()
  const aim = new T.Vector3(), up = new T.Vector3(0,1,0), offset = new T.Vector3(-.072,.146,-.043)
  const mark = (j:number) => -.39+(j%9)*.041+(j>8?.52:0)
  const staff = (j:number) => .53 + .021*Math.sin(j*2)
  const notes = Array.from({ length: 18 }, (_, j) => {
    const n = new Paint()
    const x = mark(j), z = staff(j)
    n.o(0x231c1b, x, 0.985, z, 0.032, 0.008, 0.018)
    n.b(0x231c1b, x + 0.01, 0.985, z - 0.027, 0.005, 0.006, 0.054)
    const o = mesh(n)
    group.add(o)
    return o
  })
  return {
    group,
    play(r: Run, t: number) {
      composer.userData.pose(t, 0, 0.68 + 0.08 * Math.sin(t * 4))
      composer.rotation.y = 0.13 * Math.sin(t * 1.3)
      composer.rotation.x = 0.095
      const face=composer.userData.portrait
      if (face) face.rotation.x = .27+.04*Math.sin(t*2)
      light.intensity = 3.1 + 0.22 * Math.sin(t * 14)
      gifts.forEach((g, i) => (g.visible = r.bag[i] && t > i * 0.28))
      notes.forEach((o, j) => (o.visible = t > 0.8 + j * 0.47))
      const stroke = T.MathUtils.clamp((t-.8)/.47,0,17)
      const j = Math.floor(stroke), next = Math.min(17,j+1)
      const phase = stroke-j
      const slide = T.MathUtils.smoothstep(phase,.12,.94)
      const lift = Math.sin(phase*Math.PI)
      const x = T.MathUtils.lerp(mark(j),mark(next),slide)
      const z = T.MathUtils.lerp(staff(j),staff(next),slide)
      composer.position.x = x+.225
      composer.rotation.y = -.044+.042*Math.sin(t*1.35)
      quill.position.set(x+.009*Math.sin(phase*Math.PI*2),.986+lift*(j===8?.082:.012),z)
      aim.copy(quill.position).add(offset)
      arm.parent!.worldToLocal(group.localToWorld(aim))
      arm.quaternion.setFromUnitVectors(axis,aim.sub(arm.position).normalize())
      group.worldToLocal(arm.localToWorld(aim.copy(grip)))
      quill.quaternion.setFromUnitVectors(up,aim.sub(quill.position).normalize())
    },
  }
}
