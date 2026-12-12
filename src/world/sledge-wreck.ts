import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  Mesh, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const wood = 0x925f42, paleWood = 0xb78860, endGrain = 0x644534, rope = 0x765e47
const box = new BoxGeometry(), oval = new IcosahedronGeometry(.5, 1)
const ear = new ConeGeometry(.5, 1, 3)
const paints = new Map<number, MeshStandardMaterial>()

// Bake each rigid prop by colour so its planks and lashings share draw calls.
class Parts {
  private pieces = new Map<number, BufferGeometry[]>()

  add(shape: BufferGeometry, color: number, at: Point, scale: Point, angle: Point = [0,0,0]) {
    const geometry = shape.index ? shape.toNonIndexed() : shape.clone()
    geometry.scale(...scale)
    geometry.rotateX(angle[0])
    geometry.rotateY(angle[1])
    geometry.rotateZ(angle[2])
    geometry.translate(...at)
    const group = this.pieces.get(color) ?? []
    group.push(geometry)
    this.pieces.set(color, group)
  }

  bend(color: number, radius: number, points: Point[]) {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    const tube = new TubeGeometry(curve, Math.max(2, (points.length - 1) * 4), radius, 6, false)
    this.add(tube, color, [0,0,0], [1,1,1])
    tube.dispose()
  }

  finish() {
    const group = new Group()
    for (const [color, pieces] of this.pieces) {
      const geometry = mergeGeometries(pieces)!
      for (const piece of pieces) piece.dispose()
      if (!paints.has(color)) paints.set(color, new MeshStandardMaterial({color, flatShading:true, roughness:1}))
      group.add(new Mesh(geometry, paints.get(color)))
    }
    return group
  }
}

export function wreckedSledge() {
  const p = new Parts()
  for (const side of [-1, 1]) {
    const z = side * .53
    p.bend(wood, .067, [[-2.12,.07,z],[-1.76,.10,z],[.65,.085,z],[1.51,.17,z],[1.98,.39,z],[2.17,.70,z]])
    p.bend(paleWood, .05, [[-1.85,.65,z],[-.25,.58,z],[1.05,.56,z],[1.69,.65,z],[2.16,.75,z]])
    p.bend(wood, .062, [[-1.69,.10,z],[-1.76,.72,z],[-2.02,1.44,z]])
    p.bend(endGrain, .026, [[-1.93,1.19,z],[-1.16,.77,z],[.1,.62,z]])
    for (const x of [-1.32,-.43,.52,1.28]) {
      p.bend(wood,.045,[[x-.14,.12,z],[x-.07,.36,z],[x,.58,z]])
      for (const shift of [-.04,.04]) p.add(box,rope,[x+shift,.59,z],[.035,.12,.13])
    }
  }
  p.bend(wood,.058,[[-1.95,1.28,-.54],[-1.95,1.28,.54]])
  for (let i=0;i<5;i++) {
    const split = i===3
    p.add(box,i%2 ? wood : paleWood,[split ? -.57 : -.18,.63+(i%2)*.025,(i-2)*.20],
      [split ? 2.13 : 3.02,.075,.16],[0,split ? .08 : 0,split ? -.055 : -.016])
  }
  p.add(box,paleWood,[-.75,.05,.91],[1.08,.07,.135],[0,-.29,.035])
  p.bend(rope,.022,[[-1.86,1.25,.48],[-1.69,.86,.44],[-1.44,.83,.28],[-1.46,1.23,.12]])
  p.bend(rope,.024,[[1.96,.47,.52],[2.15,.15,.69],[2.42,.04,.88],[2.57,.04,1.25],[2.19,.04,1.43]])
  return p.finish()
}

export function supplyCrate(closed: boolean) {
  const p = new Parts()
  p.add(box,endGrain,[0,.07,0],[.94,.13,.65])
  for (const side of [-1,1]) {
    for (let j=0;j<3;j++) {
      const y=.16+j*.13
      p.add(box,j===1 ? paleWood : wood,[0,y,side*.34],[.98,.115,.055])
      p.add(box,j===1 ? paleWood : wood,[side*.47,y,0],[.055,.115,.65])
    }
    for (const x of [-.38,.38]) p.add(box,endGrain,[x,.28,side*.38],[.075,.50,.035])
  }
  p.bend(rope,.018,[[-.24,.35,.38],[-.19,.24,.39],[.01,.22,.39],[.10,.34,.38]])
  if (closed) for (let j=0;j<4;j++) p.add(box,paleWood,[0,.49,(j-1.5)*.17],[1,.065,.16])
  return p.finish()
}

