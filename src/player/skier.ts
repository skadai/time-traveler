import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, MathUtils,
  Mesh, type Material, SphereGeometry, TorusGeometry, Vector3, type PerspectiveCamera,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createToonMaterial } from '../render/toon'
import { ramps, halfWidth } from '../world/ramps'
import { centerAt, elevation } from '../world/course'
import { airTime, type Shape } from './aerial'
import { flipDuration, twistDuration, minLaunchSpeed, iceRecovery, type SkiState } from './motion'

const box = new BoxGeometry()
const padded = new RoundedBoxGeometry(1, 1, 1, 2, .18)
const round = new SphereGeometry(.5, 16, 10)
const shaft = new CylinderGeometry(.5, .5, 1, 10)
const ring = new TorusGeometry(.5, .065, 6, 16)
const paint = (color: number, shadowColor: number) => createToonMaterial({ color, shadowColor, bands: 3, shadowTint: .57 })
const coat = paint(0xe06432, 0xaf3621), seam = paint(0x973f24, 0x823023), fur = paint(0xffebce, 0xe2bc8d)
const pants = paint(0x3c454e, 0x3a4155), leather = paint(0x483122, 0x492f27), oak = paint(0xa56a36, 0x78462b)
const canvas = paint(0xcc9356, 0xb4773d), canvasLight = paint(0xe9bb7b, 0xc39259), brass = paint(0xf0c074, 0xdfa549)
const wool = paint(0x5a716d, 0x415f59)
const up = new Vector3(0, 1, 0)

function part(parent: Group, geo: BufferGeometry, mat: Material,
  x: number, y: number, z: number, width: number, height: number, depth: number) {
  const mesh = new Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(width, height, depth)
  parent.add(mesh)
  return mesh
}

// Rig segments meet at shared joints even as the knees flex and the poles swing.
function segment(parent: Group, mat: Material, width: number, shape: BufferGeometry = padded) {
  const mesh = part(parent, shape, mat, 0, 0, 0, width, 1, width)
  const axis = new Vector3()
  return (a: Vector3, b: Vector3) => {
    axis.subVectors(b, a)
    mesh.position.lerpVectors(a, b, .5)
    mesh.scale.y = axis.length()
    mesh.quaternion.setFromUnitVectors(up, axis.normalize())
  }
}

