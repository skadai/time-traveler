import {
  BoxGeometry, CircleGeometry, CylinderGeometry, Group, IcosahedronGeometry, MathUtils, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Vector3, type Scene,
} from 'three'
import { centerAt, features, LENGTH } from './course'
import { routeOffset } from './navigation'
import { huskyHead } from './sledge-wreck'

const fur = (color: number) => new MeshStandardMaterial({ color, flatShading: true, roughness: 1 })
const gray = fur(0x827b79), saddle = fur(0x585359), cream = fur(0xeee4ce), strap = fur(0xb84a27)
const round = new IcosahedronGeometry(.5, 1)
const taper = new CylinderGeometry(.56, .36, 1, 8)
const up = new Vector3(0, 1, 0)
const tau = 2*Math.PI
const hazards = features.filter(f => f.kind !== 'powder')
function oval(g: Group, material: MeshStandardMaterial, x: number,y: number,z: number, w: number,h: number,l: number) {
  const mesh = new Mesh(round, material)
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,l)
  g.add(mesh)
  return mesh
}
function bone(g: Group, mat: MeshStandardMaterial, width: number) {
  const mesh = new Mesh(taper, mat)
  const axis = new Vector3()
  g.add(mesh)
  return (from: Vector3, to: Vector3) => {
    axis.subVectors(from, to)
    mesh.position.lerpVectors(from, to, .5)
    mesh.scale.set(width, axis.length()+width*.38, width)
    mesh.quaternion.setFromUnitVectors(up, axis.normalize())
  }
}
function contact(g: Group, w: number, l: number) {
  const mesh = new Mesh(new CircleGeometry(1, 18).rotateX(-Math.PI/2),
    new MeshBasicMaterial({ color: 0x403b60, transparent: true, opacity: .26, depthWrite: false }))
  mesh.userData.keepMaterial = mesh.userData.noOutline = true
  mesh.scale.set(w, 1, l)
  g.add(mesh)
  return mesh
}

function leg(root: Group, front: boolean, side: number) {
  const thigh = bone(root, front ? cream : gray, front ? .136 : .184)
  const shin = bone(root, cream, .106)
  const ankle = bone(root, cream, .076)
  const paw = oval(root, cream, 0,0,0, .119,.098,.193)
  paw.name = (front ? 'Fore' : 'Hind') + (side < 0 ? 'Left' : 'Right')
  const joint = oval(root, front ? cream : gray, 0,0,0,.125,.138,.147)
  const shadow = contact(root, .095, .134)
  const pivot = new Vector3(), hock = new Vector3(), foot = new Vector3()
  const planted = new Vector3()
  let fixed = false
  return (body: Group, phase: number, stride: number, drive: number, gallop: number,
    ground: (x: number, z: number) => number, reset: boolean) => {
    // At walking speed diagonal pairs alternate. At a run the rear pair
    // gathers and extends before the front pair, with a small lead offset.
    const offset = (front ? .5 : 0) + (side > 0 ? .5 - .33*gallop : 0)
    const t = (phase + offset) % 1
    const stance = .49 - .30*gallop
    const swing = Math.max(0, (t-stance)/(1-stance))
    const progress = t < stance ? t/stance : Math.cos(Math.PI*swing)*.5+.5
    const lift = drive * (.10+.105*gallop) * Math.sin(Math.PI*swing)
    const reach = Math.min(.70, stride*stance) * drive
    foot.set(side*(.142 + .022*Math.sin(Math.PI*swing)), 0, (front ? -.334 : .333) + reach*(progress-.5))
    if (reset || !drive || t >= stance) fixed = false
    if (fixed) {
      foot.copy(planted).sub(root.position).applyAxisAngle(up, -root.rotation.y)
      if (Math.abs(foot.z) > .82 || Math.abs(foot.x) > .33) fixed = false
    } else if (t < stance && drive > .1) {
      planted.copy(foot).applyAxisAngle(up, root.rotation.y).add(root.position)
      fixed = true
    }
    const y = ground(foot.x, foot.z)
    shadow.position.set(foot.x, y+.013, foot.z)
    shadow.material.opacity = .33 * Math.max(0, 1-lift*6)
    foot.y = y + .044 + lift
    paw.position.copy(foot)
    paw.rotation.x = -.46 * Math.sin(tau*swing)*drive
    pivot.set(side*.133, .526, front ? -.274 : .287).applyMatrix4(body.matrix)
    // Fore elbows point back. Hind stifles bend forward into a rear hock.
    const flex = front ? 1 : -1
    joint.position.lerpVectors(pivot, foot, .40)
    joint.position.z += flex * (.089 + (front ? .06 : .105) + .24*lift)
    hock.lerpVectors(joint.position, foot, .58)
    hock.z += (front ? .012 : .141) + lift*.22
    hock.y = Math.max(foot.y+.066, hock.y)
    thigh(pivot, joint.position)
    shin(joint.position, hock)
    ankle(hock, foot)
  }
}

