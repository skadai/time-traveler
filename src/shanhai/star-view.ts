import * as T from 'three'
import {bend,clamp,height,slope,SCALE,type Ride} from './ride'

// Fold the ten sides of the star towards a high centre. A narrow cream
// bevel keeps the silhouette readable both in shade and against open water.
function foldedStar(){
 const xyz:number[]=[],rgb:number[]=[]
 const point=(i:number,scale:number,z:number)=>{
   const a=i*Math.PI/5,d=(i%2?.245:.52)*scale
   return new T.Vector3(-Math.sin(a)*d,Math.cos(a)*d,z)
 }
 const face=(a:T.Vector3,b:T.Vector3,c:T.Vector3,hex:number)=>{
   const tint=new T.Color(hex)
   for(const v of [a,b,c]){
     xyz.push(v.x,v.y,v.z);rgb.push(tint.r,tint.g,tint.b)
   }
 }
 const tip=new T.Vector3(0,0,.17)
 for(let i=0;i<10;i++){
   const a=point(i,1,0),b=point(i+1,1,0),c=point(i,.83,.046),d=point(i+1,.83,.046)
   face(tip,c,d,i%2?0xffad13:0xffe451)
   face(a,b,c,0xfff5ac);face(b,d,c,0xfff5ac)
   const u=point(i,1,-.096),v=point(i+1,1,-.096)
   face(u,v,a,0xb94f14);face(v,b,a,0xf67d16)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}

export function starView(scene:T.Scene){
 // Spacing exceeds the draw distance, so one mesh serves the whole route.
 const marker=new T.Group(),star=foldedStar()
 marker.name='Energy star'
 const ring=new T.Mesh(new T.RingGeometry(.45,.5,32),new T.MeshBasicMaterial({color:0xffdf67,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;ring.position.y=.03
 marker.add(star,ring)
 const mote=new T.OctahedronGeometry(1),light=new T.MeshBasicMaterial({color:0xfff4b2})
 const sparks=new T.InstancedMesh(mote,light,10)
 sparks.frustumCulled=false
 const spark=new T.Object3D()
 scene.add(marker,sparks)
 return (r:Ride,riding:boolean)=>{
   const target=r.star,delta=target?target.m-r.m:Infinity,t=r.time
   marker.visible=!!target&&riding&&delta>0&&delta<155
   if(marker.visible&&target){
     const {x,m}=target
     marker.position.set(x+bend(m),height(m),-m/SCALE)
     marker.rotation.x=Math.atan(slope(m))
     const bob=Math.sin(t*3.4)
     star.position.y=1.02+.085*bob
     star.rotation.set(-.13,.42*Math.sin(2.6*t),.1*Math.sin(2*t))
     star.scale.setScalar(clamp(delta/6)*clamp((155-delta)/36)*(1+.043*bob))
     ring.scale.setScalar(1+.12*bob)
     ring.visible=delta<110
   }
   // Short trail on the moving bicycle, independent of the next marker.
   const u=clamp((t-r.starTime)/.62)
   sparks.visible=riding&&u<1
   if(!sparks.visible)return
   for(let i=0;i<sparks.count;i++){
     const a=i*2*Math.PI/sparks.count,spread=.31+.94*u
     spark.position.set(r.x+bend(r.m)+spread*Math.cos(a),height(r.m)+.91+u*.94+spread*Math.sin(a)*.73,-r.m/SCALE+.14+u*.79)
     spark.scale.set(.052,.14,.052).multiplyScalar(1-u*u)
     spark.rotation.z=a-Math.PI/2
     spark.updateMatrix();sparks.setMatrixAt(i,spark.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true
 }
}
