import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export async function loadPaintedMeshes(file:string){
 const data=await fetch(file)
 if(!data.ok)throw Error('Model fetch failed: '+data.status)
 // A dev server may already have applied Content-Encoding: gzip.
 const bytes=new Uint8Array(await data.arrayBuffer())
 const raw=bytes[0]===31&&bytes[1]===139
   ?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   :bytes.buffer
 const {scene}=await new GLTFLoader().parseAsync(raw,'')
 return (name:string)=>{
  const o=scene.getObjectByName(name) as T.Mesh
  if(!o?.geometry?.getAttribute('color'))throw Error('Missing vertex colour: '+name)
  return o.clone()
 }
}
