import { modelBytes } from './model'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
/** Undo scripts/slim-glb.py on load: expand quantised positions (extras.q = scale xyz, offset xyz)
 *  back to floats and rebuild the normals it dropped. Files with neither are left as they are. */
export function restoreSlim(root:T.Object3D){
 root.traverse(o=>{
  const m=o as T.Mesh
  if(!m.isMesh)return
  const g=m.geometry,q=g.userData.q as number[]|undefined
  if(q&&!g.userData.restored){
   const p=g.getAttribute('position'),f=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
    f[i*3]=p.getX(i)*q[0]+q[3];f[i*3+1]=p.getY(i)*q[1]+q[4];f[i*3+2]=p.getZ(i)*q[2]+q[5]
   }
   g.setAttribute('position',new T.BufferAttribute(f,3))
   g.userData.restored=true
   g.computeBoundingBox();g.computeBoundingSphere()
  }
  if(!g.getAttribute('normal'))g.computeVertexNormals()
 })
}
export async function loadPaintedMeshes(file:string){
 const raw = await modelBytes(file)
 const {scene}=await new GLTFLoader().parseAsync(raw,'')
 restoreSlim(scene)
 return (name:string)=>{
  const o=scene.getObjectByName(name) as T.Mesh
  if(!o?.geometry?.getAttribute('color'))throw Error('Missing vertex colour: '+name)
  return o.clone()
 }
}
