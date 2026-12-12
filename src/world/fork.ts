import { BoxGeometry,ConeGeometry,CylinderGeometry,Group,Mesh,MeshStandardMaterial,Vector3,type Scene } from 'three'
import {centerAt,elevation,LENGTH} from './course'
import {sledgeTracks} from './navigation'
import {t} from '../core/language'
import type {SkiState} from '../player/motion'
export const forkAt=1290
export type Side=-1|1
export class TrailChoice {
  safe:Side=Math.random()<.5?-1:1
  chosen:Side|0=0
  clue=false
  get lost(){return !!this.chosen&&this.chosen!==this.safe}
  reset(){this.safe=Math.random()<.5?-1:1;this.chosen=0;this.clue=false}
  meet(d:number,x:number,walker:Group){
    if(this.clue||!walker.visible)return false
    const gap=-walker.position.z-d
    if(gap< -1||gap>6||Math.abs(centerAt(d)+x-walker.position.x)>2.6)return false
    return this.clue=true
  }
  instruction(){
    return this.safe<0?t('Oates marked the left trail.','奥茨的线索：在岔路向左走。'):t('Oates marked the right trail.','奥茨的线索：在岔路向右走。')
  }
}
function offset(d:number){
 const u=Math.min(1,Math.max(0,(d-forkAt-4)/76))
 return 8.5*Math.sin(Math.PI*u)**2
}

export function forkScenery(scene:Scene){
 const tent=new Group()
 const mat=(color:number)=>new MeshStandardMaterial({color,roughness:1,flatShading:true})
 const wood=mat(0x72412b),black=mat(0x181b25),rope=mat(0x9e8057),snow=mat(0xd3ddea)
 const box=new BoxGeometry(),shaft=new CylinderGeometry(1,1,1,7),up=new Vector3(0,1,0)
 function rod(parent:Group,a:Vector3,b:Vector3,r:number,paint=wood){
   const v=b.clone().sub(a),obj=new Mesh(shaft,paint)
   obj.scale.set(r,v.length(),r);obj.position.lerpVectors(a,b,.5)
   obj.quaternion.setFromUnitVectors(up,v.normalize());parent.add(obj)
 }
 const peak=new Vector3(0,3.5,0)
 const canvas=new Mesh(new ConeGeometry(3.46,3.8,4),black)
 canvas.position.y=1.61;canvas.rotation.y=Math.PI/4;tent.add(canvas)
 for(const x of [-1,1])for(const z of [-1,1]){
   const corner=new Vector3(2.42*x,-.28,2.42*z)
   rod(tent,peak,corner,.027,mat(0x454453))
   rod(tent,new Vector3(x*1.1,1.8,z*1.1),new Vector3(x*4.2,0,z*3.1),.016,rope)
   rod(tent,new Vector3(x*4.2,-.24,z*3.1),new Vector3(x*4.25,.35,z*3.1),.048)
 }
 for(const side of [-1,1])rod(tent,new Vector3(0,2.16,.9),new Vector3(side*.89,-.08,2.39),.04,mat(0x555665))
 rod(tent,new Vector3(),new Vector3(0,4.78,0),.04)
 // A small Norwegian pennant and snow on the skirt distinguish the empty camp.
 const red=mat(0xa0362d),navy=mat(0x1a274a)
 for(const [w,h,x,y,m,z] of [[1.56,1.08,.78,4.18,red,0],[1.56,.27,.78,4.18,snow,.01],[.27,1.08,.54,4.18,snow,.01],[1.56,.13,.78,4.18,navy,.02],[.13,1.08,.54,4.18,navy,.02]] as const){
   const flag=new Mesh(box,m);flag.scale.set(w,h,.009);flag.position.set(x,y,z);tent.add(flag)
 }
 const d=LENGTH+5,x=centerAt(LENGTH)
 tent.position.set(x,elevation(x,d),-d);tent.name='Polheim';tent.visible=false;scene.add(tent)
 for(const side of [-1,1]){
   scene.add(sledgeTracks(forkAt+4,forkAt+80,d=>side*offset(d)))
   const sign=new Group(),dx=centerAt(forkAt+14)+side*3.6
   sign.position.set(dx,elevation(dx,forkAt+14),-forkAt-14)
   rod(sign,new Vector3(0,-.2,0),new Vector3(0,2.7,0),.068)
   const plank=new Mesh(box,wood);plank.position.y=2;plank.scale.set(2.6,.78,.11);sign.add(plank)
   rod(sign,new Vector3(-side*.85,2,.067),new Vector3(side*.86,2,.067),.054,snow)
   for(const dy of [-.245,.245])rod(sign,new Vector3(side*.46,2+dy,.067),new Vector3(side*.85,2,.067),.05,snow)
   scene.add(sign)
 }
 return tent
}
export function steerTrail(s:SkiState,side:Side){
 if(s.distance<forkAt||s.distance>forkAt+81)return
 const u=Math.max(0,Math.min(1,(s.distance-forkAt)/16))
 const x=side*offset(s.distance)
 s.x+=(x-s.x)*(1-Math.exp(-u*6/120))
 s.sideways*=.88
}
export function chooseTrail(trail:TrailChoice,done:(side:Side)=>void){
 const dialog=document.createElement('dialog')
 dialog.className='trail-choice'
 const left=t('Left','左'),right=t('Right','右')
 const button=(side:Side)=>{
   const action=trail.clue?(side===trail.safe?t('Follow the clue','听他的'):t('Take the other trail','不听，走另一边')):t('Choose this trail','走这条路')
   return '<button type="button" data-side="'+side+'"><b>'+(side<0?'← '+left:right+' →')+'</b><span>'+action+'</span></button>'
 }
 dialog.innerHTML='<small>'+t('ROSS ICE SHELF  /  310 M TO GO','罗斯冰架　/　距营地 310 米')+'</small><h2>'+t('Two trails in the snow','雪原岔路')+'</h2><p>'+
   (trail.clue?(trail.safe===-1?t('According to Oates, take the left trail. Trust him?','根据奥茨的线索，是走左边。听他的吗？'):t('According to Oates, take the right trail. Trust him?','根据奥茨的线索，是走右边。听他的吗？')):t('The tracks fade into the whiteout. Which way?','两道雪辙都消失在风雪里。你要走哪边？'))+
   '</p><div>'+button(-1)+button(1)+'</div>'
 function pick(side:Side){if(!dialog.open)return;dialog.close();dialog.remove();done(side)}
 dialog.oncancel=e=>e.preventDefault()
 dialog.onkeydown=e=>{
   e.stopPropagation()
   if(e.repeat)return
   if(['KeyA','ArrowLeft'].includes(e.code))pick(-1)
   if(['KeyD','ArrowRight'].includes(e.code))pick(1)
 }
 dialog.querySelectorAll('button').forEach(b=>b.onclick=()=>pick(Number(b.dataset.side) as Side))
 document.body.append(dialog);dialog.showModal()
}
