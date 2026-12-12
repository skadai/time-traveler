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
const snow=`
vec2 p=world.xz;
float d=-p.y;
float x=p.x-(9.*sin(d/39.)+4.5*sin(d/23.)+8.*sin(d/82.));
float grit=noiseAt(p*56.);
float flakes=noiseAt(p*12.)*.65+.35*grit;
float pack=noiseAt(p*vec2(3.5,1.9))*.68+.32*flakes;
float lumps=noiseAt(p*vec2(1.32,.86)+pack*.46);
float soft=noiseAt(p*vec2(.76,.37)+lumps*.63);
float street=smoothstep(24.,57.,d)*(1.-smoothstep(1148.,1187.,d));
float bank=street*smoothstep(4.1,7.7,abs(x)+soft*1.67);
float footpath=smoothstep(7.1,7.6,abs(x))*(1.-smoothstep(8.5,9.7,abs(x)));
float wall=smoothstep(8.,10.7,abs(x)+lumps*.63);
float n=.32*pack+.42*soft+.26*flakes;
vec3 c=mix(vec3(.59,.675,.785),vec3(1.,.995,.98),smoothstep(.28,.74,n));
c*=1.+.23*(grit-.5)+.2*(pack-.5);
c=mix(c,vec3(.47,.435,.435)*(.7+.67*n),bank*smoothstep(.41,.67,n)*.81);
c*=1.-street*(.29*footpath+.47*wall);
float verge=abs(abs(x)+lumps*.21-6.);
c*=1.-street*.23*(1.-smoothstep(.04,.22,verge));
vec3 clearSnow=c;
for(int i=0;i<3;i++){
 float k=float(i);
 float a=x+(k-1.)*3.32+.19*sin(.24*d+2.1*k)+.27*sin(.44*k+.13*d);
 float t=abs(a)-.807+.036*sin(1.62*d+k)+.14*(pack-.5);
 float edge=abs(t);
 float w=.053+.038*pack;
 float track=(1.-smoothstep(w,w+.056,edge))*(.59+.36*flakes);
 c=mix(c,vec3(.341,.339,.382)+.25*n,track);
 c*=1.-(1.-smoothstep(.098,.49,edge))*(.08+.26*pack);
 c+=vec3(.17,.159,.12)*(1.-smoothstep(.012,.069,abs(t-.135)));
 float j=floor((d+k)*1.75);
 vec2 boot=vec2((a-.14*sign(fract(j*.5)-.2)+.27*(hash(vec2(j,k))-.5))*.94,(fract((d+k)*1.75)-.5)*.36);
 float printMark=1.-smoothstep(.043,.092,length(boot)+.076*(grit-.5));
 c*=1.-printMark*(.16+.4*hash(vec2(k+2.,j)));
}
c=mix(clearSnow,c,street);
c+=vec3(.37)*step(.944,grit)*smoothstep(.5,.82,flakes);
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