function plank() {
  const points: number[] = [], indices: number[] = []
  for (const [z, half, y] of [[.87,.055,.035],[.74,.069,.025],[-.77,.065,.025],[-1.04,.079,.06],[-1.22,.067,.145],[-1.30,.025,.21]]) {
    const start = points.length / 3
    points.push(-half,y,z, half,y,z, half,y-.035,z, -half,y-.035,z)
    if (start === 0) continue
    for (let j = 0; j < 4; j++) {
      const a = start + j, b = start + (j+1)%4
      indices.push(a-4, b-4, a, b-4, b, a)
    }
  }
  indices.push(0,3,1, 1,3,2, 20,21,23, 21,22,23)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function expeditionPack(torso: Group) {
  const pack = new Group()
  pack.position.set(0, .045, .073)
  pack.scale.set(.90, .86, .88)
  torso.add(pack)
  // Canvas rucksack with leather compression straps and a rolled blanket.
  part(pack, padded, canvas, 0,.34,.236, .46,.535,.235)
  part(pack, padded, canvasLight, 0,.51,.305, .49,.19,.15)
  part(pack, padded, canvas, 0,.25,.345, .33,.205,.091)
  part(pack, padded, canvasLight, 0,.31,.384, .34,.09,.033)
  part(pack, shaft, wool, 0,.025,.29, .17,.665,.17).rotation.z = Math.PI/2
  for (const side of [-1,1]) {
    part(pack, shaft, leather, side*.157,.025,.29, .19,.04,.19).rotation.z = Math.PI/2
    part(pack, box, leather, side*.156,.391,.397, .038,.39,.019)
    part(pack, box, brass, side*.156,.445,.41, .057,.054,.012)
    part(pack, box, leather, side*.156,.445,.419, .029,.031,.011)
    part(pack, padded, leather, side*.20,.527,.045, .065,.125,.33).rotation.z = -side*.28
  }
}

function makeSide(root: Group, torso: Group, side: number, skiShape: BufferGeometry) {
  const ski = new Group()
  ski.name = side < 0 ? 'LeftSki' : 'RightSki'
  root.add(ski)
  part(ski, skiShape, oak, 0,0,0, 1,1,1)
  part(ski, box, leather, 0,.03,.50, .018,.005,.67)
  // Classic bindings hinge at the toe. Only the heel and rear of the
  // pushing ski come up during kick recovery.
  const boot = new Group()
  ski.add(boot)
  boot.position.set(0,.035,-.201)
  part(boot, padded, leather, 0,.076,.163, .164,.153,.34)
  part(boot, box, brass, 0,.047,.321, .171,.036,.032)
  part(boot, shaft, leather, 0,.173,.201, .161,.199,.169)
  part(boot, shaft, canvasLight, 0,.242,.201, .165,.037,.174)
  const thigh = segment(root, pants, .194)
  const shin = segment(root, pants, .157)
  const kneeCap = part(root, round, pants, 0,0,0, .18,.195,.197)
  const hip = new Vector3(), knee = new Vector3(), ankle = new Vector3()
  const sleeve = segment(torso, coat, .182)
  const forearm = segment(torso, coat, .154)
  const mitten = part(torso, padded, leather, 0,0,0, .132,.157,.147)
  const shoulder = new Vector3(side*.25,.505,0), elbow = new Vector3()
  const grip = new Vector3(), point = new Vector3()
  const pole = segment(root, oak, .024, shaft)
  const basket = part(root, ring, leather, 0,0,0, .175,.175,.175)
  basket.rotation.x = Math.PI/2
  const bend = new Vector3(), axis = new Vector3()
  return (turn: number, brake: number, kick: number, doublePole: number, tuck: number, flight: number, fall: number, drive: number, shape:Shape|null, pose:number) => {
    const stroke = side*kick
    const rear = Math.max(0, stroke)
    const heel = rear*rear
    const stance = side * (.167 + drive*(.06+.1*rear) + brake*.144 + .18*fall + .045*Math.abs(turn))
    const inside = side*turn
    const tail = .182*heel
    ski.position.set(stance, .78*Math.sin(tail), .46*stroke + .086*rear - .103*inside + .17*side*fall)
    ski.rotation.set(-tail, side*(-drive*(.13+.14*rear) + .28*brake + .025*flight - .22*fall), -.38*turn)
    if(shape==='star'){
      ski.position.x+=side*.36*pose
      ski.position.y+=.26*pose
      ski.rotation.y-=side*.44*pose
      ski.rotation.z+=side*.31*pose
    }else if(shape==='cross'||shape==='cork'){
      ski.rotation.y+=side*.64*pose
      ski.position.y+=(side===1?.32:.16)*pose
      ski.position.z+=side*.22*pose
    }else if(shape==='rocket'||shape==='double'){
      ski.position.y+=.31*pose
      ski.position.z-=.3*pose
      ski.rotation.x+=.33*pose
    }
    boot.rotation.x = -.415*heel
    boot.updateMatrix()
    ski.updateMatrix()
    hip.set(side*.122 + torso.position.x, torso.position.y+.048-.055*inside, torso.position.z)
    ankle.set(0,.179,.201).applyMatrix4(boot.matrix).applyMatrix4(ski.matrix)
    // Solve the two leg segments in a forward-facing knee plane. Shortening
    // hip-to-ankle distance folds the knee instead of telescoping the shin.
    axis.subVectors(ankle,hip)
    const span = axis.length()
    axis.normalize()
    bend.set(.38*turn, 0, -1)
    bend.addScaledVector(axis,-bend.dot(axis)).normalize()
    const flex = Math.sqrt(Math.max(.003, .405**2 - (span*.5)**2))
    knee.lerpVectors(hip,ankle,.5).addScaledVector(bend, flex)
    kneeCap.position.copy(knee)
    thigh(hip, knee)
    shin(knee, ankle)
    const push = stroke + doublePole
    elbow.set(side*(.362+.09*flight),.235+.085*push-.038*tuck,.098-.195*push+.011*tuck)
    mitten.position.set(side*(.411+.095*flight+.19*fall-.097*tuck),
      .156+.195*push+.206*tuck, -.19-.37*push+.14*flight-.052*tuck)
    if(shape==='star'||shape==='barrel'){
      elbow.x+=side*.08*pose;elbow.y+=.15*pose
      mitten.position.x+=side*.26*pose;mitten.position.y+=.32*pose
    }else if(shape==='rocket'||shape==='cross'){
      elbow.y-=.14*pose;mitten.position.y-=.37*pose;mitten.position.z-=.12*pose
    }
    if (fall && side > 0) {
      // Brace on the downhill hand rather than passing it through the ice.
      elbow.set(.362-.182*fall, .235+.445*fall, .098-.188*fall)
      mitten.position.set(.435-.245*fall, .156+.72*fall, -.19-.13*fall)
    }
    sleeve(shoulder, elbow)
    forearm(elbow, mitten.position)
    grip.copy(mitten.position).applyMatrix4(torso.matrix)
    // Plant near the boots, sweep past the hips and trail both poles on a descent.
    const reach = MathUtils.lerp(.793 - .395*push, 1.226, Math.max(tuck,flight))
    const drop = Math.min(grip.y-.016, Math.sqrt(Math.max(0, 1.535 - reach*reach)))
    point.set(grip.x+side*(.186-.089*tuck), grip.y-drop, grip.z+Math.sqrt(1.535-drop*drop))
    if (fall) {
      point.x += side*.65*fall
      point.y *= 1-fall
      point.z -= .29*fall
    }
    pole(grip, point)
    basket.position.lerpVectors(point, grip, .088)
  }
}

export function iceSlip(s: SkiState) {
  if (!s.recovery || (!s.knockback && s.lastHit?.kind !== 'ice')) return 0
  const age = iceRecovery - s.recovery
  return MathUtils.smoothstep(age, 0, .28) * MathUtils.smoothstep(s.recovery, 0, .62)
}

function classicDrive(state: SkiState) {
  return MathUtils.smoothstep(state.speed, 0, 2.2) * (1-MathUtils.smoothstep(state.speed, 5.35, 6.55))
}

export function moveTips(tips: Group, state: SkiState, braking: boolean, motion: boolean) {
  const push = braking || state.recovery || state.altitude ? 0 : state.drive
  const drive = braking || state.recovery || state.altitude ? 0 : Math.max(push, classicDrive(state))
  const slip = iceSlip(state)
  const turn = MathUtils.clamp(state.sideways/7,-1,1)*(1-drive)
  tips.children.forEach((ski, i) => {
    const side = i ? 1 : -1
    const step = side * Math.sin(state.stride) * drive
    ski.position.set(0,0,.216*step-.054*side*turn)
    ski.rotation.y = side * (-.085*push + (braking ? .055 : 0) - .13*slip)
    ski.rotation.x = motion ? .075*slip : 0
    ski.rotation.z = -.135*turn
    // The first-person tips are modelled in camera space, below the pivot.
    ski.position.x = -1.1*Math.sin(ski.rotation.z)
  })
}

export function createSkier() {
  const root = new Group(), torso = new Group()
  root.name = 'Rescuer'
  root.add(torso)
  part(torso, padded, coat, 0,.288,0, .535,.60,.366)
  part(torso, padded, seam, 0,.069,0, .56,.149,.39)
  part(torso, padded, leather, 0,.135,0, .56,.055,.389)
  part(torso, round, fur, 0,.756,-.032, .505,.474,.464)
  part(torso, round, coat, 0,.753,.010, .457,.443,.443)
  part(torso, round, leather, 0,.765,-.014, .475,.043,.458)
  expeditionPack(torso)
  const scarf = new Group()
  torso.add(scarf)
  scarf.position.set(-.174,.615,.135)
  part(scarf, padded, seam, -.12,0,.195, .135,.048,.49).rotation.y = -.55
  part(scarf, padded, coat, -.30,-.022,.458, .144,.046,.22).rotation.y = -.69
  const skiShape = plank()
  const left = makeSide(root, torso, -1, skiShape)
  const right = makeSide(root, torso, 1, skiShape)
  let compress = 0, braking = 0, wasAirborne = false
  // Ski effects are authored relative to the near-camera ski tips.
  const sprayOrigin = new Group()
  sprayOrigin.position.set(0, 1.12, 2.14)
  root.add(sprayOrigin)

  function update(camera: PerspectiveCamera, state: SkiState, dt: number, brake: boolean, motion: boolean) {
    const { distance, altitude, speed, sideways, recovery } = state
    const x = centerAt(distance) + state.x
    const y = elevation(x, distance)
    const heading = Math.atan((centerAt(distance+4) - centerAt(distance-4)) / 8)
    const turn = MathUtils.clamp(sideways / 7, -1, 1) * (1-.78*classicDrive(state))
    // Sample along and across the actual direction of travel, including
    // turns onto the side of a ramp. Both skis share the resulting plane.
    const facing = heading + .38*turn
    const sin = Math.sin(facing), cos = Math.cos(facing)
    const grade = Math.atan((elevation(x+.7*sin, distance+.7*cos) - elevation(x-.7*sin, distance-.7*cos)) / 1.4)
    const bank = Math.atan((elevation(x+.24*cos, distance-.24*sin) - elevation(x-.24*cos, distance+.24*sin)) / .48)
    const flight = Math.min(1, altitude * 3)
    if (wasAirborne && altitude === 0) compress = 1
    wasAirborne = altitude > 0
    compress = Math.max(0, compress - dt * 3.5)
    braking = MathUtils.damp(braking, brake ? 1 : 0, 10, dt)
    const stride = state.stride
    const active = (1-flight)*(1-braking)*(recovery ? 0 : 1)
    const drive = state.drive * active
    const kick = Math.sin(stride)*Math.max(classicDrive(state)*active, .86*drive)
    const downhill = MathUtils.smoothstep(speed, 10.5, 11.7)
    const poling = MathUtils.smoothstep(speed, 5.35, 6.55)*(1-downhill)*active*(1-drive)
    const doublePole = Math.sin(stride)*poling
    const press = poling*(.5-.5*Math.cos(stride-1.08))
    const glide = downhill*active*(1-drive)
    const ramp = ramps.find(r => r.distance >= distance && r.distance-distance < 5 && Math.abs(state.x-r.lane)<halfWidth-.8)
    const preload = ramp && speed >= minLaunchSpeed ? Math.sin(Math.PI*(ramp.distance-distance)/5) : 0
    const fall = iceSlip(state)
    const rotation = Math.min(1, state.flipTime / flipDuration)
    const u=Math.min(1,state.shapeTime/airTime)
    const pose=Math.sin(Math.PI*u)*flight
    const arc=u*u*(3-2*u)*Math.PI*2
    const spin = (state.shape==='double'?arc*(state.flipTime?1:2):0)+Math.PI*2 * (rotation - .62*Math.sin(rotation*Math.PI*2)/(Math.PI*2))
    const curl = Math.sin(rotation * Math.PI)
    const absorb = MathUtils.clamp(grade*1.3 + .034*Math.sin(distance*.51), -.07, .075)
    const tuck = Math.min(1, .09 + (.42+absorb)*glide + .21*Math.abs(turn) + .29*braking + .34*press
      + .32*preload + .52*flight + .30*curl + .48*compress + .78*fall + Math.min(.4, recovery))
    root.position.set(x, y + altitude + .06, -distance)
    root.rotation.set(grade*(1-flight) + .023*state.lift, -facing, MathUtils.clamp(bank, -.35, .35)*(1-flight), 'YXZ')
    if (spin) {
      // Rotate about the tucked rider's centre, keeping the horizon still.
      root.rotateX(spin)
      root.position.y += .74 * (1-Math.cos(spin))
      root.position.z -= .74 * Math.sin(spin) * Math.cos(facing)
      root.position.x += .74 * Math.sin(spin) * Math.sin(facing)
    }
    if(state.shape==='barrel'||state.shape==='cork'){
      // Roll around the local hip joint so the boots do not orbit the snow.
      const pivot=new Vector3(0,.74,0).applyQuaternion(root.quaternion)
      root.rotateZ(state.sign*(state.shape==='barrel'?arc:pose*.93))
      if(state.shape==='cork')root.rotateY(arc*state.sign)
      root.position.add(pivot).sub(new Vector3(0,.74,0).applyQuaternion(root.quaternion))
    }
    if (state.twistTime) {
      const u = Math.min(1, state.twistTime / twistDuration)
      root.rotateY(2*Math.PI*u*u*(3-2*u))
    }
    torso.position.set(.16*turn - .081*kick + .31*fall, .942-.278*tuck-.082*kick*kick-.362*fall, .053+.146*tuck+.16*fall)
    torso.rotation.set(-.266-.26*drive-.47*glide-.59*press-.23*flight-.22*preload+.62*fall, .19*kick-.13*turn, -.39*turn+.083*kick-1.19*fall, 'ZXY')
    scarf.rotation.x = .14 + Math.sin(stride*2.3)*.125 + .22*flight
    scarf.rotation.y = .09*state.wind + .085*Math.sin(stride*1.7)
    torso.updateMatrix()
    left(turn, braking, kick, doublePole, glide, flight, fall, drive, state.shape, pose)
    right(turn, braking, kick, doublePole, glide, flight, fall, drive, state.shape, pose)
    root.updateMatrixWorld()

    // Frame the skier below the horizon, following only part of the jump arc.
    const back = (motion ? .57*drive + .85*flight : 0) + MathUtils.clamp(3.09 / Math.tan(camera.fov * Math.PI / 360), 3.45, 5.8)
    const yaw = heading + (motion ? .085*turn + .31*curl*curl : 0)
    const shoulder = .58 * Math.min(1, camera.aspect)
    const chaseX = x - Math.sin(yaw)*back + shoulder
    const chaseD = distance - Math.cos(yaw)*back
    const cameraY = Math.max(y + 2.36 + altitude*.93, elevation(chaseX, chaseD) + 1.65)
    camera.position.set(chaseX, cameraY, -chaseD)
    const horizon = Math.atan2(elevation(centerAt(distance+13),distance+13,false)-elevation(x,distance,false),13)
    camera.rotation.set(-Math.atan2(1.24, back)+horizon*.78, -yaw + shoulder*.042, 0, 'YXZ')
  }

  function reset() {
    compress = braking = 0
    wasAirborne = false
  }

  return { root, sprayOrigin, update, reset }
}
