import { BackSide, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, type PerspectiveCamera } from 'three'
import { model, gold, snow, flare } from './paint'


const noise=`
float rnd(vec2 p){
  vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
}
float layered(vec2 p){
  return .54*noise2(p)+.26*noise2(p*2.23)+.14*noise2(p*4.3)+.06*noise2(p*9.);
}`
const time={value:0}
export function december(scene:Scene){
  const sky=new Mesh(new SphereGeometry(430,40,24),new ShaderMaterial({
    side:BackSide,depthWrite:false,uniforms:{time},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
    varying vec3 ray;uniform float time;
    void main(){
      vec3 n=normalize(ray);
      float h=max(n.y,0.);
      vec2 p=n.xz/(.09+h);
      float sun=distance(n,normalize(vec3(-.48,.335,-1.)));
      float rim=exp(-sun*3.65);
      vec3 c=mix(vec3(1.,.62,.382),vec3(.257,.455,.703),smoothstep(.005,.55,h));
      c=mix(c,vec3(.154,.262,.44),smoothstep(.29,.99,h));
      vec2 drift=vec2(.015*time,0.);
      float plume=layered(p*vec2(.88,2.45)+drift);
      float veil=layered(p*vec2(1.3,5.1)+plume*.82+drift*1.2);
      float threads=layered(p*vec2(2.2,11.)+drift*2.+plume);
      float tint=.55*plume+.29*veil+.16*threads;
      float thickness=smoothstep(.316,.671,tint)*smoothstep(.03,.22,h);
      vec3 vapor=mix(vec3(1.,.698,.523),vec3(.375,.359,.49),smoothstep(.362,.742,tint+.061*h));
      c=mix(c,vapor,thickness*.92);
      c+=vec3(.15,.083,.047)*smoothstep(.52,.81,threads)*veil;
      c+=vec3(.51,.241,.106)*rim+vec3(.78,.564,.301)*exp(-sun*17.);
      c=mix(c,vec3(1.52,1.33,.882),1.-smoothstep(.033,.037,sun));
      c=mix(c,vec3(.856,.714,.657),1.-smoothstep(-.021,.096,n.y));
      c+=vec3(1.,.56,.23)*exp(-sun*8.);
      c+=vec3(1.2,.91,.62)*(1.-smoothstep(.027,.031,sun));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.userData.isAtmosphere=sky.userData.noOutline=true;sky.renderOrder=-990;sky.frustumCulled=false
  scene.userData.overrideSky=true
  scene.add(sky)
  const birds=new Group()
  const wings=Array.from({length:11},(_,i)=>{
    const bird=new Group()
    for(const side of [-1,1]){
      const wing=model('feathers'+side,p=>{
        for(let j=0;j<6;j++)p.b(0x3e3945,side*(.065+j*.124),Math.sin(.559*j)*.155,.023*j,.144,.068,.223-j*.032)
      })
      bird.add(wing)
    }
    bird.position.set(-i*1.9,Math.sin(i*3.9)*1.53-i*.24,Math.sin(i*2)*6)
    birds.add(bird);return bird
  })
  scene.add(birds)
  return (camera:PerspectiveCamera,clock:number)=>{
    sky.position.copy(camera.position);time.value=clock
    birds.position.copy(camera.position)
    birds.position.x+=((clock*4.3+39)%146)-68;birds.position.y+=15;birds.position.z-=54
    wings.forEach((o,i)=>o.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*Math.sin(clock*6+i*3)*.55))
  }
}
const vapor=new ShaderMaterial({
  uniforms:{time},transparent:true,depthWrite:false,side:DoubleSide,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:noise+`varying vec2 v;uniform float time;
  void main(){
    float n=layered(v*vec2(5.5,4.)-vec2(.038,.265)*time);
    float d=abs(v.x-.12-.58*v.y+(n-.5)*.226);
    float a=1.-smoothstep(.01,.054+v.y*.31,d);
    gl_FragColor=vec4(mix(vec3(.32,.294,.391),vec3(.969,.853,.778),n),a*(1.-v.y)*n*.88);
  }`
})
const plane=new PlaneGeometry(11,8)
export function chimney(){
  const m=new Mesh(plane,vapor)
  m.userData.noOutline=m.userData.keepMaterial=true
  return m
}
const top=new CylinderGeometry(.02,.5,1,16).toNonIndexed()
export function steeple(){
  return model('spire',p=>{
    const ochre=0xe9ae61,patina=0x406865
    p.b(ochre,0,6,0,7.9,12,7.9)
    for(const side of [-1,1])p.b(snow,side*3.46,6,3.92,.56,12,.66)
    for(const [y,w,h] of [[12,8.7,.57],[18,6.5,.59],[22.6,4,.47]]){
      p.b(snow,0,y,0,w,h,w);p.b(0xb06b3f,0,y-.42,0,w-.45,.27,w-.45)
      p.b(patina,0,y+.47,0,w-.71,.48,w-.71)
    }
    p.b(ochre,0,15,0,5.36,5.6,5.36)
    p.b(ochre,0,20.45,0,3.04,4.21,3.04)
    for(let i=0;i<4;i++)p.group(0,0,0,i*Math.PI/2,()=>{
      p.b(0x443849,0,14.86,2.72,1.97,3.28,.13)
      p.o(0x443849,0,16.48,2.72,1.96,1.6,.18)
      for(const s of [-1,1]){
        p.pole(snow,s*1.58,15,2.81,.51,5.38)
        p.pole(snow,s*1.15,20.41,1.55,.265,3.52)
      }
      p.o(gold,0,20.6,1.54,1.94,1.94,.24)
      p.o(0x393443,0,20.6,1.63,1.66,1.66,.18)
      p.b(snow,.144,20.84,1.747,.078,.783,.09,0,0,-.5)
      p.b(snow,-.24,20.7,1.747,.077,.61,.092,0,0,1.18)
    })
    p.part(flare,patina,0,23.81,0,3.52,1.73,3.52)
    p.o(gold,0,24.94,0,1.57,1.57,1.57)
    p.part(top,0xefbe5d,0,31,0,1.24,12,1.24)
    p.o(gold,0,36.76,0,.57,.57,.57)
    p.b(gold,0,37.61,0,.1,1.83,.1);p.b(gold,0,37.89,0,1.07,.14,.13)
  })
}
const signs=new Map<string,MeshBasicMaterial>()
const panel=new PlaneGeometry(4.91,1.02)
export function sign(n:number){
  const word=['ЧАЙНАЯ','БУЛОЧНАЯ','ЛАВКА','СБИТЕНЬ','ПЕКАРНЯ'][n%5]
  if(!signs.has(word)){
    const c=document.createElement('canvas');c.width=640;c.height=132
    const ctx=c.getContext('2d')!
    ctx.fillStyle=n%2?'#214137':'#702e21';ctx.fillRect(0,0,640,132)
    ctx.lineWidth=5;ctx.strokeStyle='#d2994e';ctx.strokeRect(7,7,626,118)
    ctx.fillStyle='#ffdf98';ctx.font='bold 78px Georgia,serif';ctx.textAlign='center'
    ctx.fillText(word,320,93,552)
    const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace
    signs.set(word,new MeshBasicMaterial({map}))
  }
  const m=new Mesh(panel,signs.get(word))
  m.userData.keepMaterial=true
  return m
}
