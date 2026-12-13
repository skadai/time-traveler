import { modelBytes } from './model'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export async function loadPaintedMeshes(file:string){
 const raw = await modelBytes(file)
 const {scene}=await new GLTFLoader().parseAsync(raw,'')
 return (name:string)=>{
  const o=scene.getObjectByName(name) as T.Mesh
  if(!o?.geometry?.getAttribute('color'))throw Error('Missing vertex colour: '+name)
  return o.clone()
 }
}
