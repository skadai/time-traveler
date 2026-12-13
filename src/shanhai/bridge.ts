// Route counters are compressed. The deck, approach and island are in real
// metres about the centre of the junction. Positive z is the approach side.
export const riverM=1595,bridgeX=-3.25,span=29.4,gate=1.78
export const exitZ=-4.6,exitX=-.46
export function deckHeight(x:number){
 const u=Math.max(0,Math.min(1,(bridgeX-x)/span))
 return .006+.26*u+1.53*Math.sin(Math.PI*u)
}
type Point={x:number,z:number}
const tile=(x:number,z:number)=>({x,z})
// Join the two lanes with a broad bend on the far bank. The same points
// are used to paint the turn and to steer the bicycle around it.
export function island(){
 const points:Point[]=[]
 for(let i=0;i<48;i++){
   const u=i/48
   points.push(tile(bridgeX-span-6.55*u,.48+1.53*u*u*(3-2*u)))
 }
 for(let i=0;i<=50;i++){
   const theta=Math.PI*i/50
   points.push(tile(-39.2-2.01*Math.sin(theta),2.01*Math.cos(theta)))
 }
 return [...points,...points.slice(0,48).reverse().map(p=>tile(p.x,-p.z))]
}
export class Crossing{
 distance=0
 private points:Point[]=[]
 private lengths:number[]=[0]
 length:number
 start:number
 constructor(x:number,m:number,scale:number){
   this.start=m
   const z=(riverM-m)/scale
   const turn=(a:Point,b:Point,c:Point,d:Point)=>{
     for(let i=0;i<=32;i++){
       const u=i/32,v=1-u
       const at=(k:keyof Point)=>a[k]*v**3+3*b[k]*u*v*v+3*c[k]*u*u*v+d[k]*u**3
       this.points.push(tile(at('x'),at('z')))
     }
   }
   // A late turn at the gate can still enter at deck level without
   // dragging the back wheel through either parapet.
   turn(tile(x,z),tile(x,z-Math.max(.08,(z-.48)*.7)),tile(-2.37,.48),tile(bridgeX,.48))
   this.points.push(...island())
   turn(tile(bridgeX,-.48),tile(-1.13,-.48),tile(exitX,-2.72),tile(exitX,exitZ))
   for(let i=1;i<this.points.length;i++){
     const a=this.points[i-1],b=this.points[i]
     this.lengths.push(this.lengths[i-1]+Math.hypot(a.x-b.x,a.z-b.z))
   }
   this.length=this.lengths.at(-1)!
 }
 sample(offset=0){
   const s=this.distance+offset
   let lo=0,hi=this.lengths.length-1
   while(hi-lo>1){
     const mid=(hi+lo)>>1
     if(this.lengths[mid]<s)lo=mid
     else hi=mid
   }
   const a=this.points[lo],b=this.points[hi]
   const f=(s-this.lengths[lo])/(this.lengths[hi]-this.lengths[lo])
   const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
   return {x,y:deckHeight(x),z}
 }
}
