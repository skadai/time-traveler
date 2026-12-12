import {
  BoxGeometry, CircleGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh,
  type BufferGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Vector3, type Scene,
} from 'three'
import { centerAt } from './course'

const wool = new MeshStandardMaterial({color:0x59494c, flatShading:true})
const coat = new MeshStandardMaterial({color:0x97654c, flatShading:true})
const hide = new MeshStandardMaterial({color:0x453934, flatShading:true})
const fur = new MeshStandardMaterial({color:0xe1c9a6, flatShading:true})
const canvas = new MeshStandardMaterial({color:0xb58a5c, flatShading:true})
const round = new IcosahedronGeometry(.5,1), shaft = new CylinderGeometry(.5,.5,1,8), box = new BoxGeometry()
const up = new Vector3(0,1,0)
function shape(parent: Group, mat: MeshStandardMaterial, x: number,y: number,z: number,
  w: number,h: number,l: number, geom: BufferGeometry = round) {
  const mesh = new Mesh(geom,mat)
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,l)
  parent.add(mesh)
  return mesh
}
function limb(parent: Group, mat: MeshStandardMaterial, width: number) {
  const mesh = shape(parent,mat,0,0,0,width,1,width,shaft)
  const axis = new Vector3()
  return (a: Vector3, b: Vector3) => {
    axis.subVectors(a,b)
    mesh.position.lerpVectors(a,b,.5)
    mesh.scale.y = axis.length() + width*.16
    mesh.quaternion.setFromUnitVectors(up,axis.normalize())
  }
}