export function canvasSack() {
  const p = new Parts()
  // Uneven stuffed cross-sections gather into a tied neck and flared open hem.
  const rings = [[-.55,.05,.07],[-.41,.25,.19],[-.18,.34,.25],[.10,.33,.23],
    [.31,.22,.16],[.38,.09,.075],[.50,.17,.12]]
  const rim = rings.map(([x, width, height], row) => Array.from({length:12}, (_, j): Point => {
    const angle = j * Math.PI / 6
    const fold = 1 + (.09 + row * .018) * Math.cos(5 * angle + row * .28)
    return [x, height + .015 + height * fold * Math.sin(angle), width * fold * Math.cos(angle)]
  }))
  const points: number[] = []
  for (let i=1;i<rim.length;i++) for (let j=0;j<12;j++) {
    const k=(j+1)%12, prev=rim[i-1], next=rim[i]
    points.push(...prev[j],...next[j],...prev[k], ...prev[k],...next[j],...next[k])
  }
  for (let j=0;j<12;j++) points.push(...rim[0][j],...rim[0][(j+1)%12],-.56,.08,0)
  const cloth = new BufferGeometry()
  cloth.setAttribute('position',new Float32BufferAttribute(points,3))
  cloth.computeVertexNormals()
  p.add(cloth,0xbd9c70,[0,0,0],[1,1,1])
  cloth.dispose()
  p.add(oval,0x745b48,[.48,.13,0],[.035,.18,.27])
  p.add(oval,rope,[.38,.094,0],[.071,.18,.21])
  p.bend(rope,.016,[[.38,.14,.08],[.54,.03,.25],[.67,.03,.18],[.58,.03,.13]])
  return p.finish()
}

export function emptyTin() {
  const p = new Parts()
  const can = new CylinderGeometry(.12,.12,.25,10,1,true)
  const rim = new CylinderGeometry(.125,.125,.023,10)
  p.add(can,0xa76544,[0,.135,0],[1,1,1],[0,0,1.3])
  for (const side of [-1,1]) {
    p.add(rim,0x67717a,[side*.119,.135-side*.03,0],[1,1,1],[0,0,1.3])
  }
  can.dispose()
  rim.dispose()
  return p.finish()
}

