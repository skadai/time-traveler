import * as T from 'three'
import {group,person,V,type Studio} from './actors'
import {bend,height,SCALE} from './ride'
import {groundShadow} from './paint'

export function riverside(scene:T.Scene,make:Studio){
 const mouth=group(scene)
 mouth.position.set(-3.25,height(1595),-1595/SCALE)
 make(mouth,'RiverArch')
 make(mouth,'Islet').position.set(-40.43,0,-.36)
 for(let i=0;i<7;i++){
   const tree=make(mouth,i%3?'BanyanFar':'PalmFar',.63+.12*(i%3))
   tree.position.set(-31.3-i*2.89,.22,-1.27+Math.cos(i*1.68))
   tree.rotation.y=i
 }
 const tick={value:0}
 // Local cross-current and a broken reflection under the vermilion span.
 const water=new T.Mesh(new T.PlaneGeometry(51,74).rotateX(-Math.PI/2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{tick},
   vertexShader:`varying vec2 at;
    void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 at; uniform float tick;
    void main(){
      float x=at.x-24.7,z=at.y;
      float ripple=sin(5.*z+1.2*tick+sin(x*1.9+tick))+sin(z*11.-tick+x*.5);
      float face=sin(z*31.+ripple*2.+tick*.9+x*1.4);
      float glint=smoothstep(.83,.99,face)*smoothstep(.55,1.8,ripple);
      vec3 jade=mix(vec3(.039,.34,.38),vec3(.12,.59,.6),.42+.14*ripple);
      jade*=.72+.28*smoothstep(0.,5.,abs(z));
      float arch=sin(clamp(-x/29.4,0.,1.)*3.14159);
      jade=mix(jade,vec3(.84,.28,.12),.46*(1.-smoothstep(.22,1.3,abs(z-3.*arch+.48*ripple)))*arch);
      jade+=vec3(.8,.78,.53)*glint;
      gl_FragColor=vec4(jade,(1.-smoothstep(11.,36.,abs(z)))*(1.-smoothstep(25.,49.,-x)));
      #include <colorspace_fragment>
    }`
 }))
 water.position.set(-24.7,-1.16,0);mouth.add(water)
 return (m:number,t:number)=>{mouth.visible=m>1250&&m<1830;tick.value=t}
}

// Equipment, riders and seats share the same joints and local ground plane.
export function playground(scene:T.Scene,make:Studio){
 const park=group(scene)
 park.position.set(10.9+bend(2865),height(2865)+.018,-2865/SCALE)
 make(park,'PlaySurface')
 const swing=make(park,'Swings')
 swing.position.set(.45,.06,-.75);swing.rotation.y=Math.PI/2
 const seats=[-1,1].map(s=>{
   const seat=make(swing,'SwingSeat')
   seat.position.set(1.05*s,3.5,0)
   const kid=person(seat,make,true)
   kid.root.position.y=-2.74
   kid.root.scale.setScalar(1.16)
   kid.cap.material.color.set(s<0?0xff5340:0x36c9bd)
   return {seat,kid,s}
 })
 const rainbow=make(park,'Rainbow',1.18)
 rainbow.position.set(.33,.058,-6.75);rainbow.rotation.y=.95
 const slide=make(park,'Slide',1.32)
 slide.position.set(.27,.07,4.77);slide.rotation.y=-.99
 const second=make(park,'Slide',1.15)
 second.position.set(1.53,.06,-11.65);second.rotation.y=-.53
 const kids=[-1,1].map(s=>{
   const kid=person(park,make,true)
   kid.root.scale.setScalar(s<0?1.17:1.29)
   kid.cap.material.color.set(s<0?0xffbf24:0x9548cf)
   kid.torso.material=kid.torso.material.clone()
   kid.torso.material.color.set(s<0?0xffd66f:0x8fffb4)
   const shade=groundShadow(kid.root)
   shade.scale.set(.48,1,.31);shade.position.y=.014
   return {kid,s}
 })
 const ball=make(park,'Ball',1.26)
 return (m:number,t:number)=>{
   park.visible=m>2620&&m<2990
   if(!park.visible)return
   for(const {seat,kid,s} of seats){
     const phase=t*1.88+s*.93
     seat.rotation.x=.6*Math.sin(phase)
     const hip=V(0,.102,0)
     kid.posture(hip,-.08-.10*Math.cos(phase),.1*s,.2*Math.sin(phase))
     for(const limb of kid.legs){
       limb.pose(hip,V(.093*limb.s,-.13+.13*Math.sin(phase),-.27-.073*Math.sin(phase)),
         V(limb.s*.211,.391,0),false,false,false)
     }
   }
   // Run back and forth along the painted edge beside the swings.
   for(const {kid,s} of kids){
     const a=t*1.22+s*.72
     kid.root.position.set(-2.39+.41*s,.073,1.06+2.43*Math.cos(a))
     kid.root.rotation.y=Math.atan2(.28*s,Math.sin(a))
     kid.walk(20*Math.cos(a))
   }
   ball.position.set(-2.34,.23+.69*Math.abs(Math.cos(3.66*t)),1.1+2.52*Math.cos(1.22*t))
 }
}
