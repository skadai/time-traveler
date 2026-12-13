import * as T from 'three'
import type { Paint } from './places'
import { GLOW } from './world'
import { hazards } from './run'

// A small wrapping field sampled at different scales. Advection goes up the
// flame, so a curl travels from the fuel to the tip instead of blinking.
function field(){
 let seed=413
 const data=new Uint8Array(128*128)
 for(let i=0;i<data.length;i++){seed=seed*16807%2147483647;data[i]=seed%256}
 const t=new T.DataTexture(data,128,128,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=t.minFilter=T.LinearFilter
 t.needsUpdate=true
 return t
}

const vertex=/* glsl */`
 attribute vec3 base;
 attribute vec4 params;
 uniform float clock;
 varying vec2 st;
 varying vec3 info;
 void main(){
   float seed=params.z,kind=params.w;
   float t=clock*(.89+.12*sin(seed+3.))+seed;
   vec3 p=base;
   vec2 size=params.xy;
   float wind=.25+.36*sin(clock*1.7+base.z*.13)+.16*sin(3.6*clock+seed);
   float a=1.;
   if(kind>1.5){
     float age=fract(t*(.66+.16*cos(seed)));
     float h=age*params.y;
     p.y+=h;
     p.x+=h*(wind*.46+.14*sin(t*5.))+age*.13*sin(t*13.);
     p.z+=h*.14*cos(t*4.+seed);
     size=params.x*vec2(.92,2.4+sin(t*8.))*(1.-.58*age);
     a=smoothstep(0.,.09,age)*(1.-smoothstep(.44,1.,age));
   }else{
     float y=uv.y;
     if(kind<.5)size.y*=1.+.104*sin(6.7*t)+.063*sin(t*12.3+1.);
     p.y+=size.y*y;
     p.x+=size.y*y*y*wind*(kind<.5?.29:.52);
     p.z+=.081*size.y*y*sin(3.*t-y*5.);
   }
   vec4 view=modelViewMatrix*vec4(p,1.);
   view.x+=position.x*size.x;
   if(kind>1.5)view.xy+=vec2(position.y*size.y*wind*.52,position.y*size.y);
   a*=1.-smoothstep(26.,55.,-view.z);
   st=uv;
   info=vec3(t,kind,a);
   gl_Position=projectionMatrix*view;
 }`
const fragment=/* glsl */`
 uniform sampler2D field;
 varying vec2 st;
 varying vec3 info;
 float noise(vec2 p){return texture2D(field,p/128.).r;}
 void main(){
   float t=info.x,kind=info.y;
   float x=st.x*2.-1.,y=st.y;
   vec3 c;
   float a;
   if(kind>1.5){
     float r=length(2.*st-1.);
     a=1.-smoothstep(.24,1.,r);
     c=mix(vec3(1.,.2,.018),vec3(1.,.91,.42),a*a);
   }else if(kind>.5){
     vec2 q=vec2(x*3.+t*.45,y*5.-t*2.);
     float n=noise(q)+.52*noise(q*2.2);
     c=mix(vec3(.29,.087,.037),vec3(.054,.04,.065),smoothstep(0.,.42,y));
     a=.31*smoothstep(0.,.23,y)*(1.-smoothstep(.32,1.,y))
       *(1.-smoothstep(.05,.4+.61*y,abs(x+.26*(n-.69))))*smoothstep(.33,1.22,n);
   }else{
     vec2 q=vec2(x*2.1+t*.33,y*3.6-t*4.3);
     float n=noise(q)+.47*noise(q*2.14+16.)+.21*noise(q*4.37);
     float curl=.16*sin(y*9.-t*5.)+.56*(noise(q*.65+43.)-.5)+.14*(noise(q*1.42)-.5);
     float w=abs(x+curl*(y+.16));
     float heat=1.-w*1.56-y*1.07+(n-.82)*(.32+y*.74);
     heat+=.08*sin(11.*y-4.*t+x*3.);
     a=smoothstep(-.094,.147,heat)*smoothstep(0.,.065,y)*(1.-smoothstep(.74,1.,y));
     c=mix(vec3(.96,.045,.002),vec3(1.,.41,.015),smoothstep(.0,.34,heat));
     c=mix(c,vec3(1.,.87,.24),smoothstep(.26,.57,heat));
     c=mix(c,vec3(1.,.995,.8),smoothstep(.51,.82,heat));
   }
   gl_FragColor=vec4(c,a*info.z);
   #include <colorspace_fragment>
 }`

const iron=0x3e2a2b,gold=0xc08445,char=0x34212b
const cup=new T.CylinderGeometry(.19,.105,.24,10)
type Hearth={x:number;y:number;d:number;glow:T.Sprite;large:boolean}
export class StreetFire {
 private bases:number[]=[]
 private params:number[]=[]
 private time={value:0}
 private hearths:Hearth[]=[]
 private lights:T.PointLight[]=[]
 private seed=1453
 constructor(private parent:T.Group){}
 private random(){this.seed=this.seed*16807%2147483647;return this.seed/2147483647}
 private plume(x:number,y:number,d:number,w:number,h:number,kind=0){
  this.bases.push(x,y,-d)
  this.params.push(w,h,this.random()*96,kind)
 }
 private source(x:number,y:number,d:number,large=false){
  const glow=new T.Sprite(new T.SpriteMaterial({map:GLOW,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff8639,fog:false}))
  glow.userData.noOutline=true
  glow.position.set(x,y+(large?.53:.2),-d);glow.scale.setScalar(large?4.15:2.18)
  this.parent.add(glow)
  this.hearths.push({x,y,d,large,glow})
  for(let i=0;i<(large?34:6);i++){
   const u=this.random()-.5
   this.plume(x+u*(large?1.97:.24),y+.1,d+(.5-this.random())*(large?.69:.17),.014+this.random()*.025,(.64+this.random())*(large?1.8:.85),2)
  }
 }
 sconce(b:Paint,s:number,y:number,d:number,market=false){
  const x=s*(market?3.49:3.31),mount=s*(market?4:3.79)
  b.box(mount,y-.37,d,.125,.59,.21,iron)
  b.rod(mount,y-.48,d,x,y-.48,d,.053,iron)
  b.rod(mount,y-.64,d,x,y-.47,d,.031,gold)
  b.rod(x+.18*s,y-.83,d,x,y-.052,d,.068,0x683320)
  for(const h of [.23,.49,.72])b.col(x+s*(h-.052)*.23,y-h,d,.087,.069,gold)
  b.shape(cup,x,y-.09,d,1,1,1,iron)
  b.hoop(x,y-.19,d,.124,gold);b.hoop(x,y+.026,d,.192,gold)
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3,u=Math.cos(a),v=Math.sin(a)
   b.rod(x+.114*u,y-.18,d+.114*v,x+.19*u,y+.08,d+.19*v,.017,iron)
  }
  b.ball(x,y+.035,d,.168,.058,0xff570c,true)
  this.source(x,y,d)
  this.plume(x,y,d,.46,.78)
  for(const u of [-1,1])this.plume(x+u*.1,y+.01,d+.061*u,.237,.38+this.random()*.23)
  this.plume(x,y+.31,d,.81,1.32,1)
 }
 finish(b:Paint){
  for(const [d,x] of hazards){
   // Keep the burning timber within the existing damage footprint.
   for(let j=0;j<6;j++){
    const z=d+(j%3-1)*.265,h=.095+Math.floor(j/3)*.162
    b.box(x,h,z,1.91+this.random()*.39,.165,.23,j%2?char:0x5a302a,(this.random()-.5)*.31,(this.random()-.5)*.064)
    for(let k=0;k<7;k++){
     const u=x-.97+k*.298+this.random()*.14
     b.box(u,h+.073,z-.091,.055+this.random()*.17,.026,.071,k%2?0xf45310:0xff9625,.24,0,true)
    }
   }
   for(let i=0;i<23;i++){
    const u=(i%8-3.5)*.265+(this.random()-.5)*.175
    const z=d+(Math.floor(i/8)-1)*.24+this.random()*.075
    const h=(1.74-.53*Math.abs(u))*(.48+this.random()*.76)
    this.plume(x+u,.142+this.random()*.114,z,.46+this.random()*.47,h)
    if(i%4===0)this.plume(x+u,.55,z,1.67,2.62+this.random()*1.73,1)
   }
   this.source(x,.29,d,true)
  }
  const quad=new T.PlaneGeometry(1,1,1,8)
  const geo=new T.InstancedBufferGeometry()
  geo.index=quad.index
  geo.setAttribute('position',quad.attributes.position)
  geo.setAttribute('uv',quad.attributes.uv)
  geo.setAttribute('base',new T.InstancedBufferAttribute(new Float32Array(this.bases),3))
  geo.setAttribute('params',new T.InstancedBufferAttribute(new Float32Array(this.params),4))
  geo.instanceCount=this.bases.length/3
  const shader=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{clock:this.time,field:{value:field()}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const mesh=new T.Mesh(geo,shader)
  mesh.userData.noOutline=true;mesh.frustumCulled=false;mesh.renderOrder=2
  this.parent.add(mesh)
  for(let i=0;i<4;i++){
   const light=new T.PointLight(0xff8e40,0,7,1.64)
   this.lights.push(light);this.parent.add(light)
  }
 }
 update(t:number,d:number){
  this.time.value=t
  // Alternate rows share lights. Cross the midpoint at zero intensity to
  // keep the lighting continuous while passing a shop or turning around.
  for(const l of this.lights)l.intensity=0
  for(const {glow,x,y,d:z,large} of this.hearths){
   const distance=Math.abs(z-d)
   glow.visible=distance<42
   if(!glow.visible)continue
   const phase=x*4.17+z*3.2
   const level=1+.074*Math.sin(6.7*(t+phase))+.041*Math.sin(t*13.2+phase)+.05*Math.sin(t*3.1+z)
   glow.material.opacity=level*(large?.56:.62)
   const index=large?hazards.findIndex(h=>h[0]===z)%2:2+Number(x>0)
   const reach=large?12:3.5
   if(distance>=reach)continue
   const l=this.lights[index]
   l.position.set(x,y+(large?.82:.35)+.06*level,-z)
   l.intensity=(large?24:3.1)*level*(1-T.MathUtils.smoothstep(distance,reach*.45,reach))
   l.distance=large?9:5
  }
 }
}