// Cross-sections carry a single silhouette from the occiput to the tip of the muzzle.
// The grey cap narrows to a blaze on the bridge, above the dog's cream cheeks.
function huskyFace(head: Parts, gray: number, cream: number) {
  // Depth, centre height, half width, half height, cheek angle, blaze angle.
  const profile = [
    [-.195,.86,.018,.022,1.90,.16],
    [-.22,.86,.12,.14,1.90,.16],
    [-.27,.86,.195,.208,1.86,.16],
    [-.34,.866,.227,.233,1.82,.13],
    [-.42,.863,.238,.238,1.79,.065],
    [-.49,.852,.228,.219,1.73,.012],
    [-.55,.843,.205,.197,1.58,.12],
    [-.60,.832,.172,.166,1.40,.21],
    [-.64,.811,.131,.132,1.14,.27],
    [-.68,.795,.105,.102,.90,.30],
    [-.73,.786,.089,.078,.68,.30],
    [-.78,.789,.076,.060,.45,.29],
    [-.807,.792,.052,.038,.25,.20],
    [-.819,.793,.009,.009,.20,.18],
  ]
  const segments = 32
  const vertices: number[] = [], indices: number[] = []
  const coloredFaces: number[][] = [[], []]
  for (const [row, [z, y, w, h, boundary, blaze]] of profile.entries()) {
    for (let j = 0; j < segments; j++) {
      const step = Math.min(j, segments - j)
      let angle = step / 2 * blaze
      if (step > 2) angle = blaze + (step - 2) / 6 * (boundary - blaze)
      if (step > 8) angle = boundary + (step - 8) / 8 * (Math.PI - boundary)
      vertices.push((j < segments/2 ? 1 : -1) * w * Math.sin(angle), y + h * Math.cos(angle), z)
    }
    if (!row) continue
    for (let j = 0; j < segments; j++) {
      const k = (j+1) % segments
      const a = (row-1)*segments+j, b = (row-1)*segments+k
      const face = [a, b, a+segments, b, b+segments, a+segments]
      indices.push(...face)
      const fromTop = Math.min(j + .5, segments - j - .5)
      const cap = fromTop < 8 && (fromTop >= 2 || row < 6)
      coloredFaces[cap ? 0 : 1].push(...face)
    }
  }
  for (let j = 1; j < segments - 1; j++) {
    const last = (profile.length - 1) * segments
    const back = [0, j+1, j], tip = [last, last+j, last+j+1]
    indices.push(...back, ...tip)
    coloredFaces[0].push(...back)
    coloredFaces[1].push(...tip)
  }
  const skin = new BufferGeometry()
  skin.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  skin.setAttribute('uv', new Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2))
  skin.setIndex(indices)
  skin.computeVertexNormals()
  for (const [i, color] of [gray, cream].entries()) {
    skin.setIndex(coloredFaces[i])
    head.add(skin, color, [0,0,0], [1,1,1])
  }
  skin.dispose()
}

export function huskyHead() {
  const saddle=0x585359, gray=0x827b79, cream=0xeee4ce, charcoal=0x383437
  const head = new Parts()
  huskyFace(head, gray, cream)
  const round = new SphereGeometry(.5, 22, 14)
  for (const side of [-1,1]) {
    head.add(ear,saddle,[side*.156,1.083,-.375],[.22,.30,.21],[0,0,-side*.12])
    head.add(ear,0xb38b7d,[side*.156,1.09,-.423],[.13,.20,.15],[0,0,-side*.12])
    head.add(round,cream,[side*.106,.935,-.610],[.080,.037,.041],[0,side*.42,-side*.18])
    head.add(round,charcoal,[side*.124,.885,-.622],[.061,.042,.039],[0,side*.65,-side*.11])
  }
  head.add(round,charcoal,[0,.797,-.802],[.133,.075,.080])
  round.dispose()
  return head.finish()
}

export function restingHusky() {
  const p = new Parts()
  const saddle=0x585359, gray=0x827b79, cream=0xeee4ce
  p.add(oval,gray,[0,.34,.20],[.64,.62,1.15])
  p.add(oval,saddle,[0,.51,.27],[.58,.37,1.05])
  p.add(oval,cream,[0,.50,-.27],[.61,.74,.51])
  for (const side of [-1,1]) {
    p.add(oval,gray,[side*.27,.21,.44],[.41,.37,.54])
    p.add(oval,cream,[side*.22,.15,-.42],[.20,.21,.68],[-.15,side*.13,0])
    p.add(oval,cream,[side*.25,.09,-.70],[.18,.13,.28])
  }
  p.bend(gray,.102,[[.10,.26,.65],[.38,.19,.75],[.55,.13,.58],[.48,.12,.34]])
  p.add(oval,cream,[.46,.12,.32],[.22,.19,.29])
  for (const side of [-1,1]) p.bend(rope,.027,[[0,.68,-.19],[side*.25,.58,-.27],[side*.22,.42,-.45],[0,.39,-.49]])
  const body = p.finish()
  const face = huskyHead()
  const neck = new Vector3(0, .65, -.29)
  face.rotation.y = -1.74
  face.position.copy(neck).sub(neck.clone().applyEuler(face.rotation))
  body.add(face)
  return body
}

export function slackTether() {
  const p=new Parts()
  p.add(box,endGrain,[1.11,.20,.25],[.08,.42,.08],[0,0,-.12])
  p.bend(rope,.023,[[.19,.46,-.37],[.39,.12,-.38],[.56,.05,-.13],[.81,.05,-.02],[1.11,.26,.25]])
  return p.finish()
}
