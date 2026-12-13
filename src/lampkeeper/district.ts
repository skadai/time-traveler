import * as T from 'three'
import type { World } from './world'
import type { Paint } from './places'

const tau=2*Math.PI, red=0xad4936, brass=0xe3ad61, ink=0x413445, stone=0xd6ad8e
const foliage=new T.IcosahedronGeometry(1,0),spire=new T.ConeGeometry(1,1,9)
const bell=new T.SphereGeometry(1,16,8,0,tau,0,Math.PI/2)
const roof=new T.CylinderGeometry(.34,1,1,4,1,false,Math.PI/4)
const round=new T.CylinderGeometry(.91,1,1,10)
const seedling=(n:number)=>()=>((n=n*16807%2147483647)/2147483647)
export function district(w:World,b:Paint){
 const random=seedling(1453)
 const pick=(colors:number[])=>colors[Math.floor(random()*colors.length)]
 const windows=[0xffcd73,0xfba252,0xe37d40,0xffdf92]
 const tree=(x:number,d:number,h:number,y=0)=>{
   b.box(x,y+h*.28,d,.29,h*.56,.29,0x5a423e)
   for(let i=0;i<3;i++){
    const a=(1-.21*i)*h*.143
    b.shape(foliage,x+.14*Math.sin(i+d),y+h*(.42+.234*i),d,a,h*.39,a,pick([0x284957,0x345251,0x274048]))
   }
 }
 const dome=(x:number,d:number,y:number,r:number)=>{
   b.shape(round,x,y+r*.68,d,r,1.4*r,r,stone)
   for(let i=0;i<12;i++){
     const a=i*tau/12
     b.box(x+r*.92*Math.sin(a),y+1.1*r,d-r*.92*Math.cos(a),r*.16,r*.39,.32,pick(windows),a,0,true)
   }
   b.shape(round,x,y+1.4*r,d,r*1.05,r*.14,r*1.05,0xc6784c)
   b.shape(bell,x,y+r*1.48,d,r*1.08,r*.84,r*1.08,0x53778b)
   b.col(x,y+r*2.43,d,.088,r*.48,brass)
   b.box(x,y+r*2.52,d,1.18,.15,.16,brass)
 }
 // A lane below the city parapet; tiled roofs recede up the hill.
 b.box(140,-2,70,280,4,640,0x80655c)
 b.box(5.9,.017,70,4.8,.048,394,0xb39377)
 for(let d=-30;d<199;d+=9){
   tree(7.67,d,5+random()*7)
   if(d%3===0){
     b.col(4.3,1.46,d,.08,3,ink); b.lamp(4.3,3,d)
     b.box(4.4,.052,d,.7,.017,.7,0xe2ba76,Math.PI/4)
   }
 }
 for(let j=0;j<17;j++){
  const x=12+j*10.6,y=Math.max(0,(j-2)*.58+Math.sin(j*.58)*1.6)
  if(j>1)b.box(x,y*.5-.01,68,10.68,y+.01,444,0x96756c)
  for(let k=-14;k<=32;k++){
   const d=k*9.2+random()*1.13, close=j<4&&k>-6&&k<23
   if(k%6===0){if(j<6)tree(x-3,d-2,6+random()*6,y);continue}
   const height=3.7+random()*(j<3?5.3:9),h=y+height
   const z=5.45+random()*2.1,a=6.2+random()*2.2
   const color=pick([0xdab590,0xf3d5a6,0xcf886c,0xd9a377,0xdac6b2,0xc68760])
   b.box(x,y+height/2,d,a,height,z,color)
   if(j>1 && (k+17*j)%13===0){
     dome(x,d,h,3.2+random()*2.3);continue
   }
   const c=pick([0xbe5740,0xab4c3e,0x8d443a,0x97404a,0xed865b,0xbc664b,0x6a5061])
   b.shape(roof,x,h+.81,d,(a+.65)*.707,1.69,(z+.65)*.707,c)
   if(!close)continue
   b.box(x,h-.11,d,a+.43,.28,z+.45,0x693e36)
   b.box(x,h+1.71,d,a*.38,.128,z*.38,0xbd724d)
   b.box(x+1.1,h+1.19,d+z*.29,.62,2.87,.72,color)
   b.box(x+1.1,h+2.61,d+z*.29,.81,.23,.96,red)
   for(let level=h-1.34;level>y+.8;level-=2.65){
    for(const s of [-1,1]){
      for(const f of [-1,1]){
       const a1=x+s*(a/2+.033),z1=d+f*(z/2+.033)
       b.box(a1,level,d+f*z*.23,.11,1.35,.86,ink)
       b.box(x+s*a*.24,level,z1,.96,1.32,.11,ink)
       if(random()>.38){
         b.box(a1+s*.067,level,d+f*z*.23,.041,1.01,.61,pick(windows),0,0,true)
         b.box(x+s*a*.24,level,z1+f*.067,.67,.96,.041,pick(windows),0,0,true)
       }
       if(j<2){
        b.box(a1+s*.094,level-.66,d+f*z*.23,.23,.14,1.06,0xffdeb4)
        b.box(a1+s*.103,level,d+f*z*.23,.052,1.13,.075,0x874432)
       }
      }
    }
    b.box(x,level-1,d,a+.21,.14,z+.21,0x92604d)
   }
   if(j<2){
     b.box(x-a/2-.039,y+1.21,d,.11,2.46,1.18,ink)
     b.box(x-a/2-.5,y+2.5,d,1.04,.12,1.58,red,0,.25)
     for(let i=0;i<4;i++){
       b.box(x,h+.19+.325*i,d,(a+.43)*(1-.134*i),.051,(z+.43)*(1-.134*i),0x914638)
     }
   }
  }
 }
 // A skyline with a recognisable domed basilica and buttressed drums.
 for(const [x,d,size] of [[53,34,8.5],[74,115,9.8],[43,180,7.4],[103,73,7.6]]){
   b.box(x,7.2,d,size*2.19,14.4,size*2.35,0xb56a4f)
   for(const s of [-1,1]){
     b.box(x+size*s,8,d,size*.4,16,size*1.8,stone)
     for(const q of [-1,1])dome(x+size*s,d+q*size,10,size*.36)
   }
   dome(x,d,13.5,size)
 }
 // Moat, choked banks, and encampment with lanes of firelight.
 b.box(-31,-.52,70,14.2,.19,600,0x356077,0,0,true)
 for(const x of [-24.7,-37.35])b.box(x,-.417,70,1.4,.015,600,0x28445c,0,0,true)
 const flicker=seedling(317)
 for(let i=0;i<750;i++){
   const x=-25.4-11.8*flicker(),d=-20+flicker()*232
   b.box(x,-.38,d,.09+.17*flicker(),.012,.32+flicker()*1.92,i%4?0x477c93:0x5d8fa9,0,0,true)
 }
 for(let k=-3;k<20;k++){
   const d=k*11+1.7
   for(let i=0;i<13;i++){
     const x=-37.8+i*.506
     b.box(x,-.34,d+flicker()*.74,.11+.15*flicker(),.01,.18+flicker()*.87,i<4?0xffbd67:i<9?0xcb8f66:0x8fa6a1,.08,0,true)
   }
   b.col(-38.8,1.57,d,.093,3.19,ink);b.lamp(-38.8,3.18,d)
   b.ball(-38.8,3.34,d,.235,.394,0xffc277,true)
 }
 b.box(-158,-2,70,240,4,630,0x665450)
 for(let i=0;i<430;i++){
  const x=-25-random()*12,d=-32+random()*244
  b.box(x,-.386,d,.092,.016,random()*1.9+.3,i%9?0x6694ae:0x99c2ce,0,0,true)
  if(i%4===0)b.shape(foliage,-22-random(),1.65,d,1.72,random()*2.03,1.24,0x515247)
  if(i%2===0)b.shape(foliage,-5-random()*10,2.1,d,.91,.33+random()*.74,.83,0x927559)
 }
 for(let i=-8;i<=28;i++){
  const d=i*8
  b.box(-18.41,7.56,d,3.11,.17,7.98,stone)
  b.box(-17.04,7.76,d,.27,.46,7.95,red)
  if(i%4===0){tree(-9,d,6.8,2);tree(-39.8,d+3,4)}
 }
 for(let k=-5;k<28;k++){
   const d=k*8.6
   if(k%3===1){
     b.col(-18.43,8.04,d,.42,.86,ink)
     b.shape(spire,-18.43,8.8,d,.32,1,.36,0xffbf61,0,0,0,true)
   }
   if(!(k%3)){
    b.col(-17.6,9.1,d,.065,3.15,ink)
    b.box(-17.58,10.09,d+.71,.13,.86,1.42,red)
    b.box(-17.5,10.09,d+.72,.04,.43,.43,brass,0,0)
   }
 }
 for(let i=0;i<38;i++){
   const x=-99-random()*80,d=-156+i*12
   b.shape(bell,x-48,-4,d,61,12+random()*18,52,pick([0x675669,0x645367,0x565069]))
 }
 for(let j=0;j<10;j++)for(let i=-11;i<=27;i++){
   const d=10.2*i+random()*3.7,x=-47-j*10+random()*2.5
   if(i%5===0||j===4)continue
   const r=2.47+random()*1.6,c=pick([0xc9a584,0xe7c499,0x9c4138,0xc2704f,0xc9b79b,0x97403b])
   if(j<4&&i>-4&&i<23){
     b.shape(round,x+.31,.019,d,r*1.19,.032,r*1.18,0x473c43)
     for(let a=0;a<6;a++){
       const u=Math.sin(a*tau/6),v=Math.cos(a*tau/6)
       b.rod(x+r*u,2,d+r*v,x+r*1.31*u,.05,d+r*1.31*v,.041,0x5c473c)
       b.rod(x,2.04+r*.91,d,x+r*1.035*u,2.06,d+r*1.035*v,.04,0xecd0a1)
     }
     b.shape(round,x,.29,d,r*1.009,.21,r*1.009,0x853e34)
     for(const a of [-1,1])b.box(x+r*.987,1.09,d+a*.61,.14,2.04,.22,0xe1b075)
   }
   b.shape(round,x,1.06,d,r,2.12,r,c)
   b.shape(spire,x,2.04+r*.46,d,r*1.06,r*.94,r*1.06,c)
   b.shape(round,x,1.97,d,r*1.025,.22,r*1.025,0x8f3d3c)
   b.box(x+r*.943,.92,d,.14,1.88,1.01,ink)
   if(i%2===0){
     b.col(x,2.66+r*.91,d,.054,1.79,brass)
     b.box(x,3.12+r*.91,d+.84,.12,.65,1.81,red)
   }
   b.box(x+r*.99,1.1,d-.36,.13,.88,.28,0xffac4a,0,0,true)
   if(j<5&&random()<.38){
     b.shape(spire,x+3,.55,d+4.5,.44,1.32,.44,0xffbb55,0,0,0,true)
     b.shape(spire,x+3.48,.47,d+4.69,.26,.89,.28,0xff8c33,0,0,0,true)
     b.shape(round,x+3,.014,d+4.5,2.46,.02,2.46,0xaa5c40)
     b.shape(round,x+3,.031,d+4.5,1.35,.05,1.35,0xe47c36)
   }
 }
 for(const {kind,x,y:d} of w.layout.props){
   if(kind==='barrel'){
     for(const h of [.092,.29,.71,.871])b.hoop(x,12+h,d,h<.2||h>.8?.422:.451,ink)
     for(let i=0;i<12;i++){
      const a=i*tau/12
      for(const s of [-1,1])b.rod(x+.472*Math.sin(a),12.48,d+.472*Math.cos(a),x+.423*Math.sin(a),12.48+s*.455,d+.423*Math.cos(a),.011,0x563b32)
     }
     for(let i=-2;i<=2;i++)b.box(x+.148*i,12.957,d,.141,.017,Math.sqrt(.16-(.148*i)**2)*2,i%2?0x805337:0x946445)
   }else if(kind==='crate'){
     for(const s of [-1,1]){
       for(let j=-2;j<=2;j++){
         b.box(x+.452*s,12.412+j*.142,d,.035,.136,.89,j%2?0x935937:0xb47043)
         b.box(x,12.412+j*.142,d+s*.452,.89,.136,.035,j%2?0x965639:0xb8774f)
       }
       for(const k of [-1,1]){
         b.box(x+s*.412,12.41,d+.412*k,.126,.82,.128,0xd8985e)
         b.box(x+s*.469,12.41+k*.34,d,.074,.124,.924,0xe19e61)
         b.box(x,12.41+k*.34,d+s*.469,.924,.124,.074,0xe19e61)
         b.box(x+s*.42,12.83,d,.117,.071,.93,0x99603e)
       }
       b.box(x,12.405,d+s*.486,.949,.098,.078,0xca844f,0,.659)
       b.rod(x+s*.483,12.087,d-.34,x+s*.483,12.719,d+.34,.057,0xc98550)
     }
   }else if(kind==='brazier'){
    for(const side of [-1,1]){
     b.rod(x+.26*side,12,d,x,12.83,d,.055,ink)
     b.rod(x,12,d+.26*side,x,12.83,d,.055,ink)
    }
    for(let i=0;i<7;i++)b.shape(spire,x+random()*.38-.19,13.24+random()*.23,d+random()*.32-.16,.09,.32+random()*.51,.12,i%2?0xffbd59:0xff9f43,0,0,.27*Math.sin(i),true)
    b.col(x,12.85,d,.115,.24,brass)
   }
 }
 for(const d of [28,78,128]){
   for(const s of [-1,1]){
     b.col(s*1.84,13.27,d+2.32*s,.042,2.48,brass)
     b.lamp(s*1.84,14.5,d+2.32*s)
     if(s<0)for(const u of [-1,1]){
       const y=d+u*5.33
       b.box(-4.9,15.47,y,1.28,4.46,.067,0x862534)
       for(const dx of [-.553,.553])b.box(-4.9+dx,15.47,y+.044*u,.048,4.46,.051,brass)
       b.box(-4.9,15.58,y+.066*u,.61,.61,.051,brass,0,.785)
       b.box(-4.9,15.58,y+.091*u,.37,.37,.051,red,0,.785)
       b.box(-4.9,17.77,y,1.65,.1,.15,brass)
     }
   }
 }
 for(const x of [-2,2]){
  for(let d=0;d<150;d+=.91){
    b.box(x+.326*Math.sign(x),12.013,d,.31,.018,.894,0x836a62)
    if(d>2&&d<150&&random()<.33){
     b.shape(foliage,x,12.036,d,.07,.038,.102,0x886350)
    }
  }
 }
 b.finish()
}
