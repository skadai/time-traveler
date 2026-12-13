import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadPaintedMeshes, restoreSlim } from '../core/painted-meshes'
import { modelBytes } from '../core/model'
import { asset } from './media'

type Sculpt = Awaited<ReturnType<typeof loadPaintedMeshes>>
// The costume below the head is one skinned mesh tailored in Blender (scripts/lampkeeper/body.py).
// Its weights name the joints below, so the procedural pose drives one deforming body.
// Irene wears the full tailoring; the crowd wears CostumeLow, the same garments at a third of the faces.
type Costume = {geometry:T.BufferGeometry,dye:string,bones:string[],low:boolean}[]
async function loadCostume(file:string):Promise<Costume>{
 const {scene}=await new GLTFLoader().parseAsync(await modelBytes(file),'')
 restoreSlim(scene)
 const parts:Costume=[]
 scene.traverse(o=>{
  const m=o as T.SkinnedMesh
  if(!m.isSkinnedMesh)return
  if(!m.geometry.getAttribute('color'))throw Error('Missing vertex colour: costume')
  let n:T.Object3D|null=m
  while(n&&!n.name.startsWith('Costume'))n=n.parent
  parts.push({geometry:m.geometry,dye:(m.material as T.Material).name,bones:m.skeleton.bones.map(b=>b.name),low:!!n?.name.startsWith('CostumeLow')})
 })
 return parts
}
const coats = [0x25647a,0x346481,0xbe6840,0x5c7890,0x498b78,0x9e4844,0x84638c,0x48757e]
const shawls = [0xd74434,0xaa3831,0x3b7684,0xe4af64,0xeea441,0x278480,0xd28555,0xa6573a]
const pigment=new Map<number,T.Material>()
const flame=new T.MeshBasicMaterial({color:0xffe48c})
function shade(c:number) {
  if(!pigment.has(c)){
    const mat=new T.MeshLambertMaterial({vertexColors:true,color:c,side:T.DoubleSide,emissive:0x281f2a})
    pigment.set(c,mat)
  }
  return pigment.get(c)!
}
function joint(parent:T.Object3D,x=0,y=0,z=0) {
 const bone=new T.Group()
 parent.add(bone);bone.position.set(x,y,z)
 return bone
}
const lightPool=()=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d')!, grad=ctx.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'#fff');grad.addColorStop(.45,'#ffffffbf');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,color:0x25142a,opacity:.6,depthWrite:false})
}
const shadeMat=lightPool(),quad=new T.PlaneGeometry()
export class Actor extends T.Group {
 static sculpt:Sculpt
 static costume:Costume
 static async load(){
  [Actor.sculpt,Actor.costume]=await Promise.all([loadPaintedMeshes(asset('cast.glb.gz')),loadCostume(asset('costume.glb.gz'))])
 }
 torso=joint(this)
 head=joint(this.torso,0,1.295,0)
 hem=joint(this.torso,0,1.24,-.118)
 limbs=[-1,1].map(side=>{
  const arm=joint(this.torso,side*.206,1.193,0)
  const elbow=joint(arm,0,-.272,0)
  const hand=joint(elbow,0,-.32,.026)
  const hip=joint(this.torso,side*.107,.785,0)
  const knee=joint(hip,0,-.373,0)
  return {arm,elbow,hand,hip,knee,ankle:joint(knee,0,-.33,0),side}
 })
 grip=joint(this.limbs[0].hand)
 wick=joint(this.grip,0,-.24,0)
 shade=new T.Mesh(quad,shadeMat)
 phase=0
 bend=0
 stride=0
 reach=0
 constructor(public persona:number,variant=persona){
   super()
   this.torso.rotation.y=Math.PI
   const add=(name:string,bone:T.Group,c=0xffffff)=>{
    const mesh=Actor.sculpt(name)
    mesh.material=shade(c);bone.add(mesh)
    return mesh
   }
   const coat=coats[variant%8]
   this.head.scale.setScalar(persona===4?1.66:1.51)
   this.head.position.y=1.311
   add('Portrait'+persona,this.head)
   const cape=persona===0||persona===1||persona===3
   const joints:Record<string,T.Object3D>={torso:this.torso,hem:this.hem}
   for(const l of this.limbs){
    const t=l.side<0?'N':'P'
    Object.assign(joints,{['arm'+t]:l.arm,['elbow'+t]:l.elbow,['hip'+t]:l.hip,['knee'+t]:l.knee,['ankle'+t]:l.ankle})
   }
   this.updateMatrixWorld(true)
   for(const {geometry,dye,bones,low} of Actor.costume){
    if(dye==='cape'&&!cape||low!==(persona!==0))continue
    const tint=dye==='coat'?coat:dye==='shawl'?shawls[variant%8]:dye==='cape'&&persona===3?0xffcd9f:0xffffff
    const mesh=new T.SkinnedMesh(geometry,shade(tint))
    // Cull with the rest-pose bounds grown to cover a full stride and the cape in the wind.
    if(!geometry.boundingSphere)geometry.computeBoundingSphere()
    mesh.boundingSphere=geometry.boundingSphere!.clone();mesh.boundingSphere.radius+=.6
    this.torso.add(mesh);mesh.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones.map(n=>joints[n]) as T.Bone[]),mesh.matrixWorld)
   }
   if(!persona){
    add('Cage',this.grip)
    const bulb=add('Wick',this.wick)
    bulb.position.y=.24;bulb.material=flame;bulb.userData.noOutline=true
   }
   this.shade.rotation.x=-Math.PI/2;this.shade.scale.set(1.03,.68,1)
   this.shade.position.y=.041;this.shade.userData.noOutline=true;this.add(this.shade)
   this.phase=variant*1.319
   this.scale.setScalar([.936,1.03,1.025,.966,.68,1.037][persona])
 }
 // Reach a shared point in the deck scene without stretching either bone.
 reachFor(index:number,target:T.Vector3){
   const {arm,elbow,hand,side}=this.limbs[index]
   const axis=this.torso.worldToLocal(target.clone()).sub(arm.position)
   const a=elbow.position.length(),b=hand.position.length()
   const len=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.002)
   axis.normalize()
   const along=(len*len+a*a-b*b)/(2*len)
   const pole=new T.Vector3(side*.59,-1,-.12)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const bend=pole.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,along)
   const forearm=axis.multiplyScalar(len).sub(bend)
   arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),bend.normalize())
   elbow.quaternion.setFromUnitVectors(hand.position.clone().normalize(),forearm.normalize())
   elbow.quaternion.premultiply(arm.quaternion.clone().invert())
 }
 pose(t:number,dt:number,speed=0,duck=false,offer=0,jump=0,look=0,carry=false,impulse=0,flinch=0){
   const k=1-Math.exp(-dt*15)
   this.stride+=k*(Math.min(1,speed/.95)-this.stride)
   this.bend+=k*(Number(duck)-this.bend)
   this.reach+=k*(offer-this.reach)
   const step=this.stride,c=this.bend,b=this.reach,fast=Math.min(1,speed/4.3),p=t*2.4+this.persona*3.1
   // During stance the foot travels backwards by the exact distance
   // covered by the root. Solve thigh and shin lengths for the ankle target.
   const span=.465+.30*fast-.116*c
   this.phase+=dt*speed*Math.PI/(span*this.scale.y)
   const wave=2/Math.PI*Math.asin(Math.sin(this.phase))*step
   const lift=Math.sin(jump*Math.PI)
   const lean=-(c*.70+.13*fast+.08*b+.12*lift+.18*impulse*(1-c))+.22*flinch
   const v=this.torso
   // Rx(lean) Ry(π) reverses the local X axis. Counter-rotate in local space.
   // The torso stays square so each stance foot stays planted; the head, cape and
   // the skinned skirt carry the counter-motion that makes the walk read from behind.
   const sway=.052*wave*(1-c)*(1-.5*fast),turn=.085*wave*(1-c)
   v.rotation.set(lean,Math.PI,0)
   const reach=span*.5*wave
   const height=Math.sqrt(.701**2-reach**2)-.226*c-.035*Math.max(0,-impulse)-.003*(1+Math.sin(p))
   v.position.set(0,height+.083-.785*Math.cos(lean),-.785*Math.sin(lean))
   this.head.rotation.set(lean*.74+.043*Math.sin(p*.67)+.12*b,look+.12*Math.sin(.71*p)-.09*wave-turn*.8,.033*Math.cos(.53*p)-sway*.7)
   this.hem.rotation.set(.026+.14*fast+.11*Math.sin(2*this.phase)*step+.03*Math.sin(p*1.57)+.32*c,.105*Math.sin(p)*(.38+fast)-turn*.6,.11*wave)
   for(const {arm,elbow,hip,knee,ankle,side:s} of this.limbs){
     const holding=this.persona===0&&s===-1, bucket=!this.persona&&s===1&&carry
     const swing=s*wave,arc=Math.max(0,s*Math.cos(this.phase))*step
     const down=height-arc*(.091+fast*.102)-lift*(.123+.061*s)
     const forward=s*reach+lift*s*.16
     const bend=Math.acos(T.MathUtils.clamp((down*down+forward*forward-.373**2-.33**2)/(2*.373*.33),-1,1))
     const thigh=-Math.atan2(forward,down)-Math.atan2(.33*Math.sin(bend),.373+.33*Math.cos(bend))
     hip.rotation.x=thigh+lean
     knee.rotation.x=bend
     ankle.rotation.x=-thigh-bend+.21*arc+.33*lift
     arm.rotation.z=s*(holding?.47:bucket?.46:.175+.035*Math.cos(p)+.27*lift+.24*flinch+.19*Math.max(0,-impulse))
     arm.rotation.x=lean+(holding?-.45-.57*b+.16*wave-.42*c:bucket?-.12: .64*swing-.06-.56*b)
     // The forearm folds as the arm swings forward and opens on the back swing.
     elbow.rotation.x=holding?-1.36-.36*b+.54*c:bucket?-.16:-.23-.45*fast-.57*b-.025*Math.cos(p)-.32*Math.max(0,-swing)*(1-c)
     if(holding){
       this.grip.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert()
       this.grip.rotateX(lean+.105*Math.sin(p)+.22*wave)
     }
   }
   this.shade.visible=!jump
 }
}
