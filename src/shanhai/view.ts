import {riverM,gate} from './bridge'
import {walkers,runners} from './neighbours'
import {slipstream} from './slipstream'
import {starView} from './star-view'
import {parkView} from './park-view'
import {quick} from '../core/scene'
import {mural, groundShadow} from './paint'
import {coast} from './coast'
import {moments,slideSite} from './moments'
import {seaside} from './shore'
import type {Adventure} from './story'
import * as T from 'three'
import {cityRenderer} from '../render/city'
import {atelier,bicycle,group,person,V} from './actors'
import {Ride,bend,height,slope,bumps,SCALE,clamp,traffic} from './ride'
const surface=(m:number,x=0,y=0)=>V(x+bend(m),height(m)+y,-m/SCALE)
const sample=(m:number)=>Math.atan2(bend(m+2)-bend(m-2),4/SCALE)
export function follow(o:T.Object3D,m:number,x=0,y=0){
 o.position.copy(surface(m,x,y));o.rotation.order='YXZ'
 o.rotation.x=Math.atan(slope(m));o.rotation.y=-sample(m)
}
function road(scene:T.Scene){
 // Continuous ribbon strips follow the same elevation and bend function as the controls.
 const pos:number[]=[],rgb:number[]=[],metres:number[]=[]
 function strip(x:number,w:number,m:number,n:number,paint:string,dy=0){
   const c=new T.Color(paint)
   for(let a=m;a<n;a+=5){
     const b=Math.min(n,a+5)
     const l=surface(a,x,dy),r=surface(a,x+w,dy),u=surface(b,x,dy),v=surface(b,x+w,dy)
     const side=a%(20*SCALE),lit=side<3.3*SCALE?.80:1
     metres.push(a,a,a,b,b,b)
     for(const p of [l,r,u,u,r,v]){pos.push(p.x,p.y,p.z);rgb.push(c.r*lit,c.g*lit,c.b*lit)}
   }
 }
 for(const [x,w,c] of [[-2.45,.45,'#ecd6b3'],[-2,4,'#4887a4'],[2,2.5,'#be6455'],[4.5,3,'#b8b2ab'],[7.5,24,'#658853']] as const)strip(x,w,-80,6200,c)
 const opening=gate*SCALE
 strip(-2,.07,-80,riverM-opening,'#fff4d2',.008)
 strip(-2,.07,riverM+opening,6200,'#fff4d2',.008)
 for(const x of [1.92,4.45,7.42])strip(x,.07,-80,6200,'#fff4d2',.008)
 for(let m=0;m<6100;m+=10)strip(-.043,.086,m,m+4.2,'#fff4d8',.011)
 // Paired studs and the shorter lane dashes give a close reference for speed.
 for(let m=0;m<6050;m+=10)for(const x of [-1.94,1.76]){
   strip(x,.16,m,m+.62,'#ffda78',.014)
   strip(x,.16,m+1.16,m+1.44,'#fff0ad',.014)
 }
 strip(-.67,1.45,5391,5399,'#335774',.018)
 const g=new T.BufferGeometry()
 // Sort each triangle by route distance so a contiguous draw range covers the visible road.
 const index=Array.from({length:pos.length/9},(_,i)=>i).sort((a,b)=>metres[3*a]-metres[3*b])
 g.setIndex(index.flatMap(i=>[i*3,i*3+1,i*3+2]))
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 const path=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 path.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 pavement;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pavement=position;')
   s.fragmentShader='varying vec3 pavement;\n'+s.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    float metres=-pavement.z*${SCALE};
    float lane=pavement.x;
    float covered=1.-step(1500.,metres)+step(2500.,metres)-step(5480.,metres);
    float idx=mod(-pavement.z+lane*.55+4.,20.);
    float band=smoothstep(.0,.06,idx)*(1.-smoothstep(1.38,1.49,idx));
    float shafts=smoothstep(9.,9.17,idx)*(1.-smoothstep(12.,12.19,idx));
    float edges=max(0.,(abs(lane-2.5)-4.)*.63);
    float shade=clamp(.47*covered+.24*band-.49*shafts,0.,1.);
    diffuseColor.rgb*=mix(vec3(1.18,1.07,.91),vec3(.32,.48,.67),shade);
    diffuseColor.rgb*=1.-.14*min(1.,edges);
    float glow=smoothstep(4480.,4630.,metres)*(1.-smoothstep(5390.,5500.,metres));
    diffuseColor.rgb+=vec3(.48,.19,.045)*glow*(1.-band)*exp(-.17*(lane+2.45))*(.39+.61*shafts);
    if(metres>3918. && metres<3954.)diffuseColor.rgb=mix(vec3(.109,.13,.164),vec3(.87,.82,.71),step(.59,fract(lane*.79)));
   `)
 }
 scene.add(new T.Mesh(g,path))
 function first(m:number){let lo=0,hi=index.length;while(lo<hi){const mid=(lo+hi)>>1;if(metres[index[mid]*3]<m)lo=mid+1;else hi=mid}return lo*3}
 return (m:number)=>{const a=first(m-480);g.setDrawRange(a,first(m+925)-a)}
}
export async function world(canvas:HTMLCanvasElement){
 let renderer:T.WebGLRenderer
 try{renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})}
 catch(error){window.dispatchEvent(new Event('chapter:graphics-error'));throw error}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.055,420)
 const paper=cityRenderer(renderer,'pardon')
 renderer.info.autoReset=false
 scene.background=new T.Color(0xffd9ae);scene.fog=new T.FogExp2(0xa9c6c8,.0145)
 const sun=new T.DirectionalLight(0xffdfb0,2.06)
 const ambient=new T.HemisphereLight(0xfffaff,0xffdfec,1.985)
 sun.position.set(-7,9,5);scene.add(sun,ambient)
 const make=await atelier()
 const breeze=slipstream(scene),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const parkDraw=parkView(scene,make),drawStar=starView(scene)
 const seasideDraw=seaside(scene),coastDraw=coast(scene,make)
 const ribbon=road(scene),offBike=moments(scene,make)
 const hero=bicycle(scene,make,true),rider=bicycle(scene,make,false,2)
 const shadow=groundShadow(scene)
 const riderShadow=shadow.clone();rider.root.add(riderShadow);riderShadow.position.y=.022
 const artwork=[mural(0),mural(1),mural(2)]
 // The bridge is centred on span 29. Keep the neighbours' 20 m rails,
 // and trim just this span into two parapets with a 3.56 m entrance.
 const halves=[-1,1].map(s=>{
   const rail=make(scene,'Rail')
   rail.scale.z=(10-gate)/20
   rail.position.set(0,height(riverM),-riverM/SCALE+s*(10+gate)/2)
   return rail
 })
 const spans=Array.from({length:12},(_,i)=>{
   const pier=make(scene,'Span'),rail=make(scene,'Rail')
   const g=new T.PlaneGeometry(.86,2.52)
   for(const [x,z,yaw] of [[-3.85,.592,0],[9.05,.592,0],[-3.35,0,Math.PI/2],[-3.85,-.592,Math.PI]]){
     const sign=new T.Mesh(g,artwork[i%3])
     pier.add(sign);sign.position.set(x,2.75,z);sign.rotation.y=yaw
   }
   return {pier,rail}
 })
 const bars=bumps.map(m=>{const o=make(scene,'Bump');follow(o,m);return o})
 let runnerIndex=0,personIndex=0,bikeIndex=0
 const visitors=traffic.map(a=>{
   const look=a.type==='runner'?runners[runnerIndex++]:a.type==='person'?walkers[personIndex++]:null
   const pedestrian=look?person(scene,make,false,look):null,cyclist=a.type==='bike'?bicycle(scene,make,false,bikeIndex++):null
   const fadeMaterials=new Set<T.MeshLambertMaterial>()
   if(pedestrian||cyclist){
     // Only materials owned by this individual may fade near the camera.
     const shared=new Map<T.MeshLambertMaterial,T.MeshLambertMaterial>()
     const root=pedestrian?.root??cyclist!.root
     root.traverse(part=>{
       if(!(part instanceof T.Mesh))return
       if(!shared.has(part.material))shared.set(part.material,part.material.clone())
       part.material=shared.get(part.material)!
       fadeMaterials.add(part.material)
     })
     const contact=shadow.clone();root.add(contact)
     contact.position.y=.019
     if(pedestrian)contact.scale.set(.73,1,.4)
   }
   const o=pedestrian?.root||cyclist?.root||(a.type==='puddle'?group(scene):make(scene,a.type==='dog'?'Corgi':'Ball'))
   follow(o,a.m,a.x,a.type==='ball'?.122:0);o.rotation.y+=Math.PI
   const paws=a.type==='dog'?Array.from({length:4},()=>make(o,'Paw')):[]
   return {a,o,pedestrian,cyclist,paws,fadeMaterials}
 })
 let quality=quick?.77:1,baseFov=51
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(1440000/(w*h)))*quality)
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=baseFov=w/h<.8?65:w/h>1.95?45:51;camera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 const eye=V(),aim=V()
 function draw(r:Adventure,t:number,intro=false,angle=0,endTime=0,check=false,photo=''){
   const m=r.sliding?slideSite.m:r.m
   ribbon(m)
   const cabin=coastDraw(r,t,endTime,intro,photo)
   const covered=m<1500||m>=2500&&m<5480
   const warmth=clamp((r.elapsed-300)/140)
   const dusk=r.ending===3?1:cabin?clamp((endTime-11)/10):0
   hero.root.visible=shadow.visible=!cabin
   sun.color.set(0xffe4b1).lerp(new T.Color(0xff9164),warmth)
   sun.intensity=covered?1.51:2.08
   ambient.color.set(covered?0xd2e6ff:0xfff5ee)
   ambient.groundColor.set(covered?0xc5d7e7:0xffe2d4)
   ambient.intensity=(covered?2.03:1.9)-dusk*.32
   ;(scene.fog as T.FogExp2).color.set(0xaccdd4).lerp(new T.Color(0xffb180),warmth).lerp(new T.Color(0x483563),dusk)
   ;(scene.fog as T.FogExp2).density=cabin?.004:.0145
   const portrait=!photo&&camera.aspect<.8
   const first=Math.floor((m/SCALE+10)/20)-1
   for(const half of halves)half.visible=Math.abs(m-riverM)<660
   for(let i=0;i<spans.length;i++){
     const {pier,rail}=spans[(first+i+24)%spans.length],z=(first+i)*20*SCALE
     follow(pier,z);follow(rail,z)
     const half=10*SCALE
     const rise=height(z+half)-height(z-half)
     const arc=bend(z+half)-bend(z-half)
     for(const part of [pier,rail]){
       part.position.y=(height(z+half)+height(z-half))/2
       part.position.x=(bend(z+half)+bend(z-half))/2
       part.rotation.x=Math.atan2(rise,20);part.rotation.y=-Math.atan2(arc,20)
       part.scale.z=Math.sqrt(400+rise*rise+arc*arc)/20+.001
     }
     rail.visible=z!==riverM
     pier.visible=z<1500||z>2490&&z<5480
   }
   bars.forEach((o,i)=>o.visible=Math.abs(m-bumps[i])<425)
   for(const [idx,{a,o,pedestrian,cyclist,paws}] of visitors.entries()){
     const v=r.visitors[idx],{at,walked}=v
     o.visible=at>m-(v.deflect?24:4)&&at<m+280
     if(!o.visible)continue
     follow(o,at,r.visitorX(v));o.rotation.y+=Math.PI
     paws.forEach((paw,i)=>{
       paw.position.set(i%2?.07:-.07,.192,i<2?.157:-.098)
       paw.rotation.x=.59*Math.sin(walked*11+(i===0||i===3?Math.PI:0))
     })
     if(v.deflect){
       const lapse=r.time-v.impact,dir=Math.sign(v.deflect)
       o.rotation.y+=dir*clamp(lapse/.25)*clamp((1.25-lapse)/.47)*1.12
       if(lapse<1.1)pedestrian!.stumble(lapse,dir)
       else pedestrian!.walk((lapse-1.1)*6.18)
     }else if(a.type==='runner')pedestrian!.run(walked*3.49)
     else pedestrian?.walk(walked*5.24)
     // Oncoming bikes already face the other way through their root's half-turn.
     cyclist?.pose(r,walked*1.34,walked/.343)
     if(a.type==='ball')o.position.y=height(a.m)+.122+.21*Math.abs(Math.sin(t*6))
   }
   rider.root.visible=r.npc>0&&Math.abs(r.distanceToRider)<90
   if(rider.root.visible){
     follow(rider.root,r.npc,.66)
     rider.pose(r,t*5,t*10)
   }
   follow(hero.root,m,r.x,r.liftHeight)
   const back=height(m-.55*SCALE),front=height(m+.62*SCALE)
   hero.root.position.y=back+(front-back)*.55/1.17+r.liftHeight
   hero.root.rotation.x=Math.atan2(front-back,1.17)
   hero.root.rotation.order='YXZ'
   hero.root.rotation.y-=clamp(r.speed/5)*Math.atan2(r.vx,Math.max(4,r.speed/3.6))*.52
   hero.root.rotation.z=r.lean+.16*r.shake
   const jump=r.park.pose(r)
   if(jump.y||jump.turn){
     hero.root.rotation.x+=jump.turn
     const pivot=V(0,.98,0)
     hero.root.position.add(pivot).sub(pivot.clone().applyQuaternion(hero.root.quaternion))
     hero.root.rotation.x+=jump.tilt
     hero.root.position.y+=jump.y
   }
   const path=r.ending?null:r.crossing
   const onPath=(offset:number)=>{
     const p=path!.sample(offset)
     return V(p.x,height(riverM)+p.y,-riverM/SCALE+p.z)
   }
   if(path){
     const front=onPath(.62),back=onPath(-.55),axis=front.clone().sub(back)
     const pitch=Math.atan2(axis.y,Math.hypot(axis.x,axis.z))
     const yaw=Math.atan2(-axis.x,-axis.z)
     hero.root.position.copy(onPath(0))
     hero.root.position.y=back.y+axis.y*.55/1.17+r.liftHeight
     hero.root.rotation.set(pitch,yaw,r.steer*.28*clamp(r.speed/8),'YXZ')
     shadow.position.copy(onPath(0));shadow.position.y+=.044
     shadow.rotation.set(pitch,yaw,0,'YXZ')
   }
   hero.pose(r,r.pedalPhase,r.wheel,r.walking)
   if(!path)follow(shadow,m,r.x,.024)
   if(jump.y&&!r.airborne){
     shadow.position.y+=jump.y+.034
     shadow.rotation.x=jump.tilt
   }
   const h=height(m),x=r.x+bend(m)
   const view=angle|| (intro?1:0)
   if(view){
     const a=view===1?2.12+.14*Math.sin(t*.36):1.22
     const d=portrait?4.9:3.05
     eye.set(Math.min(7.65+bend(m),x+d*Math.sin(a)),h+1.32,-m/SCALE+d*Math.cos(a))
     aim.set(x,h+(intro?.56:1),-m/SCALE)
   }else{
     const dist=portrait?4.1:4.62
     eye.set(Math.min(x+1.95,7.68),h+2.44,-m/SCALE+dist)
     aim.set(x*.84+.16*bend(m+22)-(portrait?.7:0),h+(portrait?.52:1.12)+(height(m+16)-h)*.95,-m/SCALE-2.52)
   }
   if(!view&&m>=5450&&m<=6000){
     const k=clamp((m-5450)/110)
     const d=portrait?5.87:6.38
     eye.lerp(V(x+1.34,h+1.17,-m/SCALE+d),k)
     aim.lerp(V(x-.25,h+1.96,-m/SCALE-1.3),k)
   }
   if(intro&&!check&&t<4.8){
     const k=clamp(t/4.8)
     eye.set(.12+.23*k,3.2-.79*k,2.3-.74*k);aim.set(0,.18,-6.49-2*k);hero.root.visible=shadow.visible=false
   }else if(intro){
     const a=2.18+.21*Math.sin(t*.39),d=check?(portrait?3.09:2.62):portrait?4.29:3.31
     eye.set(Math.sin(a)*d,1.38,Math.cos(a)*d);aim.set(0,check?(portrait?.58:.86):portrait?.415:.57,0)
   }
   if(cabin){
     const k=clamp(endTime/13)
     eye.copy(cabin).add(V(.39*Math.sin(t*.28),1.17,portrait?2.55:2.79))
     aim.copy(cabin).add(V(0,portrait?.719:.53,-.21))
   }else if(r.ending===3){
     eye.set(x+3.58,h+1.18,-m/SCALE+3.46);aim.set(x-1.55,h+1.09,-m/SCALE-.06)
   }
   if(!view&&portrait&&!intro&&m<5450){
     eye.x=x+1.55
     aim.x=x*.9+.1*bend(m+22)-.45
   }
   if(!view&&!intro&&!cabin&&m>4480&&m<5420){
     const f=clamp(Math.min(m-4480,5420-m)/148)
     eye.lerp(V(x+2.57,h+1.69,-m/SCALE+4.4),portrait?.39*f:f)
     aim.lerp(V(x-.94,h+1.05,-m/SCALE-1.15),portrait?.39*f:f)
   }
   if(!cabin&&!r.ending&&r.x>4.8){
     const y=clamp((r.x-4.8)/1.75)
     eye.lerp(V(x-1.14,h+2.45,-m/SCALE+4.21),y)
     aim.lerp(V(x,h+1,-m/SCALE-2.4),y)
   }
   if(cabin&&photo==='wheel'){
     // Frame the family and cabin first, independently of the gameplay camera.
     eye.copy(cabin).add(V(-.23,.88,1.92))
     aim.copy(cabin).add(V(0,.72,-.11))
   }else if(photo==='climb'||r.task==='climb'){
     const base=surface(2915,9,.04)
     hero.root.visible=shadow.visible=false
     const u=V(0,1,0)
     eye.copy(base).add(V(-.56,1.65,portrait?4.1:3.61).applyAxisAngle(u,-1.42))
     aim.copy(base).add(V(photo||portrait?.09:-.94,portrait&&!photo?.51:1.19,.52).applyAxisAngle(u,-1.42))
   }else if(photo==='photo'){
     eye.set(x+1.28,h+1.24,-m/SCALE-(3.14))
     aim.set(x-.58,h+.952,-m/SCALE-.17)
   }
   if(offBike(r,endTime,photo,eye,aim,camera.aspect))hero.root.visible=shadow.visible=false
   const riding=hero.root.visible&&!intro&&!r.ending&&!r.mini&&!photo&&!r.sliding
   const onboard=riding&&view===3&&!r.walking&&!r.airborne&&r.park.target<0
   const motion=riding?clamp(r.speed/26):0
   const surge=riding&&!reduced.matches?r.surge:0
   let widen=0
   hero.adult.head.visible=!onboard
   if(onboard){
     // Sight along the right grip. Keep the horizon stable while the frame leans.
     const head=hero.root.localToWorld(V(.29,1.735,portrait?-.155:-.095))
     eye.copy(head)
     // Leave the bottom third free for the portrait stick and shift buttons.
     const ahead=height(m+12)-h
     if(portrait)aim.set(x-.37+.065*r.vx,h-2.32+ahead,-m/SCALE-4.65)
     else aim.set(x+.24+.37*r.vx,h-1.10+ahead,-m/SCALE-4.65)
   }else if(riding&&!view){
     // Drop toward the road as the bike gathers speed. Keep the wheels
     // framed as the lens widens, and keep the skyline steady in a coast.
     const chase=motion*(1-clamp((m-5350)/100))
     eye.z+=.17*surge-.32*chase
     eye.y-=.63*chase
     aim.y-=.18*chase
     aim.x+=.095*r.vx
     // Ease the follow camera toward the source without moving the bike.
     const glance=(a:number,b:number,ramp:number)=>{
       const u=clamp(Math.min(m-a,b-m)/ramp)
       return u*u*(3-2*u)
     }
     const river=glance(1410,1640,89)
     eye.lerp(V(x+2.14,h+3.05,-m/SCALE+4.97),river)
     aim.lerp(V(x-(portrait?2.14:2.32),h+1.16,-m/SCALE-2.71),river)
     const park=glance(2710,2978,87),wedding=glance(5060,5280,81)
     const right=Math.max(park,wedding)
     if(right>0){
       const offset=Math.max(-1.94,x-1.79)
       eye.lerp(V(offset,h+2.37,-m/SCALE+(portrait?5.91:4.91)),right)
       aim.lerp(V(x+1.83,h+1.19,-m/SCALE-(portrait?1.60:2.39)),right)
       if(portrait)widen=11*right
     }
     const watch=clamp((r.flight-2)/3)*clamp((9.5-r.flight)/2.3)
     aim.x-=(portrait?1.65:.65)*watch
     aim.y+=.72*watch
   }
   drawStar(r,riding)
   parkDraw(r,t,riding,eye,aim,portrait)
   const fov=(onboard?(portrait?96:78):baseFov)+widen+(view?7:12)*motion+2.1*surge
   if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
   // A side swipe can send the runner towards the lens instead. Ease out
   // before the head fills the frame, even if the rider steers back across.
   for(const {o,fadeMaterials} of visitors){
     if(!o.visible||!fadeMaterials.size)continue
     const distance=Math.hypot(eye.x-o.position.x,eye.z-o.position.z)
     const k=onboard?clamp((distance-.44)/.45):clamp((distance-1.55)/1.3)
     if(!k){o.visible=false;continue}
     for(const mat of fadeMaterials){
       mat.opacity=k*k*(3-2*k)
       mat.transparent=k<1
     }
   }
   if(path){
     const distance=path.distance,remain=path.length-distance
     const mix=T.MathUtils.smoothstep(Math.min(distance,remain),0,3.35)
     const behind=onPath(portrait?-4:-4.45)
     const focus=onPath(0)
     if(onboard){
       eye.copy(hero.root.localToWorld(V(.21,1.72,-.16)))
       aim.copy(onPath(4.35));aim.y+=.81
     }else if(view){
       const offset=V(2.95,3.79,view===1?-2.4:1.78).applyAxisAngle(V(0,1,0),hero.root.rotation.y)
       eye.lerp(focus.clone().add(offset),mix)
       aim.lerp(focus.clone().add(V(0,.94,0)),mix)
     }else{
       behind.y+=portrait?2.34:2.58
       // Follow the actual curve rather than swinging through an arch
       // when the bicycle turns onto the narrow span.
       eye.lerp(behind,mix)
       aim.lerp(focus.add(V(0,1.04,0)),mix)
       // In the last turn the two camera positions are on opposite
       // sides of the rider. Keep a safe following radius as they blend.
       const fromBike=eye.clone().sub(focus)
       if(fromBike.length()<3.52)eye.copy(focus).add(fromBike.setLength(3.52))
     }
   }
   camera.position.copy(eye);camera.lookAt(aim)
   if(riding)camera.rotateZ((onboard?r.lean*.37:0)+.037*r.shake)
   breeze(r,camera,riding&&(!view||onboard)&&!r.airborne&&!reduced.matches)
   seasideDraw(camera,t,r.elapsed,dusk,m)
   renderer.info.reset()
   if(!photo){paper.render(scene,camera,quality<.8);return}
   // The album takes a 48:35 centre crop. Preserve the same field of view inside it
   // for every phone orientation without resizing the WebGL drawing buffer.
   camera.fov=2*Math.atan(Math.tan(51*Math.PI/360)*Math.max(1,(48/35)/camera.aspect))*180/Math.PI
   camera.updateProjectionMatrix()
   try{paper.render(scene,camera,quality<.8)}
   finally{camera.fov=fov;camera.updateProjectionMatrix()}
 }
 return {draw,renderer,camera,scene,hero,visitors,reduce(){if(quality===1){quality=.77;resize()}}}
}
