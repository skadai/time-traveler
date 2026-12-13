import {playground,riverside} from './parks'
import * as T from 'three'
import {Adventure} from './story'
import {clamp,SCALE,height,bend,GONDOLA_OFFSET} from './ride'
import {V,group,person,type Studio} from './actors'
import {ink} from './shore'
import {slideSite} from './moments'
const tau=2*Math.PI
const lit=(mesh:T.Mesh,color=0xffffff,vertexColors=false)=>mesh.material=new T.MeshBasicMaterial({color,vertexColors,fog:false})
function board(parent:T.Object3D,text:string,accent:string,width:number,height:number,road=false){
 const tex=ink(512,256,c=>{
   if(!road){
     c.fillStyle=accent;c.fillRect(0,0,512,256)
     c.lineWidth=5;c.strokeStyle='#fff3d8';c.strokeRect(10,10,492,236)
     c.fillStyle='#ffc952';c.beginPath();c.arc(410,74,34,0,tau);c.fill()
     c.fillStyle='#fff4d5';c.font='bold 31px sans-serif';c.fillText('山 海 连 城',32,76)
   }
   c.fillStyle='#fff4d5';c.textAlign='center';c.font='bold '+(road?110:79)+'px Georgia, "Songti SC", serif'
   c.fillText(text,256,road?148:186,466)
   if(road){c.font='bold 28px Georgia';c.fillText('X I X I A N G     •     2 0 2 6',256,209)}
 })
 const o=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
 parent.add(o);return o
}
function place(o:T.Object3D,m:number,x:number,y=0,turn=0){
 o.position.set(x+bend(m),height(m)+y,-m/SCALE);o.rotation.y=turn;return o
}
export function coast(scene:T.Scene,make:Studio){
 const play=playground(scene,make),river=riverside(scene,make)
 const verge=group(scene)
 // Three shared geometry pairs. Pooled plants only swap the buffer at the distance boundary.
 const source=new T.Group()
 const foliage=(type:string)=>[make(source,type).geometry,make(source,type+'Far').geometry]
 const hedge=foliage('Hedge'),palmTree=foliage('Palm'),crown=foliage('Banyan')
 const patches=Array.from({length:13},()=>make(verge,'Hedge'))
 const plants=Array.from({length:15},(_,i)=>{
   const a=make(scene,'Hedge'),b=make(scene,'Hedge')
   const tree=make(scene,i%3?'Banyan':'Palm')
   const palm=make(scene,'Palm')
   return {a,b,tree,palm,treePair:i%3?crown:palmTree}
 })
 const landmarks=group(scene)
 const entry=board(scene,'山海连城','',3.43,2.93,true)
 place(entry,20,0,.028);entry.rotation.x=-Math.PI/2
 for(let i=1;i<=12;i++){
   const m=i*500
   const o=board(landmarks,(i*.5).toFixed(1)+' KM',i%2?'#12737b':'#bd502c',1.83,.915)
   place(o,m,-2.87,1.7,.29)
   const pole=make(landmarks,'Post');place(pole,m,-2.87,0)
 }
 place(board(landmarks,'儿童乐园','#c64428',3.44,1.58),2820,7.89,2.66,-.67)
 place(make(landmarks,'Post',1.25),2820,7.89)
 place(board(landmarks,'西乡河口','#147d83',2.86,1.32),1581,-3.04,1.87,.41)
 place(make(landmarks,'Post'),1581,-3.04)
 const court=make(landmarks,'Climb')
 place(court,2915,9,.04,-1.42)
 for(const [type,m,x,rot] of [
   ['Slide',slideSite.m,slideSite.x,slideSite.yaw],['Slide',5860,6,.63],
   ['Ping',3200,3.76,-1],['Ping',3162,4.8,-1],['Hoop',2650,8,-1],['Hoop',2740,8,2],
   ['Lounge',4940,4.6,1.3],['Lounge',4960,4.64,1.26],['Lounge',4980,4.76,1.2],
   ['Sails',5620,8,-1.4],['Sails',5850,15,1.6]
 ] as const)place(make(landmarks,type),m,x,0,rot)
 const signs:[number,string,number][]=[[2580,'运动公园',2.54],[2893,'攀岩墙',6.5],[3070,'WC ①',3],[3665,'施工 →',2.67],[3860,'慢行',-2.7],[4490,'WC ②',2.5],[5830,'WC ③',2.5]]
 for(const [m,text,x] of signs){
   place(make(landmarks,'Post',.72),m,x)
   place(board(landmarks,text,text==='施工 →'?'#b6482e':'#21627c',1.84,.92),m,x,1.55)
 }
 for(let i=0;i<7;i++)place(make(landmarks,'Cone'),3690+i*12,1.84)
 place(make(landmarks,'Barrier'),3705,3.1)
 const lamps=[-2.21,2.4].map(x=>{
   const pole=make(landmarks,'Signal')
   place(pole,3925,x)
   const lens=make(pole,'Lens')
   lit(lens)
   return lens
 })
 const plane=make(scene,'Plane',1.5)
 const sails=[make(scene,'Boat'),make(scene,'Boat')]
 const birds=Array.from({length:6},(_,i)=>{
   const o=make(scene,'Egret',i?.99:2.4)
   const wings=[1,-1].map(s=>{const wing=make(o,'Feather');wing.scale.x=s;return wing})
   return {o,wings}
 })
 const wheel=group(scene)
 const dock=make(wheel,'Marina');lit(dock,0xc4977c,true)
 const base=make(wheel,'Pier'),rotor=make(wheel,'Truss'),glow=make(rotor,'Lights')
 // A single broad ink stroke keeps the far rim readable at sub-pixel scale.
 const rim=new T.Mesh(new T.RingGeometry(58.6,63.6,84),new T.MeshBasicMaterial({color:0x43607b,fog:false,transparent:true,depthWrite:false}))
 rotor.add(rim)
 const steel=new T.Color(0x57748b)
 const cabins=Array.from({length:28},()=>make(rotor,'Cabin'))
 rotor.position.y=65
 lit(glow,0xffffff,true);lit(rotor,0xf1e3cc,true);lit(base,0xeddfcc,true)
 for(const cabin of cabins)lit(cabin,0xffffff,true)
 const back=group(scene)
 const track=[['person',3167,2.86],['person',3196,3.23],['person',4200,3.3],['person',5182,8.41],['person',5197,8.36],['person',2070,-1.94]] as const
 const cast=track.map(([,m,x],i)=>{
   const a=person(back,make,i===2)
   place(a.root,m,x,0,i%2?Math.PI*.64:Math.PI*1.22)
   a.torso.material=a.torso.material.clone()
   a.torso.material.color.set([0x7fa9ee,0xffac89,0xf9ce64,0xefffea,0x635369,0x8fe2c8][i])
   a.walk(0)
   return a
 })
 // The couple stand beside the bicycle for a souvenir, away from moving riders.
 place(make(back,'Bower'),5191,8.99,.02,-1.03)
 const wedding=group(back),bride=person(wedding,make),groom=person(wedding,make)
 for(const a of [bride,groom]){
   const bridal=a===bride
   a.head.children[2].visible=a.cap.visible=false
   make(a.head,bridal?'Veil':'Fringe')
   a.root.rotation.y=Math.PI+(bridal?.27:-.27)
   a.root.position.set(bridal?0:.48,0,bridal?.05:-.08)
   a.walk(.23)
   a.torso.material=a.torso.material.clone()
   a.torso.material.color.set(bridal?0xfff5d2:0x69354a)
   if(bridal){
     a.torso.visible=false
     make(a.root,'Dress').position.y=.912
     for(const {pose,s,shoe} of a.legs)pose(a.torso.position,shoe.position.clone(),V(s*.058,1.051,-.251),false,false,false)
     make(a.root,'Bouquet').position.set(0,1.052,-.267)
   }
 }
 const nap=person(back,make)
 nap.walk(.06);nap.root.rotation.x=-Math.PI/2
 nap.cap.visible=nap.head.children[2].visible=false
 make(nap.head,'Fringe')
 place(make(back,'Bench'),4920,2.7)
 nap.root.position.set(2.7,height(4920)+.46,-4920/SCALE+.84)
 const climb=group(court)
 const parent=person(climb,make),little=person(climb,make,true)
 function onWall(r:Adventure,frame:number){
   const k=frame/5
   const hip=V(-.36+.34*k,.64+k*.91,.46)
   little.posture(hip,.072,-.97,.17)
   little.marks(r)
   parent.root.position.set(hip.x+.451,0,.833)
   parent.root.rotation.y=.86
   const pelvis=V(0,.59+.315*k,0)
   parent.posture(pelvis,-.246,.16,-.35+.74*k)
   for(const {s,pose} of parent.legs)pose(pelvis,V(s*.15,.034,.14*s),V(0,.88,-.5),false,false,false)
   for(const [i,{s,pose}] of little.legs.entries()){
     const hand=hip.clone().add(V(s*.17,s>0?.475:.285,-.205))
     pose(hip,hip.clone().add(V(s*.14,s>0?-.29:-.21,-.12)),hand,false,r.barefoot&&s>0,false)
     const arm=parent.legs[i]
     const target=hip.clone().add(V(s*.075,-.056,.082)).sub(parent.root.position).applyAxisAngle(V(0,1,0),-.86)
     arm.pose(parent.torso.position,arm.shoe.position.clone(),target,true,false,r.oily)
   }
 }
 const gondola=group(scene)
 make(gondola,'Gondola')
 const father=person(gondola,make),daughter=person(gondola,make,true)
 function sit(actor:ReturnType<typeof person>,child:boolean,lean:number,r:Adventure){
   actor.root.rotation.y=Math.PI
   const x=child?.214:-.15
   const hip=V(-x,child?.529:.548,child?.112:.18)
   actor.posture(hip,-.02,child?-.19:-.31,child&&Math.abs(lean)>.28?-.36:.07)
   if(child){
     // Pivot at the hips, keeping the neck attached as she leans against Dad.
     actor.eyes(lean>.28)
     actor.torso.rotation.z=-lean*.52
     actor.head.position.copy(V(0,.708*.61,0).applyQuaternion(actor.torso.quaternion)).add(hip)
     actor.head.rotation.z=-lean*.82
   }
   const k=child?.61:1
   for(const {s,pose} of actor.legs){
     const hand=!child&&s<0?V(-.414,.78,.182):V(-x+s*.155*k,.694,-.04)
     pose(hip,V(-x+.132*k*s,child?.24:.042,child?-.108:-.31),hand,false,child&&s===1&&r.barefoot,!child&&r.oily)
   }
 }
 return (r:Adventure,t:number,endingTime:number,opening:boolean,photo:string)=>{
   const m=r.sliding?slideSite.m:r.m
   play(m,t);river(m,t)
   climb.visible=photo==='climb'||r.task==='climb'
   if(climb.visible)onWall(r,photo==='climb'?5:r.request?.step??0)
   const family=!!r.ending&&r.ending<3&&(photo==='wheel'||!r.entering(endingTime))
   landmarks.visible=back.visible=!family&&r.ending!==3
   verge.visible=!family
   if(photo==='photo'){
     wedding.position.set(bend(m)+r.x-.93,height(m),-m/SCALE-.64)
     wedding.rotation.y=Math.PI-.58
   }else place(wedding,5191,8.12,.014,-1.03)
   wedding.visible=photo==='photo'||Math.abs(m-5191)<184
   nap.root.visible=Math.abs(m-4920)<147
   const index=Math.floor(m/SCALE/9)-2
   patches.forEach((o,i)=>{
     const d=(index+i)*9*SCALE
     o.geometry=hedge[Number(d-m>101)]
     o.visible=d<1480||(d>2480&&d<4400)
     place(o,d,-5.82,-.14,.035);o.scale.set(2.45,1.2,1.85)
   })
   plants.forEach((_,i)=>{
     const {a,b,tree,palm,treePair}=plants[(index+i+30)%plants.length]
     const n=index+i,d=n*9*SCALE,level=Number(d-m>101)
     a.geometry=b.geometry=hedge[level];tree.geometry=treePair[level];palm.geometry=palmTree[level]
     const open=d>=1480&&d<2510||d>=4440||d>2680&&d<3130
     a.visible=b.visible=tree.visible=palm.visible=!family
     if(family)return
     a.visible=palm.visible=!open
     place(a,d,-3.81,0,.025*Math.sin(t+n));a.scale.z=1.53
     // Keep a window onto the water by the flight path.
     if(d>659&&d<846)palm.visible=false
     place(b,d,8.14,0,Math.PI);b.scale.z=1.54;b.rotation.z=.048*Math.sin(2*t+n)
     if(d>2790&&d<2940||d>5155&&d<5240)b.visible=tree.visible=false
     place(tree,d,10.69+n%4,0,n);tree.scale.setScalar(.76+(n%5)*.11)
     place(palm,d,-5.27,0,n);palm.scale.setScalar(1.06+.24*Math.sin(n))
     if(open&&n%4===0&&d>5500){palm.visible=true;place(palm,d,7.95)}
   })
   for(const [i,a] of cast.entries())a.root.visible=Math.abs(track[i][1]-m)<215
   const red=r.signal==='red'
   for(const l of lamps){l.position.set(0,red?3.15:2.39,.221);l.material.color.set(red?0xff3426:0x32e695)}
   const flight=opening?t%19:r.flight
   plane.visible=flight>0&&flight<15&&!family
   // Cross above the deck and emerge over the bay, clear of the girders.
   plane.position.set(34-11*flight,13.4-.14*flight,-m/SCALE-43+flight*.87)
   plane.rotation.set(.09,1.67,-.13)
   for(const [i,boat] of sails.entries()){
     boat.visible=!family&&(m<1380||m>1680)
     boat.position.set(-27-i*17,height(m)-1.23+Math.sin(t*.7)*.062,-m/SCALE-49-15*Math.cos(t*.09+i*4))
     boat.rotation.set(.02,1.1+i,.044*Math.sin(t*1.3+i))
   }
   for(const [i,{o,wings}] of birds.entries()){
     const bird=r.task==='bird'||r.task==='rare'
     o.visible=!family&&(i>0||bird)
     o.position.set(i?Math.sin(i*2+t*.12)*18:4-r.session*1.8,i?4.8+Math.cos(t*.5+i)*2:2.98+Math.sin(t)*.34,-m/SCALE-(i?22+7*i:10))
     o.rotation.y=i?Math.sin(t*.25+i):.84
     wings.forEach((wing,k)=>wing.rotation.z=(k?-1:1)*(.16+.49*Math.sin(t*5+i)))
   }
   // Keep the same wheel within the camera's far plane. Its angular size still
   // follows the remaining route distance, with the bay on the left of the path.
   const distance=135+(6000-m)/SCALE
   const range=Math.min(distance,290)
   const far=T.MathUtils.smoothstep(distance,290,740)
   const scale=range/distance
   wheel.visible=family||m>=1470||r.ending===3
   wheel.scale.setScalar(r.ending?1:scale)
   wheel.position.set(-17*scale-.49*range*far,height(6000)-.06+(height(m)-height(6000)-1.65)*far,-m/SCALE-range)
   const haze=r.ending?0:clamp((distance-430)/410)
   rim.material.opacity=haze
   rim.visible=haze>0
   rotor.material.color.set(0xf1e3cc).lerp(steel,haze)
   base.material.color.set(0xeddfcc).lerp(steel,haze)
   dock.visible=!family&&r.ending!==3&&distance<400
   if(r.ending===3)wheel.position.set(-217,height(m)-7,-m/SCALE-180)
   rotor.rotation.z=t*.009
   for(const [i,o] of cabins.entries()){
     o.position.set(62*Math.cos(i*tau/28),62*Math.sin(i*tau/28),0);o.rotation.z=-rotor.rotation.z
   }
   wheel.rotation.y=0
   glow.visible=r.ending===3||family&&endingTime>=15
   if(glow.visible)glow.material.color.setHSL((t*.083)%1,.29,.79)
   gondola.visible=family
   if(family){
     const up=clamp(endingTime/70)
     gondola.position.set(-17+62*Math.sin(up*Math.PI),4+122*(.5-.5*Math.cos(up*Math.PI)),wheel.position.z+GONDOLA_OFFSET)
     sit(father,false,0,r);sit(daughter,true,r.ending===2?.68:.68*clamp((endingTime-43)/5)+.029*Math.sin(t*1.4),r)
     daughter.marks(r)
     return gondola.position
   }
   return null
 }
}
