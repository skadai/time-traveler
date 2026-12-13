import * as T from 'three'
import { district } from './district'
import { loadMinette } from '../cat/minette'
import { Actor } from './cast'
import { World, glow, toon, GLOW } from './world'
import { boats, deck, wave, hazards, pages, screens, forks, refuge, sweepX, people, wells, stations, taps, oil, Run, clamp, tower } from './run'

const warmHaze=new T.Color(0xffbd98)
const pi=Math.PI,tau=2*pi
function place<T extends THREEObject>(parent:THREEObject,o:T,x:number,y:number,d:number){
 parent.add(o);o.position.set(x,y,-d);return o
}
type THREEObject = T.Object3D
const ochre=0xd69d54,brass=0xffc868,ink=0x453649,limestone=0xe2c294,red=0xb34839,cream=0xf5d7ae
const cube=new T.BoxGeometry(),column=new T.CylinderGeometry(1,1,1,12),sphere=new T.SphereGeometry(1,16,10)
const half=new T.TorusGeometry(1,.09,6,28,pi)
const ring=new T.TorusGeometry(1,.043,6,32)
const cap=new T.SphereGeometry(1,24,12,0,tau,0,pi/2)
const wood=[0x975c47,0xbc7650,0xb38361,0xcc9164,0xb27254]
const stones=[0xb69185,0xbd9c83,0xd2b19a,0xcda69b,0xdbc7ac]
const cloth=[0xe4b981,0xbd5045,0xb05649,0xecc78c,0x4d8394]
let seed=1453
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function choose(a:number[]){return a[Math.floor(rand()*a.length)]}
const unit=new T.Vector3(0,1,0),matrix=new T.Object3D()
const basic=new T.MeshBasicMaterial({side:T.DoubleSide})
const lit=toon({side:T.DoubleSide})
export class Paint {
  batches=new Map<T.BufferGeometry,{m:T.Matrix4[];c:number[];glow:boolean}[]>()
  constructor(public root:THREEObject){}
  shape(geo:T.BufferGeometry,x:number,y:number,d:number,w:number,h:number,z:number,c:number,rx=0,ry=0,rz=0,light=false,q?:T.Quaternion){
    matrix.position.set(x,y,-d);matrix.rotation.set(rx,ry,rz);if(q)matrix.quaternion.copy(q)
    matrix.scale.set(w,h,z);matrix.updateMatrix()
    if(!this.batches.has(geo))this.batches.set(geo,[{m:[],c:[],glow:false},{m:[],c:[],glow:true}])
    const b=this.batches.get(geo)![Number(light)];b.m.push(matrix.matrix.clone());b.c.push(c)
  }
  box(x:number,y:number,d:number,w:number,h:number,z:number,c:number,ry=0,rz=0,light=false){this.shape(cube,x,y,d,w,h,z,c,0,ry,rz,light)}
  col(x:number,y:number,d:number,r:number,h:number,c:number,on=false){this.shape(column,x,y,d,r,h,r,c,0,0,0,on)}
  ball(x:number,y:number,d:number,r:number,h:number,c:number,on=false){this.shape(sphere,x,y,d,r,h,r,c,0,0,0,on)}
  rod(x:number,y:number,d:number,u:number,v:number,k:number,r:number,c:number){
    const delta=new T.Vector3(u-x,v-y,d-k),length=delta.length()
    this.shape(column,(x+u)/2,(y+v)/2,(d+k)/2,r,length,r,c,0,0,0,false,new T.Quaternion().setFromUnitVectors(unit,delta.normalize()))
  }
  hoop(x:number,y:number,d:number,r:number,c:number,light=false){this.shape(ring,x,y,d,r,r,r,c,pi/2,0,0,light)}
  jar(x:number,d:number){
    this.ball(x,.41,d,.33,.43,0xc04728)
    this.col(x,.8,d,.17,.21,0x992e1d);this.col(x,.92,d,.205,.08,ochre)
    this.hoop(x,.48,d,.33,brass);this.hoop(x,.55,d,.31,brass)
    for(const s of [-1,1])this.shape(half,x+s*.2,.62,d,.16,.2,.27,cream,0,0,-s*1.18)
  }
  lamp(x:number,y:number,d:number){
    this.col(x,y,d,.19,.095,ochre);this.ball(x,y+.14,d,.1,.184,0xffdf85,true)
    this.ball(x,y+.11,d,.059,.1,0xffffd4,true)
  }
  finish(){
    for(const [geo,sets] of this.batches)for(const b of sets)if(b.m.length){
      const mesh=new T.InstancedMesh(geo,b.glow?basic:lit,b.m.length)
      b.m.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(b.c[i]))})
      mesh.userData.noOutline=b.glow;this.root.add(mesh)
    }
    this.batches.clear()
  }
}
function star(parent:THREEObject,x:number,y:number,d:number,size=2,color=0xffb258,opacity=.75){
 const halo=new T.Sprite(new T.SpriteMaterial({map:GLOW,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}))
 halo.userData.noOutline=true;halo.scale.setScalar(size);return place(parent,halo,x,y,d)
}
function lampLight(g:THREEObject,x:number,y:number,d:number,power=8,range=12){
 return place(g,new T.PointLight(0xffbc6d,power,range,1.6),x,y,d)
}
function ship(root:T.Group,x:number,y:number,d:number,w:number,length:number,hue:number,sail:boolean){
  const boat=place(root,new T.Group(),x,y,d),b=new Paint(boat)
  const dock=!sail
  b.box(0,-.42,0,w,.8,length,ink)
  for(let i=0;i<length/.35;i++){
    const k=-length/2+.17+i*.35
    b.box(0,-.042,k,w,.09,Math.min(.335,Math.max(.015,length/2-k+.17)),choose(wood))
    if(i%4===0)for(const s of [-1,1])b.box(s*w*.32,.01,k,.1,.014,.045,ink)
  }
  for(const s of [-1,1]){
    const side=s*w/2
    for(let j=0;j<5;j++)b.box(side,-.14-j*.26,0,.12,.24,length, j===1?ochre:j===2?hue:0x6c433b)
    if(dock)for(let k=-length/2;k<=length/2;k+=3){
      b.col(side,-.27,k,.14,1.9,ink);b.col(side,.5,k,.16,.18,cream);b.hoop(side,.35,k,.15,ochre)
      if(k+3<=length/2){
        b.rod(side,.49,k,side,.27,k+1.5,.027,ochre);b.rod(side,.27,k+1.5,side,.49,k+3,.027,ochre)
      }
    }
    else{
      b.box(side,.12,0,.105,.3,length,0xb06239);b.box(side,.28,0,.15,.045,length,brass)
      for(let j=-1;j<2;j++)b.rod(side,0,j*length*.38,side*.65,7,0,.025,ink)
      for(const f of [-1,1]){
        const end=length*.5*f
        b.rod(side,0,end,side*.34,.62,end+f*.34,.16,0x73413c)
      }
    }
  }
  if(sail){
    const a=-w*.42
    b.col(a,4.36,0,.104,9.6,ink);b.col(a,8.71,0,.17,.24,brass)
    b.rod(a,6.7,-length*.32,a,9,length*.32,.078,ink)
    for(let i=0;i<12;i++){
      const u=i/12,z=length*(u-.46)*.57
      const top=6.94+2*u,low=2.3+u*.78
      b.shape(cube,a-.26-.52*Math.sin(pi*u),.5*(low+top),z,.06,top-low,length*.052,(i%4===0||i===11)?hue:0xf3d6b5,.04,.03,0)
    }
    b.box(a+.68,8.75,0,1.33,.42,.05,red,-.18,.13)
    b.col(w*.45,.75,-1,.06,1.62,ink);b.lamp(w*.45,1.6,-1)
    star(boat,w*.45,1.76,-1,1.65)
  }else{
    for(let i=-length*.42;i<length*.5;i+=7)for(const s of [-1,1]){
     const u=s*w*.47;b.col(u,1.04,i,.07,2.04,ink);b.lamp(u,2.05,i);star(boat,u,2.19,i,1.8)
    }
  }
  if(sail)for(const f of [-1,1]){
    const d=length*.5*f
    // Taper both ends below the deck so ropes and rails meet the hull.
    for(let j=0;j<6;j++){
      const edge=1-j*.14
      b.box(0,-.64+j*.033,d+f*(.038+.057*j),w*edge,1.12,.065,j%2?0x643a32:0x85462e)
    }
    b.box(0,-.38,d+f*.35,.29,1.45,.19,wood[0])
    for(const side of [-1,1]){
      b.rod(side*w*.17,.6,d+f*.36,0,.25,d+f*.35,.098,wood[1])
    }
  }
  for(const j of [-1,1])for(let i=-1;i<=1;i++)b.box(.48*i,.028,j*(length/2-.57),.24,.027,.24,0xffe097,pi/4,0,true)
  b.finish();return boat
}
function sea(root:T.Group){
 const mat=new T.ShaderMaterial({uniforms:{time:{value:0},dawn:{value:0}},vertexShader:`
   varying vec3 where;
   void main(){where=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(where,1.);}`,
 fragmentShader:`
   varying vec3 where; uniform float time,dawn;
   void main(){
    vec2 p=where.xz;
    float sway=sin(.63*p.x+.42*p.y+time)*.66+cos(p.x*.92+.72*time)*.58;
    float wave=sin(p.y*3.8+sway*2.4+time*1.45)+.55*sin(p.x*.57+p.y*8.6-time*1.54+sway*4.)+.22*sin(4.5*p.x+p.y*5.6-time);
    float glint=smoothstep(.68,1.16,wave);
    float track=pow(max(0.,cos(p.x*.29+.41*sin(p.y*.44+time))),12.);
    vec3 col=mix(vec3(.027,.067,.132),vec3(.13,.24,.32),dawn)+.08*wave*vec3(.11,.23,.32);
    col+=glint*(.018+track*.51)*vec3(1.,.62,.33);
    col=mix(col,mix(vec3(.27,.2,.26),vec3(.85,.46,.32),dawn),smoothstep(80.,280.,length(cameraPosition-where)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`})
 const water=place(root,new T.Mesh(new T.PlaneGeometry(770,900),mat),0,-1.03,70)
 water.rotation.x=-pi/2;water.userData.noOutline=true
 return mat.uniforms
}
const newRoof=new T.CylinderGeometry(.3,1,1,4,1,false,pi/4)
function roofs(b:Paint,x:number,d:number,w:number,h:number,z:number){
 const c=choose(stones)
 b.box(x,h*.5-1,d,w,h+2,z,c)
 b.box(x,h-.24,d,w+.22,.25,z+.22,ink)
 b.shape(newRoof,x,h+w*.111,d,(w+.55)*.707,w*.24,(z+.59)*.707,choose([red,0x874335,0x955250]))
 for(const s of [-1,1]){

   for(let i=-z/2+1;i<z/2;i+=1.8)for(let y=1.7;y<h-.5;y+=2.65){
    b.box(x+s*(w*.5+.025),y,d+i,.08,1.18,.83,ink)
    if(rand()>.35)b.box(x+s*(w*.5+.074),y,d+i,.04,.9,.64,0xffbd69,0,0,true)
   }
 }
}
function lanternHall(g:T.Group){
 const b=new Paint(g)
 b.box(0,-.36,40,32,.67,112,0x80645f)
 for(let i=-3;i<52;i++)for(let j=-6;j<=6;j++){
  const x=j*2,d=i*2
  b.box(x,-.033,d,1.986,.066,1.986,(i+j)%2?0xb79671:0xd2b08c)
  if(Math.abs(j)<2)b.box(x,.004,d,1.988,.014,1.988,0x89403d)
  if(!(i%2)&&j===0){b.box(0,.023,d,.96,.025,.96,ochre,pi/4);b.box(0,.041,d,.78,.019,.78,0x942e25,pi/4)}
 }
 // Porphyry piers carry the pendentives. Set the arcades back from the
 // carpet so the choir opens into a broad, circular crossing under the drum.
 const archPane=new T.CircleGeometry(1,20,0,pi)
 const marble=[0x9eb9a6,0xc7b495,0x879b96,0xb28e84], creamStone=0xf1d8a9,lapis=0x283e55
 const shaft=new T.CylinderGeometry(.8,1,1,16)
 const windowBay=(s:number,x:number,d:number,y:number,r:number,h:number,tone:number)=>{
   const plate=(off:number,w:number,yy:number,hh:number,c:number,lit=false)=>{
     b.box(x-s*off,yy,d,.082,hh,w,c,0,0,lit)
     b.shape(archPane,x-s*(off+.054),yy+hh/2,d,w/2,w/2,1,c,0,pi/2,0,lit)
   }
   plate(0,2*r+.42,y+h/2,h+.16,0x663f37)
   plate(.123,2*r,y+h/2,h,tone,true)
   b.shape(half,x-s*.21,y+h,d,r+.13,r+.13,1.8,creamStone,0,pi/2)
   for(const k of [-1,1])b.box(x-s*.17,y+h/2,d+k*(r+.13),.33,h,.16,creamStone)
   for(const k of [-1,0,1]){
     const v=k*r*.49,cap=Math.sqrt(r*r-v*v)
     b.box(x-s*.241,y+(h+cap)/2,d+v,.113,h+cap,.066,lapis)
   }
   for(let i=1;i<=4;i++)b.box(x-s*.25,y+h*i/4,d,.12,.083,r*2,lapis)
   for(const k of [-1,1])b.rod(x-s*.263,y+h,d,x-s*.263,y+h+r*.71,d+k*r*.71,.048,lapis)
   b.box(x-s*.19,y,d,.46,.18,2*r+.56,brass)
 }
 const columnAt=(x:number,d:number,y:number,h:number,r:number,i:number)=>{
   const c=marble[Math.abs(i)%4]
   b.shape(shaft,x,y+h*.485,d,r,h*.93,r,c)
   for(const [z,u,w,t] of [[.13,1.4,.26,creamStone],[.34,1.2,.18,0x74635c],[.47,1.07,.09,brass],[h-.88,.92,.12,brass],[h-.77,1.07,.13,lapis],[h-.58,1.19,.27,creamStone],[h-.31,1.34,.13,brass]]){
    b.col(x,y+z,d,r*u,w,t)
   }
   b.box(x,y+h-.07,d,r*2.97,.32,r*2.97,creamStone)
   if(y===0){
     for(let j=0;j<10;j++){
       const a=j*tau/10,dx=r*Math.sin(a),dz=r*Math.cos(a)
       b.rod(x+.86*dx,y+h-.75,d+.86*dz,x+1.37*dx,y+h-.29,d+1.37*dz,.087,j%2?brass:creamStone)
       b.col(x+dx*1.32,y+h-.265,d+dz*1.32,.127,.112,0xf8d276)
     }
     for(let j=0;j<4;j++){
        const z=1.13+j*.87
        b.rod(x-Math.sign(x)*r*(1-z*.032),y+z,d-.11,x-Math.sign(x)*r*(.92-z*.032),y+z+.54,d+.18,.022,0xd4c9ac)
     }
   }
 }
 b.box(0,-.23,42,46,.38,113,0x73585a)
 b.box(0,29,40,46,.56,112,0x785345)
 for(let ringId=0;ringId<3;ringId++){
  const r=[10.74,9.16,7.42][ringId]
  b.shape(ring,0,.035,41,r,r,.058,ringId===1?lapis:0xba8c4f,pi/2)
 }
 for(let i=0;i<32;i++){
  const a=tau*i/32,x=8.22*Math.sin(a)
  if(Math.abs(x)>3.59)b.box(x,.041,41+8.22*Math.cos(a),.72,.036,.72,0x567575,pi/4)
 }
 for(const s of [-1,1]){
  b.box(s*2.84,.026,42,.09,.02,98,0xe2af58)
  b.box(s*2.6,.026,42,.04,.02,98,0xe2af58)
  b.box(s*20.53,11,40,.58,26,112,0x70473e)
  b.box(s*17.1,23.84,40,7.2,10.32,112,0x99633e)
  for(let i=-1;i<12;i++){
    const d=8*i+1
    const middle=i>=3&&i<=6
    const x=middle?13.85:9.66
    const u=s*x
    // A deep gallery, with a gilded parapet, relief inserts and a second order.
    b.box(s*(x+20.5)*.5,9.06,d+4,20.5-x+1.42,.8,8,0x784b49)
    for(const [y,w,c] of [[8.64,1.63,brass],[8.82,1.83,creamStone],[9.37,1.78,brass],[10.46,1.72,creamStone]]){
      b.box(u,y,d+4,w,.146,8,c)
    }
    b.box(u,9.92,d+4,.39,1.07,8,lapis)
    for(let j=0;j<8;j++){
      const z=d+j+.5
      b.box(u-s*.27,9.94,z,.14,.58,.58,brass,0,0)
      b.box(u-s*.35,9.94,z,.064,.36,.36,0x784149)
      b.col(u-s*.31,9.92,z-.49,.071,1.08,creamStone)
    }
    if(i!==3&&i!==7)columnAt(u,d,0,4.85,.645,i)
    b.shape(half,u,4.81,d+4,4.07,3.77,6.35,0x96513e,0,pi/2)
    b.shape(half,u-s*.47,4.81,d+4,3.79,3.54,2.08,creamStone,0,pi/2)
    b.shape(half,u-s*.55,4.81,d+4,3.54,3.3,1.44,0xc19252,0,pi/2)
    for(let j=0;j<2;j++){
      const z=d+j*4
      columnAt(u,z,9.5,4.16,.359,i+j+3)
      b.shape(half,u,13.62,z+2,2.04,2.37,4,creamStone,0,pi/2)
      b.shape(half,u-s*.33,13.62,z+2,1.88,2.22,2.25,brass,0,pi/2)
      windowBay(s,s*20.13,z+2,1.38,1.026,3.61,j?0xf8d695:0xfbc282)
      windowBay(s,s*20.13,z+2,10.86,.91,3.01,0xf1d2a6)
    }
    b.box(u,17.63,d+4,1.17,3.25,8,0x9b683c)
    if(i>=0&&i<11){
      const side=s*(middle?8.51:7.1)
      b.col(side,1.02,d,.085,2.04,brass)
      b.col(side,.11,d,.39,.22,ink)
      b.lamp(side,2,d);star(g,side,2.19,d,2.3)
    }
  }
  for(const d of [25,57]){
    const x=s*11.69
    b.box(x,7.12,d,4.88,14.24,3.97,0x95594c)
    for(const y of [.28,.73,4.89,5.23,8.67,9.45,13.6,14.19])b.box(x,y,d,5.37,.22,4.31,y<1?ink:brass)
    for(const q of [-1,1]){
      const z=d+q*2.04
      b.box(x,2.83,z,3.92,3.41,.22,0x59787c)
      b.box(x,7.11,z,3.92,3.2,.22,lapis)
      b.box(x,7.11,z+q*.135,1.87,1.87,.09,brass,0,pi/4)
      b.box(x,7.11,z+q*.211,1.56,1.56,.077,0x8e4435,0,pi/4)
      b.box(x,7.11,z+q*.266,1.47,.18,.068,brass)
      b.box(x,7.11,z+q*.268,.18,1.47,.069,brass)
    }
    for(const k of [-1,1])columnAt(x-s*2.57,d+k*1.23,0,5.04,.49,2)
  }
 }
 for(const d of [25,57]){
   b.shape(half,0,10.91,d,10.36,8.28,8,0x783d3a)
   b.shape(half,0,10.91,d-.69,10.13,8.11,2.81,brass)
   b.shape(half,0,10.91,d-.73,9.66,7.62,2.07,creamStone)
 }
 for(const d of [-9,94]){
   b.box(0,12,d,44,32,.74,0x795246)
   // Paneled doors and a stepped sanctuary close the end of the aisle.
   if(d>0){
     for(let i=0;i<4;i++)b.box(0,i*.173,89.78+.44*i,16-i*.89,.28,7.98-.86*i,creamStone)
     for(const s of [-1,1]){
       for(const i of [0,1,2]){
         const x=s*(4.24+i*1.75)
         columnAt(x,91.71,0,7.76,.36,i)
         b.box(x,4.08,92.36,1.46,6.15,.23,0x8e383e)
         for(const y of [1.42,6.66])b.box(x,y,92.19,1.49,.19,.08,brass)
       }
       for(let i=0;i<6;i++)b.box(s*(.254+i*.483),4.18,92.18,.467,8,.21,i%2?0x562f37:0x793e39)
       for(const y of [1.09,3.65,6.22,8.09])b.box(s*1.48,y,92,2.98,.145,.19,brass)
       for(const y of [2.38,4.94,7.14]){
         b.box(s*1.48,y,91.95,1.16,1.16,.172,brass,0,pi/4)
         b.box(s*1.48,y,91.84,.94,.94,.136,lapis,0,pi/4)
       }
       b.box(s*2.99,4.2,92,.21,8.4,.28,brass)
     }
     b.box(0,4.26,91.97,.16,8.52,.17,brass)
     for(let j=0;j<3;j++)b.shape(half,0,8.23,91.92-j*.08,3+j*.37,2.75+j*.37,3,j===1?lapis:brass)
   }
   for(let k=-6;k<=6;k++){
     const h=6.4-Math.abs(k)*.49
     b.box(k*1.14,9+h/2,d>0?93.52:-8.52,.69,h,.28,0xffdd89,0,0,true)
     b.col(k*1.14+.55,12.26,d>0?93.16:-8.16,.11,7.7,brass)
   }
   for(let i=0;i<5;i++)b.shape(half,0,8,d>0?93-i*.16:-8+i*.16,7+i*.6,8+i*.6,2,i%2?ink:brass)
   b.box(0,4,d>0?93:-8,6,8,.7,0x533040)
   for(let i=0;i<4;i++)b.box(0,8.83+i*1.35,d>0?93.19:-8.19,i===3?11:14,.094,.14,lapis)
 }
 for(const [d,r,base,height] of [[13,11.93,16.95,7],[69,11.93,16.95,7],[41,15.9,18.95,9.62]]){
  const main=d===41
  b.shape(cap,0,base,d,r,height,r,main?0x9b692d:0x865638)
  const slices=main?40:24
  for(let j=0;j<slices;j++){
    const a=j*tau/slices,c=Math.cos(a),s=Math.sin(a)
    const radial=(u:number)=>[c*(r-.16)*Math.cos(u),base+height*Math.sin(u),d+s*(r-.16)*Math.cos(u)]
    for(let k=0;k<9;k++){
      const [x,y,z]=radial(k*pi/20),[u,v,w]=radial((k+1)*pi/20)
      b.rod(x,y,z,u,v,w,.084,k===0?brass:0xe9b95e)
    }
    b.box(c*r,base-1.44,d+s*r,.74,3,tau*r/slices*1.007,0x74413b,a)
    const pane=tau*r/slices*.47
    b.box(c*(r-.44),base-1.59,d+s*(r-.44),.23,1.84,pane,0xffe2a6,a,0,true)
    b.shape(archPane,c*(r-.57),base-.674,d+s*(r-.57),pane*.5,pane*.5,1,0xffe2a6,0,a+pi/2,0,true)
    b.box(c*(r-.59),base-1.47,d+s*(r-.59),.09,2.12,.054,0x754239,a)
    b.box(c*(r-.59),base-1.32,d+s*(r-.59),.09,.057,pane,0x754239,a)
    b.col(c*(r-.49),base-.29,d+s*(r-.49),.43,.22,brass)
    if(j%2===0)star(g,c*(r-.75),base-1.33,d+s*(r-.75),main?4.35:2.9,0xffb75a,.54)
  }
  for(const h of [base-3.07,base-2.83,base,base+.42]){
    b.hoop(0,h,d,r-.43,h===base?0xeabb64:brass)
  }
  for(const q of [.86,1.12,1.32,1.46])b.hoop(0,base+height*Math.sin(q)-.15,d,r*Math.cos(q),brass)
  b.col(0,base+height-.42,d,1.72,.25,0x284567)
  b.box(0,base+height-.58,d,2.32,.15,.25,brass);b.box(0,base+height-.58,d,.25,.15,2.32,brass)
 }
 // Slender trestle tables, pleated silk runners, tapers and a bound gospel.
 for(const [x,d] of screens){
   b.box(x,1.04,d,3.39,.154,.94,wood[0])
   b.box(x,.956,d,3.18,.134,.86,0x5f3335)
   b.box(x,1.092,d,3.44,.048,1.01,brass)
   b.box(x,.279,d,2.68,.112,.126,wood[1])
   for(const s of [-1,1]){
     for(const k of [-1,1]){
       const u=x+s*1.365,z=d+k*.313
       b.col(u,.475,z,.086,.94,wood[0])
       for(const y of [.07,.274,.78,.889])b.col(u,y,z,.121,.081,brass)
       b.rod(u,.545,z,u-s*.47,.93,z,.044,wood[2])
     }
     b.box(x+s*1.365,.251,d,.14,.17,.842,wood[1])
     b.box(x+s*1.158,1.129,d,.54,.038,1.015,creamStone)
     b.col(x+s*1.158,1.195,d,.171,.123,brass)
     b.col(x+s*1.158,1.426,d,.061,.37,creamStone)
     b.ball(x+s*1.158,1.682,d,.046,.104,0xffed94,true)
     star(g,x+s*1.158,1.691,d,.95,0xffb24a)
   }
   const tone=x<0?lapis:0x8c2637
   b.box(x,1.13,d,1.02,.046,1.04,tone)
   for(let i=-5;i<=5;i++){
     const v=x+i*.098,fall=.67-.034*Math.abs(i)
     for(const s of [-1,1]){
       const z=d+s*(.536+Math.cos(i*1.68)*.022)
       b.box(v,1.143-fall/2,z,.101,fall,.056,i%2?tone:0xbb4f3c)
       b.box(v,1.19-fall,z,.101,.06,.065,brass)
       b.col(v,1.09-fall,z,.016,.134,ochre)
     }
   }
   b.box(x,.9,d-.593,.44,.076,.034,brass)
   b.box(x,.86,d-.592,.071,.377,.033,brass)
   for(let i=0;i<3;i++)b.box(x,1.164+.04*i,d,.57,.043,.428,i===1?cream:0x2b4b58,.28)
   b.box(x,1.27,d,.16,.016,.16,brass,.96)
 }
 b.finish()
 const litRings:T.Group[]=[]
 for(const [x,d] of taps){
  const a=new Paint(g),group=place(g,new T.Group(),0,0,0),l=new Paint(group)
  for(let j=0;j<3;j++){
   const radius=(d===41?5.5:2.74)-j*.72,height=(d===41?7.34:5.25)+j*.62
   a.hoop(0,height,d,radius,brass);a.hoop(0,height+.16,d,radius,0x8c542b)
   for(let n=0;n<18;n++){
    const ang=n*tau/18,u=radius*Math.cos(ang),v=radius*Math.sin(ang)+d
    if(n%3===0)a.rod(u,height,v,0,12,d,.024,0xb67932)
    a.col(u,height+.12,v,.112,.24,0xad7f43)
    l.ball(u,height+.34,v,.071,.157,0xffed97,true)
    if(n%3===0)star(group,u,height+.4,v,1.25)
   }
  }
  a.rod(0,12,d,0,d===41?28:23,d,.049,brass)
  if(d===18){a.col(x,.54,d,.15,1.1,ochre);a.col(x,1.12,d,.41,.16,brass);a.hoop(x,.06,d,1.08,brass)}
  star(group,0,4.4,d,9,0xffb23f,.43);lampLight(group,0,3.6,d,44,14)
  a.finish();l.finish();litRings.push(group)
 }
 return litRings
}
// Build the masonry around the lights. The glass is set behind the reveal,
// with shutters, sill, brackets and balcony on the exterior face.
function shop(b:Paint,s:number,d:number,i:number){
 const hue=[0xddb184,0xc88e72,0xd19d6d,0xfcdb9e,0xc3a691,0xce785e][(i+5*s+6)%6]
 const shutter=[0x42616a,0x854733,0x665154,0x5a746c,0x984832][i%5]
 const floors=2+Number(i%3===0||i%4===3), h=floors*3.14+.62
 const bay=(u:number,y:number,z:number,w:number,l:number,a:number,c:number,glow=false)=>b.box(u*s,y,d+z,w,l,a,c,0,0,glow)
 bay(7.67,h/2-.14,0,5.98,h+.28,6.96,0x673e36)
 bay(4.33,.24,0,.89,.44,6.97,0x886452)
 for(let row=0;row<floors;row++){
  const y=.43+3.14*row
  const roofLevel=y+3.14
  bay(4.39,roofLevel-.48,0,.67,.96,6.98,hue)
  bay(4.39,y+.236,0,.67,.478,6.98,hue)
  for(const k of [-1,0,1]){
    const z=k*2.32
    for(const a of [-1,1]){
      bay(4.39,y+1.317,z+a*.926,.67,1.765,.49,hue)
      bay(4.03,y+1.32,z+a*.69,.168,1.91,.143,0x80513d)
    }
    bay(4.647,y+1.32,z,.076,1.78,1.42,ink)
    const open=(row+i+k+1)%4!==0
    if(open)bay(4.59,y+1.322,z,.066,1.57,1.29,row?0xffcf85:0xffad59,true)
    for(const a of [-1,1])bay(4.49,y+1.32+a*.284,z,.111,.067,1.36,0x593c38)
    bay(4.48,y+1.32,z,.114,1.78,.08,0x593c38)
    bay(4.023,y+.394,z,.67,.18,1.82,limestone)
    bay(4.023,y+2.265,z,.43,.184,1.66,0x784230)
    if((i+row+k)%3===1){
      for(const a of [-1,1]){
       b.box(3.82*s,y+1.32,d+z+a*.92,.086,1.67,.61,shutter,s*a*.65)
       for(const hh of [.73,1.85])b.box(3.771*s,y+hh,d+z+a*.92,.08,.08,.636,brass,s*a*.65)
      }
    }
   }
   bay(4,roofLevel-.25,0,.38,.145,6.96,wood[0])
   if(row===1&&i%3!==0){
     bay(3.46,y+.03,0,1.26,.205,5.09,wood[1])
     for(const a of [-2.38,-.94,.94,2.38]){
       b.rod(4*s,y-.94,d+a,2.92*s,y-.05,d+a,.089,wood[0])
       bay(2.91,y+.564,a,.138,1.15,.13,wood[0])
       bay(2.91,y+1.155,a,.125,.154,.136,brass)
     }
     for(let j=-7;j<=7;j++)bay(2.91,y+.524,j*.331,.076,.83,.08,shutter)
     for(const v of [.18,1.04]){
       bay(2.91,y+v,0,.138,.121,4.97,wood[0])
       for(const a of [-1,1])bay(3.44,y+v,a*2.38,1.18,.121,.115,wood[0])
     }
     if(i%2===0){
       bay(2.798,y+.68,.22,.068,.83,1.46,shutter)
       for(const h1 of [.362,.484])bay(2.74,y+h1,.22,.063,.051,1.48,brass)
     }
   }
 }
 for(const a of [-1,1])bay(4.025,h*.5,a*3.41,.21,h,.17,wood[0])
 bay(3.65,h-.037,0,1.61,.21,7.03,wood[0])
 b.box(s*3.72,h+.197,d,1.93,.141,7.11,0xb7593e,0,s*.255)
 for(let i=-5;i<=5;i++)bay(3.59,h-.211,i*.624,1.45,.17,.125,wood[2])
 b.shape(newRoof,s*7.38,h+.815,d,5.2,1.89,5.02,0x994132)
}
function town(g:T.Group){
 const b=new Paint(g),gate=place(g,new T.Group(),-2,0,61)
 b.box(0,-.49,72.9,8.6,.94,156,0x756161)
 // The old market continues along both shoulders of the quay, behind the shops.
 for(const side of [-1,1]){
   b.box(side*45,-.79,66,83,1.35,171,0x695358)
   for(let i=0;i<11;i++)for(let j=0;j<11;j++){
     const x=side*(14+7.2*i),d=144-9*j+rand()*3
     const h=6+rand()*9
     b.box(x,h/2-.47,d,6.72,h+1,7.76,choose(stones))
     b.shape(newRoof,x,h+.76,d,5.23,1.69,5.93,choose([red,0x763e3e,0xb8593c]))
     if(j===0){
       b.box(x,h-.31,d+4.03,6.96,.35,.9,wood[0])
       for(let level=1.74;level<h-3.1;level+=2.76){
         for(let k=-1;k<=1;k++){
           const u=x+k*1.79
           b.box(u,level,d+3.987,1.15,1.53,.18,ink)
           if((Math.round(level)+k+i)%3)b.box(u,level,d+4.094,.87,1.23,.071,0xffbd76,0,0,true)
           b.box(u,level-.823,d+4.122,1.37,.18,.391,limestone)
         }
         b.box(x,level-1.22,d+4.048,6.73,.168,.46,wood[0])
       }
       if(!(i%2)){
         b.box(x,3.28,d+4.46,5.16,.229,1.29,wood[1])
         b.box(x,4.16,d+5.06,5.08,.143,.119,wood[0])
         for(let k=-5;k<=5;k++)b.box(x+k*.48,3.68,d+5.06,.079,.93,.09,wood[0])
       }
     }
     for(let k=-1;k<=1;k++)if(j<2){
       b.box(x+k*1.63,h-2,d+3.92,.93,1.78,.132,ink)
       if(i%2||k===0)b.box(x+k*1.63,h-2,d+4.01,.72,1.43,.056,0xffc681,0,0,true)
     }
   }
 }

 for(let d=-5;d<=150.4;d+=.65)for(let i=-3;i<=3;i++)b.box(i*1.2,-.03,d,1.175,.066,.636,choose(stones))
 for(const s of [-1,1]){
  for(let k=-2;k<10;k++){
   const d=k*7
   b.box(s*5.4,4.2,d,3,11,7,choose(stones))
   const u=s*3.838
   for(const h of [.18,.39,3.85,4.04,7.86])b.box(u,h,d,.23,.14,7,0x87533c)
   for(const f of [-1,1]){
     const v=d+f*1.584
     if(d!==63||s===1){
       b.box(u,1.47,v,.19,2.83,2.25,0x614046)
       b.box(u-s*.119,1.45,v,.08,2.65,2.13,0x392c37)
       for(let i=0;i<6;i++)b.box(u-s*.17,1.3,v-.86+i*.344,.07,2.49,.328,choose(wood))
       for(const h of [.48,1.93,2.45])b.box(u-s*.21,h,v,.078,.071,2.1,ink)
       b.shape(half,u-s*.12,2.51,v,1.19,1.12,1.6,limestone,0,pi/2)
       for(const q of [-1,1])b.box(u-s*.133,1.32,v+q*1.15,.21,2.56,.17,limestone)
     }
     for(let i=-1;i<=1;i++){
       b.box(u,5.69,v+i*.66,.19,2.05,.58,ink)
       if((i+k)%3)b.box(u-s*.124,5.69,v+i*.66,.061,1.78,.42,0xffb76d,0,0,true)
     }
     b.box(u,4.56,v,.35,.27,2.22,limestone)
   }
   if(k%3!==0&&d!==63){
     b.box(s*3.287,4.42,d,1.31,.24,5.91,wood[1])
     for(let j=-8;j<=8;j++)b.box(s*2.721,4.94,d+j*.35,.082,1.04,.084,wood[0])
     for(const h of [4.58,5.43])b.box(s*2.71,h,d,.18,.129,5.94,wood[2])
     for(const z of [-2.85,-.9,.9,2.85])b.rod(s*3.89,3.24,d+z,s*2.81,4.34,d+z,.1,wood[0])
     if(k%2){
       b.box(s*2.601,4.97,d,.08,1.16,1.34,0x344965)
       b.box(s*2.548,4.63,d,.06,.096,1.35,brass)
     }
   }
   b.box(u,2.45,d,.39,.14,.23,brass)
   for(let j=0;j<5;j++)b.box(s*5.4,1+j*1.88,d,3.04,.12,7,red)
   b.box(s*5.36,10.5,d,3,1.74,3.7,choose(stones))
   b.lamp(s*3.68,2.55,d);star(g,s*3.68,2.83,d,2.8)
  }
  for(let d=70;d<148;d+=7){
    shop(b,s,d,d/7)
    if(d%3){b.lamp(s*3.8,2.06,d);star(g,s*3.8,2.32,d,2.3)}
  }
 }
 // A recessed gate in the western wall leaves the port road open.
 const door=new Paint(gate)
 for(let i=0;i<10;i++)door.box(-1.74,1.52,-1.87+i*.39,.18,3.1,.375,choose(wood))
 for(const h of [.4,1.4,2.63])door.box(-1.61,h,-.1,.14,.16,4,ink)
 door.box(-1.5,1.38,0,.16,.2,2.7,brass);door.finish()
 b.shape(half,-3.65,2.43,61,2.6,2.4,3.8,ochre,0,pi/2)
 b.box(-3.85,1.35,61,.1,2.94,4,ink)
 for(let j=0;j<5;j++)b.box(-3.75,1.3,60.1+.41*j,.1,2.65,.13,0xffc67c,0,0,true)
 for(const d of [19,36,49])for(const s of [-1,1])b.rod(s*3.9,3.82,d,s*4.14,8,d,.16,red)
 b.finish()
 return gate
}

