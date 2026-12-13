import { quick } from '../core/scene'
import { cityRenderer } from '../render/city'
import * as T from 'three'
import { december } from '../pardon/petersburg'
import { road } from '../pardon/ride'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { pigment, wash } from './pigment'

type Quality='low'|'medium'|'high'
function iceSheet(){
 // One shared horizontal reflector. Transparency preserves submerged shadows and
 // markings; the opaque crack geometry sits above this surface.
 const ice=new Reflector(new T.PlaneGeometry(82,240),{textureWidth:512,textureHeight:288,clipBias:.001,multisample:0})
 ice.rotation.x=-Math.PI/2;ice.position.set(0,.031,-468)
 const mat=ice.material as T.ShaderMaterial
 mat.transparent=true;mat.depthWrite=false
 mat.vertexShader='varying vec3 at;\n'+mat.vertexShader.replace('void main() {','void main() { at=(modelMatrix*vec4(position,1.)).xyz;')
 mat.fragmentShader='varying vec3 at;\n'+wash+mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
    float d=-at.z;
    float x=abs(at.x-(9.*sin(d/39.)+4.5*sin(d/23.)+8.*sin(d/82.)));
    if(x>11.91) discard;
    float grain=noiseAt(at.xz*vec2(3.,15.));
    vec2 uv=vUv.xy/vUv.w;
    vec4 base=texture2D(tDiffuse,uv+vec2(.002,.007)*(grain-.5));`)
    .replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
    float f=1.-max(0.,normalize(cameraPosition-at).y);
    float iceEdge=1.-smoothstep(9.8,11.9,x);
    float fade=1.-smoothstep(50.,100.,distance(cameraPosition,at));
    gl_FragColor=vec4(mix(vec3(.32,.58,.72),base.rgb,.83),(.06+.33*f*f)*iceEdge*fade);`)
 return ice
}
export function light(scene:T.Scene,renderer:T.WebGLRenderer){
 scene.fog=new T.FogExp2(0xfad5b3,.0182)
 const ink=cityRenderer(renderer,'pardon')
 const sky=december(scene)
 const hemi=new T.HemisphereLight(0xaccdff,0xe5ac9a,1.85)
 const sun=new T.DirectionalLight(0xffd599,5.5)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(innerWidth<680?1024:2048)
 Object.assign(sun.shadow.camera,{left:-22,right:22,bottom:-15,top:16,near:.5,far:121})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.018;sun.shadow.bias=-.00011;sun.shadow.radius=2
 scene.add(hemi,sun,sun.target)
 const ground=new T.Mesh(new T.PlaneGeometry(380,1700),pigment('snow',0xffffff,false))
 ground.rotation.x=-Math.PI/2;ground.position.z=-600;ground.receiveShadow=true;scene.add(ground)
 const sheet=iceSheet()
 scene.add(sheet)
 const particles=new Float32Array(3*1300)
 for(let i=0;i<particles.length;i+=3){
   particles[i]=Math.random()*39-19.5;particles[i+1]=Math.random()*16;particles[i+2]=Math.random()*84
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(particles,3))
 const flakes=new T.Points(geometry,new T.PointsMaterial({color:0xfff9ea,size:.043,opacity:.75,transparent:true,depthWrite:false}))
 flakes.frustumCulled=false;scene.add(flakes)
 let quality:Quality=quick?'low':'medium'
 const resize=()=>renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality==='low'?1:quality==='medium'?1.45:2))
 function setQuality(next:Quality){
   quality=next;resize()
   const low=next==='low',high=next==='high'
   geometry.setDrawRange(0,low?300:high?1300:820)
   const mapSize=high?3072:innerWidth<700?1024:2048
   if(sun.shadow.mapSize.x!==mapSize){
     sun.shadow.map?.dispose();sun.shadow.map=null
     sun.shadow.mapSize.setScalar(mapSize)
   }
   sun.castShadow=renderer.shadowMap.enabled=!low
   renderer.shadowMap.type=T.PCFShadowMap
 }
 setQuality(quality)
 addEventListener('resize',resize)
 function render(d:number,camera:T.PerspectiveCamera,t:number,onIce:boolean){
   sky(camera,t)
   const z=d+12
   sun.target.position.set(road(z),2,-z)
   sun.position.set(-24,16.75,-50).add(sun.target.position)
   sheet.visible=quality!=='low'&&onIce&&d>281&&d<598
   flakes.position.set(road(d)+Math.sin(t*.47)*.4,0,-d)
   // Wrap particles behind the camera, never across the road in the near field.
   for(let i=0;i<particles.length;i+=3){
     particles[i+1]=((i*.753-t*.61)%16+16)%16
     particles[i+2]=((i*.437+d+8)%84)-76
   }
   geometry.attributes.position.needsUpdate=true
   ink.render(scene,camera,quality==='low')
 }
 return {render,setQuality,getQuality:()=>quality}
}
