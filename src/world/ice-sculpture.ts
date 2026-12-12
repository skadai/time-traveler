import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, type Scene } from 'three'
import { centerAt, elevation, riftSection, type Feature } from './course'

type Point = [number, number, number]
const surface = (x: number, d: number, h = 0): Point => [x, elevation(x, d) + h, -d]

// Store hard colour boundaries on individual triangles, sharing a draw call.
class Faces {
  private points: number[] = []
  private colors: number[] = []
  private tint = new Color()
  tri(a: Point, b: Point, c: Point, color: number) {
    this.points.push(...a, ...b, ...c)
    this.tint.setHex(color)
    for (let i = 0; i < 3; i++) this.colors.push(this.tint.r, this.tint.g, this.tint.b)
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number) {
    this.tri(a,b,c,color)
    this.tri(a,c,d,color)
  }
  mesh() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    const mesh = new Mesh(g, new MeshBasicMaterial({vertexColors:true, side:DoubleSide}))
    mesh.userData.keepMaterial = true
    return mesh
  }
}

function seeded(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

// A broken floe: a slanted, snow-covered upper plane over a chipped blue edge.
function iceBlock(faces: Faces, x: number, d: number, w: number, l: number, h: number, random: () => number) {
  const cap: Point[] = [], foot: Point[] = []
  const tilt = random() * Math.PI * 2
  for (let i=0;i<7;i++) {
    const angle=(i+random()*.35)*Math.PI*2/7
    const xx=x+Math.cos(angle)*w*(.78+random()*.22), dd=d+Math.sin(angle)*l
    cap.push(surface(xx,dd,h*(.70+.25*Math.cos(angle-tilt))))
    foot.push(surface(xx+.18*w,dd+.1*l,-.05))
  }
  for (let i=0;i<7;i++) {
    const j=(i+1)%7
    faces.tri(cap[i],cap[j],surface(x,d,h*1.02),i<3?0xf3f1ea:0xdfe6e6)
    faces.quad(cap[i],foot[i],foot[j],cap[j],i%3===0?0x76a4b4:0xa9c8ce)
  }
}

export function carvedPass(f: Feature) {
  const faces = new Faces()
  function profile(x: number) {
    const {near, far, depth} = riftSection(f,x)
    const kink = Math.min(1,depth)
    // Beyond the ski lane a secondary rift divides the outer shelf into islands.
    const offshore = Math.max(0, Math.min(1,(Math.abs(x-centerAt(f.distance))-13)/5))
    const along = (x-centerAt(f.distance)-f.x) * Math.sign(f.x || 1)
    const fork = Math.max(0,Math.sin((along-2)*.165)) * kink
    const branch = far+.7+fork*4.7
    const forkWidth = fork*(.38 + offshore*2.6)
    const forkDepth = fork*(.20 + offshore*2.8)
    // Submerged facets tilt back under a thin overhanging snow cap.
    return [surface(x,f.distance-16),surface(x,near-.65),surface(x,near),
      surface(x,near-.15*kink,-depth*.14),surface(x,near+.55*kink,-depth*.54),surface(x,near+.9*kink,-depth),
      surface(x,far-.9*kink,-depth),surface(x,far-.48*kink,-depth*.49),surface(x,far+.13*kink,-depth*.12),
      surface(x,far),surface(x,far+.7),surface(x,branch),surface(x,branch+.12*forkWidth,-forkDepth),
      surface(x,branch+.84*forkWidth,-forkDepth),surface(x,branch+forkWidth),surface(x,f.distance+16)]
  }
  const colors = [0xece9e5,0xc4d9de,0x8cd5df,0x64abc0,0x315675,0x283e59,0x386786,0x549fb8,0x91cdd9,0xd3e4e7,0xf1e9df,0x73aabb,0x335c79,0x609bac,0xf1e9df]
  const random = seeded(f.distance)
  let a = profile(-192)
  for (let x=-190; x<=192; x+=2) {
    const b = profile(x)
    // A tributary on the near bank splits away from the main fault, then
    // pinches shut. On the skiable shelf it is only a shallow fracture.
    const tributary = (p: Point[]) => {
      const xx=p[1][0], lip=-p[1][2]
      const along=(xx-centerAt(f.distance)-f.x)*Math.sign(f.x || 1)
      const split = Math.max(0, 1 - Math.abs(along-10)/8)
      const centre = lip - split*(4.1+.75*Math.sin(along*.54))
      const w=split*(.48+.23*Math.sin(along*.85))
      return [p[0],surface(xx,centre-w),surface(xx,centre-w*.50,-.19*split),
        surface(xx,centre+w*.5,-.19*split),surface(xx,centre+w),p[1]]
    }
    const front=tributary(a), next=tributary(b)
    const nearTones=[colors[0],0x62a4bb,0x38667e,0x86c3cd,colors[0]]
    for(let j=0;j<nearTones.length;j++) faces.quad(front[j],next[j],next[j+1],front[j+1],nearTones[j])
    for (let j=1;j<a.length-1;j++) {
      faces.tri(a[j],b[j],b[j+1],colors[j])
      const split = j === 7 || j === 3
      faces.tri(a[j],b[j+1],a[j+1],split && x%6 !== 0 ? 0x4886a2 : colors[j])
    }
    if (b[9][1]-b[6][1] > 2 && x%4===0) {
      // A sheared block projects from the far wall, with an offset snow cap
      // and a tapering split on its blue face.
      const lip=b[9], shift=(x%8 === 0 ? .48 : .26)
      const corner=(dx:number,dy:number,dz:number):Point=>[lip[0]+dx,lip[1]+dy,lip[2]+dz]
      const l=corner(-1.2,-.14,shift), r=corner(.39,-.24,shift+.21)
      const foot=corner(-.16,-2.75,shift+.34)
      faces.quad(l,r,corner(.51,.04,-.48),corner(-.99,.11,-.66),0xb6e0e2)
      faces.tri(l,r,foot,0x64b9c9)
      faces.tri(r,corner(.6,-.7,-.16),foot,0x41859f)
      faces.tri(corner(-.63,-.28,shift+.10),corner(-.57,-.30,shift+.105),corner(-.35,-1.29,shift+.255),0x416f85)
    }
    if (b[9][1]-b[6][1]>1.2) {
      // Cap and ink run along the upper silhouette. Small vertical fractures
      // start at the lip, step sideways at the fault and fork down the wall.
      for (const index of [2,9]) {
        const sign=index===9?1:-1
        const top=(p:Point, dy:number, dz:number):Point=>[p[0],p[1]+dy,p[2]+dz*sign]
        faces.quad(top(a[index],.045,-.42),top(b[index],.045,-.42),top(b[index],.045,.12),top(a[index],.045,.12),0xf8f3e8)
        faces.quad(top(a[index],.052,.07),top(b[index],.052,.07),top(b[index],.052,.12),top(a[index],.052,.12),0x666577)
        faces.quad(top(a[index],.044,.12),top(b[index],.044,.12),top(b[index],-.042,.12),top(a[index],-.042,.12),0x555969)
      }
      if (random()<.63) {
        const point=(u:number,v:number):Point=> {
          const row=v<.55?8:7, t=v<.55?v/.55:(v-.55)/.45
          const sample=(k:number)=>a[row][k]+(b[row][k]-a[row][k])*u
          const lower=(k:number)=>a[row-1][k]+(b[row-1][k]-a[row-1][k])*u
          return [0,1,2].map(k=>sample(k)*(1-t)+lower(k)*t+(k===2?.048:0)) as Point
        }
        const u=.22+random()*.55
        faces.quad(point(u,.02),point(u+.018,.02),point(u-.08,.30),point(u-.105,.30),0x445f75)
        faces.tri(point(u-.08,.30),point(u-.105,.30),point(u+.035,.8),0x405971)
        faces.tri(point(u-.08,.30),point(u-.095,.32),point(u-.22,.52),0x567889)
      }
      if(random()<.49) {
        // Branch from the lip onto intact snow. All marks stay on the bank.
        const sign=random()<.5?1:-1
        let xx=x
        const start=sign>0?riftSection(f,xx).far:riftSection(f,xx).near
        let dd=start+sign*.63
        for(let j=0;j<4;j++){
          const nx=xx+random()*3.6-1, nd=dd+sign*(.65+random()*1.35)
          const width=.055*(4-j)/4
          faces.quad(surface(xx-width,dd,.085),surface(xx+width,dd,.085),surface(nx+width*.65,nd,.085),surface(nx-width*.65,nd,.085),0x78909f)
          if(j===1) faces.tri(surface(nx,nd,.088),surface(nx+.06,nd,.088),surface(nx-1.2,nd+sign*.85,.088),0x8599a4)
          xx=nx; dd=nd
        }
      }
      if (Math.abs(x-centerAt(f.distance))>13 && random()<.32)
        iceBlock(faces,x,f.distance+9+random()*5,1+random()*2,1.1+random(),.35+random()*.75,random)
    }
    a=b
  }
  // Tumbled plates flank the diagonal rift where its two lips pull apart.
  const side = f.x < 0 ? -1 : 1
  for (const [along, offset, width, height] of [[5,-1.9,.74,.20],[12,-4.5,1.0,.24],[5,1.8,1.2,.32],[9,-2.2,1.7,.5],[17,2.6,2.1,.85],[22,-3.1,1.4,.56],[30,1.8,2.3,.76]]) {
    const x=centerAt(f.distance)+f.x+along*side
    const cut=riftSection(f,x)
    iceBlock(faces,x,(offset<0?cut.near:cut.far)+offset,width,width*.65,height,random)
  }
  return faces.mesh()
}

const driftTones = [0xf0eee7, 0xf8f3e9, 0x817d91, 0xb3afcf]

function scallopedDrift(faces: Faces, x0: number, d0: number, length: number, bank: number, skew: number) {
  const width = .65 + length * .26
  let last: Point[] | undefined
  for (let step = 0; step <= 8; step++) {
    const t = step / 8
    const along = (t - .5) * length
    const arch = Math.sin(Math.PI * t)
    const taper = arch ** .72
    const x = x0 + along * .90
    const d = d0 + along * .44 + width * arch * (1 + skew * (t - .5))
    const section = (offset: number, fraction: number) => {
      const xx = x - .44 * offset * taper
      const dd = d + .90 * offset * taper
      const shoulder = Math.min(1, Math.max(0, (Math.abs(xx - centerAt(dd)) - 8) / 3))
      const height = .16 + bank * .12 + shoulder * (.165 + bank * .38)
      return surface(xx, dd, height * taper * fraction - .025)
    }
    // A convex windward ramp meets the narrow rim and steep lavender lee.
    const strip = [section(width, 0), section(width * .45, .77), section(0, 1),
      section(-width * .045, .96), section(-width * .48, 0)]
    if (last) {
      for (let j = 0; j < driftTones.length; j++) {
        faces.quad(last[j], strip[j], strip[j+1], last[j+1], driftTones[j])
      }
    }
    last = strip
  }
}

export function sculptPlain(scene: Scene) {
  const random = seeded(1912)
  let row = 260
  // Short sections let the renderer cull banks behind the skier.
  for (let end = 315; end < 920; end += 55) {
    const faces = new Faces()
    while (row < end) {
      const stagger = random() * 7
      for (let lane = -46 + stagger; lane < 44; lane += 8 + random() * 4) {
        const x = centerAt(row) + lane
        const d = row + (random() - .5) * 2.8
        const length = 3.7 + random() * 2.6
        const skew = (random() - .5) * 1.4
        scallopedDrift(faces, x, d, length, random(), skew)
        // The second wind scoop starts under the first one's trailing horn.
        scallopedDrift(faces, x + length * .52, d + .55 + random() * .85,
          length * (.54 + random() * .35), random(), -skew)
      }
      const progress = (row - 260) / 605
      row += 4.6 - 1.9 * progress + (random() - .5) * 1.4
    }
    scene.add(faces.mesh())
  }
}

export function iceShelves(scene: Scene) {
  const faces=new Faces()
  for(const [start, end] of [[240,905],[1330,2090]]) for(const side of [-1,1]){
    for(let layer=0;layer<2;layer++) {
      let last: Point[] | undefined
      for(let d=start,i=0;d<=end;d+=7,i++){
        const scallop=Math.sin(i*.42)+.5*Math.cos(i*1.32)
        const x=side*(55+layer*41+scallop*5)
        const h=(5+3*Math.sin(i*.21+layer)+layer*6)*Math.min(1,i/3,(end-d)/20)
        const row=[surface(x,d,-1),surface(x+side*2,d,h*.65),
          surface(x+side*3,d,h),surface(x+side*19,d,h+.45)]
        if(last) for(let j=0;j<3;j++) faces.quad(last[j],row[j],row[j+1],last[j+1],
          j===2?0xebe6de:j===1?0xb3bed3:i%4===0?0x8f9eb8:0xa1acc8)
        last=row
      }
    }
  }
  scene.add(faces.mesh())
}

export function woodenSkis() {
  const group=new Group()
  for(const side of [-1,1]){
    const faces=new Faces()
    const model=(x:number,y:number,z:number):Point=>[side*.21+x,-1.1+y,z]
    const sections=[[.12,.082,0],[-1.15,.078,0],[-1.65,.096,.025],[-1.93,.088,.095],[-2.13,.045,.19],[-2.19,.009,.22]]
    let prev: Point[]|undefined
    for(const [z,w,y] of sections){
      const row=[-1,-.80,-.66,-.08,.05,.77,1].map(k=>model(w*k,y,z))
      row.push(model(w,y-.035,z),model(-w,y-.035,z))
      if(prev) for(let j=0;j<row.length;j++) {
        const n=(j+1)%row.length
        faces.quad(prev[j],row[j],row[n],prev[n],[0x79533e,0xbd9263,0xae8258,0x805a42,0xbd9061,0x9a714e,0x725442,0x584638,0x725442][j])
      }
      prev=row
    }
    for(const z of [-1.55,-1.62]){
      faces.quad(model(-.078,.02,z),model(-.05,.082,z-.035),model(.05,.082,z-.035),model(.078,.02,z),0x53484a)
      faces.quad(model(-.05,.082,z-.035),model(-.05,.082,z-.065),model(.05,.082,z-.065),model(.05,.082,z-.035),0xa99376)
    }
    group.add(faces.mesh())
  }
  return group
}
