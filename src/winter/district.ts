import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type loadModels } from './assets'
import { pigment } from './pigment'
import { contact } from '../pardon/finish'
import { model, snow, flare, gold, ink, low } from '../pardon/paint'
import { facade } from '../pardon/models'
import { road } from '../pardon/ride'

type Asset=Awaited<ReturnType<typeof loadModels>>

function lanternGlow(){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const ctx=c.getContext('2d')!,gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [at,color] of [[0,'#ffebadfa'],[.18,'#ffbe5988'],[.45,'#ff942537'],[1,'#ff651000']] as const)
   gradient.addColorStop(at,color)
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(c)
 const material=new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false})
 return (w:number,y:number)=>{
   const o=new T.Sprite(material)
   o.scale.setScalar(w)
   o.position.set(0,y,.36)
   return o
 }
}

export function district(asset:Asset){
 const glass=pigment('glass'),cloth=pigment('detail')
 const glow=lanternGlow()
 const template=asset('Palace').geometry
 // Four double bays share a single draw. The same geometry is reused across districts.
 const bays=mergeGeometries([-1.5,-.5,.5,1.5].map(k=>template.clone().translate(k*5.92,0,0)))
 const shell=new T.BoxGeometry(23.69,10.8,8)
 const walls=[0xe8aa65,0xb96449,0x739c97,0xe5bf87,0x7e95a8,0xb17863,0x94b8a6,0x9f5943].map(c=>pigment('plaster',c,false))
 function house(n:number,far=false){
   if(far)return facade(n)
   const root=new T.Group()
   const plaster=new T.Mesh(shell,walls[n%walls.length])
   plaster.position.set(0,5.39,-4.015)
   const front=new T.Mesh(bays,glass)
   plaster.castShadow=plaster.receiveShadow=front.castShadow=front.receiveShadow=true
   const roof=model('ridge'+n%3,p=>{
     p.b(0x344750,0,11.04,-4,23.8,.44,8.17)
     for(const s of [-1,1]){
       p.b(snow,0,11.81,-4+s*2.11,23.83,.185,4.64,s*.286)
       p.b(0x7f4131,s*7.71,12.27,-2,.94,2.54,.89)
       p.b(0x563e37,s*7.71,13.46,-2,1.11,.18,1.1)
       p.b(snow,s*7.71,13.6,-2,1.15,.116,1.14)
       for(let x=0;x<3;x++)for(let k=0;k<3;k++){
         const y=1.96+3.48*k,z=-1.37-2.57*x
         p.b(0xffe3b2,s*11.87,y,z,.148,2.62,1.72)
         p.b(0x364858,s*11.96,y,z,.1,2.32,1.42)
         p.b(snow,s*12.036,y+.23,z,.065,.069,1.46)
         p.b(snow,s*12.036,y,z,.065,2.36,.068)
       }
     }
     for(let i=-2;i<=2;i++){
       p.b(0x34505c,4.4*i,11.75,-.95,1.43,1.04,1.26)
       p.b(0xf3d6a0,4.4*i,11.76,-.274,1.14,.91,.16)
       p.b(0x465770,4.4*i,11.78,-.163,.943,.74,.09)
       p.b(snow,4.4*i,12.31,-.9,1.57,.13,1.65)
     }
     if(n%3===0)for(let i=-11;i<=11;i++){
       p.part(flare,0xe2cfae,i,11.31,.17,.23,.8,.23)
       p.o(snow,i,11.78,.17,.35,.29,.34)
     }
     // An arched oak entrance with brass panels and a stone stair.
     for(let i=-1;i<=1;i++)p.b(0x7f675c,0,.15+.092*i,.38,2.62-.22*i,.116,1.52-.39*i)
     p.b(0xffe0ac,0,1.55,.21,2.19,2.75,.44)
     p.o(0xffe0ac,0,2.85,.216,2.2,1.7,.44)
     p.o(0x2f363a,0,2.85,.453,1.83,1.26,.105)
     p.b(0x573629,0,1.6,.478,1.85,2.58,.106)
     for(const s of [-1,1]){
       p.b(0x362726,s*.45,1.59,.557,.76,2.32,.08)
       for(const y of [.94,2.13])p.b(0x834b31,s*.45,y,.604,.62,.96,.057)
       p.o(gold,s*.112,1.56,.669,.088,.114,.097)
       p.pole(ink,s*1.06,1.57,.522,.058,2.52)
     }
   })
   const relief=new T.LOD()
   const farWindows=model('distantWindows',p=>{
     for(let j=0;j<8;j++)for(let k=0;k<3;k++){
       const x=(j-3.5)*2.96,y=1.95+3.48*k
       p.b(0xf9d7ab,x,y,.11,1.78,2.65,.25)
       p.b((j%2?k===2:k===0)?0xffb34e:0x3d5a70,x,y,.25,1.42,2.32,.09)
       p.b(snow,x,y-1.17,.21,2,.15,.45)
     }
     for(let j=0;j<4;j++)p.b(ink,(j-1.5)*5.92,4.64,.88,4.77,.77,.08)
     for(const y of [.62,3.59,6.96,10.77])p.b(snow,0,y,.26,23.65,.18,.52)
   })
   const windows=new T.Mesh(farWindows.geometry,glass)
   relief.addLevel(front,0);relief.addLevel(windows,52,.13)
   root.add(plaster,relief,roof)
   root.scale.set(1.012,.87+(n%4)*.092,1)
   return root
 }
 function lamp(){
   const g=new T.Group(),post=asset('Lantern')
   post.material=glass;post.castShadow=post.receiveShadow=true
   const patch=contact(1.13)
   const far=model('farLamp',p=>{
     p.b(ink,0,1.79,0,.15,3.58,.15)
     p.b(0xffb34e,0,3.9,0,.45,.65,.45)
     p.b(ink,0,4.26,0,.66,.1,.66)
     p.o(snow,0,4.38,0,.62,.24,.62)
   })
   const lod=new T.LOD()
   lod.addLevel(post,0);lod.addLevel(new T.Mesh(far.geometry,glass),36,.15)
   g.add(lod,glow(2.04,3.87),patch)
   return g
 }
 function merchant(){
   const g=new T.Group(),man=asset('Merchant')
   man.material=cloth;man.castShadow=man.receiveShadow=true
   g.add(man,contact(.94));g.name='citizen:merchant'
   g.userData.pose=(t:number)=>{man.rotation.z=Math.sin(t*1.36)*.021}
   return g
 }
 return {house,lamp,merchant,glow}
}
export type District=ReturnType<typeof district>

// World-space banks follow the same curve as the collision lanes. Leave the carriageway clear.
export function drifts(n:number,quay:boolean,bridge:boolean){
 return model('snowbank'+n+quay,p=>{
   let seed=1849+n*413
   const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   for(const s of [-1,1])for(let j=0;j<66;j++){
     const d=24*n+(random()-.5)*24,edge=quay&&s<0||bridge
     const x=road(d)+s*(6.62+random()*(edge?.29:.76))
     const w=.62+random()*.86
     p.o(0xf5f6fc,x,.011,-d,w,.164+random()*.48,1.16+1.72*random())
     if(!edge&&j%2===0)p.o(snow,road(d)+s*(11.13+random()),.056,-d,1.47,.49+random()*.74,2.96)
     for(let k=0;k<2;k++){
       const size=.046+random()*.228
       p.part(low,random()<.18?0xb6957a:snow,road(d)+s*(4.66+random()*1.74),0,-d,size,size*.57,size*1.24)
     }
   }
 })
}
