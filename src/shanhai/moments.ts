import type {Object3D,Vector3} from 'three'
import type {Adventure} from './story'
import {group,person,V,type Studio} from './actors'
import {groundShadow} from './paint'
import {clamp,height,SCALE} from './ride'

export const slideSite={m:5810,x:4,yaw:.08}

// Height of the running surface along the four sections of the slide in bay.py.
function chute(z:number){
 if(z<-.74)return 1.8-(z+.74)*.08/.62
 if(z<1.23)return .24+(1.23-z)*1.56/1.97
 return .24-(z-1.23)*.14/.71
}
export function moments(scene:Object3D,make:Studio){
 const stage=group(scene)
 const dad=person(stage,make),kid=person(stage,make,true)
 const shade=groundShadow(dad.root),small=groundShadow(kid.root)
 shade.position.y=small.position.y=.024
 shade.scale.set(.72,1,.37);small.scale.set(.52,1,.25)
 function slide(r:Adventure){
   stage.position.set(slideSite.x,height(slideSite.m),-slideSite.m/SCALE)
   stage.rotation.y=slideSite.yaw
   const caught=r.task!=='catch'
   const lift=caught?Math.sin(clamp((r.time-r.caughtAt)/.72)*Math.PI/2):0
   const beat=caught?1:clamp(r.cue/.69)
   const z=-1.14+2.83*beat**1.6
   const y=chute(z)+.167
   const seat=V(0,y+.85*lift,0)
   kid.root.position.set(0,0,z+.25*lift)
   kid.root.rotation.y=Math.PI
   kid.posture(seat,.16-.21*lift,.14,-.15+.48*lift)
   for(const {s,pose} of kid.legs){
     const dy=chute(z+.3)-chute(z)
     const foot=V(s*.105,y-.046+dy+.64*lift,-.29+.031*lift)
     pose(seat,foot,seat.clone().add(V(s*(.29-.105*lift),.43,-.17-.12*lift)),false,r.barefoot&&s===1,false)
   }
   const crouch=clamp((beat-.47)/.53)*(1-lift)
   const hips=V(0,.908-.376*crouch,0)
   dad.root.position.set(0,0,2.37)
   dad.posture(hips,-.22-.52*crouch,0,.15-.59*beat+.39*lift)
   for(const {s,pose} of dad.legs){
     const reach=V(s*.21,.97-.445*crouch,-.61)
     if(beat===1)reach.set(.136*s,seat.y+.14,kid.root.position.z-dad.root.position.z+.05)
     pose(hips,V(s*.191,.037,s*.12),reach,false,false,r.oily)
   }
 }
 function together(r:Adventure,at:number){
   stage.position.set(2.96,height(6000),-6000/SCALE-1.24*at)
   stage.rotation.y=.1
   dad.root.position.set(-.473,0,0)
   kid.root.position.set(.397,0,0)
   kid.root.rotation.y=0
   // Grounded half-strides of .60 and .366 metres. Both palms follow one point.
   const step=at*1.24*Math.PI/.6,handY=.814+.052*Math.sin(step*.5)
   dad.walk(step);kid.walk(step/.61)
   dad.head.rotation.y=-.34*Math.sin(at*.91)
   kid.head.rotation.set(.4,.29*Math.cos(at*1.7),0)
   for(const actor of [dad,kid]){
     const child=actor===kid
     for(const {s,pose,palm,shoe} of actor.legs){
       const clasp=s===(child?-1:1)
       const hand=clasp?V(-actor.root.position.x,handY,-.065+.084*Math.sin(step*.5)):palm.position.clone()
       if(clasp)palm.rotation.z=child?-.72:.48
       pose(actor.torso.position,shoe.position.clone(),hand,true,child&&r.barefoot&&s===1,!child&&r.oily)
     }
   }
 }
 return (r:Adventure,at:number,photo:string,eye:Vector3,aim:Vector3,aspect:number)=>{
   stage.visible=!photo&&(r.sliding||r.entering(at))
   if(!stage.visible)return false
   kid.marks(r)
   small.visible=!r.sliding
   const tall=aspect<.8
   if(r.sliding){
     slide(r)
     const wide=aspect>1.95
     eye.set(tall?6.03:wide?5.2:4.64,2.23,tall?4.6:3.34)
     aim.set(0,tall?.77:1.33,tall?.68:wide?1.97:1.78)
     if(r.task!=='catch'){
       const hug=Math.sin(clamp((r.time-r.caughtAt)/.75)*Math.PI/2)
       aim.lerp(V(0,1.03,2.08),hug)
       eye.lerp(V(tall?3.26:2.74,1.59,2.81),hug)
     }
   }else{
     together(r,at)
     const pullBack=clamp(at/3.8)
     eye.set(.13+.59*pullBack,.96,tall?3.26+pullBack:aspect>1.95?4.1+.62*pullBack:3.54+.67*pullBack)
     aim.set(-.085,tall?.62:.56,-.18)
   }
   for(const v of [eye,aim])v.applyAxisAngle(V(0,1,0),stage.rotation.y).add(stage.position)
   return true
 }
}
