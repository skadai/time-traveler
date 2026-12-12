import { pigment } from '../winter/pigment'
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial, Object3D, TorusGeometry, Vector3 } from 'three'
import type { Kind } from './ride'

export const box=new BoxGeometry().toNonIndexed(), ball=new IcosahedronGeometry(.5,1), low=new IcosahedronGeometry(.5,0)
export const round=new CylinderGeometry(.5,.5,1,12).toNonIndexed(), flare=new CylinderGeometry(.31,.5,1,12).toNonIndexed()
export const roof=new CylinderGeometry(0,.5,1,4).rotateY(Math.PI*.25).toNonIndexed()
export const band=new TorusGeometry(.43,.07,5,24).toNonIndexed()
export const amber=0xd6984e, gold=0xe3ae51, dark=0x383449, ink=0x292934, pine=0x335456, snow=0xfff5e5, stone=0x978b90, wood=0x996342, leather=0x56383a, skin=0xe3a379
const mat=pigment('detail')
const temp=new Object3D(),point=new Vector3(),normal=new Vector3(),sun=new Vector3(-.62,.7,.4).normalize(),rgb=new Color()
const models=new Map<string,BufferGeometry>()
// Bake hard colour breaks into reusable parts. Each detailed facade costs one draw.
export class Paint {
  positions:number[]=[]
  colors:number[]=[]
  matrix=new Matrix4()
  part(g:BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,d);temp.updateMatrix()
    const m=new Matrix4().multiplyMatrices(this.matrix,temp.matrix)
    rgb.set(c)
    const a=g.attributes
    for(let i=0;i<a.position.count;i++){
      point.fromBufferAttribute(a.position,i).applyMatrix4(m)
      normal.fromBufferAttribute(a.normal,i).transformDirection(m)
      const shade=normal.dot(sun)
      const q=shade>.16?1:shade>-.35?.91:.78
      this.positions.push(point.x,point.y,point.z)
      this.colors.push(rgb.r*q,rgb.g*q+(1-q)*.025,rgb.b*q+(1-q)*.13)
    }
  }
  b(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){this.part(box,c,x,y,z,w,h,d,rx,ry,rz)}
  o(c:number,x:number,y:number,z:number,w:number,h:number,d:number){this.part(ball,c,x,y,z,w,h,d)}
  pole(c:number,x:number,y:number,z:number,w:number,h:number){this.part(round,c,x,y,z,w,h,w)}
  shadow(x:number,z:number,w:number,d:number){this.part(low,0xbab6d1,x+.18,.019,z-.18,w,.024,d,0,.24)}
  group(x:number,y:number,z:number,angle:number,fn:()=>void){
    const old=this.matrix
    this.matrix=old.clone().multiply(new Matrix4().makeRotationY(angle).setPosition(x,y,z))
    fn();this.matrix=old
  }
}
export function model(id:string,build:(p:Paint)=>void){
  let geo=models.get(id)
  if(!geo){
    const p=new Paint()
    build(p)
    geo=new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute(p.positions,3))
    geo.setAttribute('color',new Float32BufferAttribute(p.colors,3))
    geo.computeVertexNormals()
    models.set(id,geo)
  }
  const mesh=new Mesh(geo,mat)
  mesh.userData.keepMaterial=true
  mesh.castShadow=mesh.receiveShadow=!['smoke','condensation','mark'].includes(id)
  mesh.name=id
  return mesh
}
