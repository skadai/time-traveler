import * as T from 'three'

export const wash=`
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float noiseAt(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
// World-space paint follows the exact street centreline in ride.ts. Attenuate
// small marks with projection footprint, so a distant rut becomes a wash of colour.
const snow=`
vec2 p=world.xz;
float d=-p.y;
float x=p.x-(9.*sin(d/39.)+4.5*sin(d/23.)+8.*sin(d/82.));
float dx=max(.001,fwidth(x));
float footprint=max(dx,fwidth(d));
float nearInk=1.-smoothstep(.042,.21,footprint);
float grain=mix(.5,noiseAt(p*38.),1.-smoothstep(.013,.067,footprint));
float dust=mix(.5,noiseAt(p*9.4),nearInk);
float pack=noiseAt(p*vec2(3.5,1.9))*.71+.29*dust;
float lumps=noiseAt(p*vec2(1.32,.86)+pack*.46);
float soft=noiseAt(p*vec2(.76,.37)+lumps*.63);
float street=smoothstep(24.,57.,d)*(1.-smoothstep(1148.,1187.,d));
float bank=street*smoothstep(4.1,7.7,abs(x)+soft*1.67);
float footpath=smoothstep(7.1,7.6,abs(x))*(1.-smoothstep(8.5,9.7,abs(x)));
float wall=smoothstep(8.,10.7,abs(x)+lumps*.63);
float n=.32*pack+.48*soft+.20*dust;
vec3 shade=vec3(.56,.653,.798), lightSnow=vec3(1.,.975,.922);
vec3 c=mix(shade,lightSnow,smoothstep(.2,.76,n));
c*=1.+.139*(grain-.5)+.114*(pack-.5)+.081*(dust-.5);
c*=1.-street*(.21*footpath+.42*wall);
vec3 fresh=c;
// Staggered, rounded paving stones appear only in breaks in the bank.
float roadside=abs(x)+.32*(lumps-.5);
float worn=smoothstep(4.12,5.68,roadside)*(1.-smoothstep(6.47,7.26,roadside));
vec2 tile=vec2(abs(x)*2.82,d*4.66)+vec2(pack,lumps)*.17;
tile.x+=.5*mod(floor(tile.y),2.);
vec2 cell=abs(fract(tile)-.5);
float bed=hash(floor(tile));
float stone=length(pow(cell,vec2(3.)))*4.;
vec3 paving=mix(vec3(.27,.251,.26),vec3(.607,.51,.447),bed);
paving*=1.-.43*smoothstep(.236,.43,stone);
paving+=.135*(1.-smoothstep(.031,.087,abs(stone-.235)))*smoothstep(.44,.74,fract(tile.y));
float thaw=worn*smoothstep(.34,.626,.44*pack+.56*lumps+.12*(bed-.5));
c=mix(c,paving,.81*thaw*nearInk);
c*=1.-.11*bank*(1.-smoothstep(.02,.27,abs(roadside-6.05)));
for(int i=0;i<3;i++){
 float k=float(i);
 float a=x+(k-1.)*3.32+.19*sin(.24*d+2.1*k)+.27*sin(.44*k+.13*d);
 float t=abs(a)-.807+.027*sin(1.62*d+k)+.116*(pack-.5);
 float edge=abs(t);
 float width=.036+.046*pack;
 float cut=1.-smoothstep(width,width+.072+dx,edge);
 float trough=1.-smoothstep(.06,.43+dx,edge);
 float wear=smoothstep(.18,.78,pack+.29*(lumps-.5));
 float rim=1.-smoothstep(.024,.092+dx,abs(t-.161));
 c*=1.-trough*(.063+.13*wear);
 vec3 slush=mix(vec3(.493,.544,.652),vec3(.401,.351,.344),wear);
 c=mix(c,slush,(.39+.48*wear)*cut);
 c+=rim*(.082+.141*pack)*vec3(1.,.948,.801);
 // Staggered horseshoes in the softer strip between the runners.
 float stride=(d+k)*1.79, beat=floor(stride);
 float seed=hash(vec2(beat,k));
 float side=mod(beat,2.)*2.-1.;
 vec2 q=vec2(a-side*(.119+.17*seed),(fract(stride)-.5)*.558);
 q.x+=q.y*(.32*seed-.16);
 float shoe=length(q*vec2(1.13,.91))+.024*(dust-.5);
 float impression=(1.-smoothstep(.062,.106,shoe))*smoothstep(-.085,-.04,q.y);
 float toe=1.-smoothstep(.009,.031,abs(.065-shoe));
 c*=1.-nearInk*impression*(.066+.255*toe)*(.4+.6*seed);
}
c=mix(fresh,c,street);
diffuseColor.rgb*=c;
`
type Surface='snow'|'plaster'|'rig'|'detail'|'glass'
export function pigment(kind:Surface,color=0xffffff,vertexColors=true) {
 const mat=new T.MeshLambertMaterial({color,vertexColors})
 mat.customProgramCacheKey=()=>kind
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 world; varying vec3 local;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   local=position;
   vec4 wp=vec4(position,1.);
   #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;
   #endif
   world=(modelMatrix*wp).xyz;`)
  shader.fragmentShader='varying vec3 world; varying vec3 local;\n'+wash+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    ${kind==='snow'?snow:`
      vec2 p=local.xy+local.z*vec2(.42,.73);
      float grain=noiseAt(p*103.);
      float stain=.41*noiseAt(p*vec2(1.56,3.9))+.32*noiseAt(p*12.)+.27*grain;
      diffuseColor.rgb*=1.+(stain-.5)*.38+(grain-.5)*.117;
      ${kind==='plaster'?'diffuseColor.rgb*=.55+.45*smoothstep(.1,3.1,world.y+stain*.78);':''}
      ${kind==='glass'?`
        vec3 col=diffuseColor.rgb;
        if(col.r>col.b*5. && col.g>col.b*3. && col.g>col.r*.22 && col.g<col.r*.56){
          totalEmissiveRadiance+=vec3(1.36,.447,.095)*(.89+.16*stain);
        }`:''}
    `}
   `).replace('#include <opaque_fragment>',`
     ${kind==='rig'?`
      float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
      float rim=smoothstep(-.12,.88,dot(normal,normalize(mat3(viewMatrix)*vec3(-.48,.35,-1.))));
      outgoingLight+=edge*(rim*vec3(.45,.229,.085)+vec3(.024,.034,.053));
      outgoingLight+=diffuseColor.rgb*.16;`:''}
     #include <opaque_fragment>`)
 }
 return mat
}
