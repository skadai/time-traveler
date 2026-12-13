import * as T from 'three'

// Independent channels for the two slope components, cloud density and
// fine wind streaks. Mipmaps average the short waves towards the horizon.
export function noiseTile(){
 const bytes=new Uint8Array(256*256*4)
 let seed=7307
 for(let i=0;i<bytes.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   bytes[i]=seed>>>24
 }
 const tex=new T.DataTexture(bytes,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.needsUpdate=true
 return tex
}

export const bayLight=/* glsl */`
varying vec3 ray;
uniform vec3 lens,solar;
uniform float time,evening,night,tide,inlet;
uniform sampler2D port,noiseMap;

float soft(vec2 p){
 vec2 cell=floor(p),u=fract(p);
 return texture2D(noiseMap,(cell+.5+u*u*(3.-2.*u))/256.).b;
}
float cloud(vec2 p){
 mat2 r=mat2(1.62,1.22,-1.22,1.62);
 float a=.48*soft(p);
 p=r*p+17.2;a+=.26*soft(p);
 p=r*p-35.1;a+=.139*soft(p);
 p=r*p+22.7;a+=.073*soft(p);
 p=r*p-6.5;a+=.038*soft(p);
 return a;
}
vec3 atmosphere(vec3 d,float h,float dist){
 float gold=exp(-3.1*dist);
 vec3 top=mix(vec3(.061,.306,.56),vec3(.188,.139,.338),evening);
 vec3 low=mix(vec3(1.,.786,.535),vec3(1.,.403,.178),evening);
 vec3 air=mix(low,top,1.-exp(-max(h,0.)*5.4));
 vec3 dusk=mix(vec3(.123,.064,.183),vec3(.009,.017,.074),smoothstep(.0,.42,h));
 air+=vec3(1.,.55,.215)*gold*.8;
 air=mix(air,dusk,night);
 if(h>.015){
   // Look through two different altitudes. A low, uneven sunward edge
   // catches light before the denser inner folds and the cool underside.
   vec2 drift=vec2(-.0061,.002)*time;
   vec2 uv=d.xz*vec2(2.45,3.6)/(h+.225)+drift;
   float veil=cloud(d.xz*vec2(1.2,4.6)/(h+.21)-drift*.43+71.3);
   uv+=vec2(veil-.5,soft(uv*.8)-.5)*.64;
   float n=cloud(uv);
   float thickness=n-.49+.098*(veil-.5)-.097*smoothstep(.31,.62,h);
   float density=smoothstep(-.055,.092,thickness)*smoothstep(.02,.117,h);
   float rim=cloud(uv+normalize(solar.xz)*.24+vec2(.08,-.07));
   float light=clamp(.66+2.1*(n-rim)-thickness*2.7+.22*veil,0.,1.);
   vec3 shade=mix(vec3(.295,.423,.579),vec3(.304,.153,.273),evening);
   vec3 bright=mix(vec3(1.,.954,.859),vec3(1.,.559,.353),evening);
   vec3 vapor=mix(shade,bright,light);
   vapor+=vec3(.96,.43,.134)*gold*(1.4-light);
   vapor=mix(vapor,dusk*1.43,night);
   float cirrus=smoothstep(.53,.76,veil)*.37*smoothstep(.06,.29,h);
   air=mix(air,mix(bright,dusk*1.6,night),cirrus);
   air=mix(air,vapor,density*.91);
 }
 float glow=.39*exp(-dist*10.)+.29*exp(-dist*28.);
 air+=vec3(1.,.53,.16)*glow*(1.-night);
 return mix(air,vec3(1.,.989,.854), (1.-smoothstep(.029,.031,dist))*(1.-night));
}
vec4 city(float az,float elevation){
 vec4 c=texture2D(port,vec2(az,clamp(elevation*2.55+.088,.0,.999)));
 float lamps=step(.83,c.r)*step(.48,c.g)*step(c.b,.22);
 vec3 unlit=mix(c.rgb,vec3(.36,.4,.475),.83*lamps);
 vec3 lit=mix(c.rgb*vec3(.106,.126,.268),vec3(1.,.597,.14),lamps);
 return vec4(mix(unlit,lit,night),c.a);
}
vec3 bay(vec3 d,float h,float az,float eyeHeight){
 // Ray-plane intersection, in metres. Wave crests remain anchored as the
 // rider changes speed or turns towards the island. Only wind advects them.
 float range=eyeHeight/max(-h,.001);
 vec2 pos=lens.xz+d.xz*range;
 vec2 p=mat2(.79,.613,-.613,.79)*pos;
 vec2 a=texture2D(noiseMap,(p*vec2(.57,1.73)+time*vec2(.17,-.76))/256.).rg-.5;
 vec2 b=texture2D(noiseMap,(p*vec2(1.48,5.6)+a*.7-time*vec2(.1,1.29))/256.).ab-.5;
 vec2 c=texture2D(noiseMap,(p*vec2(4.3,16.7)+b*.64+time*vec2(-.38,2.25))/256.).gr-.5;
 vec2 chop=a*.53+b*.61+c*.51;
 float farWater=smoothstep(25.,99.,range);
 vec2 small=texture2D(noiseMap,vec2(az*4.,h*3.72)+vec2(time*.001,-time*.027)).ra-.5;
 chop=mix(chop+small*.16,small*vec2(.4,.32),farWater);
 // Broad swells cross the short wave train. Keep glitter stretched
 // across the line of sight even when looking along the shore.
 vec2 ruffled=texture2D(noiseMap,vec2(az*3.3,range*.013-time*.003)).rg-.5;
 chop=mix(chop,ruffled,.29*(1.-farWater));
 vec2 reflected=vec2(az+chop.x*.012,-h+chop.y*.154);
 vec4 buildings=city(reflected.x,abs(reflected.y));
 float alignment=dot(normalize(d.xz),normalize(solar.xz));
 float sunward=exp(-max(0.,1.-alignment)*10.);
 float streak=exp(-max(0.,1.-alignment)*64.);
 float grazing=1.-smoothstep(.01,.43,-h);
 vec3 deep=mix(vec3(.029,.152,.204),vec3(.071,.103,.218),evening);
 vec3 shallows=mix(vec3(.094,.401,.462),vec3(.373,.274,.381),evening);
 vec3 body=mix(deep,shallows,clamp(.29+.37*grazing+.73*chop.y+.19*chop.x,0.,1.));
 body=mix(body,vec3(.012,.035,.089)*(1.+chop.y),night);
 vec3 light=mix(vec3(1.,.761,.413),vec3(1.,.412,.166),evening);
 vec3 mirror=mix(vec3(.411,.683,.758),vec3(.771,.39,.358),evening);
 mirror=mix(mirror,vec3(.078,.06,.178),night);
 mirror=mix(mirror,buildings.rgb,.78*buildings.a);
 vec3 col=mix(body,mirror,grazing*.52);
 col+=light*sunward*(.072+.07*grazing)*(1.-night);
 float grain=chop.y+.32*chop.x+small.y*.16;
 float flash=smoothstep(.16,.55,grain+streak*.105);
 col+=light*(1.-night)*(.048+sunward*.25+streak*.96)*flash;
 col+=light*streak*farWater*.17*(1.-night);
 col+=vec3(1.,.93,.73)*smoothstep(.36,.51,grain)*(.12+streak)*(1.-night);
 // Mute the sky under the bridge and break its reflected arch into short strokes.
 float along=(-pos.x-3.25)/29.4;
 if(along>-.1&&along<1.16&&abs(pos.y-inlet)<12.){
   float z=pos.y-inlet;
   float span=smoothstep(-.1,.025,along)*(1.-smoothstep(.974,1.16,along));
   float arch=sin(3.14159*clamp(along,0.,1.));
   float shadow=1.-smoothstep(1.,3.9,abs(z-.4+chop.y*.9));
   col*=1.-span*shadow*.51;
   float edge=abs(abs(z+chop.x*.96+chop.y*.78)-1.35-2.86*arch);
   col=mix(col,vec3(.49,.113,.055),.43*span*(1.-smoothstep(.04,.58,edge))*(1.-night));
 }
 return col;
}
void main(){
 vec3 d=normalize(ray);
 float eyeHeight=max(.45,lens.y-tide);
 float h=d.y+.007+eyeHeight*.0011;
 float az=atan(d.x,-d.z)*.15915494+.5;
 float dist=distance(d,solar);
 vec3 col;
 if(h<0.){
   col=bay(d,h,az,eyeHeight);
 }else{
   col=atmosphere(d,h,dist);
   if(h<.357){
     vec4 skyline=city(az,h);
     vec3 haze=mix(vec3(.839,.707,.632),vec3(.958,.477,.282),evening);
     vec3 tower=mix(skyline.rgb,haze,(.23+.14*exp(-h*13.))*(1.-night));
     tower+=vec3(.97,.412,.139)*(1.-night)*exp(-dist*6.6);
     col=mix(col,tower,skyline.a);
   }
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
