import * as T from 'three'
import {clamp,type Ride} from './ride'

// A few tapered highlights in the peripheral view. Anchor their travel to
// wheel distance and project the road heading so that braking, leaning, and
// turning change the flow without moving the horizon or blurring the rider.
export function slipstream(scene:T.Scene){
 const vertices:number[]=[],uv:number[]=[]
 for(const side of [-1,1])for(let i=0;i<9;i++){
   const offset=(i*.618+(side>0?.37:0))%1
   for(const [u,v] of [[0,0],[1,-1],[1,1]]){
     vertices.push(side,(i-4)*.21+.08*Math.sin(i*31+side),offset)
     uv.push(u,v)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const focus=new T.Vector3()
 const uniforms={focus:{value:focus},phase:{value:0},speed:{value:0},aspect:{value:1}}
 const material=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
     uniform vec3 focus;
     uniform float phase,speed,aspect;
     varying float intensity;
     void main(){
       float age=fract(phase*(.82+.37*position.z)+position.z);
       vec2 rim=vec2(position.x,position.y);
       float extension=.08+.12*position.z;
       float travel=.69+.59*age*age-(1.-uv.x)*extension*speed;
       vec2 at=mix(focus.xy,rim,travel);
       at.y+=uv.y*.0053*min(1.25,sqrt(aspect));
       intensity=speed*uv.x*.33*smoothstep(0.,.32,age)*(1.-smoothstep(.68,.98,age));
       gl_Position=vec4(at,0.,1.);
     }`,
   fragmentShader:`
     varying float intensity;
     void main(){
       gl_FragColor=vec4(1.,.94,.78,intensity);
       #include <colorspace_fragment>
     }`
 })
 const gust=new T.Mesh(g,material)
 gust.frustumCulled=false;gust.renderOrder=100
 scene.add(gust)
 return (r:Ride,camera:T.PerspectiveCamera,show:boolean)=>{
   gust.visible=show&&r.speed>14
   if(!gust.visible)return
   camera.updateMatrixWorld()
   focus.copy(camera.position);focus.z-=100
   focus.project(camera)
   focus.x=clamp(focus.x,-.34,.34);focus.y=clamp(focus.y,-.3,.42)
   uniforms.phase.value=r.wheel*.343/4.9
   uniforms.speed.value=clamp((r.speed-14)/12)
   uniforms.aspect.value=camera.aspect
 }
}
