import {riverM} from './bridge'
import * as T from 'three'
import {bayLight,noiseTile} from './weather'
import {clamp,LIMIT,height,SCALE} from './ride'
// A continuous, wrapped pen drawing around the bay. Day and night share one
// set of roofs. The gold pixels are windows and have their own light curve.
export function ink(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
 const b=document.createElement('canvas');b.width=w;b.height=h
 draw(b.getContext('2d')!)
 const t=new T.CanvasTexture(b);t.colorSpace=T.SRGBColorSpace
 return t
}
function qianhai(){
 let seed=1992
 const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pic=ink(4096,512,c=>{
   const fill=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
   function shape(col:string,pts:number[][]){
     c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
     c.fillStyle=col;c.fill()
   }
   // The outline and lit side of each tower are separate brush strokes.
   for(let layer=0;layer<3;layer++){
     for(let x=-12;x<4096;){
       const d=1+layer*.45,w=(5+roll()*17)*d
       const u=x/4096*Math.PI*2
       const bunch=.45+.21*Math.cos(u*13)+.2*Math.sin(u*23)+.14*Math.cos(u*7)
       const h=8+(29+roll()*78)*bunch*(layer===1?1.8:.72)
       const y=468-h
       const a=['#d5b4a6','#967d87','#606886'][layer],b=['#fbd49f','#e4ac8e','#978498'][layer]
       fill(a,x,y,w,h+5);fill(b,x,y,w*.21,h)
       fill('#514c69',x+w-1,y,1,h);fill('#fed191',x,y,w,1.4)
       if(roll()>.6)fill(a,x+.18*w,y-5,w*.58,5)
       if(h>94){
         shape(a,[[x,y],[x+w*.15,y-17],[x+w*.78,y-12],[x+w,y]])
         fill('#775575',x+w*.47,y-25,1,19)
       }
       for(let j=0;j<w-4;j+=5){
         for(let i=4;i<h-3;i+=6){
           fill(roll()>.66?'#ffdd54':'#797292',x+2+j,y+i,2.1,2.7)
         }
       }
       x+=w+roll()*6
     }
   }
   // Signature stepped towers of the waterfront.
   for(const mid of [425,1140,1650,2860,3390,3800]){
     const k=roll()*.42+.63
     c.save();c.translate(mid,466);c.scale(k,k)
     for(const [x,h,w] of [[-75,168,39],[-33,286,55],[28,208,43],[76,124,46]]){
       const a=roll()*26
       shape('#344969',[[x,0],[x+4,-h],[x+w,-h-a],[x+w+5,0]])
       shape('#bd8680',[[x+2,0],[x+6,-h],[x+w*.32,-h-a*.26],[x+w*.32,0]])
       for(let n=3;n<w-4;n+=4)fill('#6b7791',x+n+3,-h+3,n%3?.94:2,h-2)
       fill('#ffd6ab',x+3,-h,2,h)
       for(let i=7;i<h;i+=7)for(let j=8;j<w;j+=5)if(roll()>.67)fill('#ffdf51',x+j,-i,3,2)
     }
     c.restore()
   }
   fill('#534763',0,465,4096,47)
   fill('#efb280',0,467,4096,2)
   for(let x=0;x<4096;x+=7)fill('#ffda46',x,463,2,3)
 })
 pic.wrapS=T.RepeatWrapping
 return pic
}
export function seaside(scene:T.Scene){
 const time={value:0},evening={value:0},night={value:0},tide={value:0}
 const lens={value:new T.Vector3()},solar={value:new T.Vector3()}
 const sky=new T.Mesh(new T.SphereGeometry(367,48,22),new T.ShaderMaterial({
   uniforms:{time,evening,night,tide,lens,solar,port:{value:qianhai()},noiseMap:{value:noiseTile()},
     inlet:{value:-riverM/SCALE}},
   side:T.BackSide,depthWrite:false,depthTest:false,
   vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:bayLight
 }))
 sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky)
 return (camera:T.Camera,t:number,minutes:number,end:number,m:number)=>{
   time.value=t
   const f=minutes/LIMIT
   evening.value=clamp((f-.58)*3.6)
   const afterSunset=85*f-70
   night.value=clamp(.53*clamp(afterSunset/5)+.32*clamp(afterSunset/15)+end)
   tide.value=height(m)-1.2
   solar.value.set(-.715,.246-.188*f,-.72).normalize()
   sky.position.copy(camera.position);lens.value.copy(camera.position)
 }
}
