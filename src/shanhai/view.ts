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
 const pos:number[]=[],rgb:number[]=[]
 function strip(x:number,w:number,m:number,n:number,paint:string,dy=0){
   const c=new T.Color(paint)
   for(let a=m;a<n;a+=4){
     const b=Math.min(n,a+4)
     const l=surface(a,x,dy),r=surface(a,x+w,dy),u=surface(b,x,dy),v=surface(b,x+w,dy)
     const side=a%66,lit=side<10?.85:1
     for(const p of [l,r,u,u,r,v]){pos.push(p.x,p.y,p.z);rgb.push(c.r*lit,c.g*lit,c.b*lit)}
   }
 }
 for(const [x,w,c] of [[-15,12.55,'#799960'],[-2.45,.45,'#ecd6b3'],[-2,4,'#4887a4'],[2,2.5,'#be6455'],[4.5,3,'#b8b2ab'],[7.5,24,'#658853']] as const)strip(x,w,-80,6200,c)
 for(const x of [-2,1.92,4.45,7.42])strip(x,.07,-80,6200,'#fff4d2',.008)
 for(let m=0;m<6100;m+=14)strip(-.034,.068,m,m+6,'#e5e9d9',.011)
 strip(-.67,1.45,5391,5399,'#335774',.018)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
}
export async function world(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.055,420)
 const paper=cityRenderer(renderer,'pardon')
 scene.background=new T.Color(0xffd9ae);scene.fog=new T.FogExp2(0xffe4c6,.017)
 const sun=new T.DirectionalLight(0xffdfb0,2.06)
 sun.position.set(-7,9,5);scene.add(sun,new T.HemisphereLight(0xfffaff,0xffdfec,1.985))
 const make=await atelier()
 road(scene)
 const hero=bicycle(scene,make,true),rider=bicycle(scene,make,false)
 const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x193350,transparent:true,opacity:.45,depthWrite:false}))
 shadow.geometry.rotateX(-Math.PI/2);shadow.scale.set(.34,1,1.06);scene.add(shadow)
 const spans=Array.from({length:12},()=>({pier:make(scene,'Span'),rail:make(scene,'Rail')}))
 const bars=bumps.map(m=>{const o=make(scene,'Bump');follow(o,m);return o})
 const visitors=traffic.map(a=>{
   const pedestrian=a.type==='person'?person(scene,make):null,cyclist=a.type==='bike'?bicycle(scene,make,false):null
   const o=pedestrian?.root||cyclist?.root||(a.type==='puddle'?group(scene):make(scene,a.type==='dog'?'Corgi':'Ball'))
   follow(o,a.m,a.x,a.type==='ball'?.122:0);o.rotation.y+=Math.PI
   return {a,o,pedestrian,cyclist}
 })
 let quality=1
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(1440000/(w*h)))*quality)
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<.8?65:w/h>1.95?45:51;camera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 const eye=V(),aim=V()
 function draw(r:Ride,t:number,intro=false,angle=0){
   const m=r.m,portrait=camera.aspect<.8
   const first=Math.floor((m/SCALE+10)/20)-1
   for(let i=0;i<spans.length;i++){
     const {pier,rail}=spans[i],z=(first+i)*20*SCALE
     follow(pier,z);follow(rail,z)
     pier.visible=z<1500||z>2490&&z<5480
   }
   bars.forEach((o,i)=>o.visible=Math.abs(m-bumps[i])<425)
   for(const [idx,{a,o,pedestrian,cyclist}] of visitors.entries()){
     const {at,walked}=r.visitors[idx]
     o.visible=at>m-4&&at<m+280
     if(!o.visible)continue
     follow(o,at,a.x);o.rotation.y+=Math.PI
     pedestrian?.walk(walked*5.24);cyclist?.pose(r,walked*1.34,-walked/.343)
     if(a.type==='ball')o.position.y=height(a.m)+.122+.21*Math.abs(Math.sin(t*6))
   }
   rider.root.visible=r.npc>0&&Math.abs(r.distanceToRider)<90
   if(rider.root.visible){follow(rider.root,r.npc,.66);rider.pose(r,t*5,t*10)}
   follow(hero.root,m,r.x,r.liftHeight)
   hero.root.rotation.z=-.088*r.vx
   hero.pose(r,r.pedalPhase,r.wheel,r.walking)
   follow(shadow,m,r.x,.024)
   const h=height(m),x=r.x+bend(m)
   const view=angle|| (intro?1:0)
   if(view){
     const a=view===1?2.12+.14*Math.sin(t*.36):1.22
     const d=portrait?4.35:3.05
     eye.set(Math.min(7.9,x+d*Math.sin(a)),h+1.32,-m/SCALE+d*Math.cos(a))
     aim.set(x,h+(intro?.56:1),-m/SCALE)
   }else{
     const dist=portrait?4.1:4.62
     eye.set(Math.min(x+1.95,7.68),h+2.44,-m/SCALE+dist)
     aim.set(x*.84+.16*bend(m+22)-(portrait?.7:0),h+(portrait?.52:1.12)+(height(m+16)-h)*.95,-m/SCALE-2.52)
   }
   camera.position.copy(eye);camera.lookAt(aim)
   paper.render(scene,camera,quality<.8)
 }
 return {draw,renderer,camera,scene,hero,visitors,reduce(){if(quality===1){quality=.77;resize()}}}
}
