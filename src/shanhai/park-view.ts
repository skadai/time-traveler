import * as T from 'three'
import {group,person,V,type Studio} from './actors'
import {SCALE,clamp,bend,height} from './ride'
import {incidents,lips,runUp,rampY,smooth} from './park'
import type {Adventure} from './story'

const navy=0x23394e, saffron=0xffb52b, ivory=0xfff5ca, teal=0x198685, red=0xc14732
const ball=new T.SphereGeometry(1,14,10)
const block=new T.BoxGeometry(1,1,1)
const shaft=new T.CylinderGeometry(1,1,1,10)
const paints=new Map<number,T.MeshLambertMaterial>()
function form(p:T.Object3D,shape:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
 if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}))
 const m=new T.Mesh(shape,paints.get(c))
 p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m
}
function oval(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h=w,d=w){
 return form(p,ball,c,x,y,z,w,h,d)
}
function bar(p:T.Object3D,c:number,a:T.Vector3,b:T.Vector3,r:number){
 const v=b.clone().sub(a),mid=a.clone().lerp(b,.5)
 const rod=form(p,shaft,c,mid.x,mid.y,mid.z,r,v.length(),r)
 rod.quaternion.setFromUnitVectors(V(0,1),v.normalize())
 return rod
}
function badge(p:T.Object3D,mark:string,color:string){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d')!
 g.fillStyle='#2a374d';g.beginPath();g.moveTo(45,84);g.lineTo(64,124);g.lineTo(83,84);g.fill()
 g.beginPath();g.arc(64,53,48,0,Math.PI*2);g.fillStyle=color;g.fill()
 g.strokeStyle='#fff3cd';g.lineWidth=6;g.stroke()
 g.fillStyle='#fff9da';g.textAlign='center';g.font='bold 74px Georgia';g.fillText(mark,64,78)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 p.add(sprite);return sprite
}
// A curved plywood kicker with painted herringbone arrows and rolled coping.
function kicker(scene:T.Scene,lip:number){
 const p=group(scene)
 p.position.set(0,height(lip),-lip/SCALE)
 const pos:number[]=[],colors:number[]=[]
 function patch(c:number,a:T.Vector3,b:T.Vector3,d:T.Vector3,e:T.Vector3){
   const tint=new T.Color(c)
   for(const v of [a,b,d,d,b,e]){pos.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b)}
 }
 const at=(x:number,u:number,h=0)=>V(x,rampY((1-u)*runUp)+.02+h,(1-u)*runUp/SCALE)
 for(let i=0;i<24;i++){
   const a=i/24,b=(i+1)/24
   patch(i%2?0xe69b59:0xf0ad68,at(-1.23,a),at(1.23,a),at(-1.23,b),at(1.23,b))
   for(const s of [-1,1]){
     const l=s*1.23
     patch(red,at(l,a),at(l,a).setY(0),at(l,b),at(l,b).setY(0))
     patch(i%6<3?teal:ivory,at(l,a,.014),at(s,a,.014),at(l,b,.014),at(s,b,.014))
   }
 }
 patch(0xb54126,at(-1.23,1),at(1.23,1),at(-1.23,1).setY(0),at(1.23,1).setY(0))
 for(const u of [.1,.32,.54,.76])for(const s of [-1,1]){
   patch(0x125860,at(0,u+.095,.024),at(.72*s,u,.024),at(0,u+.145,.024),at(.72*s,u+.05,.024))
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 p.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 bar(p,teal,at(-1.25,1),at(1.25,1),.041)
 for(const s of [-1,1]){
   bar(p,navy,V(s*1.34,0,0),V(s*1.34,1.93,0),.022)
   form(p,block,teal,s*1.34,1.64,.01,.16,.62,.09)
   for(let i=0;i<3;i++)form(p,block,ivory,s*1.34,1.43+i*.19,.065,.16,.066,.013)
 }
 return p
}
function bean(scene:T.Scene){
 const p=group(scene)
 oval(p,teal,0,0,0,.157,.161,.265)
 oval(p,ivory,0,-.04,-.058,.153,.134,.19)
 oval(p,0x137583,0,.125,-.151,.165,.152,.182)
 oval(p,saffron,0,.068,-.33,.069,.043,.105)
 for(const s of [-1,1]){
   oval(p,ivory,s*.134,.134,-.218,.044,.051,.063)
   oval(p,navy,s*.157,.134,-.244,.032,.039,.039)
   oval(p,0xffffff,s*.179,.147,-.263,.012)
   oval(p,saffron,s*.124,.063,-.204,.042,.023,.057)
   oval(p,navy,s*.056,.038,.30,.047,.039,.219).rotation.y=s*.22
   oval(p,saffron,.04*s,.271,-.092,.033,.091,.028).rotation.x=.53
   oval(p,0xdd6c31,s*.059,-.151,.022,.03,.02,.051)
 }
 const wings=[-1,1].map(s=>{
   const w=group(p);w.position.set(.098*s,.044,-.037)
   oval(w,0x23a9aa,s*.118,0,0,.19,.055,.128)
   for(let i=0;i<4;i++){
     const o=oval(w,i===1?saffron:navy,s*(.286-.022*i),.007,.082*i-.047,.163,.033,.051)
     o.rotation.y=-s*(.08+.18*i)
   }
   return w
 })
 const marker=badge(p,'+','#117a78')
 marker.position.y=.76;marker.scale.setScalar(.57)
 return {p,wings,marker}
}
function makeCitizen(scene:T.Scene,make:Studio,index:number){
 const actor=person(scene,make),p=actor.root
 const {kind}=incidents[index],scooter=kind==='scooter',sing=kind==='karaoke'
 actor.torso.material=actor.torso.material.clone()
 actor.torso.material.color.set(scooter?0x6ccbea:sing?0xef669b:0x8ad5ac)
 actor.cap.visible=actor.head.children[2].visible=scooter
 actor.cap.material.color.set(red)
 if(!scooter){
   const hair=sing?0x432b40:0xdfd9c6
   oval(actor.head,hair,0,.101,.003,.166,.115,.173)
   for(const s of [-1,1])oval(actor.head,hair,.128*s,.01,.024,.036,.08,.088)
   if(sing)oval(actor.head,hair,0,.143,.122,.104,.114,.114)
   else{
     oval(actor.head,0xeae2d4,0,-.057,-.13,.08,.025,.024)
     for(const s of [-1,1])form(actor.head,new T.TorusGeometry(.047,.006,6,18),navy,.060*s,.008,-.147,1,1,1)
   }
 }
 const wobble=group(p)
 if(scooter){
   for(const z of [-.55,.55]){
     const rim=form(p,new T.TorusGeometry(.216,.056,8,26),navy,0,.27,z,1,1,1)
     rim.rotation.y=Math.PI/2
     oval(p,ivory,0,.27,z,.074,.177,.177)
     oval(p,teal,0,.27,z,.084,.102,.102)
   }
   oval(p,teal,0,.47,.32,.29,.26,.54)
   oval(p,navy,0,.76,.32,.25,.078,.36)
   form(p,block,teal,0,.277,-.04,.53,.077,.62)
   oval(p,teal,0,.66,-.41,.278,.398,.154).rotation.x=.24
   bar(p,navy,V(0,.27,-.55),V(0,1.18,-.31),.048)
   bar(p,navy,V(-.36,1.16,-.31),V(.36,1.16,-.31),.031)
   oval(p,red,0,1.11,-.36,.201,.155,.189)
   oval(p,0xfff5a2,0,1.11,-.47,.143,.115,.105)
 }else if(sing){
   form(p,block,navy,-.48,.413,.014,.51,.82,.398)
   for(const y of [.26,.603]){
     oval(p,saffron,-.48,y,-.192,.142,.142,.024)
     oval(p,0x27334a,-.48,y,-.213,.122,.122,.025)
     oval(p,0x667188,-.48,y,-.237,.058,.058,.019)
   }
   bar(p,navy,V(.22,1.3,-.308),V(.053,1.47,-.21),.024)
   oval(p,0x47535f,.053,1.47,-.21,.061)
   const note=badge(wobble,'♫','#9b3c63');note.position.set(-.59,.6,-.22);note.scale.setScalar(.47)
 }else{
   for(let i=0;i<4;i++)oval(wobble,0xc3eae2,i*.038,.048*Math.sin(i),0,.033,.031,.065)
 }
 const marker=badge(p,scooter?'↯':sing?'♫':'!','#b14329')
 const splat=group(p)
 for(let i=0;i<9;i++){
   const phi=i*2.4
   oval(splat,0xfff4d6,.118*Math.cos(phi),-.046*Math.sin(i*3)**2,.117*Math.sin(phi),.071,.039+i*.009,.071)
 }
 oval(splat,0x7b5836,0,.05,0,.117,.08,.102)
 const shadow=oval(p,0x4d6170,0,.018,0,.39,.012,scooter?.78:.28)
 return (r:Adventure,t:number)=>{
   const item=r.park.people[index],m=item.at,d=m-r.m
   p.visible=(d<210&&d> -26)||r.park.target===index
   if(!p.visible)return
   const hit=item.hit<0?-1:r.time-item.hit,react=hit<0?0:Math.sin(Math.PI*clamp(hit/1.4))
   p.position.set(bend(m)+item.x,height(m),-m/SCALE)
   p.rotation.y=Math.PI+(scooter?0:-.45)+react*.14
   const sway=sing&&hit<0?.09*Math.sin(t*7):0
   const hip=V(sway,scooter?.865:.919-.09*react,scooter?.219:0)
   actor.posture(hip,scooter?-.25:-.072-.4*react,.15*Math.sin(t*3),.13+react*.52)
   const heightTop=actor.head.position.y+.19
   for(const {pose,s} of actor.legs){
     const hand=scooter?V(.31*s,1.16,-.31):sing&&s>0?V(.201,1.33,-.284):V(.263*s+sway,1+.39*react+s*sway,.026-.36*react)
     pose(hip,V(.16*s,scooter?.345:.069,scooter?-.135:s*.079),hand,false,false,false)
   }
   marker.visible=hit<0&&d<90&&r.park.target!==index
   marker.position.y=heightTop+.51;marker.scale.setScalar(clamp(d*.016,.48,1.15))
   splat.visible=hit>=0;splat.position.set(sway,heightTop+.026,actor.head.position.z)
   splat.scale.setScalar(1+.6*Math.sin(Math.PI*clamp(hit/.25)))
   wobble.visible=hit<0
   if(sing)wobble.position.y=.68+.18*Math.sin(t*6)
   if(!sing&&!scooter){
     const f=(t*.92)%1
     wobble.position.set(.23*f,1.49-1.46*f*f,-.2-1.09*f)
     wobble.visible=hit<0&&f<.96
   }
 }
}
export function parkView(scene:T.Scene,make:Studio){
 const ramps=lips.map(m=>kicker(scene,m))
 const people=incidents.map((_,i)=>makeCitizen(scene,make,i))
 const bird=bean(scene)
 const drop=group(scene)
 oval(drop,0xfff6da,0,0,0,.091,.116,.091)
 oval(drop,0x845138,0,.072,0,.062,.089,.062)
 const rays=Array.from({length:10},(_,i)=>oval(scene,i%2?ivory:0xffc34d,0,0,0,.049,.087,.049))
 return (r:Adventure,t:number,show:boolean,eye:T.Vector3,aim:T.Vector3,portrait:boolean)=>{
   const p=r.park,x=r.x+bend(r.m),y=height(r.m),z=-r.m/SCALE
   ramps.forEach((o,i)=>o.visible=show&&Math.abs(lips[i]-r.m)<225)
   people.forEach(draw=>draw(r,t))
   const wild=p.wild(r)
   bird.p.visible=show&&(p.pet||wild)
   bird.marker.visible=wild
   drop.visible=false
   rays.forEach(o=>o.visible=false)
   const d=p.near(r.m)-r.m
   const lift=p.pose(r)
   const mark=p.mark(r)
   if(mark>=0&&portrait){
     const target=p.people[mark]
     const d=target.at-r.m
     aim.x+=(target.x>0?1.66:-.5)*smooth((75-d)/15)*smooth((d-5)/9)
   }
   const ramp=p.flying?1:d>0?smooth((34-d)/26):smooth(1-(r.time-p.landed)/.52)
   if(show&&ramp>0&&Math.abs(r.x)<1.74){
     // Move around the axle, never roll the camera with the bike.
     const side=ramp*(portrait?4.85:4.01)
     eye.lerp(V(x+side,y+1.85+lift.y*.76,z+(portrait?3.55:3.02)),ramp)
     aim.lerp(V(x,y+1.04+lift.y*.86,z-.32),ramp)
   }
   if(!bird.p.visible)return
   const home=V(x-1.02,y+2.12+Math.sin(t*3.6)*.14+lift.y*.42,z-1.06)
   const approach=wild?1:smooth(1-(r.time-p.caught)/.85)
   if(ramp>0)home.lerp(V(x+.51,y+2.32+lift.y*.73,z-2.22),ramp)
   home.lerp(V(x+.52*Math.sin(t*2),y+1.67+.21*Math.sin(t*3.8),z-3.06),approach)
   const age=r.time-p.sent
   const flight=p.target<0?0:smooth(age/.6)*smooth((2.18-age)/.92)
   bird.p.position.copy(home)
   bird.p.rotation.set(.1,-1.03+.31*Math.sin(t*2)-approach*.94,.15*Math.cos(t*2))
   bird.wings.forEach((o,i)=>o.rotation.z=(i?1:-1)*(.14+.94*Math.sin(t*(flight?27:16))))
   if(p.target<0)return
   const a=p.people[p.target],tx=a.x+bend(a.at),ty=height(a.at),tz=-a.at/SCALE
   bird.p.position.lerp(V(tx,ty+3.14,tz),flight)
   bird.p.position.y+=Math.sin(flight*Math.PI)*.51
   bird.p.rotation.y-=flight*.68+smooth((age-1.18)/.64)*flight*1.95
   const fall=clamp((age-.56)/.46)
   drop.visible=age>=.56&&age<1.02
   drop.position.set(tx,ty+3.04-1.24*fall*fall,tz)
   const splash=(age-1.02)/.68
   if(splash>0&&splash<1)rays.forEach((o,i)=>{
     o.visible=true
     const phi=Math.PI*i/5
     const rr=.22+splash*.93
     o.position.set(tx+rr*Math.cos(phi),ty+1.79+rr*Math.sin(phi)+1.15*splash-1.8*splash*splash,tz+.11)
     o.rotation.z=phi+1.57
   })
   const k=smooth(age/.52)*smooth((2.18-age)/.6)
   // Arc over both bicycles and film from the target's side of the lane.
   // A late swoop can meet an oncoming scooter directly beside the rider.
   const offset=a.kind==='scooter'?-.52:1.12
   eye.lerp(V(tx+offset,ty+3.03,tz+(portrait?4.05:4.23)),k)
   eye.y+=1.26*Math.sin(Math.PI*k)
   aim.lerp(V(tx,ty+1.59,tz),k)
 }
}
