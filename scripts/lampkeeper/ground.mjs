import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3} from 'three'

// Intersect the exported deck triangles with each traversable vertical plane.
// Joining the spans (instead of probing the physics floor) catches even short
// voids where the player model would have been able to walk on empty air.
export async function walkable(){
 const b=gunzipSync(readFileSync('public/lampkeeper/walls.glb.gz'))
 const glb=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 const wall=glb.scene.getObjectByName('Walls')
 wall.updateWorldMatrix(true,false)
 const {index,attributes:{position,color}}=wall.geometry
 const deck=[]
 assert(color&&color.count===position.count)
 for(let i=0;i<index.count;i+=3){
   const triangle=[0,1,2].map(n=>new Vector3().fromBufferAttribute(position,index.getX(i+n)).applyMatrix4(wall.matrixWorld))
   if(triangle.every(p=>Math.abs(p.y-12)<.0001))deck.push(triangle)
 }
 const layout=JSON.parse(readFileSync('src/lampkeeper/layout.json','utf8'))
 const segments=layout.towers.flatMap(t=>[t.y0,t.y1])
 const scale=.00001
 let tested=0
 for(let i=-39;i<=39;i++){
   const x=i*.05,spans=[]
   for(const triangle of deck){
    const hits=[]
    for(const [j,a] of triangle.entries()){
     const b=triangle[(j+1)%3]
     if(Math.abs(a.x-x)<scale)hits.push(-a.z)
     if((a.x-x)*(b.x-x)<0)hits.push(-a.z-(b.z-a.z)*(x-a.x)/(b.x-a.x))
    }
    if(hits.length>1)spans.push([Math.min(...hits),Math.max(...hits)])
   }
   const merged=[]
   for(const [a,b] of spans.sort((a,b)=>a[0]-b[0])){
    const tail=merged.at(-1)
    if(!tail||tail[1]+scale<a)merged.push([a,b])
    else tail[1]=Math.max(tail[1],b)
   }
   const check=(l,r)=>assert(merged.some(([a,b])=>a<=l+scale&&b>=r-scale),JSON.stringify({x,l,r,merged}))
   check(0,layout.length)
   for(const d of segments)check(d-1,d+1)
   tested++
 }
 console.log('GLB continuous across',tested,'lanes x',layout.length,'m. Portal seams:',segments)
}

