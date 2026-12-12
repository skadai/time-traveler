import { TorusGeometry } from 'three'
import type { Kind } from './ride'
import { model, Paint, round, flare, low, roof, band, amber, gold, dark, ink, pine, snow, stone, wood, leather } from './paint'
import { npc } from './people'
export { model, npc }
const fronts=[0xf0c076,0xe89c77,0xd7ad87,0xe1cc98,0xbac6c6,0xc88168,0x95b9ae]
export function facade(n:number,palace=false){
  return model('front'+n+palace,p=>{
    const c=palace?0x77aaa6:fronts[n%fronts.length],width=23.9
    const levels=palace?3:2+n%3,h=levels*3.1+1
    p.b(c,0,h/2,-4,width,h,8)
    p.b(stone,0,.48,.05,width,.96,.25)
    for(const s of [-1,1]) for(let k=0;k<levels;k++){
      for(const z of [-1.8,-4,-6.2]){
        p.b(snow,s*11.97,2.18+k*3.1,z,.17,2.25,1.44)
        p.b(0x57596a,s*12.08,2.18+k*3.1,z,.1,1.96,1.2)
        p.b(stone,s*12.17,2.31+k*3.1,z,.06,.09,1.21)
      }
    }
    p.b(0x55546a,0,h+.62,-4,width,1.3,8)
    for(const side of [-1,1]){
      p.b(snow,0,h+1.27,-4+side*2.1,24,.26,4.48,.24*side)
      p.b(leather,side*7,h+1.66,-3,1,2,.97)
      p.b(snow,side*7,h+2.64,-3,1.19,.19,1.12)
    }
    for(let i=0;i<=levels;i++){
      const y=.79+3.1*i
      p.b(snow,0,y,.13,width,.18,.39)
      p.b(0xb48d73,0,y-.14,.08,width,.08,.32)
    }
    for(let j=-4;j<=4;j++){
      const x=j*2.56
      if(palace||j===-4||j===4||j===-1||j===1){
        const col=x-1.22
        p.pole(snow,col,h*.52,.13,palace?.44:.24,h*.95)
        for(const y of [1,h-.6])p.b(palace?gold:snow,col,y,.22,.58,.35,.6)
        if(palace){
          p.b(snow,col,h+.4,.05,.65,1,.5)
          p.part(flare,stone,col,h+1.4,0,.58,1.2,.55)
          p.o(stone,col,h+2.13,0,.39,.47,.39)
        }
      }
      for(let k=0;k<levels;k++){
        const y=k*3.1+2.19, door=k===0&&j===0
        const glass=(j*5+n+k*4)%7===0?0xffc469:0x4c5466
        p.b(snow,x,y,.09,1.55,2.38,.19)
        p.b(door?leather:glass,x,y-(door?.59:0),.212,1.26,door?3.15:1.97,.1)
        p.b(door?wood:stone,x,y,.28,.075,2,.06)
        p.b(stone,x,y+.29,.28,1.27,.085,.07)
        p.b(snow,x,y+1.2,.2,1.75,.16,.37)
        if(k===1 && (palace||j%2===0))for(const s of [-1,1])p.b(snow,x+s*.4,y+1.45,.26,.96,.14,.33,0,0,-s*.41)
      }
    }
    p.b(snow,0,h+.05,.14,24,.24,.75)
    if(palace){
      p.b(snow,0,h+.74,.24,8,.24,1)
      for(const s of [-1,1])p.b(snow,s*2,h+1.29,.28,4.32,.26,.86,0,0,-s*.29)
      p.o(gold,0,h+1.26,.65,1.22,.94,.34)
    }
  })
}
export function church(n:number){
  return model('church'+n,p=>{
    p.b(0xf0c77e,0,5,0,15,10,11)
    p.b(snow,0,10,0,16,.58,12)
    for(let i=-3;i<=3;i++){
      p.b(0xa97e52,i*1.88,4.13,5.54,1.11,7.38,.32)
      p.b(i===0?leather:0x45465d,i*1.88,4.14,5.74,.84,7.21,.14)
      p.b(0xdeb481,i*1.88,5.09,5.83,.94,.11,.12)
      p.b(0xdeb481,i*1.88,4.21,5.82,.08,6.9,.1)
    }
    for(let i=0;i<12;i++)p.group(0,0,0,i*Math.PI/6,()=>{
      p.b(0x4c5263,0,13.25,3,.51,3.4,.14)
      p.b(gold,0,15.02,3,.64,.12,.16)
      p.pole(0xf4ddaf,.68,13.22,2.97,.23,4.41)
    })
    for(const x of [-5,0,5]){
      const y=x?12:16
      p.pole(snow,x,(y+9)/2,0,x?3:6,y-9)
      p.pole(amber,x,y,0,x?3.5:6.4,.44)
      p.o(x?pine:n?0x4a8775:gold,x,y+.85,0,x?3.3:6.6,x?3.7:6.2,x?3.3:6.6)
      p.pole(gold,x,y+3.5,0,.23,4)
      p.o(gold,x,y+4.06,0,.83,.83,.83)
      p.b(gold,x,y+4.91,0,1.25,.17,.19)
    }
    for(let i=-3;i<=3;i++){
      p.pole(snow,i*1.87,4.7,5.6,.73,9.3)
      p.b(snow,i*1.87,9.3,5.7,1.04,.72,1.16)
    }
    for(const s of [-1,1])p.b(snow,s*3.5,10.7,5.72,7.5,.46,1.52,0,0,-s*.27)
  })
}
export function column(){
  return model('angel',p=>{
    for(let i=0;i<4;i++)p.b(i%2?stone:snow,0,.3+i*.52,0,7-i,.62,7-i)
    p.b(0x63515b,0,3.75,0,3.9,3.45,3.9)
    p.pole(0xa66d60,0,14,0,2.23,18)
    for(const y of [5.45,6,22.75,23.2])p.pole(0x534448,0,y,0,2.78,.45)
    p.part(flare,pine,0,24.66,0,1.15,2.55,1.15)
    p.o(pine,0,26,0,.65,.73,.65)
    for(const i of [-1,1])p.b(pine,i*.65,25.48,-.35,.56,2.11,.45,0,0,-i*.42)
    p.pole(pine,1.13,25.6,0,.15,4.52);p.b(pine,1.13,26.8,0,1.6,.14,.15)
  })
}
export function street(n:number,bridge=false,river=false){
  return model('street'+n+bridge+river,p=>{
    const side=n%2?1:-1
    for(const s of [-1,1]){
      const x=s*7.5

      p.b(bridge?0x8d4544:stone,x,.115,0,.52,.24,24)
      p.b(snow,x,.254,0,.56,.09,24)
      if(bridge) {
        for(const y of [.52,1.28])p.b(0x853e3c,x,y,0,.18,.14,24)
        for(let j=-12;j<12;j++){
          p.b(0x863b3a,x,.8,j,.1,1,.1)
          p.b(0xb04d3f,x,.87,j+.5,.095,1.18,.095,.88)
        }
      }
      for(let i=0;i<8;i++){
        p.part(low,i%3===0?0xd6d2e6:0xfff5e4,x+s*.68,.077,i*3-10.5,1.54+Math.sin(i+n)*.5,.3+.25*Math.sin(i*7+n),4.6)
      }
    }
    if(river){
      for(let j=0;j<12;j++){
        const x=6.96*Math.sin(j*1.34+n)
        p.b(0xd7e9f3,x,.032,j*1.95-10.5,.047,.015,1.79,0,.77*Math.sin(j*2.62))
        p.b(0xcee0f0,x+.39,.035,j*1.94-10.3,.042,.015,1,0,-.7)
      }
      return
    }
    for(let i=0;i<22;i++){
      p.b(0xc2bfd1,side*(6.14+.21*(i%2)),.016,i-11,.17,.008,.34,0,i%2?.22:-.22)
      const x=5.9*Math.sin(n*47+i*2.81)
      p.b(0xfdf7e8,x,.018,i-10.8,.13,.018,.08)
    }
  })
}
export function stall(n:number){
  return model('stall'+n,p=>{
    const c=[0x9f4636,pine,0x995932][n%3]
    p.b(wood,0,.56,0,4.5,1.12,2)
    for(let i=-5;i<=5;i++){
      p.b(i%2?c:snow,i*.43,2.7,0,.43,.135,3.26,.15)
      p.b(i%2?c:snow,i*.43,2.34,1.59,.43,.34,.13)
      p.b(0x724538,i*.396,.61,1,.048,.93,.04)
      p.o(i%3?amber:0xb94128,i*.354,1.24,.56,.38,.34,.32)
    }
    for(const s of [-1,1])p.pole(wood,s*2.04,1.44,.88,.115,2.88)
    p.b(leather,0,1.08,1,4.59,.16,.22)

  })
}
export function timberSledge(){
  return model('logs-on-sledge',p=>{
    for(const s of [-1,1]){
      p.b(leather,s*.71,.13,0,.14,.17,3.13)
      p.b(wood,s*.71,.37,1.55,.14,.13,.76,-.74)
      p.b(wood,s*.83,.72,.1,.12,.29,2.63)
    }
    p.b(wood,0,.42,0,1.82,.32,2.8)
    for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
      const x=(i-2+j*.5)*.322,y=.735+j*.272
      p.part(round,i%2?0x9c6240:0x754226,x,y,0,.316,2.65,.316,Math.PI/2)
      p.part(round,0xe0ae72,x,y,1.341,.252,.056,.252,Math.PI/2)
      p.part(round,0xab713c,x,y,1.375,.16,.027,.16,Math.PI/2)
      if(j===2)p.b(snow,x,y+.156,0,.26,.068,2.41)
    }
    for(const z of [-.84,.84])p.b(leather,0,1.485,z,1.2,.071,.1)
  })
}
export function object(k:Kind){
  if(k==='citizen'||k==='student')return npc(1,k)
  return model(k,p=>{
    p.shadow(0,0,2.4,1.42)
    if(k==='order'){
      p.b(0xc12d22,0,.6,0,1.17,.85,.075,0,0,-.09)
      p.b(0xffedc8,0,.63,.05,1.1,.75,.08,0,0,-.09)
      for(const i of [-1,1])p.b(0x954631,.25*i,.78,.102,.66,.028,.026,0,0,i*.54-.09)
      p.part(round,0xc72820,0,.585,.12,.37,.078,.37,Math.PI/2)
      p.part(band,gold,0,.59,.177,.25,.25,.12)
      p.b(0xc92f21,.08,.27,0,.19,.5,.04,0,0,.18)
    }else if(k==='coin'){
      p.part(round,0xe1e9ef,0,.66,0,.78,.13,.78,Math.PI/2)
      p.part(band,0x8e7248,0,.66,.07,.71,.71,.23)
      p.b(0x655639,-.06,.65,.09,.044,.42,.05)
      p.part(band,0x655639,.038,.756,.1,.24,.218,.15)
      p.b(0x655639,0,.56,.095,.27,.04,.04)
    }else if(k==='sledge'){
      for(const s of [-1,1]){
        p.b(leather,s*.71,.13,0,.14,.17,3.13)
        p.b(wood,s*.71,.37,-1.55,.14,.13,.76,.74)
        p.b(wood,s*.83,.72,.1,.12,.29,2.63)
      }
      p.b(wood,0,.42,0,1.82,.32,2.8)
      for(const d of [-.57,.57]){
        p.pole(wood,0,1.14,d,.99,1.23)
        for(const y of [.78,1.57])p.pole(dark,0,y,d,1.02,.109)
        p.pole(snow,0,1.77,d,1,.06)
      }
    }else if(k==='log'){
      for(let i=0;i<3;i++){
        const y=i===2?.49:.18,z=i===0?-.17:i===1?.17:0
        p.part(round,wood,0,y,z,.347,3.24,.347,0,0,Math.PI/2)
        for(const s of [-1,1])p.part(round,leather,s*1.18,y,z,.38,.16,.38,0,0,Math.PI/2)
      }
      p.b(snow,0,.665,0,3.27,.068,.22)
    }else if(k==='crack'){
      for(let i=-3;i<=3;i++){
        p.b(0x47658a,i*.61,.043,(i%2)*.17,.86,.04,.22,0,i%2?.42:-.42)
        p.b(0x8bc0d1,i*.61,.047,(i%2)*.17+.27,.8,.04,.11,0,i%2?.42:-.42)
      }
    }else if(k==='shoe'){
      // Tilt a small horseshoe on its leather display, clear of the slush.
      p.o(0xf7eee0,0,.08,0,.96,.22,.61)
      p.b(leather,0,.24,0,.48,.36,.12,-.14)
      p.part(new TorusGeometry(.185,.045,6,20,4.8).toNonIndexed(),gold,0,.39,.095,1,1.2,1,-.14,0,2.31)
      for(const i of [-1,1])p.b(0xffdf86,i*.147,.568,.079,.102,.071,.088)
    }else if(k==='tea'){
      p.pole(wood,0,.278,0,.52,.55)
      p.pole(amber,0,.74,0,.42,.4)
      p.pole(snow,0,.954,0,.43,.064)
      p.part(band,gold,.238,.75,0,.31,.37,.36)
    }else {
      p.o(0x375b68,0,.094,0,.65,.06,1.93)
      p.part(low,0x44657a,0,.088,1,.86,.06,.71)
    }
  })
}
