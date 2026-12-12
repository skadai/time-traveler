import { BufferGeometry, Float32BufferAttribute } from 'three'
import { model, ink, wood, leather, gold, snow, round, low, flare, type Paint } from './paint'
import { road } from './ride'

export function winterTree(n:number){
  return model('branches'+n,p=>{
    p.shadow(0,0,3.2,1.7)
    function branch(x:number,y:number,z:number,len:number,a:number,level:number){
      const w=.016*Math.pow(1.97,level),dx=Math.sin(a)*len,dy=Math.cos(a)*len
      p.part(flare,level>=3?0x695051:0x644e51,x+dx*.5,y+dy*.5,z,w,len+.03,w,0,0,-a)
      if(level>0&&Math.abs(a)>.32)p.b(snow,x+dx*.5,y+dy*.5+w*.49,z,w*.52,len,w*.64,0,0,-a)
      if(level===0)return
      const j=Math.sin(x*2+y+n)
      branch(x+dx,y+dy,z,len*.75,a*.81+.41+.23*j,level-1)
      branch(x+dx*.75,y+dy*.75,z+.02,len*.77,a*.95-.45+j*.19,level-1)
      if(level===3)branch(x+dx*.59,y+dy*.59,z-.2,len*.62,a-.84,1)
    }
    branch(0,0,0,2.38,.062*(n-1),5)
    p.o(snow,0,.11,0,1.38,.52,1.15)
  })
}
function metal(p:Paint,x:number,y:number,z:number){
  p.pole(ink,x,y+.68,z,.121,1.26)
  p.pole(gold,x,y+1.23,z,.152,.087)
  p.o(ink,x,y+1.339,z,.185,.199,.185)
}
// World-space strips share their boundary vertices, even on the bends.
export function waterfront(n:number,kind:'quay'|'canal'|'bridge',bank=false){
  return model('river'+n+kind+bank,p=>{
    const d=n*24, ice=kind==='canal', bridge=kind==='bridge'
    const left=ice&&!bank?-13:bridge?-72:-64,right=ice&&!bank?13:-7.2
    function strip(a:number,b:number,c:number,y:number){
      const pos:number[]=[]
      for(let j=-12;j<12;j+=2){
        const z=d+j,x=road(z),x2=road(z+2)
        pos.push(x+a,y,-z,x+b,y,-z,x2+a,y,-z-2,x+b,y,-z,x2+b,y,-z-2,x2+a,y,-z-2)
      }
      const g=new BufferGeometry()
      g.setAttribute('position',new Float32BufferAttribute(pos,3));g.computeVertexNormals()
      p.part(g,c,0,0,0,1,1,1)
    }
    const frozen=ice&&!bank
    strip(left,right,frozen?0xa6c8dc:0x729ab0,.021)
    if(bridge)strip(7.2,74,0x789bb2,.021)
    for(let j=0;j<85;j++){
      const z=d+11.58*Math.sin(j*34.188+n*6.98)
      const x=road(z)+(bridge&&j%2?-1:1)*(left+(right-left)*(.5+.48*Math.cos(j*1.903+n)))
      const pale= j%7===0
      if(frozen){
        p.part(low,pale?0xe2ecf6:0xbdd7e6,x,.03,-z,1.8+(j%4),.014,.16+(j%5)*.076,0,.32*Math.sin(j))
        if(j%9===0)p.b(0xe7f1f6,x,.043,-z,.039,.01,3.2,0,Math.sin(n+j))
      }else{
        p.part(low,pale?0xe7e5f0:j%2?0x97c0d1:0x557d98,x,.037,-z,pale?3.3:4.69,.029,pale?1.2:.144,0,.14*Math.sin(j))
        if(j%4===0)p.b(0xe6d2ae,x,.049,-z,1.5,.018,.067)
      }
    }
    for(const s of [-1,1]){
      if(!frozen&&!bridge&&s>0)continue
      const offset=s*(frozen?12.59:7.18)
      const h=frozen?2.04:0
      for(let j=-12;j<12;j+=3){
        const z=d+j,k=road(z+3)-road(z),len=Math.hypot(k,3)
        p.group(road(z)+k/2+offset,0,-z-1.5,-Math.atan2(k,3),()=>{
          if(frozen){
            p.b(0x957e81,0,h*.5,0,1.3,h,len+.046)
            for(let l=0;l<4;l++){
              p.b(0x766675,-s*.655,.44*l+.43,0,.018,.029,len)
              p.b(0x705f66,-s*.655,.44*l+.21,l%2?-.53:1,.018,.43,.024)
            }
          }
          p.b(0xa79ba5,0,h+.09,0,.68,.22,len+.023)
          p.b(snow,0,h+.216,0,.76,.081,len+.03)
          for(const y of [.42,1.16])p.b(bridge?0x943c31:ink,0,h+y,0,.108,.092,len+.05)
          for(let l=0;l<6;l++)p.b(bridge?0xa34a36:ink,0,h+.73,len*(l/6-.5),.053,.97,.054)
          if(j%6===0)metal(p,0,h,0)
          if(bridge)for(const a of [-1,1])p.b(0x9e4633,0,.81,a*.711,.092,1.65,.112,1.04*a)
        })
      }
    }
  })
}
export function flags(n:number){
  return model('flags'+n,p=>{
    for(const s of [-1,1]){
      p.pole(wood,s*8.3,3.25,0,.15,6.5)
      p.o(gold,s*8.3,6.54,0,.26,.26,.26)
    }
    for(let i=-10;i<=10;i++){
      const y=4.72+i*i*.015
      p.b(leather,i*.79,y,0,.868,.045,.052,0,0,i*.038)
      if(i%2===0){
        const c=[0xae4931,0x32686a,0xe3ab47,0xffdec0][(i+10+n*2)%7%4]
        for(let j=0;j<8;j++)p.b(c,i*.79+.014*j,y-.068-j*.107,.038*j,.68-j*.082,.123,.052,0,0,i*.038)
      }
    }
  })
}
export function brazier(){
  return model('coals',p=>{
    p.shadow(0,0,1.3,1)
    p.part(flare,ink,0,.66,0,.5,.67,.52,Math.PI)
    for(let i=0;i<9;i++)p.group(0,0,0,i*.698,()=>{
      p.b(ink,0,.58,.267,.042,.99,.055,-.2)
      p.part(low,i%2?0xf5ab43:0xd35c2d,0,1,.127,.215,.37+.14*Math.sin(i*2),.185,.16*i)
    })
    for(const y of [.39,.87])p.pole(0x594844,0,y,0,y>.5?.68:.5,.058)
    p.part(low,0xffd976,0,1.16,0,.26,.62,.197)
  })
}
export function haycart(){
  return model('cart',p=>{
    p.shadow(0,0,2.75,4.5)
    for(const side of [-1,1]){
      for(const z of [-.96,.96]){
        p.part(round,leather,side,.56,z,1.1,.146,1.1,0,0,Math.PI/2)
        p.part(round,wood,side*1.09,.56,z,.93,.09,.93,0,0,Math.PI/2)
        for(let j=0;j<6;j++)p.b(leather,1.142*side,.56,z,.052,.957,.038,j*Math.PI/6)
      }
      for(let j=0;j<3;j++)p.b(wood,.92*side,.93+.22*j,0,.17,.186,3.35)
    }
    for(let i=0;i<8;i++){
      p.part(low,i%2?0xb9884f:0xdbb677,.56*Math.sin(i),1.64,1.21*Math.cos(i),1.6,1.6,1.44)
      p.o(snow,.53*Math.sin(i),2.25,1.14*Math.cos(i),1.1,.36,1.25)
    }
    for(let i=0;i<42;i++)p.b(0xe9c676,.98*Math.sin(i),1.61+.35*Math.sin(i*38),1.43*Math.cos(i),.027,1.16,.064,.38*Math.sin(i),0,.51*Math.cos(i))
  })
}