function moonTexture(){
 const cv=document.createElement('canvas');cv.width=cv.height=384
 const ctx=cv.getContext('2d')!,gr=ctx.createRadialGradient(192,192,110,192,192,191)
 gr.addColorStop(0,'#ffc789');gr.addColorStop(.94,'#ffdd9f');gr.addColorStop(1,'#fff3bd')
 ctx.fillStyle=gr;ctx.arc(192,192,190,0,tau);ctx.fill();ctx.clip()
 for(let i=0;i<90;i++){ctx.beginPath();ctx.fillStyle='rgba(144,64,53,.045)';ctx.arc(rand()*384,rand()*384,rand()*34,0,tau);ctx.fill()}
 ctx.globalCompositeOperation='destination-out'
 ctx.beginPath();ctx.arc(118,121,182,0,tau);ctx.fillStyle='#000';ctx.fill()
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t
}
const vec=new T.Vector3()
export class City{
  port=new T.Group();hall=new T.Group();street=new T.Group();back=new T.Group()
  hulls:T.Group[]=[];rings:T.Group[]=[];door!:T.Group
  water:ReturnType<typeof sea>[]=[]
  cat=new T.Group()
  kitty!:T.AnimationMixer
  async adopt(){
   const {skin,animate}=(await loadMinette()).kitten()
   this.cat.add(skin);this.kitty=animate
   skin.scale.setScalar(1.12)
  }
  chest=new T.Group()
  pointer=new T.Group()
  danger=new T.Group()
  folios:T.Group[]=[]
  bundle=new T.Group()
  stragglers:Actor[]=[]
  amberLight!:T.PointLight
  moon!:T.Sprite
  horizon!:T.Sprite
  smoke:T.Sprite[]=[]
  fire:T.Sprite[]=[]
  gust:T.Group[]=[]
  people:Actor[]=[]
  friends:Actor[]=[]
  sail=0
  extras=new T.Group();waterPail=new T.Group()
  shoreBirds:T.Group[]=[]
  baskets:T.Group[]=[]
  relief:T.Group[]=[]
  signal:T.Sprite
  crossingLight:T.Group[]=[]
  snow!:T.Points;scene:T.Scene
  endingBoat!:T.Group
  constructor(public w:World){
   const s=this.scene=w.scene
   for(const g of [this.port,this.hall,this.street,this.back,this.extras])place(s,g,0,12,0)
   this.moon=place(s,new T.Sprite(new T.SpriteMaterial({map:moonTexture(),transparent:true,depthWrite:false,fog:false})),135,167,685)
   this.moon.scale.setScalar(88);this.moon.renderOrder=-7;this.moon.userData.noOutline=true
   this.horizon=star(s,135,167,685,298,0xffad4b,.52);this.horizon.renderOrder=-8
   district(w,new Paint(w.wall))
   const a=new Paint(this.back)
   for(let k=-25;k<=25;k++){
     const x=k*7.5,d=281+5*rand()
     roofs(a,x,d,6.8,5+rand()*13,7)
     if(k%4===0){
       a.col(x,9,d,5,22,0x9e7f7d);a.shape(cap,x,20,d,5.1,4.2,5.1,0x62506c)
       a.col(x,24,d,.17,4,brass)
     }
   }
   a.box(0,-1.88,285,414,3.48,19,0x685351)
   a.finish()
   for(const [i,[l,r,x,width]] of boats.entries())this.hulls.push(ship(this.port,x,0,(l+r)/2,width,r-l,cloth[i%5],i>0&&i<6))
   this.water.push(sea(this.port),sea(this.street))
   const distant=new Paint(this.port)
   for(let i=0;i<13;i++){
     const side=i%2?1:-1
     const far=ship(this.port,side*(17+rand()*32),-.3,i*12,4.8,12,choose(cloth),true);far.rotation.y=rand()*.58
     if(i%3===0)lampLight(this.port,side*4,2,i*12+3,9,15)
   }
   for(let j=-1;j<=1;j+=2){
    for(let i=0;i<22;i++){
     const x=(55+rand()*7)*j,d=9*i,h=7+rand()*11
     roofs(distant,x,d,10,h,8.95)
     for(let j=0;j<4;j++){
       const u=j*(8.8+rand()*.97)-4,y=h+rand()*6
       distant.box(x+Math.sign(x)*14*(j+1),y/2-1,d+u,8,y+1,8.1,choose(stones))
       distant.shape(newRoof,x+Math.sign(x)*14*(j+1),y+.15,d+u,6.46,2.4,6.32,choose([red,0x91423c]))
     }
     distant.box(j*51,-1.36,d,16,2.45,9,0x8b6356)
     distant.box(j*43.8,.014,d,.54,.37,9,0xe5ac78)
     for(let k=0;k<4;k++)distant.col(j*42.69,.22,d+k*2.28,.19,3.16,ink)
     if(i%3===1){
       distant.box(j*39,-.22,d,9.26,.38,3.14,wood[0])
       for(const s of [-1,1]){
        distant.col(j*34.55,.18,d+1.39*s,.14,2.75,ink)
        distant.lamp(j*34.55,1.54,d+1.39*s)
       }
     }
     distant.box(x,-2,d,24,3.1,16,ink)
    }
   }
   for(let i=-35;i<=35;i++){
    distant.shape(ring,i*1.5,4.74+.009*i*i,100,.92,.52,1,i%2?0x513848:0x725946,i%2?.75:0,0,i*.045)
   }
   // The overland fleet on the ridge, remembered from April.
   for(let i=0;i<7;i++){
    const x=-52+4*i,d=108+12*i,h=19+Math.sin(i*.5)*5
    distant.shape(cap,x,-1.2,d,20,h+.27,18,0x696057)
    distant.box(x,h-1.26,d,6,.7,11,0x754439)
    for(let j=-4;j<=4;j++)distant.rod(x-3,h-.85,d+j,x+3,h-.85,d+j,.19,ochre)
    ship(this.port,x,h,d,4.8,10,0xd8884d,true).rotation.y=.29
   }
   distant.finish()
   this.rings=lanternHall(this.hall)
   this.door=town(this.street)
   const zone=place(w.wall,this.danger,0,12.042,0)
   for(const radius of [1,.89]){
     const rim=place(zone,new T.Mesh(new T.RingGeometry(radius-.055,radius,56),new T.MeshBasicMaterial({color:0x77ffcb,side:T.DoubleSide})),0,0,0)
     rim.rotation.x=-pi/2;rim.userData.noOutline=true
   }
   const bundle=new Paint(this.bundle)
   for(const sign of [-1,1]){
     bundle.box(sign*.073,0,0,.14,.12,1.18,sign===1?0xbb6c3f:0xd79a55)
     bundle.box(0,0,sign*.32,.317,.141,.049,ink)
   }
   bundle.finish();s.add(this.bundle)
   for(const [x,d] of pages){
    const book=place(this.hall,new T.Group(),x,0,d),b=new Paint(book)
    for(const s of [-1,1])b.col(.29*s,.42,0,.069,.84,0x74413b)
    b.box(0,.83,0,.94,.1,.69,wood[1])
    b.box(0,.93,0,.64,.1,.43,cream)
    b.box(0,1,0,.67,.05,.46,0x116eae,0,0,true)
    b.box(0,1.034,0,.16,.01,.16,brass,pi/4,0,true)
    b.finish();star(book,0,1.25,0,2.33,0x7bfaff,.88)
    this.folios.push(book)
   }
   for(let i=0;i<3;i++){
     const node=new Actor([5,4,3][i],i+5)
     this.street.add(node);this.stragglers.push(node)
   }
   this.signal=star(this.street,.5,2.08,159,3.55,0xff2416,.96)
   const stands=new Paint(this.street)
   stands.col(.5,.87,159,.07,1.74,ink)
   stands.col(.5,1.72,159,.27,.1,brass)
   stands.ball(.5,1.89,159,.18,.23,0xe13f28,true)
   stands.col(.5,2.1,159,.21,.09,brass)
   for(const [k,d] of [19,36,49].entries()){
     const beam=place(this.street,new T.Group(),0,0,d)
     const shaft=new Paint(beam)
     for(let j=0;j<7;j++){
       const clothColor=j%2?0x843f39:0xbb5942
       shaft.box((j-3)*.205,3.71-.09*Math.cos(j),0,.208,1.35+(j%3)*.11,.055,clothColor)
       shaft.box((j-3)*.205,3.18-.09*Math.cos(j),-.03,.208,.08,.065,brass)
     }
     shaft.box(0,3.87,-.07,.46,.46,.054,brass,0,pi/4)
     shaft.col(0,2.92,.23,.053,.84,ink);shaft.lamp(0,2.45,.23)
     shaft.finish()
     const cone=place(beam,new T.Mesh(new T.CylinderGeometry(.085,1.22,2.52,28,1,true),new T.MeshBasicMaterial({color:0xffc856,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false})),0,1.3,0)
     cone.scale.z=1.54;cone.userData.noOutline=true
     const pool=place(beam,new T.Mesh(new T.CircleGeometry(1.22,40),new T.MeshBasicMaterial({color:0xffbd39,opacity:.54,transparent:true,depthWrite:false})),0,.047,0)
     pool.scale.y=1.54;pool.rotation.x=-pi/2;pool.userData.noOutline=true
     star(beam,0,2.47,.23,3.7,0xffc051)
     this.crossingLight[k]=beam
     stands.rod(-4,4.76,d,4,4.76,d,.095,ink)
   }
   const scallop=new T.CircleGeometry(1,10,pi,pi)
   for(const [i,d] of [75,87,110,123,136,146].entries()){
    const s=i%2?1:-1
    for(let j=-4;j<=4;j++){
      const dye=j%2?cream:cloth[(i+1)%5],z=d+j*.39
      for(let k=0;k<4;k++){
        const a=k/4,x=2.566+a*1.66
        const v=(u:number)=>2.644+.65*u*u+.04*Math.cos(j*2.75)
        const tilt=Math.atan2(v(a+.25)-v(a),.415)
        stands.shape(cube,s*(x+.2075),(v(a)+v(a+.25))*.5,z,.422/Math.cos(tilt),.05,.393,dye,0,0,s*tilt)
      }
      stands.box(s*2.572,2.572,z,.056,.253,.391,dye)
      stands.shape(scallop,s*2.566,2.452,z,.196,.186,1,dye,0,pi/2)
    }
    for(const a of [-1,1]){
      stands.col(s*2.671,1.36,d+a*1.61,.053,2.72,wood[0])
      stands.col(s*2.671,2.42,d+a*1.61,.077,.118,brass)
      stands.rod(s*2.71,2.199,d+a*1.61,s*3.97,3.05,d+a*1.61,.051,wood[2])
      for(const x of [3.14,3.83])stands.col(x*s,.41,d+a*1.39,.072,.84,wood[0])
    }
    stands.box(s*3.52,.82,d,1.016,.19,3.12,wood[1])
    for(const u of [-1,1])stands.box(s*(3.52+u*.49),.962,d,.1,.23,3.19,wood[0])
    for(let j=0;j<7;j++)stands.ball(s*3.38,1.1,d-1.18+j*.39,.187,.24,j%2?ochre:red)
   }
   for(const s of [-1,1]){
     // Faces of the last two shops are seen from the departing boat.
     const x=s*7.47
     stands.box(x,3.375,150.12,7.04,6.83,.32,0xbe8b6b)
     stands.box(x,6.78,150.25,7.21,.23,.72,wood[0])
     for(const level of [1.65,4.92]){
       for(const k of [-1,0,1]){
         const u=x+k*1.84
         stands.box(u,level,150.34,1.17,1.82,.19,ink)
         stands.box(u,level,150.47,.946,1.561,.088,level>4?0xffd097:0xfbaf5d,0,0,true)
         stands.box(u,level,150.538,.083,1.63,.073,wood[0])
         stands.box(u,level,150.547,1,.071,.077,wood[0])
         stands.box(u,level-.92,150.52,1.39,.16,.58,limestone)
         stands.shape(half,u,level+.79,150.46,.61,.42,.99,limestone)
         if(level<2){
          stands.box(u,1.87,66.39,1,1.32,.06,ink)
          stands.box(u,1.87,66.36,.82,1.12,.06,0xffb168,0,0,true)
         }
       }
     }
     stands.box(x,3.69,150.91,6.29,.23,1.34,wood[2])
     for(const h of [3.77,4.63])stands.box(x,h,151.52,6.22,.103,.159,wood[0])
     for(let k=-7;k<=7;k++)stands.box(x+k*.423,4.216,151.51,.087,.96,.087,wood[0])
     for(const a of [-2.88,-1,1,2.88])stands.rod(x+a,2.66,150.34,x+a,3.61,151.44,.092,wood[0])
   }
   stands.finish()
   for(let i=0;i<9;i++){
     const flock=place(s,new T.Group(),0,0,0),mat=new T.MeshBasicMaterial({color:0x332f43,side:T.DoubleSide})
     for(const side of [-1,1]){
      const wing=new T.BufferGeometry()
      wing.setAttribute('position',new T.Float32BufferAttribute([0,0,.18,0,0,-.27,side*.63,.16,0,side*.63,.16,0,0,0,-.27,side*.97,.02,.19],3))
      flock.add(new T.Mesh(wing,mat))
     }
     this.shoreBirds.push(flock)
   }
   for(let i=0;i<6;i++){
     const tub=place(w.wall,new T.Group(),-1.77,12,62+i*.58),basket=new Paint(tub)
     basket.col(0,.29,0,.37,.56,wood[1]);basket.col(0,.575,0,.36,.045,0x9d6846)
     for(const h of [.09,.46])basket.hoop(0,h,0,.38,ink)
     basket.finish();this.baskets.push(tub)
   }
   for(const [x,d] of stations){
    const point=place(w.wall,new T.Group(),x,14.19,d)
    star(point,0,0,0,2.31,0x7ecfff);this.relief.push(point)
   }
   ship(this.street,0,0,160,7.5,18,red,false)
   this.endingBoat=ship(this.street,0,0,182,8.5,20,red,true)
   for(let i=0;i<6;i++)ship(this.street,(i%2?1:-1)*(14+rand()*17),-.4,156+i*12,5,15,choose(cloth),true)
   const kindling=new Paint(this.street),tip=new T.ConeGeometry(.21,.8,6)
   for(const [d,x] of hazards){
     for(let j=0;j<5;j++){
       kindling.box(x,j*.068+.07,d+.14*j-.3,2.41,.13,.21,j%2?0x331e25:0x743125,Math.sin(j)*.33)
       for(const side of [-1,1]){
         const c=x+(.22+j*.137)*side
         kindling.shape(tip,c,.58,d+.3*Math.sin(j),1,rand()+.55,1,0xffb842,.15,0,side*.23,true)
       }
     }
    for(let j=0;j<6;j++)this.fire.push(star(this.street,x+rand()*1.6-.8,.32+rand()*1.2,d+rand()-.5,2, j%2?0xff8034:0xff3b13,1))
   }
   kindling.finish()
   for(let i=0;i<4;i++)lampLight(this.street,i%2?1:-1,2,90+i*16,28,17)
   for(const d of [19,36,49]){
    const g=place(this.street,new T.Group(),0,0,d)
    for(let j=0;j<13;j++){
      const spr=star(g,0,rand()*2+.33,rand()*2-1,.85,0xffbe78,.83);spr.scale.y=.12
    }
    this.gust.push(g)
   }
   for(let i=0;i<54;i++){
    const x=(i%2?1:-1)*(21+Math.floor(i%5)*16)
    const puff=star(s,x,30,164+Math.floor(i%3)*48,32,0x48333d,.35)
    puff.material.blending=T.NormalBlending;this.smoke.push(puff)
   }
   const dust=new T.BufferGeometry(),v=new Float32Array(750*3)
   for(let i=0;i<v.length;i+=3){v[i]=rand()*32-16;v[i+1]=rand()*10;v[i+2]=rand()*52-26}
   dust.setAttribute('position',new T.BufferAttribute(v,3))
   this.snow=new T.Points(dust,new T.PointsMaterial({map:GLOW,transparent:true,color:0xffcc78,blending:T.AdditiveBlending,depthWrite:false,size:.11}))
   this.snow.userData.noOutline=true;s.add(this.snow)
   const b=new Paint(this.chest)
   b.box(0,.26,0,.87,.5,.5,0x844b35)
   for(const x of [-.31,.31])b.box(x,.27,0,.06,.56,.55,brass)
   b.box(0,.43,-.25,.25,.17,.08,brass);b.finish()
   const pail=new Paint(this.waterPail)
   pail.col(0,.24,0,.25,.45,wood[0]);pail.col(0,.48,0,.228,.04,0x5ad5ee,true)
   pail.shape(half,0,.437,0,.235,.213,.18,ink)
   pail.hoop(0,.39,0,.252,ink);pail.hoop(0,.09,0,.252,ink);pail.finish()
   const medallion=new Paint(this.pointer)
   medallion.box(0,0,0,.22,.22,.08,0xffdd84,0,pi/4,true);medallion.box(0,0,-.06,.14,.14,.04,0xbd682d,0,pi/4,true)
   medallion.shape(ring,0,0,0,.254,.254,.254,cream,0,0,0,true)
   medallion.finish();s.add(this.pointer);star(this.pointer,0,0,0,1.28)
   this.amberLight=lampLight(s,0,15,20,12)
   for(let i=0;i<5;i++){
    const node=new Actor([5,4,3,2,1][i],i+3)
    this.street.add(node);this.friends.push(node)
   }
  }
  private stage=-1
  setStage(r:Run){
   const n=r.stage,w=this.w
   this.stage=n
   if(r.wall)w.npcs.forEach((npc,i)=>npc.position.set(people[n][i][0],12,-people[n][i][1]))
   this.port.visible=n===1;this.hall.visible=n===2;this.street.visible=n===4;w.wall.visible=r.wall
   this.back.visible=n===1
   for(const node of this.people)node.removeFromParent()
   this.people=[]
   this.extras.children.forEach(child=>{if(child instanceof T.InstancedMesh)child.dispose()})
   this.extras.clear()
   const b=new Paint(this.extras)
   if(!r.wall){
    for(const [x,d] of oil[n])b.jar(x,d)
    for(const [i,[x,d]] of people[n].entries()){
     const node=new Actor(n===1?[4,2][i]:n===2?[3,1,5,2,4][i%5]:[5,2,1][i],i+n)
     node.position.set(x,0,-d)
     node.rotation.y=x>0?2.42:-2.4
     this.extras.add(node);this.people.push(node)
    }
   }
   if(n===3){
    for(const [k,d] of forks.entries()){
     for(let i=-1;i<=1;i++){
       b.box(0,.47,d+i*.87,1.05,.89,.83,0x855644)
       for(const q of [-1,1])b.box(q*.34,.48,d+i*.87,.096,.97,.87,0xbb8b57)
       b.rod(-.45,.14,d+i*.87-.445,.45,.84,d+i*.87-.445,.062,0xd99f5c)
       star(this.extras,0,1.22,d+i*.74,2,0xff7d33,.84)
     }
     for(const side of [-1,1]){
       const gold=side===refuge[k],x=side*1.32
       b.rod(0,2.32,d,x,2.32,d,.037,ink)
       b.col(0,1.58,d,.055,2.1,ink)
       b.box(x,1.96,d,.74,.69,.048,gold?0xe29e2b:0x326e9f,0,0,true)
       b.box(x,2,d-.04,.35,.08,.021,cream,0,0,true)
       if(gold)b.box(x,2,d-.04,.083,.36,.021,cream,0,0,true)
       else for(const j of [-1,1])b.box(x+side*.14,2+.063*j,d-.045,.19,.07,.028,cream,0,-side*j*.74,true)
       for(let i=-3;i<=3;i++)b.box(x,.028,d+i*.73,.26,.019,.27,gold?0xffce66:0x74ebfc,pi/4,0,true)
     }
    }
    for(const [i,d] of [11,20,42,53,68,85,95,108,119,137].entries()){
      for(const side of [-1,1]){
       const x=side*2.32
       if(i%3!==1){
        b.col(x,2,d,.043,4.3,ink)
        b.box(x-.29*side,3.48,d,.56,.94,.055,red)
        b.box(x-.29*side,3.48,d-.035,.27,.27,.025,ochre,0,pi/4)
        b.box(x-.29*side,3.48,d-.061,.08,.68,.025,brass)
       }
       for(let j=0;j<6;j++){
        const size=.1+rand()*.32
        b.shape(cube,x*.89,size*.23,d+rand()*4,size,size,size,choose(stones),rand(),rand(),rand())
       }
      }
      for(let j=0;j<6;j++)star(this.extras,-2.7-rand()*2,rand()*2,d+rand()*3,3.45,0xff5822,.71)
    }
    for(const [x,d] of wells){
     b.col(x,.45,d,.4,.89,wood[1]);b.col(x,.9,d,.38,.036,0x64bfd1,true)
     for(const h of [.15,.74])b.hoop(x,h,d,.41,brass)
    }
    for(const [x,d] of stations){b.col(x,1,d,.04,2,ink);b.box(x,1.67,d,.62,.6,.05,0x376e9b);b.box(x,1.67,d-.036,.19,.19,.04,brass,0,pi/4,true)}
   }
   b.finish()
   place(this.scene,this.chest,2.25,12,71)
   place(this.scene,this.cat,3.55,12,54)
   place(this.scene,this.waterPail,1,12,5)
  }
  render(r:Run,t:number,dt:number,face:boolean){
   if(r.stage!==this.stage)this.setStage(r)
   const w=this.w,n=r.stage
   const dawn=r.outcome?1:n===4?clamp((r.d-52)/109,0,1):0
   w.sky.rotation.y=.56+Math.sin(.014*t)*.042
   const sky=(w.sky.material as T.MeshBasicMaterial)
   sky.color.setHex(n===3?0xffbaa2:0xffffff).multiplyScalar(1+dawn*.5)
   w.hemi.color.setHex(n===2?0xffe6bb:0xb0b9ff);w.hemi.groundColor.setHex(n===2?0x814738:0x86616c)
   w.hemi.intensity=(n===2?1.34:1.18)+dawn*.55
   w.moon.color.setHex(n===2?0xffc975:n===3?0xffb59c:0xffdfc6)
   w.moon.intensity=(n===2?1.07:1.28)+dawn
   this.moon.position.set(n===1?-108:235,172+dawn*50, -r.d-604);this.horizon.position.copy(this.moon.position)
   this.moon.material.opacity=1-dawn;this.horizon.material.opacity=.34+dawn*.18
   w.fog.color.setHex(n===2?0x9c5935:n===3?0x783838:0x585878).lerp(warmHaze,dawn)
   w.fog.density=(n===2?.011:n===4?.012:.0076)+(r.oil<1?.052:r.cloak&&!r.wall?.023:0)
   for(const u of this.water){u.time.value=t;u.dawn.value=dawn}
   this.hulls.forEach((o,i)=>{
    const [l,h,x]=deck(i,r.clock)
    o.position.set(x,wave(i,r.clock),-(l+h)/2);o.rotation.z=wave(i,r.clock)*.073
   })
   this.danger.visible=r.impact&&!r.underRoof
   this.danger.position.set(r.hazardX,12.055,-r.d)
   this.danger.scale.set(.67,1,2.55)
   this.folios.forEach((a,i)=>a.visible=!!r.rings&&!(r.pages&1<<i)&&!r.chosen)
   this.stragglers.forEach((node,i)=>{
    const progress=clamp(r.wait/2.35-i,0,1)
    node.visible=n===4&&!r.decided&&progress>0
    const dx=3.89+i*.49,dz=1.83-i*1.42
    node.position.set(-3.1+progress*dx,0,-61+progress*dz)
    node.rotation.y=Math.atan2(-dx,-dz)
    node.pose(t+i,dt,progress>0&&progress<1?Math.hypot(dx,dz)/2.35:0,false,progress===1?.45:0)
   })
   this.rings.forEach((o,i)=>{o.visible=i<r.rings||(i===r.rings&&r.activity==='chant'&&r.good>0);o.children.forEach(c=>{if(c instanceof T.PointLight)c.intensity=i<r.rings?22+r.hymn*2.4:10+r.good*8})})
   this.door.rotation.y=T.MathUtils.damp(this.door.rotation.y,r.bolted?0:-.47,6,dt)
   this.signal.material.opacity=r.beacon?.94:.18
   this.crossingLight.forEach((u,i)=>{u.position.x=sweepX(i,r.clock)})
   this.shoreBirds.forEach((flock,i)=>{
     flock.visible=n!==2
     flock.position.set(48-(t*4.1+i*.9)%96,23+Math.sin(t*.74+i)*1.1+i*.46,-r.d-32-i*2.3)
     flock.children.forEach((o,k)=>o.rotation.z=(k?1:-1)*Math.sin(t*5+i)*.33)
   })
   this.baskets.forEach((o,i)=>{
     o.visible=r.repair>0
     const col=i%3,layer=Math.floor(i/3)
     o.position.set(-1.93,12.01+.56*layer,-64-col*.81)
   })
   this.relief.forEach((o,i)=>o.visible=n===3&&i<r.cups)
   this.gust.forEach(g=>g.children.forEach((o,i)=>o.position.x=(i*.57+t*3.9)%7.6-3.8))
   this.fire.forEach((o,i)=>o.scale.y=2.98+Math.sin(t*8+i*.8)*1.29)
   this.smoke.forEach((o,i)=>{
     const y=(t*1.2+i*2.92)%55
     o.position.y=19+y;o.position.x=(i%2?1:-1)*(18+i%5*16)+y*.51+Math.sin(i+t*.56)*2
     o.scale.setScalar(13+y*.44);o.material.opacity=(n===3||n===4?.42:.17)*(1-y/55)
   })
   this.snow.position.set(0,11+(t*.48)%4,-r.d)
   this.snow.rotation.y=t*.024;this.snow.visible=n!==1
   for(const person of this.people){
     const d=person.position.z+r.d
     person.visible=Math.abs(d)<55
     if(person.visible){
       const turn=Math.atan2(person.position.x-r.x,d)
       person.rotation.y+=Math.atan2(Math.sin(turn-person.rotation.y),Math.cos(turn-person.rotation.y))*Math.min(1,dt*5)
       person.pose(t+person.position.z,dt,0,false,Math.abs(d)<3?.82:.18)
     }
   }
   const end=r.outcome==='names'||r.outcome==='books'
   this.sail=end||r.outcome==='late'&&n===4?Math.min(25,this.sail+dt*(2+this.sail*.24)):0
   this.endingBoat.position.z=-182-this.sail-(!r.beacon&&n===4&&!r.outcome?9:0)
   const travel=end?this.sail:0
   // An uneven cluster at the stern. The child and the two joined hands
   // have explicit anchors so they stay together while the boat pulls away.
   const deckPoint=(x:number,y:number,d:number)=>new T.Vector3(x,12+y,-d-travel)
   const [sailor,child,helper,elder,parent]=this.friends
   const groupSize=Math.min(5,Math.ceil(r.rescued.length/2))
   const breath=Math.sin(t*2.16)
   this.friends.forEach((node,i)=>{
     node.visible=n===4&&r.decided&&(i===1?r.family:i<groupSize)
     if(!node.visible)return
     if(end){
       const [x,d,yaw]=[[3.12,173.35,2.85],[1.11,175.18,.48],[-1.06,174.26,1.97],[-2.14,174.93,-1.15],[1.99,174.67,1.05]][i]
       node.position.set(x,0,-d-travel)
       node.rotation.y=yaw
       const look=[.52*Math.sin(t*1.28),-.12,.2,-.24,.16][i]
       node.pose(t+i,dt,0,i===4&&r.family||i===3,.12+.1*breath,0,look)
     }else{
       const d=Math.min(r.d-2.37-Math.floor(i/2)*1.61,168)
       node.position.set((i%2?1:-1)*(1.85+i*.095),0,-d)
       const moving=d<168&&Math.abs(r.vz)>.002
       node.rotation.y=moving&&r.vz<0?pi:0
       node.pose(t+i,dt,moving?Math.abs(r.vz):0)
     }
   })
   this.cat.visible=n===1&&!r.family||end&&(r.family||r.kitten)
   if(this.cat.visible){
     const held=end&&r.family
     this.cat.scale.setScalar(held?.84:1)
     if(held){
       this.cat.position.copy(deckPoint(.975,.605+breath*.019,175.43))
       this.cat.rotation.y=-1.08
     }else{
       if(end)this.cat.position.copy(deckPoint(.81,.03,174.78))
       else if(r.kitten)this.cat.position.set(r.x+.32,13+r.h,-r.d)
       else {const [l,,x]=deck(3,r.clock);this.cat.position.set(x+1.55,12+wave(3,r.clock)*1.113,-l-4)}
       this.cat.rotation.y=pi+Math.sin(t*1.9)*.37
     }
     this.kitty.update(dt)
   }
   if(end){
     sailor.reachFor(1,deckPoint(3.82+Math.sin(t*4.87)*.223,1.779+.099*Math.cos(t*4.87),173.28))
     if(child.visible){
       child.head.rotateX(-.33+.08*breath)
       child.reachFor(0,deckPoint(1.126,.676+breath*.019,175.54))
       child.reachFor(1,deckPoint(.802,.668+breath*.019,175.46))
       if(parent.visible){
         parent.head.rotateX(-.29+.12*Math.sin(2.54*t))
         parent.reachFor(0,deckPoint(1.31,.87+.02*breath,175.07))
         parent.reachFor(1,deckPoint(1.46,.747+.063*breath,175.28))
       }
     }
     if(elder.visible){
       const grip=deckPoint(-1.53,.88+.038*breath,174.68)
       elder.reachFor(0,grip)
       helper.reachFor(0,grip)
       helper.reachFor(1,deckPoint(-1.56,1.004+.035*breath,174.46))
       elder.head.rotateX(-.186+.16*Math.sin(t*1.72))
     }else if(helper.visible)helper.reachFor(1,deckPoint(-1.5,1.31+.18*breath,174.16))
   }
   this.chest.visible=(n===2&&!r.chosen)||r.chest&&!face
   if(r.chest&&end){this.chest.position.copy(deckPoint(-.55,0,175.56));this.chest.rotation.y=-.33;this.chest.scale.setScalar(.86)}
   else if(r.chest){this.chest.position.set(r.x+Math.sin(r.yaw)*.255,12.8+r.h,-r.d+Math.cos(r.yaw)*.255-travel);this.chest.rotation.y=r.yaw;this.chest.scale.setScalar(.57)}
   else{this.chest.scale.setScalar(1);this.chest.rotation.y=0}
   this.waterPail.visible=r.water&&!face

   const p=r.point,off=r.stage===0&&p.type==='lamp'?1.98:2.4
   this.pointer.visible=!r.outcome&&p.type!=="fork";this.pointer.position.set(p.x,12+off+.11*Math.sin(t*3),-p.d)
   const k=clamp(Math.abs(p.d-r.d)*.074,1,4)
   this.pointer.scale.setScalar(k)
   this.amberLight.position.set(p.x,14,-p.d);this.amberLight.intensity=r.outcome?0:9+Math.sin(t*4)*.72
   for(const l of w.lamps){l.lit=!!(r.mask&1<<l.id);l.flame.visible=l.light.on=l.lit;l.light.intensity=l.lit?2.3:0;(l.halo.material as T.MeshBasicMaterial).opacity=l.lit?.82:0}
   w.irene.position.set(end?0:r.x,12+r.h,-r.d-travel)
   w.irene.rotation.y=end?.64-.93*Math.min(1,travel*.092):r.yaw;w.irene.visible=!face
   w.irene.pose(t,dt,r.speed,r.cloak,r.pose||r.activity?.87:0,r.air/.89,end?-.35+.28*Math.sin(t):0,r.water||n===1&&r.kitten||r.brace,r.impulse,Math.sin(pi*Math.min(1,r.bruised/.74)))
   this.bundle.visible=n===0&&r.repair<0&&(!r.brace||!face)
   this.bundle.position.set(1.7,12.94,-52);this.bundle.rotation.y=pi/2
   if(r.brace){w.irene.limbs[1].hand.getWorldPosition(this.bundle.position);this.bundle.rotation.y=r.yaw}

   if(r.water||n===1&&r.kitten){
    const item=r.water?this.waterPail:this.cat
    if(!r.outcome){
      w.irene.limbs[1].hand.getWorldPosition(item.position)
      item.position.y-=r.water?.62:.12
      item.rotation.y=r.yaw+pi*.5
      item.visible=!face
    }
   }
   const lamp=w.ireneLight
   lamp.range=r.cloak?1.1:3+r.oil*.08;lamp.intensity=r.cloak?.03:end?.15:r.oil>0?.48:.07
   vec.set(r.x+.37,13.07+r.h,-r.d-.4)
   if(!face)w.irene.wick.getWorldPosition(vec)
   w.ireneHalo.position.copy(vec);w.ireneHalo.position.z+=.145;w.ireneHalo.visible=!face&&!r.cloak&&r.oil>0
   w.irene.wick.visible=w.ireneHalo.visible
   lamp.pos.copy(vec);lamp.pos.y+=.145
   if(r.impact){(w.flash.material as T.MeshBasicMaterial).opacity=.45*(1-r.waveTime/3.2)}
   else (w.flash.material as T.MeshBasicMaterial).opacity=0
  }
}
