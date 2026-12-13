import {riverM,bridgeX,gate,island} from './bridge'
import * as T from 'three'
import {group,person,V,type Studio} from './actors'
import {bend,height,SCALE} from './ride'
import {groundShadow} from './paint'

export function riverside(scene:T.Scene,make:Studio){
 const mouth=group(scene)
 mouth.position.set(0,height(riverM),-riverM/SCALE)
 make(mouth,'RiverArch').position.x=bridgeX
 make(mouth,'Islet').position.set(-43.04,0,0)
 // The narrow apron goes all the way to the bike lane. Both ends of
 // the interrupted rail turn into the bridge parapets.
 function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
   const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
   part.position.set(x,y,z);mouth.add(part);return part
 }
 // Retaining wall visible when looking back from the island.
 block(-2.20,-1.15,0,.49,2.296,510,0x687e84)
 block(-2.36,-.085,0,.246,.162,510,0xb4ad9a)
 for(let i=-9;i<=9;i++)block(-2.48,-.634,6*i,.22,1.274,.38,0x859599)
 block(-2.61,-.123,0,1.31,.264,gate*2,0xe6b383)
 for(const s of [-1,1]){
   block(-2.43,.53,s*gate,.17,1.07,.17,0x426477)
   block(-2.43,1.095,s*gate,.21,.08,.21,0xffd592)
   for(const y of [.36,1.])block(-2.84,y,s*1.6,.92,.078,.093,y===1?0xf5e7c6:0x416381).rotation.y=-s*.41
 }
 const route=island(),xyz:number[]=[],idx:number[]=[]
 for(const [i,p] of route.entries()){
   const a=route[Math.max(0,i-1)],b=route[Math.min(i+1,route.length-1)]
   const n=Math.hypot(b.x-a.x,b.z-a.z)
   for(const s of [-.78,.78])xyz.push(p.x+s*(b.z-a.z)/n,.269,p.z-s*(b.x-a.x)/n)
   const k=2*i
   if(i)idx.push(k-2,k,k+1,k-2,k+1,k-1)
 }
 const trail=new T.BufferGeometry()
 trail.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 trail.setIndex(idx);trail.computeVertexNormals()
 mouth.add(new T.Mesh(trail,new T.MeshLambertMaterial({color:0xe6b889,side:T.DoubleSide})))
 const shadow=groundShadow(mouth)
 shadow.position.set(-43.42,.276,.55);shadow.scale.set(.64,1,.71)
 for(let i=0;i<9;i++){
   const tree=make(mouth,i<5||i%3===0?'PalmFar':'BanyanFar',.69+.086*(i%3))
   tree.position.set(-35.9-i*1.79,.22,(i%2?-1:1)*(i<4?3.42:2.87))
   tree.rotation.y=i
   const base=shadow.clone()
   mouth.add(base)
   base.scale.set(2.6,1,.94)
   base.position.copy(tree.position);base.position.y=.282
   const bush=make(mouth,'HedgeFar')
   bush.position.copy(tree.position)
   bush.scale.set(.68,.63,.31);bush.rotation.y=Math.PI/2
 }
 make(mouth,'Palm',.75).position.set(-45.6,.21,.12)
 make(mouth,'Bench').position.set(-43.42,.27,.55)
 // The inlet and the bay share one water plane and the same sunlight.
 return (m:number)=>{mouth.visible=m>1250&&m<1830}
}

// Equipment, riders and seats share the same joints and local ground plane.
export function playground(scene:T.Scene,make:Studio){
 const park=group(scene)
 park.position.set(10.9+bend(2865),height(2865)+.018,-2865/SCALE)
 make(park,'PlaySurface')
 const swing=make(park,'Swings')
 swing.position.set(.45,.06,-.75);swing.rotation.y=Math.PI/2
 const seats=[-1,1].map(s=>{
   const seat=make(swing,'SwingSeat')
   seat.position.set(1.05*s,3.5,0)
   const kid=person(seat,make,true,{hair:s<0?'Pony':'Crop',coat:'Tee',scale:1,skin:0xffffff,dye:s<0?0xff5340:0x36c9bd})
   kid.root.position.y=-2.74
   kid.root.scale.setScalar(1.16)
   return {seat,kid,s}
 })
 const rainbow=make(park,'Rainbow',1.18)
 rainbow.position.set(.33,.058,-6.75);rainbow.rotation.y=.95
 const slide=make(park,'Slide',1.32)
 slide.position.set(.27,.07,4.77);slide.rotation.y=-.99
 const second=make(park,'Slide',1.15)
 second.position.set(1.53,.06,-11.65);second.rotation.y=-.53
 const kids=[-1,1].map(s=>{
   const kid=person(park,make,true,{hair:s<0?'Coils':'Bob',coat:'Jacket',scale:1,skin:0xffffff,dye:s<0?0xffd66f:0x8fffb4})
   kid.root.scale.setScalar(s<0?1.17:1.29)
   const shade=groundShadow(kid.root)
   shade.scale.set(.48,1,.31);shade.position.y=.014
   return {kid,s}
 })
 const ball=make(park,'Ball',1.26)
 return (m:number,t:number)=>{
   park.visible=m>2620&&m<2990
   if(!park.visible)return
   for(const {seat,kid,s} of seats){
     const phase=t*1.88+s*.93
     seat.rotation.x=.6*Math.sin(phase)
     const hip=V(0,.102,0)
     kid.posture(hip,-.08-.10*Math.cos(phase),.1*s,.2*Math.sin(phase))
     for(const limb of kid.legs){
       limb.pose(hip,V(.093*limb.s,-.13+.13*Math.sin(phase),-.27-.073*Math.sin(phase)),
         V(limb.s*.211,.391,0),false,false,false)
     }
   }
   // Run back and forth along the painted edge beside the swings.
   for(const {kid,s} of kids){
     const a=t*1.22+s*.72
     kid.root.position.set(-2.39+.41*s,.073,1.06+2.43*Math.cos(a))
     kid.root.rotation.y=Math.atan2(.28*s,Math.sin(a))
     kid.walk(20*Math.cos(a))
   }
   ball.position.set(-2.34,.23+.69*Math.abs(Math.cos(3.66*t)),1.1+2.52*Math.cos(1.22*t))
 }
}
