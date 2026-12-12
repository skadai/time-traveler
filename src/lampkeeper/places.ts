import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { World, glow, toon, GLOW } from './world'
import { boats, wave, hazards, people, wells, stations, taps, oil, Run, clamp, tower } from './run'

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
class Paint {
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
    b.box(0,-.042,k,w,.09,.335,choose(wood))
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
        b.rod(side,0,end,side*.34,.62,end+f*1.05,.16,0x73413c)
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
function roofs(b:Paint,x:number,d:number,w:number,h:number,z:number){
 const c=choose(stones)
 b.box(x,h*.5-1,d,w,h+2,z,c)
 b.box(x,h-.24,d,w+.22,.25,z+.22,ink)
 for(const s of [-1,1]){
   b.box(x+s*w*.25,h+w*.112,d,w*.6,.26,z+.61,choose([red,0x874335,0x955250]),0,-s*.48)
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
 for(const s of [-1,1]){
  b.box(s*2.84,.026,42,.09,.02,98,0xe2af58)
  b.box(s*2.6,.026,42,.04,.02,98,0xe2af58)
  b.box(s*14,11,40,.58,26,112,0x754941)
  for(let level=0;level<2;level++){
   const x=s*(7.5+level*.42),y=level*11
   for(let d=-6;d<92;d+=6){
    b.col(x,y+3.15,d,.49,6.3,level?0x553940:0x475059)
    for(let j=0;j<6;j++)b.col(x,y+[.19,.45,5.55,5.69,5.86,6.24][j],d,[.84,.67,.54,.61,.7,.82][j],j===5?.65:.16,j===5?0xbc8854:0xf6be65)
    b.shape(half,x,y+6.42,d+3,3,3.2,4,0xf6b350,0,pi/2)
    b.shape(half,x-s*.18,y+6.42,d+3,2.7,2.89,1.3,cream,0,pi/2)
    for(let j=0;j<12;j++){
     const a=j*pi/12
     b.box(x-s*.1,y+6.42+3.62*Math.sin(a),d+3+3.47*Math.cos(a),1.02,.57,.38,j%2?0x8d4b42:0xec9d43,0,0)
    }
    for(const o of [-1,0,1]){
      b.box(s*13.6,y+4.75,d+o*1.23,.15,6,.94,0xefab56,0,0,true)
      for(let i=0;i<5;i++)b.box(s*13.49,y+2.4+i*1.16,d+o*1.23,.14,.095,1,0x6c4341)
    }
    if(!level){b.col(x*.86,1.2,d,.09,2.42,brass);b.lamp(x*.86,2.4,d);star(g,x*.86,2.68,d,2.45)}
   }
   b.box(x,y+10.24,42,1.24,1.6,101,0x946244)
   for(const h of [9.55,10,10.8])b.box(x,y+h,42,1.5,.14,101,brass)
  }
 }
 b.box(0,23.1,40,32,.65,112,0x936237)
 for(const d of [-9,94]){
   b.box(0,11,d,32,27,.74,0x795246)
   for(let k=-6;k<=6;k++){
     const h=6.4-Math.abs(k)*.49
     b.box(k*1.14,9+h/2,d>0?93.52:-8.52,.69,h,.28,0xffdd89,0,0,true)
     b.col(k*1.14+.55,10,d>0?93.16:-8.16,.13,13,brass)
   }
   for(let i=0;i<5;i++)b.shape(half,0,8,d>0?93-i*.16:-8+i*.16,7+i*.6,8+i*.6,2,i%2?ink:brass)
   b.box(0,4,d>0?93:-8,6,8,.7,0x533040)
 }
 for(const d of [14,43,72]){
  b.shape(cap,0,14,d,11,8,11,0xb6772c)
  for(let j=0;j<4;j++)b.hoop(0,14+j*1.88,d,11*Math.sqrt(1-(j*1.88/8)**2),j%2?brass:ink)
  for(let j=0;j<32;j++){
    const a=j*tau/32,c=Math.cos(a),s=Math.sin(a)
    b.rod(c*10.89,14,d+s*10.89,c*8.54,19,d+s*8.54,.09,cream)
    b.rod(c*8.54,19,d+s*8.54,0,22,d,.06,brass)
    b.box(c*10.5,13,d+s*10.5,.31,2.1,.86,0xffc85e,a,0,true)
  }
 }
 b.finish()
 const litRings:T.Group[]=[]
 for(const [x,d] of taps){
  const a=new Paint(g),group=place(g,new T.Group(),0,0,0),l=new Paint(group)
  for(let j=0;j<3;j++){
   const radius=2.28-j*.62,height=4.15+j*.6
   a.hoop(0,height,d,radius,brass);a.hoop(0,height+.16,d,radius,0x8c542b)
   for(let n=0;n<18;n++){
    const ang=n*tau/18,u=radius*Math.cos(ang),v=radius*Math.sin(ang)+d
    if(n%3===0)a.rod(u,height,v,0,12,d,.024,0xb67932)
    a.col(u,height+.12,v,.112,.24,0xad7f43)
    l.ball(u,height+.34,v,.071,.157,0xffed97,true)
    if(n%3===0)star(group,u,height+.4,v,1.25)
   }
  }
  a.rod(0,12,d,0,21,d,.049,brass);a.col(x,.54,d,.15,1.1,ochre);a.col(x,1.12,d,.41,.16,brass)
  a.hoop(x,.06,d,1.08,brass)
  star(group,0,4.4,d,9,0xffb23f,.43);lampLight(group,0,3.6,d,44,14)
  a.finish();l.finish();litRings.push(group)
 }
 return litRings
}
function town(g:T.Group){
 const b=new Paint(g),gate=place(g,new T.Group(),-2,0,61)
 b.box(0,-.49,75,8.6,.94,159,0x756161)
 for(let d=-5;d<=152;d+=.65)for(let i=-3;i<=3;i++)b.box(i*1.2,-.03,d,1.175,.066,.636,choose(stones))
 for(const s of [-1,1]){
  for(let k=-2;k<10;k++){
   const d=k*7
   b.box(s*5.4,4.2,d,3,11,7,choose(stones))
   for(let j=0;j<5;j++)b.box(s*5.4,1+j*1.88,d,3.04,.12,7,red)
   b.box(s*5.36,10.5,d,3,1.74,3.7,choose(stones))
   b.lamp(s*3.68,2.55,d);star(g,s*3.68,2.83,d,2.8)
  }
  for(let d=70;d<148;d+=7){
    roofs(b,s*7.42,d,6.8,4.9+rand()*5.8,6.67)
    b.box(s*4.09,3.8,d,.52,.15,6.84,ink)
    for(const k of [-2,0,2])b.col(s*4,1.9,d+k,.084,3.82,ink)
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
 const shade=ctx.createRadialGradient(114,136,115,120,130,206)
 shade.addColorStop(0,'#77394a');shade.addColorStop(.88,'#b35448');shade.addColorStop(1,'#de7445')
 ctx.fillStyle=shade;ctx.beginPath();ctx.arc(124,130,188,0,tau);ctx.fill()
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t
}
function tabby(){
 const g=new T.Group(),b=new Paint(g)
 b.shape(sphere,0,.26,0,.164,.178,.29,0xd68e49);b.ball(.02,.49,-.21,.188,.19,0xf0ad61)
 for(const s of [-1,1]){
 b.shape(new T.ConeGeometry(.074,.18,5),s*.112,.65,-.2,.91,1,1,0xc67335)
 b.ball(s*.075,.51,-.384,.025,.03,ink)
 for(const k of [-1,1])b.col(s*.098,.124,k*.14,.051,.21,cream)
 }
 b.ball(0,.425,-.37,.068,.046,cream)
 b.rod(0,.27,.18,.1,.44,.37,.04,0xb45c32);b.rod(.1,.44,.37,.03,.65,.46,.033,0xb45c32);b.finish();return g
}
const vec=new T.Vector3()
export class City{
  port=new T.Group();hall=new T.Group();street=new T.Group();back=new T.Group()
  hulls:T.Group[]=[];rings:T.Group[]=[];door!:T.Group
  water:ReturnType<typeof sea>[]=[]
  cat=tabby()
  chest=new T.Group()
  pointer=new T.Group()
  shade!:T.Mesh
  amberLight!:T.PointLight
  moon!:T.Sprite
  horizon!:T.Sprite
  smoke:T.Sprite[]=[]
  fire:T.Sprite[]=[]
  gust:T.Group[]=[]
  people:{node:T.Group,mixer:T.AnimationMixer,role:number}[]=[]
  friends:{node:T.Group,mix:T.AnimationMixer,walk:T.AnimationAction,idle:T.AnimationAction}[]=[]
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
   const a=new Paint(this.back)
   for(let k=-25;k<=25;k++){
     const x=k*7.5,d=242+28*rand()
     roofs(a,x,d,6.8,5+rand()*13,7)
     if(k%4===0){
       a.col(x,9,d,5,22,0x9e7f7d);a.shape(cap,x,20,d,5.1,4.2,5.1,0x62506c)
       a.col(x,24,d,.17,4,brass)
     }
   }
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
     const x=(55+rand()*25)*j,d=9*i,h=7+rand()*11
     roofs(distant,x,d,10,h,10)
     distant.box(x,-2,d,24,3.1,16,ink)
    }
   }
   for(let i=-19;i<=19;i++){
    distant.shape(ring,i*1.5,2.25+.034*i*i,100,.92,.52,1,i%2?0x513848:0x725946,i%2?.75:0,0,i*.045)
   }
   // The overland fleet on the ridge, remembered from April.
   for(let i=0;i<7;i++){
    const x=-52+4*i,d=108+12*i,h=19+Math.sin(i*.5)*5
    distant.box(x,(h-2)/2,d,13,h+1.1,16,0x907272)
    ship(this.port,x,h,d,4.8,10,0xd8884d,true).rotation.y=.29
   }
   distant.finish()
   this.rings=lanternHall(this.hall)
   this.door=town(this.street)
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
     const spill=star(beam,0,.03,0,4.5,0xffaf42,.67)
     spill.scale.y=.35;star(beam,0,2.47,.23,3.7,0xffc051)
     this.crossingLight[k]=beam
     stands.rod(-4,4.76,d,4,4.76,d,.095,ink)
   }
   for(const [i,d] of [75,87,110,123,136,146].entries()){
    const s=i%2?1:-1
    for(let j=-3;j<4;j++)stands.shape(cube,s*3.55,3.17,d+j*.48,1.67,.17,.47,j%2?cream:cloth[i%5],0,0,s*.31)
    for(const a of [-1,1])stands.col(s*2.88,1.43,d+a*1.52,.051,2.86,ink)
    stands.box(s*3.52,.82,d,.94,.19,3.12,wood[1])
    for(let j=0;j<7;j++)stands.ball(s*3.38,1.1,d-1.18+j*.39,.187,.24,j%2?ochre:red)
   }
   for(const h of [3,5,8])for(const x of [-1,1])for(const side of [-1,1]){
    const u=x*7.44+side*1.47
    stands.box(u,h,66.63,1,1.32,.06,ink)
    stands.box(u,h,66.56,.82,1.12,.06,0xffb168,0,0,true)
    stands.box(u,h,148.42,1,1.32,.06,ink);stands.box(u,h,148.48,.82,1.12,.06,0xffb168,0,0,true)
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
   for(const [d,x] of hazards){
    for(let j=0;j<6;j++)this.fire.push(star(this.street,x+rand()*1.6-.8,.32+rand()*1.2,d+rand()-.5,2, j%2?0xff8034:0xff3b13,1))
   }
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
   pail.hoop(0,.39,0,.252,ink);pail.hoop(0,.09,0,.252,ink);pail.finish()
   const medallion=new Paint(this.pointer)
   medallion.box(0,0,0,.22,.22,.08,0xffdd84,0,pi/4,true);medallion.box(0,0,-.06,.14,.14,.04,0xbd682d,0,pi/4,true)
   medallion.shape(ring,0,0,0,.254,.254,.254,cream,0,0,0,true)
   medallion.finish();s.add(this.pointer);star(this.pointer,0,0,0,1.28)
   this.amberLight=lampLight(s,0,15,20,12)
   this.shade=place(s,new T.Mesh(new T.CircleGeometry(.51,26),new T.MeshBasicMaterial({color:0x201829,transparent:true,opacity:.43,depthWrite:false})),0,12,0)
   this.shade.rotation.x=-pi/2;this.shade.scale.y=.72;this.shade.userData.noOutline=true
   // Retarget the actual walk cycle for civilians. All footsteps follow the ground plane.
   const civilian=(name:'walk'|'idle')=>{
    const clip=w.actions[name].getClip().clone()
    clip.tracks=clip.tracks.filter(tr=>!tr.name.match(/(?:arm|hand)_r/))
    return clip
   }
   const walkCycle=civilian('walk'),restPose=civilian('idle')
   for(let i=0;i<5;i++){
    const node=clone(i%2?w.irene:w.npcs[i===2?4:5].obj) as T.Group
    this.street.add(node);node.scale.setScalar([.97,.71,.91,.94,.82][i])
    for(const part of ['Lamp','Flame','Gear','PropL','PropR']){const m=node.getObjectByName(part);if(m)m.visible=false}
    for(const name of ['Cloak','Tunic','Apron','ScarfDrape']){
      const garment=node.getObjectByName(name) as T.Mesh
      if(garment)garment.material=toon({vertexColors:true,color:[0xfebca3,0x82eaff,0xf7a6ad,0xd27188,0x9cf2ac][i]})
    }
    const mix=new T.AnimationMixer(node),walk=mix.clipAction(walkCycle),idle=mix.clipAction(restPose)
    walk.play();idle.play();walk.time=.184*i;idle.time=i*.43
    this.friends.push({node,mix,walk,idle})
   }
  }
  private stage=-1
  setStage(r:Run){
   const n=r.stage,w=this.w
   this.stage=n
   this.port.visible=n===1;this.hall.visible=n===2;this.street.visible=n===4;w.wall.visible=r.wall
   this.back.visible=!r.wall&&n!==2
   for(const {node} of this.people)node.removeFromParent()
   this.people=[]
   this.extras.children.forEach(child=>{if(child instanceof T.InstancedMesh)child.dispose()})
   this.extras.clear()
   const b=new Paint(this.extras)
   if(!r.wall){
    for(const [x,d] of oil[n])b.jar(x,d)
    for(const [i,[x,d]] of people[n].entries()){
     const soldier=(n===1&&i===1)||(n===2&&i===1)
     const proto=w.npcs[soldier?4:5],node=clone(proto.obj) as T.Group
     node.position.set(x,0,-d);node.rotation.y=x>0?-2.42:2.4
     for(const part of ['PropL','PropR']){const item=node.getObjectByName(part);if(item)item.visible=false}
     if(n===1&&!i)node.scale.setScalar(.66)
     const tunic=node.getObjectByName('Tunic') as T.Mesh
     if(tunic)tunic.material=toon({vertexColors:true,color:cloth[i%cloth.length]})
     const mixer=new T.AnimationMixer(node)
     const clip=w.actions.idle.getClip().clone()
     clip.tracks=clip.tracks.filter(tr=>!tr.name.match(/(?:arm|hand)_r/))
     mixer.clipAction(clip).play()
     this.extras.add(node);this.people.push({node,mixer,role:i})
    }
   }
   if(n===3){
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
   w.hemi.color.setHex(n===2?0xffe6bb:0x9ba4ea);w.hemi.groundColor.setHex(n===2?0x814738:0x674662)
   w.hemi.intensity=(n===2?1.23:.89)+dawn*.55
   w.moon.color.setHex(n===2?0xffc975:n===3?0xffb59c:0xffe5dd)
   w.moon.intensity=(n===2?1.07:.95)+dawn
   this.moon.position.set(n===1?-108:128,166+dawn*50, -r.d-604);this.horizon.position.copy(this.moon.position)
   this.moon.material.opacity=1-dawn;this.horizon.material.opacity=.64+dawn*.18
   w.fog.color.setHex(n===2?0x9c5935:n===3?0x783838:0x585878).lerp(warmHaze,dawn)
   w.fog.density=(n===2?.016:n===4?.012:.0053)+(r.oil<1?.052:r.cloak?.023:0)
   for(const u of this.water){u.time.value=t;u.dawn.value=dawn}
   this.hulls.forEach((o,i)=>{o.position.y=wave(i,r.clock);o.rotation.z=wave(i,r.clock)*.073})
   this.rings.forEach((o,i)=>{o.visible=i<r.rings||(i===r.rings&&r.activity==='chant'&&r.good>0);o.children.forEach(c=>{if(c instanceof T.PointLight)c.intensity=i<r.rings?22+r.hymn*2.4:10+r.good*8})})
   this.door.rotation.y=r.bolted?0:r.activity==='gate'?-.81*(1-r.good/r.maxRounds):-.81
   this.signal.material.opacity=r.beacon?.94:r.activity==='signal'?.35+Math.max(0,1-6*Math.abs(r.phase-r.target))*.64:.18
   this.crossingLight.forEach((u,i)=>{u.position.x=2.25*Math.sin(t*1.38+i*2.35);u.rotation.z=.087*Math.sin(3*t+i)})
   this.shoreBirds.forEach((flock,i)=>{
     flock.visible=n!==2
     flock.position.set(48-(t*4.1+i*.9)%96,23+Math.sin(t*.74+i)*1.1+i*.46,-r.d-32-i*2.3)
     flock.children.forEach((o,k)=>o.rotation.z=(k?1:-1)*Math.sin(t*5+i)*.33)
   })
   this.baskets.forEach((o,i)=>{
     o.visible=r.repair>0||i<r.round&&r.activity==='patch'
     const col=r.stack[i]??i%3
     const layer=r.stack.slice(0,i).filter(c=>c===col).length
     o.position.set(-1.93,12.01+.56*layer,-64-col*.81)
   })
   this.relief.forEach((o,i)=>o.visible=n===3&&i<r.cups)
   this.gust.forEach(g=>g.children.forEach((o,i)=>o.position.x=(i*.57+t*3.9)%7.6-3.8))
   this.fire.forEach((o,i)=>o.scale.y=3.8+Math.sin(t*8+i*.8)*1.9)
   this.smoke.forEach((o,i)=>{
     const y=(t*1.2+i*2.92)%55
     o.position.y=19+y;o.position.x=(i%2?1:-1)*(18+i%5*16)+y*.51+Math.sin(i+t*.56)*2
     o.scale.setScalar(13+y*.44);o.material.opacity=(n===3||n===4?.42:.17)*(1-y/55)
   })
   this.snow.position.set(0,11+(t*.48)%4,-r.d)
   this.snow.rotation.y=t*.024;this.snow.visible=n!==1
   for(const person of this.people)person.mixer.update(dt)
   const end=r.outcome==='names'||r.outcome==='books'
   this.sail=end||r.outcome==='late'&&n===4?Math.min(25,this.sail+dt*(2+this.sail*.24)):0
   this.endingBoat.position.z=-182-this.sail
   const travel=end?this.sail:0
   this.friends.forEach(({node,mix,walk,idle},i)=>{
     node.visible=n===4&&r.decided&&i<Math.min(5,Math.ceil(r.rescued.length/2))
     if(!node.visible)return
     const d=end?173.42+travel+(i>=2?1.31:0):Math.min(r.d-1.8-Math.floor(i/2)*1.42,168)
     node.position.set((i%2?1:-1)*(end?[1.04,.82,2.31,2.17,3.36][i]:1.25+i*.13),0,-d)
     node.rotation.y=end?(i%2?.98:-.82):0
     const moving=!end&&r.speed>.24
     walk.setEffectiveWeight(moving?1:0);idle.setEffectiveWeight(moving?0:1)
     mix.update(dt*(moving?Math.min(1.65,r.speed*.47):1))
   })
   this.cat.visible=n===1&&!r.family||!!r.outcome&&(r.family||r.kitten)&&r.outcome!=='late'
   if(this.cat.visible){
    if(r.outcome)this.cat.position.set(.79,12.06,-174.16-travel)
    else if(r.kitten)this.cat.position.set(r.x+.32,13+r.h,-r.d)
    else this.cat.position.set(3.55,12+wave(3,r.clock),-54)
    this.cat.rotation.y=Math.sin(t*1.9)*.37
   }
   this.chest.visible=(n===2&&!r.chosen)||r.chest&&!face
   if(r.chest){this.chest.position.set(r.x+Math.sin(r.yaw)*.255,12.8+r.h,-r.d+Math.cos(r.yaw)*.255-travel);this.chest.rotation.y=r.yaw;this.chest.scale.setScalar(.57)}
   else{this.chest.scale.setScalar(1);this.chest.rotation.y=0}
   this.waterPail.visible=r.water&&!face
   this.waterPail.position.set(r.x-.46,12.27+r.h,-r.d-.1)
   const p=r.point,off=r.stage===0&&p.type==='lamp'?1.98:2.4
   this.pointer.visible=!r.outcome;this.pointer.position.set(p.x,12+off+.11*Math.sin(t*3),-p.d)
   const k=clamp(Math.abs(p.d-r.d)*.074,1,4)
   this.pointer.scale.setScalar(k)
   this.amberLight.position.set(p.x,14,-p.d);this.amberLight.intensity=r.outcome?0:9+Math.sin(t*4)*.72
   for(const l of w.lamps){l.lit=!!(r.mask&1<<l.id);l.flame.visible=l.light.on=l.lit;l.light.intensity=l.lit?2.3:0;(l.halo.material as T.MeshBasicMaterial).opacity=l.lit?.82:0}
   w.irene.position.set(r.x,12+r.h,-r.d-travel);w.irene.rotation.y=r.yaw;w.irene.visible=!face
   w.irene.scale.y=r.bruised?.81:1
   this.shade.position.set(r.x,12.06+(n===1&&r.air===0?r.h:0),-r.d-travel);this.shade.visible=!face&&!r.air
   const lamp=w.ireneLight
   lamp.range=r.cloak?1.1:3+r.oil*.08;lamp.intensity=r.cloak?.03:end?.27:r.oil>0?1.93:.14
   vec.set(r.x+.37,13.07+r.h,-r.d-.4)
   if(w.ireneHand&&!face)w.ireneHand.getWorldPosition(vec)
   vec.y+=.15
   w.ireneHalo.position.copy(vec);w.ireneHalo.visible=!face&&!r.cloak&&r.oil>0
   if(w.ireneFlame)w.ireneFlame.visible=w.ireneHalo.visible
   lamp.pos.copy(vec);lamp.pos.y+=.32;lamp.pos.z-=.4
   if(r.impact){(w.flash.material as T.MeshBasicMaterial).opacity=.87*Math.abs(Math.sin(t*7))}
   else (w.flash.material as T.MeshBasicMaterial).opacity=0
  }
}