// The traveller has his own path, clock and stride. The skier can slow down
// beside him or overtake him. Neither his pace nor his feet follow the camera.
export function createStormWalker(scene: Scene, from: number, until: number, height: (x:number,d:number) => number) {
  const root = new Group(), body = new Group()
  root.name = 'StormWalker'
  root.add(body)
  scene.add(root)
  shape(body,coat,0,.25,0,.64,.77,.484)
  shape(body,coat,0,.035,.012,.623,.216,.467,shaft)
  shape(body,hide,0,.115,.01,.632,.072,.48,shaft)
  shape(body,fur,0,.57,-.068,.527,.296,.44)
  shape(body,coat,0,.684,-.095,.464,.53,.48)
  shape(body,fur,0,.675,-.26,.456,.475,.257)
  shape(body,hide,0,.673,-.323,.338,.35,.19)
  shape(body,wool,0,.548,-.229,.429,.135,.303)
  shape(body,canvas,0,.306,.24,.392,.396,.17,box)
  shape(body,hide,0,.433,.322,.40,.10,.042,box)
  for (const side of [-1,1]) shape(body,hide,side*.122,.31,.333,.029,.401,.027,box)
  const scarf = shape(body,wool,-.236,.532,.182,.48,.105,.069,box)
  const staff = limb(root,hide,.034)
  const shade = new Mesh(new CircleGeometry(1,18).rotateX(-Math.PI/2),
    new MeshBasicMaterial({ color:0x453d62, transparent:true, opacity:.26, depthWrite:false }))
  shade.scale.set(.337,1,.47)
  shade.position.y = .02
  shade.userData.keepMaterial = shade.userData.noOutline = true
  root.add(shade)
  const marks = new InstancedMesh(new CylinderGeometry(.5,.5,.018,8),
    new MeshStandardMaterial({name:'track',color:0x9197ae,roughness:1}),90)
  const stamp = new Object3D()
  marks.frustumCulled = false
  scene.add(marks)
  const origin = from + Math.min(57, (until-from)*.5)
  const yaw = .62
  const startX = centerAt(origin)-2.05
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  const cycle = 1.42, step = .53
  let time = 0, index = 0
  function print(x: number, z: number, pole: boolean) {
    const wx = root.position.x + cos*x + sin*z, d = -root.position.z + sin*x - cos*z
    stamp.position.set(wx, height(wx,d)+.015, -d)
    stamp.scale.set(pole ? .063 : .138,1,pole ? .063 : .304)
    stamp.rotation.y = yaw
    stamp.updateMatrix()
    marks.setMatrixAt(index++%90,stamp.matrix)
    marks.count = Math.min(index,90)
    marks.instanceMatrix.needsUpdate = true
  }
  function ground(x: number, z: number) {
    return height(root.position.x+cos*x+sin*z,-root.position.z+sin*x-cos*z)-root.position.y
  }
  function sideRig(side: number) {
    const thigh=limb(root,wool,.199), shin=limb(root,hide,.16)
    const hip=new Vector3(), knee=new Vector3(), ankle=new Vector3()
    const boot=shape(root,hide,0,0,0,.177,.159,.333)
    const cuff=shape(root,wool,0,0,0,.195,.16,.19)
    const upper=limb(root,coat,.19), lower=limb(root,coat,.168)
    const shoulder=new Vector3(), elbow=new Vector3()
    const glove=shape(root,hide,0,0,0,.138,.173,.153)
    const end=new Vector3(), top=new Vector3()
    let last = -1
    return (phase:number,reset:boolean) => {
      const t = (phase + (side<0 ? .5 : 0))%1
      const swing = Math.max(0, (t-.56)/.44)
      const lift = Math.sin(Math.PI*swing)
      // During stance the foot moves backwards by exactly the walked distance.
      const z = step * (t < .56 ? 2*t-.56 : .56*Math.cos(Math.PI*swing))
      const x = side*.133
      const y = ground(x,z)+.071+.142*lift
      boot.position.set(x,y,z-.042)
      boot.rotation.x = .23*Math.sin(swing*2*Math.PI)
      hip.set(x,body.position.y+.011,body.position.z)
      ankle.set(x,y+.045,z)
      knee.lerpVectors(hip,ankle,.5)
      knee.z -= .147+.123*lift
      cuff.position.lerpVectors(knee,ankle,.18)
      thigh(hip,knee)
      shin(knee,ankle)
      const reach = -z
      shoulder.set(side*.254,.48,0).applyMatrix4(body.matrix)
      elbow.set(side*.34,shoulder.y-.296,shoulder.z+.105+reach*.55)
      glove.position.set(side*.398,shoulder.y-.469+.087*lift,shoulder.z-.117+reach)
      upper(shoulder,elbow)
      lower(elbow,glove.position)
      if (side>0) {
        const staffPhase = (t+.5)%1
        const recovery = Math.max(0,(staffPhase-.56)/.44)
        const tipZ = step*(staffPhase<.56 ? 2*staffPhase-.56 : .56*Math.cos(Math.PI*recovery))-.117
        end.set(.53,ground(.53,tipZ)+.135*Math.sin(Math.PI*recovery),tipZ)
        top.copy(end).lerp(glove.position,1.19)
        staff(top,end)
        if (!reset && t>=.5 && last<.5) print(.53,tipZ,true)
      }
      if (reset || t<last) print(x,z-.042,false)
      last=t
    }
  }
  const left=sideRig(-1), right=sideRig(1)
  function reset() {
    root.visible=false
    marks.count=0
    time=index=0
  }
  reset()
  function update(distance:number, dt:number) {
    if (distance < from || distance >= until) {
      if (root.visible) reset()
      return
    }
    const first = !root.visible
    root.visible=true
    time+=dt
    const phase=time/cycle, wave=phase*2*Math.PI
    const travel=phase*2*step
    const d=origin+travel*cos, x=startX-travel*sin
    root.position.set(x,height(x,d),-d)
    root.rotation.y=yaw
    shade.rotation.x=Math.atan(ground(0,-.5)-ground(0,.5))
    body.position.set(.052*Math.sin(wave),.847-.033*Math.cos(wave*2),.024)
    body.rotation.set(-.36+.048*Math.cos(wave*2),.12*Math.sin(wave),.062*Math.sin(wave))
    scarf.rotation.set(0,.56+.14*Math.sin(time*6),-.16+.12*Math.sin(time*9))
    body.updateMatrix()
    left(phase,first)
    right(phase,first)
  }
  return {reset,update,root}
}
