import {BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,type Scene,type PerspectiveCamera} from 'three'

// A near layer crossing the moving camera in addition to the distant storm.
export function introSnow(scene:Scene){
  const positions=new Float32Array(1200*3)
  for(let i=0;i<positions.length;i+=3){
    positions[i]=Math.random()*32-16;positions[i+1]=Math.random()*18-9;positions[i+2]=-1-Math.random()*21
  }
  const geo=new BufferGeometry()
  const attr=new Float32BufferAttribute(positions,3);geo.setAttribute('position',attr)
  const flakes=new Points(geo,new PointsMaterial({size:.046,color:0xfffcf1,transparent:true,opacity:.87,depthWrite:false,fog:false}))
  // The normal override shader is for triangle meshes, not point sprites.
  flakes.userData.noOutline=true
  flakes.frustumCulled=false
  scene.add(flakes)
  return (active:boolean,camera:PerspectiveCamera,dt:number)=>{
    flakes.visible=active
    if(!active)return
    flakes.position.copy(camera.position)
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i)+dt*(1.2+.15*(i%9)),y=attr.getY(i)-dt*(.65+.09*(i%13))
      attr.setXY(i,x>16?x-32:x,y< -9?y+18:y)
    }
    attr.needsUpdate=true
  }
}
