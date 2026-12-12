// A close-up for the mounted camera. The reins run from the cheek rings to
// gloved hands. World-scale control points let the loop slacken independently.
import {
  CatmullRomCurve3, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Object3D,
  Vector3, type PerspectiveCamera, MathUtils, BoxGeometry, RingGeometry, DoubleSide,
} from 'three'
import { reachPose, type Run } from './ride'
const oval=new IcosahedronGeometry(.5,2), cone=new CylinderGeometry(.21,.5,1,9), block=new BoxGeometry(1,1,1)
const cord=new CylinderGeometry(.009,.009,1,5),leather=0x563329,amber=0xe4a63c,braid=0x302433
const materials=new Map<number,MeshStandardMaterial>()
function make(parent:Object3D,c:number,geo:typeof oval|typeof cone|typeof block|RingGeometry,x:number,y:number,z:number,w:number,h:number,d:number) {
  if(!materials.has(c))materials.set(c,new MeshStandardMaterial({color:c,roughness:1,side:DoubleSide}))
  const part=new Mesh(geo,materials.get(c))
  part.position.set(x,y,z);part.scale.set(w,h,d)
  parent.add(part)
  return part
}
const clamp=MathUtils.clamp
export function mountedView(camera:PerspectiveCamera,grey:boolean){
  const hair=grey?0x746966:0x201c2b,hide=grey?0xb4a49d:0x403039
  const root=new Group(),neck=new Group(),head=new Group()
  camera.add(root);root.add(neck);neck.add(head)
  head.position.set(0,.34,-.52)
  // Tapered neck beneath the crest and separated locks of the mane.
  for(let i=0;i<7;i++){
    const f=i/6
    make(neck,hide,oval,0,-.24+.5*f,-f*.49,.53-f*.23,.69-f*.25,.43)
    for(const side of [-1,1]){
      const strand=make(neck,hair,oval,side*(.032+.023*Math.sin(i*2)),.083+f*.354,-f*.49,.14,.147,.277)
      strand.rotation.set(.59,.16*side,.3*side)
    }
  }
  make(head,hide,oval,0,-.052,-.072,.35,.39,.491).rotation.x=-.26
  make(head,hair,oval,0,.069,.042,.194,.206,.312)
  make(head,leather,oval,0,.046,-.072,.367,.097,.46)
  const ears:Group[]=[], hands:Group[]=[], reins:Mesh[][]=[]
  const ring=new RingGeometry(.028,.04,14)
  for(const side of [-1,1]){
    const ear=new Group()
    ears.push(ear);head.add(ear)
    ear.position.set(.108*side,.084,-.061)
    make(ear,hide,cone,0,.117,0,.11,.251,.074)
    make(ear,grey?0x725654:0x1f1623,cone,0,.12,.018,.071,.205,.057)
    make(ear,hair,oval,0,.244,0,.044,.066,.04)
    make(head,leather,block,.161*side,-.046,-.045,.029,.268,.046).rotation.x=-.17
    make(head,amber,ring,.174*side,.008,.008,1,1,1).rotation.y=side*.59
    const hand=new Group()
    hands.push(hand);root.add(hand)
    make(hand,0x25423d,cone,side*.077,-.047,.18,.226,.397,.21).rotation.set(-1.26,0,-side*.4)
    make(hand,0xa17745,cone,side*.033,-.018,.096,.208,.104,.217).rotation.x=-1.27
    make(hand,braid,oval,0,0,0,.178,.147,.217)
    make(hand,leather,oval,-side*.054,.04,-.009,.083,.093,.144)
    for(let j=0;j<3;j++)make(hand,0x865744,block,0,.063,-.041+j*.027,.107,.008,.006)
    reins.push(Array.from({length:9},()=>make(root,leather,cord,0,0,0,1,1,1)))
  }
  const up=new Vector3(0,1,0),dir=new Vector3(),a=new Vector3(),b=new Vector3(),mid=new Vector3()
  const points=new CatmullRomCurve3([a,mid,b])
  let rhythm=0,tension=0
  function update(s:Run,dt:number,braking:boolean,motion:boolean){
    const gait=clamp(s.v/9,0,1)
    rhythm+=dt*(2.4+gait*4.2+s.v*.41)
    tension=MathUtils.damp(tension,braking?1:0,7,dt)
    const bounce=motion?Math.sin(rhythm)*gait:0
    const fov=Math.tan(camera.fov*Math.PI/360)
    const scale=clamp(camera.aspect/.9,.64,1)
    root.scale.setScalar(scale)
    neck.position.set(.027*s.vx/6.5,-1.08*fov-.328+.037*bounce+.058*tension+.06*s.y,-.68)
    neck.rotation.y=-.04*s.vx
    head.rotation.x=.052*bounce+.21*tension
    const spread=Math.min(.365,Math.max(.20,camera.aspect*fov*.55))
    neck.updateMatrix()
    head.updateMatrix()
    for(let i=0;i<2;i++){
      const side=i===0?-1:1
      ears[i].rotation.set(-.22+.09*bounce+.15*tension,.12*side,-side*(.243+.069*Math.sin(rhythm*.5+2*i)))
      const hand=hands[i]
      hand.scale.setScalar(camera.aspect<.89?.62:.86)
      hand.position.set(side*spread,-.636*fov+.021*bounce+.076*tension,-.786+.084*tension)
      a.set(.178*side,.015,.011).applyMatrix4(head.matrix).applyMatrix4(neck.matrix)
      const reach=Math.max(0,side*reachPose(s))
      hand.position.x+=side*reach*.09
      hand.position.y+=reach*.14
      hand.position.z-=reach*.21
      b.copy(hand.position)
      mid.lerpVectors(a,b,.51)
      mid.y-=.039*(1-tension)+.012*bounce
      mid.x+=side*.047
      const samples=points.getPoints(reins[i].length)
      reins[i].forEach((m,j)=>{
        dir.subVectors(samples[j+1],samples[j])
        m.scale.y=dir.length()+.004
        m.quaternion.setFromUnitVectors(up,dir.normalize())
        m.position.lerpVectors(samples[j],samples[j+1],.5)
      })
    }
  }
  return {root,update}
}
