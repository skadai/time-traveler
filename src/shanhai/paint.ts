import * as T from 'three'
import {ink} from './shore'
// Stencil wrapped around each flared pier. Original gouache bands, sun, bays and heron.
export function mural(variant:number){
 const image=ink(192,512,c=>{
   c.fillStyle=['#378793','#e38347','#3f6694'][variant]
   c.fillRect(0,0,192,512)
   c.fillStyle='#ffe2a1';c.beginPath();c.arc(127,123,42,0,Math.PI*2);c.fill()
   for(const [top,col] of [[174,'#a4ccbc'],[222,'#5f9d94'],[247,'#326e78'],[282,'#1f5667']] as const){
     c.beginPath();c.moveTo(0,512)
     for(let x=0;x<200;x++)c.lineTo(x,top+43*Math.sin(x*.018+top*.07)+14*Math.cos(x*.039+top*.08))
     c.lineTo(192,512);c.fillStyle=col;c.fill()
   }
   c.lineWidth=4
   for(let i=0;i<13;i++){
     c.beginPath()
     for(let x=-4;x<200;x++)c.lineTo(x,313+11*i+17*Math.sin(x*.04+i*.63))
     c.strokeStyle=i%3?'#5ca99b':'#e6daa9';c.stroke()
   }
   c.fillStyle='#fff4ce';c.beginPath()
   c.moveTo(22,177);c.quadraticCurveTo(57,123,91,145);c.quadraticCurveTo(111,115,175,122)
   c.quadraticCurveTo(130,126,95,164);c.quadraticCurveTo(65,143,22,177);c.fill()
   c.font='bold 24px sans-serif';c.fillText('西  湾',24,50)
   c.font='bold 18px Georgia';c.fillText('SZ   /   26',32,476)
 })
 return new T.MeshBasicMaterial({map:image})
}
export function groundShadow(parent:T.Object3D){
 const tex=ink(192,192,c=>{
   const fog=c.createRadialGradient(96,96,5,96,96,96)
   fog.addColorStop(0,'#172643cb');fog.addColorStop(.54,'#1f335c9c');fog.addColorStop(1,'#1c355900')
   c.fillStyle=fog;c.fillRect(0,0,192,192)
 })
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false})
 const g=new T.PlaneGeometry(1.53,2.78).rotateX(-Math.PI/2)
 const blob=new T.Mesh(g,mat);parent.add(blob);return blob
}
