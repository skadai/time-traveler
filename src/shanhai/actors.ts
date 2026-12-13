import * as T from 'three'
import {loadPaintedMeshes} from '../core/painted-meshes'
import source from './ride.glb.gz?inline&url'
import {cyclists,type Look} from './neighbours'
import {Ride,clamp} from './ride'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
export async function atelier(){
 const sculpt=await loadPaintedMeshes(source)
 const paint=new T.MeshLambertMaterial({vertexColors:true})
 return (parent:T.Object3D,name:string,scale=1)=>{
   const o=sculpt(name)
   o.material=paint;o.scale.setScalar(scale)
   parent.add(o);return o as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 }
}
export type Studio=Awaited<ReturnType<typeof atelier>>
export function group(parent:T.Object3D){
 const o=new T.Group();parent.add(o);return o
}
function link(o:T.Object3D,a:T.Vector3,b:T.Vector3){
 const v=b.clone().sub(a)
 o.position.copy(a);o.scale.y=v.length()
 o.quaternion.setFromUnitVectors(up,v.normalize())
}
// Analytic two-link IK. The pole is sideways for the elbows, forwards for the knees.
export function joint(a:T.Vector3,b:T.Vector3,pole:T.Vector3,l:number,r:number){
 const dir=b.clone().sub(a),d=Math.max(.001,dir.length());dir.normalize()
 const run=clamp((d*d+l*l-r*r)/(2*d),0,d)
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 return a.clone().addScaledVector(dir,run).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-run*run)))
}
function paintMark(color:number){
   return new T.MeshLambertMaterial({emissive:color,emissiveIntensity:.85,color:0x300b0b})
}
function dye(o:ReturnType<Studio>,color:number){
 o.material=o.material.clone()
 o.material.color.set(color)
}
export function person(parent:T.Object3D,make:Studio,kid=false,look?:Look){
 const root=group(parent)
 const prefix=kid?'Little':'Big',k=kid?.61:1
 const torso=make(root,look?.coat??prefix+'Body',k)
 if(look){
   dye(torso,look.dye)
   make(torso,look.coat+'Trim')
   root.scale.setScalar(look.scale)
 }
 const head=group(root)
 const size=kid?.92:1
 const face=make(head,look&&!look.helmet?'StreetHead':prefix+'Head',size)
 dye(face,look?.skin??0xffffff)
 const cap=make(head,prefix+'Cap',size)
 const vents=make(head,prefix+'Vents',size)
 dye(cap,look?.helmet??(kid?0xf2808f:0xffcf50))
 if(look){
   cap.visible=vents.visible=!!look.helmet
   if(!look.helmet)make(head,look.hair,size)
   else if(look.hair==='Pony')make(head,'Pony',.94)
   else if(look.kit==='Bottle')make(head,'Visor')
   if(look.hair==='Silver'&&look.helmet)face.scale.x*=1.08
 }
 const spikes=make(head,'Dino',.94);spikes.visible=false
 // Above the blush and outside the helmet strap, also visible in a frontal photo.
 const wound=group(head)
 const welt=make(wound,'Bite',1.45)
 welt.position.set(.081,-.058,-.107)
 welt.material=paintMark(0xff214c)
 const dot=make(wound,'Bite',.55)
 dot.position.set(.087,-.051,-.126)
 dot.material=paintMark(0xffdac2)
 const armMark=make(root,'Bite',1.21)
 armMark.material=welt.material
 armMark.visible=wound.visible=false
 const normal=face.geometry,resting=kid?make(new T.Group(),'Sleeping').geometry:normal
 function eyes(sleeping:boolean){face.geometry=sleeping?resting:normal}
 const legs=[-1,1].map(s=>{
   const thigh=make(root,'Shorts',k),shin=make(root,'Shin',k)
   const shoe=make(root,'Shoe',kid?.59:1),palm=make(root,'Hand',k),oil=make(root,'Oil',k)
   const sock=kid?make(root,'Sock',k):null
   const sleeve=make(root,look?'Cuff':kid?'ArmKid':'Arm',k),arm=make(root,'Skin',k)
   if(look){
     dye(sleeve,look.dye)
     dye(palm,look.skin);dye(arm,look.skin)
     if(look.coat==='Jacket'){dye(thigh,0xab8e87);dye(shin,0x997e78)}
   }
   function pose(hip:T.Vector3,foot:T.Vector3,hand:T.Vector3,walking:boolean,bare:boolean,grease:boolean){
     const start=hip.clone().add(V(s*.093*k,0,0))
     const ankle=foot.clone().add(V(0,.041*k,.05*k))
     const knee=joint(start,ankle,V(.36*s,0,-1),kid?.191:.439,kid?.195:.437)
     link(thigh,start,knee);link(shin,knee,ankle)
     shoe.position.copy(foot);shoe.visible=!bare
     if(sock){sock.visible=bare;sock.position.copy(foot)}
     oil.position.copy(hand);oil.visible=grease
     palm.position.copy(hand)
     const shoulder=V(s*.174,.423,0).multiplyScalar(k).applyQuaternion(torso.quaternion).add(hip)
     const elbow=joint(shoulder,hand,V(s*.52,-.52,1),.325*k,.337*k)
     link(sleeve,shoulder,elbow);link(arm,elbow,hand)
     if(kid&&s>0)armMark.position.lerpVectors(elbow,hand,.5).add(V(.028,.009,-.009))
     if(walking)shoe.rotation.x=.08
     else shoe.rotation.x=0
   }
   return {pose,s,palm,shoe,shin}
 })
 function marks(r:Ride){
   spikes.visible=r.helmet===3
   wound.visible=armMark.visible=r.penalties.includes('mosquito')
   face.material.color.set(r.flags.has('sunburn')?0xff997b:0xffffff)
   cap.material.color.set([0xff849b,0x5ac6ff,0xffc22a,0x60da8b][r.helmet])
 }
 function posture(hip:T.Vector3,lean:number,turn:number,nod:number){
   torso.position.copy(hip);torso.rotation.x=lean
   head.position.copy(V(0,kid?.708:.655,0).multiplyScalar(k).applyQuaternion(torso.quaternion)).add(hip)
   head.rotation.set(nod,turn,0,'YXZ')
 }
 function run(a:number){
   const hip=V(0,.885+.068*Math.abs(Math.sin(a)),0)
   posture(hip,-.205,0,.085)
   for(const {s,pose} of legs){
     const reach=s*Math.sin(a),backswing=Math.max(0,s*Math.cos(a))
     pose(hip,V(.097*s,.035+.36*backswing+.12*reach*reach,.395*reach+.16*backswing),
       V(s*.205,1.16-.13*reach,-.24-.24*reach),true,false,false)
   }
 }
 function stumble(t:number,side:number){
   // Local X points opposite to the road axis on an oncoming runner.
   const recoil=Math.sin(Math.PI*clamp(t/.61)),plant=clamp(t/.32)
   const hip=V(0,.89-.14*recoil,.04*recoil)
   torso.rotation.z=.31*side*recoil
   posture(hip,-.12+.23*recoil,-.52*side,.19*recoil)
   for(const {s,pose} of legs){
     const lead=s===-side,step=lead?plant:clamp((t-.16)/.41)
     const foot=V(s*(.15+.14*recoil),.03+.14*Math.sin(Math.PI*step),s*.115)
     pose(hip,foot,V(s*(.28+.4*recoil),.81+.71*recoil,-.17-.12*recoil),true,false,false)
   }
 }
 function walk(a:number){
   const hip=V(0,k*.91+.018*Math.abs(Math.cos(a)),0)
   posture(hip,-.08,.1*Math.sin(a),0)
   for(const {s,pose} of legs){
     const q=s*Math.sin(a)
     pose(hip,V(s*.115,.031+.132*Math.max(0,-s*Math.cos(a)),q*.30).multiplyScalar(k),
       V(s*.24,.746,-q*.225).multiplyScalar(k),true,false,false)
   }
 }
 return {root,head,cap,vents,torso,legs,posture,walk,run,stumble,marks,eyes}
}
export function bicycle(parent:T.Object3D,make:Studio,passenger:boolean,style=0){
 const look=passenger?undefined:cyclists[style]
 const root=group(parent),frame=group(root)
 // Fork steering and wheel roll have different origins. The inclined
 // headset axis intersects the hub, so turning does not lift the tyre.
 const steering=group(frame),pivot=steering.position.set(0,.84,-.48)
 const axis=V(0,.497,.14).normalize()
 make(steering,'Steering').position.copy(pivot).negate()
 const rear=make(frame,'Wheel'),front=make(steering,'Wheel')
 rear.position.set(0,.343,.55);front.position.set(0,.343,-.62).sub(pivot)
 const grip=(point:T.Vector3)=>point.sub(pivot).applyQuaternion(steering.quaternion).add(pivot)
 const chassis=make(frame,'Frame')
 if(passenger)make(frame,'ChildSeat')
 if(look?.kit){
   // Repaint only the teal tubes. Spokes, chain and saddle keep their baked finish.
   chassis.geometry=chassis.geometry.clone()
   const pigment=chassis.geometry.getAttribute('color'),tone=new T.Color(look.frame)
   for(let i=0;i<pigment.count;i++){
     const g=pigment.getY(i)
     if(g>.08&&g>pigment.getX(i)*3) pigment.setXYZ(i,tone.r*g*2.4,tone.g*g*2.4,tone.b*g*2.4)
   }
   const kit=make(look.kit==='Basket'?steering:frame,look.kit)
   if(look.kit==='Basket')kit.position.copy(pivot).negate()
 }
 const axle=make(frame,'Crank');axle.position.set(0,.345,.065)
 const adult=person(root,make,false,look),child=passenger?person(root,make,true):null
 if(look){
   root.scale.setScalar(look.scale)
   adult.root.scale.setScalar(1)
 }
 const pedals=[make(frame,'Pedal'),make(frame,'Pedal')]
 function pose(r:Ride,a:number,spin:number,walk=false){
   const turn=passenger&&!walk?r.steer+.095*r.shake:0
   steering.quaternion.setFromAxisAngle(axis,-turn)
   // All bikes face local -Z. Positive travel rotates both wheels and crank about -X.
   front.rotation.x=rear.rotation.x=-spin;axle.rotation.x=-a
   adult.root.position.x=walk?-.55:0
   const pelvis=V(0,1+.006*Math.sin(a*2),.284)
   frame.rotation.z=walk?.1:0
   const brake=passenger&&r.tilt>r.time
   const push=passenger&&!walk?r.effort:0
   adult.torso.rotation.order='YXZ'
   adult.torso.rotation.y=-turn*.65
   adult.posture(pelvis,look?.lean??(brake?-.49:-.325-.135*push-.038*r.surge),-turn*.72,look?.kit==='Bottle'?.12:-.025+.052*push)
   for(const [i,{s,pose}] of adult.legs.entries()){
     // Follow the crank arm in the frame's coordinates while keeping the platform level.
     const foot=pedals[i].position.set(.143*s,0,.163*s).applyQuaternion(axle.quaternion).add(axle.position)
     const up=passenger&&s<0&&r.oneHand>r.time
     const hand=up?V(-.565,1.697,-.37):grip(V(.331*s,1.078,-.55))
     pose(pelvis,foot,hand,false,false,passenger&&r.oily)
   }
   if(walk){
     adult.walk(spin*1.74)
     const pelvis=adult.torso.position.clone()
     adult.legs[1].pose(pelvis,adult.legs[1].shoe.position.clone(),V(.22,1.078,-.55),true,false,r.oily)
   }
   if(!child)return
   child.marks(r)
   const seat=V(0,.994,-.21)
   const asleep=r.sleeping, pointing=['bird','plane'].includes(r.request?.id||'')
   child.eyes(asleep)
   child.posture(seat,asleep?-.34:brake?-.4:-.095,asleep?.49:pointing?-.9:.34*Math.sin(r.time*.85),asleep?-.55:pointing?.55:.05*Math.sin(1.5*r.time))
   child.head.rotation.z=asleep?.48:.04*Math.sin(r.time)+(!r.buckled?.16:0)
   for(const {s,pose} of child.legs){
     const hand=pointing&&s===1?V(.224,1.437,-.47):r.request?.id==='bell'&&s>0?grip(V(.224,1.14,-.54)):V(.112*s,1.1,-.39)
     pose(seat,V(.12*s,.766,-.383),hand,false,r.barefoot&&s===1,false)
   }
 }
 return {root,frame,steering,front,rear,pose,adult,child}
}
