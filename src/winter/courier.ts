import * as T from 'three'
import { createRider } from '../pardon/rider'
import { contact } from '../pardon/finish'
import { pigment } from './pigment'
export function courier(cape:T.Mesh,coat:'black'|'grey'){
 const rig=createRider(coat)
 const materials=new Map<T.Material,T.MeshLambertMaterial>()
 rig.root.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material as T.MeshToonMaterial
   if(!materials.has(m)){
     const fresh=pigment('rig',m.color.getHex(),m.vertexColors)
     fresh.side=m.side;fresh.transparent=m.transparent;fresh.opacity=m.opacity
     materials.set(m,fresh)
   }
   o.material=materials.get(m);o.castShadow=!m.transparent;o.receiveShadow=true
 })
 cape.material=pigment('rig');cape.receiveShadow=cape.castShadow=true
 rig.torso.add(cape)
 rig.scarfPivot.visible=false
 // Replace the bead-like tail with one continuous loft driven by the five joints.
 const bones=rig.tailSegments
 for(const b of bones)b.children[0].visible=false
 const knots=Array.from({length:bones.length+1},()=>new T.Vector3())
 const curve=new T.CatmullRomCurve3(knots)
 const rings=25,around=12
 const hair=new T.PlaneGeometry(1,1,around,rings)
 const hairMat=pigment('rig',coat==='grey'?0x676579:0x252333,false);hairMat.side=T.DoubleSide
 const tail=new T.Mesh(hair,hairMat);tail.castShadow=tail.receiveShadow=true
 tail.frustumCulled=false;rig.root.add(tail)
 const attr=hair.getAttribute('position')
 const mat=new T.Matrix4(),axis=new T.Vector3(),across=new T.Vector3(),front=new T.Vector3(),center=new T.Vector3()
 function flow(){
   rig.root.updateMatrixWorld(true);mat.copy(rig.root.matrixWorld).invert()
   bones.forEach((bone,i)=>knots[i].setFromMatrixPosition(bone.matrixWorld).applyMatrix4(mat))
   knots[bones.length].set(0,-.29,.042).applyMatrix4(bones[bones.length-1].matrixWorld).applyMatrix4(mat)
   for(let j=0;j<=rings;j++){
     const u=j/rings
     curve.getPoint(u,center);curve.getTangent(u,axis)
     front.set(1,0,0).cross(axis).normalize();across.crossVectors(axis,front)
     for(let i=0;i<=around;i++){
       const a=i*Math.PI*2/around,r=(.053+.044*Math.sin(3.9*u))*(1-.94*Math.pow(u,7))*(i%2?.87:1.1)
       attr.setXYZ(j*(around+1)+i,center.x+r*Math.cos(a)*across.x,center.y+r*(Math.cos(a)*across.y+Math.sin(a)*front.y),center.z+r*(Math.cos(a)*across.z+Math.sin(a)*front.z))
     }
   }
   attr.needsUpdate=true;hair.computeVertexNormals()
 }
 const w=10,h=44
 const geo=new T.PlaneGeometry(1,1,w,h)
 const colors=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const c=new T.Color(j===h-3||j===h-5?0xffbc65:i===0||i===w?0xab1520:0xef2221)
   colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const cloth=pigment('rig');cloth.side=T.DoubleSide;cloth.emissive.setHex(0x810a0a)
 const scarf=new T.Mesh(geo,cloth)
 scarf.castShadow=true;scarf.frustumCulled=false
 rig.torso.add(scarf)
 const position=geo.getAttribute('position')
 const p=new T.Vector3(),v=new T.Vector3()
 function flutter(time:number,speed:number){
   flow()
   const gait=Math.min(1,speed/8)
   p.set(-.117,.583,.196)
   for(let j=0;j<=h;j++){
     const q=j/h,f=q*10-time*5.6
     // Integrate a fixed centreline length. Two travelling waves twist the weft.
     v.set(-.28-.63*q+.23*Math.sin(f),-.37+.55*q+.43*Math.cos(f)+.19*Math.sin(1.9*f),.9-.35*q)
     v.y-=.95*(1-gait);v.z*=.65+.35*gait
     if(j)p.addScaledVector(v.normalize(),(1.53+.29*gait)/h)
     for(let i=0;i<=w;i++){
       const a=i/w-.5,b=a*(.21+.038*Math.sin(q*3.5)),twist=.67+q*.71+.48*Math.sin(f*.77)
       const fold=.022*Math.sin(a*10+f*.65)
       position.setXYZ(j*(w+1)+i,p.x+b*Math.cos(twist),p.y+b*Math.sin(twist)+fold,p.z+b*.49-(j===h?.09*(.5-Math.abs(a)):0))
     }
   }
   position.needsUpdate=true;geo.computeVertexNormals()
 }
 // Small contact marks stay under each hoof. Snow is emitted only on touchdown.
 const pads=rig.hooves.map(()=>{const o=contact();rig.root.add(o);return o})
 const airborne=rig.hooves.map(()=>false)
 const powder=new T.BufferGeometry(),bits=new T.BufferAttribute(new Float32Array(4*12*3),3)
 powder.setAttribute('position',bits)
 const flecks=new T.Points(powder,new T.PointsMaterial({size:.031,transparent:true,opacity:.81,color:0xfff7ee,depthWrite:false}))
 flecks.frustumCulled=false;rig.root.add(flecks)
 const hits=rig.hooves.map(()=>({x:0,z:0,time:-10}))
 function impact(time:number,speed:number,jump:number,ice:boolean){
   rig.hooves.forEach(({position:q},i)=>{
     const pad=pads[i],h=q.y-.046
     pad.position.set(q.x,.009,q.z);pad.scale.set(.37,.46,1).multiplyScalar(Math.max(.001,1-4*h))
     pad.visible=h<.24&&jump<.026
     if(jump>.026||ice||speed<2){airborne[i]=false;hits[i].time=-10}
     if(h>.08&&!ice&&speed>2)airborne[i]=true
     const hit=hits[i]
     if(airborne[i]&&h<.015){hit.x=q.x;hit.z=q.z;hit.time=time;airborne[i]=false}
     const age=time-hit.time
     for(let j=0;j<12;j++){
       const y=.036+age*(.85+.11*j)-4.9*age*age
       if(age>.46||y<0)bits.setXYZ(i*12+j,0,-2,0)
       else bits.setXYZ(i*12+j,hit.x+(.062+age*.85)*Math.sin(j*4),y,hit.z+age*(speed+Math.cos(j)*1.44))
     }
   })
   bits.needsUpdate=true
 }
 return {...rig,flutter,impact}
}