export const cacheDistance = 1285
const cacheLane = -4
function parcel() {
  const bag = new Group()
  const cloth = fur(0xd4562c)
  const box = new BoxGeometry()
  function part(mat: MeshStandardMaterial, x: number, w: number, h: number, l: number) {
    const mesh = new Mesh(box, mat)
    mesh.scale.set(w,h,l)
    mesh.position.x = x
    bag.add(mesh)
  }
  part(cloth,0,.52,.30,.27)
  for (const side of [-1,1]) part(cream,side*.16,.05,.32,.29)
  part(saddle,0,.53,.035,.30)
  return bag
}

export function createRunningHusky(scene: Scene, height: (x: number, d: number) => number) {
  const root = new Group(), body = new Group(), tail = new Group()
  root.name = 'RunningHusky'
  root.visible = false
  scene.add(root)
  root.add(body)
  const shade = contact(root, .285, .65)
  shade.material.opacity = .19
  oval(body, gray, 0,.562,0, .423,.423,.973)
  oval(body, saddle, 0,.651,.05, .413,.334,.879)
  oval(body, cream, 0,.617,-.295, .451,.51,.46)
  oval(body, gray, 0,.542,.291, .398,.389,.432)
  const head = huskyHead()
  head.scale.setScalar(.84)
  body.add(head)
  const cache = parcel()
  cache.visible = false
  cache.name = 'LostRations'
  const cacheX = centerAt(cacheDistance) + cacheLane
  cache.position.set(cacheX,height(cacheX,cacheDistance)+.16,-cacheDistance)
  scene.add(cache)
  const carried = parcel()
  carried.name = 'RetrievedRations'
  carried.scale.setScalar(1/.84)
  carried.position.set(0,.54,-.76)
  head.add(carried)
  carried.visible = false
  let returned = false
  for (const side of [-1,1]) {
    const anchor = new Vector3(0,.829,.038)
    bone(body, strap, .049)(new Vector3(side*.175,.803,-.345), anchor)
    bone(body, strap, .045)(anchor, new Vector3(side*.199,.555,.129))
  }
  body.add(tail)
  tail.position.set(0, .633,.419)
  oval(tail, saddle, 0,.071,.109,.143,.149,.34).rotation.x = -.56
  oval(tail, gray, 0,.185,.221,.156,.15,.292).rotation.x = -1.05
  oval(tail, cream, 0,.321,.246,.122,.129,.222).rotation.x = -1.7
  const legs = [leg(root, true,-1), leg(root,true,1), leg(root,false,-1), leg(root,false,1)]
  let lane = 8, phase = 0, pace = 0, sin = 0, cos = 1
  const ground = (x: number, z: number) =>
    height(root.position.x + x*cos + z*sin, -root.position.z + x*sin - z*cos) - root.position.y

  function update(distance: number, playerX: number, dt: number) {
    if (!root.visible) cache.visible = true
    const prev = -root.position.z
    const reset = !root.visible || prev > distance+11 || prev < distance-2
    const lead = MathUtils.smoothstep(distance/LENGTH, .814, .84)
    const returning = carried.visible ? MathUtils.smoothstep(distance, cacheDistance, cacheDistance+24) : 0
    const desired = Math.min(distance + 4.4 + 2.6*lead - 2.8*returning, LENGTH - 1)
    const d = reset ? (root.visible ? desired : distance+.8)
      : Math.min(desired, prev + dt*19, MathUtils.damp(prev, desired, 11, dt))
    // Move away from the skier gradually after release. Use the cleared
    // shoulder before hazards, so the dog never runs across an open rift.
    let line = MathUtils.lerp(playerX + 1.82, routeOffset(d), lead)
    let safety = 0
    for (const f of hazards) {
      const gap = Math.abs(f.distance-d)
      const rift = f.kind === 'crevasse'
      const weight = 1-MathUtils.smoothstep(gap, rift ? 10 : 5, rift ? 36 : 22)
      if (!weight) continue
      if (rift) {
        line = MathUtils.lerp(line, routeOffset(d), weight)
      } else {
        // A crate on the opposite shoulder should not pull the dog across
        // the frame. Only nudge it out of the actual obstacle's footprint.
        const side = (line < f.x ? -1 : 1)
        const margin = f.width*.5+1.12
        if (Math.abs(line-f.x) < margin) line = MathUtils.lerp(line, f.x+side*margin, weight)
      }
      safety = Math.max(weight, safety)
    }
    if (cache.visible && d <= cacheDistance + 1) {
      line = MathUtils.lerp(line, cacheLane, MathUtils.smoothstep(d, cacheDistance-47, cacheDistance-9))
    } else if (carried.visible) {
      const side = playerX > cacheLane ? -1 : 1
      line = MathUtils.lerp(cacheLane, playerX + side*1.1, MathUtils.smoothstep(distance, cacheDistance-4, cacheDistance+22))
    }
    line += 2.4*MathUtils.smoothstep(d, LENGTH-21, LENGTH-5)
    const target = MathUtils.damp(lane, line, 6 + safety*9, dt)
    lane = reset ? (root.visible ? line : 8) : lane + MathUtils.clamp(target-lane,-dt*10,dt*10)
    const x = centerAt(d)+lane
    const dx = x-root.position.x, dd = d-prev
    const travel = reset ? 0 : Math.hypot(dx, dd)
    if (reset) root.rotation.y = 0
    else if (travel > .002) root.rotation.y = MathUtils.damp(root.rotation.y, -Math.atan2(dx, Math.max(.001,dd)), 10, dt)
    root.visible = true
    root.position.set(x,height(x,d),-d)
    sin = Math.sin(root.rotation.y)
    cos = Math.cos(root.rotation.y)
    pace = reset ? 0 : MathUtils.damp(pace, travel/Math.max(dt,.001), 16, dt)
    const drive = MathUtils.smoothstep(pace, .25, 2.7)
    const gallop = MathUtils.smoothstep(pace, 3.3, 8.6)
    const stride = 1.15 + Math.min(3.2, pace*.197)
    phase = reset ? 0 : (phase + travel/stride) % 1
    const wave = phase*tau
    const pitch = Math.atan2(ground(0,-.38)-ground(0,.38), .76)
    const bank = Math.atan2(ground(.22,0)-ground(-.22,0), .44)
    shade.position.y = .017
    shade.rotation.set(pitch,0,bank)
    body.rotation.set(pitch + drive*.088*Math.sin(wave), 0, bank + .032*drive*Math.sin(wave))
    body.position.y = drive*(.018*Math.sin(wave*2) - .034*gallop*Math.cos(wave))
    const gap = cacheDistance-d
    const dip = cache.visible || carried.visible ? 1-MathUtils.smoothstep(Math.abs(gap-.8),.15,4.8) : 0
    head.position.set(0,.17-.056*drive-.36*dip,-.205)
    if (cache.visible && gap < 1.12 && gap >= -.3 && Math.abs(lane-cacheLane) < .8) {
      cache.visible = false
      carried.visible = true
    }
    if (carried.visible && distance > cacheDistance+23 && Math.abs(lane-playerX) < 2.4 && d-distance < 2.5) {
      carried.visible = false
      returned = true
    }
    head.rotation.x = -.092*drive*Math.sin(wave)
    tail.rotation.set(.73*drive+.13*Math.sin(wave)*drive,.23*Math.cos(wave),.12)
    body.updateMatrix()
    for (const move of legs) move(body, phase, stride, drive, gallop, ground, reset)
  }
  return {
    update,
    get returned() { return returned },
    get carrying() { return carried.visible },
    reset() {
      cache.visible = false
      returned = carried.visible = root.visible = false
    },
  }
}
