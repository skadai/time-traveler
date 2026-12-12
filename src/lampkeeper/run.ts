import type lines from './voices.json'
export type Cue=keyof typeof lines
export type Stage=0|1|2|3|4
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export const names=['安娜','狄奥','玛丽亚','海伦娜','尼科','莉娅','安德烈','索菲娅','马可','伊奥','佐伊','米哈伊尔']
export const latin=['Anna','Theo','Maria','Helena','Niko','Lia','Andreas','Sophia','Marco','Io','Zoe','Michael']
export const titles=[['布雷赫奈城墙','Blachernae'],['金角湾','The Golden Horn'],['圣索菲亚','Hagia Sophia'],['圣罗曼努斯门','St Romanus'],['凯尔科小门','Kerkoporta']]
export const lengths=[144,142,84,145,180]
export const lanterns=[11.25,20.5,46.1,57.2,66.45,92.4]
export const taps=[[-1.2,18],[1.1,39],[-1.2,60]]
export const stations=[[-1.3,36],[1.3,76],[-1.3,120]]
export const wells=[[1.25,9],[-1.25,49],[1.2,96]]
export const oil=[[[1.96,33.5],[1.96,96.5]],[[-1.7,9],[1.8,103]],[[2.3,9],[-2.4,51]],[[1.96,33.5],[1.96,96.5]],[[-2,6],[2.3,84],[-1.7,149]]]
export const hazards=[[88,1.8],[103,-1.8],[118,.8],[133,-1.6],[142,1.6]]
export const people=[[[ -1.55,16.2],[-1.55,50.6],[1.3,62.5],[-1.55,101.5],[.6,141],[1.24,67]],
 [[2,12],[1.7,113]],[[3,71],[-2,79],[4.4,20],[-4.4,45],[4.6,50]],[[ -1.55,16.2],[-1.55,50.6],[1.3,62.5],[-1.55,101.5],[.6,141],[1.24,67]],[[2.1,59],[-2.1,72],[2.3,156]]]
export const furniture=[[1.9,6],[1.8,7.1],[1.8,15],[1.9,40],[1.7,52],[1.9,53.2],[-1.5,88],[1.9,99],[1.8,112],[1.9,141],[1.7,142.3],[1.9,20],[1.9,64],[1.9,117]]
export const boats=[[-6,17,0,6],[19,32,-1,5],[34,48,1,5.5],[50,61,2,5],[63,78,-.4,6],[80,92,-1.8,5],[94,126,0,7],[126,151,0,6]]
export const crossing=(d:number)=>boats.findIndex(([a,b])=>d>=a&&d<=b)
export const wave=(i:number,t:number)=>i>0&&i<6?Math.sin(i*2+t*1.6)*.13:0
export const tower=(d:number)=>[28,78,128].some(y=>Math.abs(y-d)<5.7)
export const range=(s:Stage,d:number)=>s===1?7:s===2?5.6:s===4?3.45:tower(d)?1.45:1.97
export const waterLevel=12
export type Control={x:number;z:number;fast:boolean;act:boolean;jump:boolean;cloak:boolean}
export const rest:Control={x:0,z:0,fast:false,act:false,jump:false,cloak:false}
export type Activity='patch'|'tune'|'chant'|'relay'|'gate'|'signal'
export type Decision='chest'|'help'|'door'
export const budgets=[0,108,194,274,385]
export const opening:Cue[]=['task','port','choir','drums','gate']
export type Marker={x:number;d:number;name:string;en:string;type:string}
export function actName(a:Activity){
 return {patch:['补上缺口','Mend the gap'],tune:['对准红玻璃','Fit the red lens'],chant:['应和圣咏','Answer the choir'],relay:['传递清水','Pass the water'],gate:['合上小门','Close the gate'],signal:['举起红灯','Raise the light']}[a]
}
export const defaultTime=560
export class Run{
 stage:Stage=0; d=3; x=.1; h=0; vx=0; vz=0; vy=0; yaw=0; air=0; jumpD=0; jumpX=0; fromD=0; fromX=0
 clock=0; left=defaultTime; oil=82; energy=100; tired=false; cloak=false
 lit=0; mask=0; repair=-1; letter=false; glass=false; family=false; kitten=false; chest=false; chosen=false
 rings=0; hymn=0; cups=0; water=false; commander=false; helped=false; bolted=false; decided=false; beacon=false
 hits=0; falls=0; bruised=0; hitCooldown=0; pose=0; warnings=0; faint=false; waveTime=15; near=0
 trial=false; outcome:''|'books'|'names'|'late'=''; cue:Cue|null=null; notices:string[]=[]; events:string[]=[]
 activity:Activity|null=null; choice:Decision|null=null; rhythm=0; round=0; good=0; basket=[0,0,0]; stack:number[]=[]
 selected=0; delay=0; drop=-1; scorched=0; side=0; lastSafe=[0,4]; temp=0; lastJump=false; previous=false; passed=false
 constructor(stage:Stage=0){
  if(stage){this.trial=true; this.stage=stage; this.left-=budgets[stage];this.lit=5;this.mask=31;this.letter=true;this.repair=3;this.glass=stage>=2;this.letter=stage===1;this.rings=stage>=3?3:0;this.chest=this.chosen=stage>=3;this.helped=stage===4;this.cups=stage===4?3:0}
 }
 get wall(){return this.stage===0||this.stage===3}
 get number(){return this.stage+1}
 get speed(){return Math.hypot(this.vx,this.vz)}
 get impact(){return this.wall&&this.waveTime<3.2}
 get safe(){return this.cloak||tower(this.d)}
 get rescued(){
   if(this.outcome==='late')return []
   const a=[0,1]
   if(this.family)a.push(2,3)
   if(this.lit>=5)a.push(4)
   if(this.lit===6)a.push(5)
   if(this.repair>=3)a.push(6)
   if(this.hymn>=9)a.push(7)
   if(this.cups>=3&&!this.commander)a.push(8)
   if(this.bolted)a.push(9,10,11)
   return a
 }
 get stars(){return this.outcome==='late'?0:1+Number(this.rescued.length>=6)+Number(this.outcome==='books')}
 get beat(){return this.activity==='chant'?1.7:this.activity==='relay'?[1.55,1.28,1.07][this.cups]:1.28}
 get target(){return this.activity==='tune'?.5:this.activity==='signal'?.53:this.activity==='gate'?.61:.75}
 get phase(){return this.rhythm/this.beat%1}
 get window(){return this.activity==='gate'?.19:this.activity==='chant'?.165:.16}
 get column(){return Math.round(1+Math.sin(this.rhythm*2.65))}
 get maxRounds(){return this.activity==='gate'?9:this.activity==='patch'?6:this.activity==='chant'?6:this.activity==='relay'?5:3}
 get wind(){return this.stage===4&&[19,36,49].some(y=>Math.abs(this.d-y)<2.5)}
 get point():Marker{
   const m=(x:number,d:number,name:string,en:string,type='use')=>({x,d,name,en,type})
   const end=m(0,lengths[this.stage],'走向下一段','Continue onward','exit')
   if(this.stage===0){
    if(this.repair<0&&this.d>=60&&this.lit>=3)return m(.85,65,'接住土筐补缺口','Stack baskets in the breach')
    if((this.lit<6&&this.d<99)||this.lit<4){
     const i=lanterns.map((d,i)=>({i,d})).filter(p=>!(this.mask&1<<p.i)).sort((a,b)=>Math.abs(this.d-a.d)-Math.abs(this.d-b.d))[0]
     if(this.oil<9)return this.jar
     return m(-1.92,i.d,'点亮哨灯','Light the beacon','lamp')
    }
    if(this.repair<0)return m(.85,65,'帮工人补缺口','Help the builders')
    if(!this.letter)return m(.6,141,'接过给船长的信','Take the letter')
   }
   if(this.stage===1){
    if(!this.glass)return m(1.7,113,'把信交给迪耶多','Deliver the letter')
   }
   if(this.stage===2){
    if(this.rings<3)return this.oil<6?this.jar:m(taps[this.rings][0],taps[this.rings][1],'听应和，点吊灯','Light the choir lamps')
    if(!this.chosen)return m(3,71,'听听老抄写员的请求','Meet the scribe')
   }
   if(this.stage===3){
    if(this.cups<3){
     const [x,d]=(this.water?stations:wells)[this.cups]
     return this.water?m(x,d,'跟鼓声把水传出去','Pass water in time'):m(x,d,'提起水桶','Lift the bucket')
    }
    if(!this.helped)return m(.6,141,'救护队在等你','Join the helpers')
   }
   if(this.stage===4){
    if(!this.decided)return m(-.85,59,'小门还开着','The door stands open')
    if(!this.beacon)return this.oil<8?this.jar:m(.5,159,'用红玻璃发信号','Signal with red glass')
    return m(0,178,'跃上离港的船','Jump aboard','board')
   }
   return end
 }
 get jar():Marker{
  const [x,d]=oil[this.stage].slice().sort((a,b)=>Math.abs(a[1]-this.d)-Math.abs(b[1]-this.d))[0]
  return {x,d,name:'红陶罐补油',en:'Refill at the jar',type:'oil'}
 }
 distance(x:number,d:number){return Math.hypot(this.x-x,this.d-d)}
 get nearby():Marker|undefined{
   if(this.air>0||this.bruised>0)return
   const p=this.point
   if(p.type!=='exit'&&p.type!=='board'&&this.distance(p.x,p.d)<2.42)return p
   if(this.stage===0)for(const [i,d] of lanterns.entries())if(!(this.mask&1<<i)&&this.distance(-1.92,d)<2.25)return {x:-1.92,d,type:'lamp',name:'点亮哨灯',en:'Light the beacon'}
   if(this.stage===1&&!this.family){
    if(!this.kitten&&this.distance(3.55,54)<2.26)return {type:'cat',name:'抱起小猫',en:'Pick up kitten',x:3.55,d:54}
    if(this.kitten&&this.distance(2,12)<2.5)return {type:'child',name:'把猫还给玛丽亚',en:'Return the kitten',x:2,d:12}
   }
   const j=this.jar
   if(this.distance(j.x,j.d)<2.16&&this.oil<99)return j
 }
 note(a:string,b:string){this.notices=[a,b]}
 signal(c:Cue){this.cue=c}
 hurt(n:number,reason:string,english:string){
  if(this.hitCooldown>0)return
  this.hits++;this.bruised=.74;this.hitCooldown=2.6;this.oil=Math.max(0,this.oil-n);this.left-=3
  this.note(reason+'  −3 秒',english+'  −3s');this.events.push('thud')
 }
 enter(a:Activity){
  this.activity=a;this.rhythm=this.good=this.round=this.delay=0;this.basket=[0,0,0];this.stack=[];this.drop=-1;this.vx=this.vz=0
 }
 finishActivity(){
  switch(this.activity){
   case 'patch':{
    const low=Math.min(...this.basket)
    this.repair=low===2?5:low===1?3:1
    this.note('缺口已补好  ·  稳固度 '+this.repair+'/5','Gap filled  ·  Stability '+this.repair+'/5')
    break
   }
   case 'tune':this.glass=true;this.letter=false;this.signal('glass');break
   case 'chant':this.rings++;this.oil=Math.max(0,this.oil-6);this.hymn+=this.good
    this.note('吊灯亮起  ·  合拍 '+this.good+'/6','Lamps lit  ·  In time '+this.good+'/6')
    if(this.rings===3)this.signal('emperor')
    break
   case 'relay':this.cups++;this.water=false;this.note('水已送到 '+this.cups+'/3','Water delivered '+this.cups+'/3');break
   case 'gate':this.decided=this.bolted=true;this.left+=32;this.signal('latch');this.note('多争取了 32 秒','32 seconds gained');break
   case 'signal':this.beacon=true;this.oil=Math.max(0,this.oil-8);this.note('船靠岸了，跑到白线跳上甲板','At the white line, jump aboard');break
  }
  this.activity=null;this.pose=.5;this.events.push('chime')
 }
 playBeat(tap:boolean,dt:number){
  if(this.delay>0){this.delay-=dt;if(this.delay<=0&&this.activity==='patch'&&this.round===6)this.finishActivity();return}
  if(this.activity==='patch'){
   this.rhythm+=dt
   if(tap){const col=this.column;this.basket[col]++;this.stack.push(col);this.round++;this.events.push('drop');this.delay=.48}
   return
  }
  if(this.activity==='gate'){
   this.rhythm+=dt
   if(tap){
    this.good++;this.rhythm=0;this.events.push('drop')
    if(this.good===this.maxRounds)this.finishActivity()
   }else if(this.rhythm>.92){this.good=Math.max(0,this.good-1);this.rhythm=.45}
   return
  }
  const was=this.phase
  this.rhythm+=dt
  const p=this.phase
  if(p<was||was===0)this.events.push('call')
  if(p>=this.target&&was<this.target)this.events.push('answer')
  if(tap&&this.drop!==Math.floor(this.rhythm/this.beat)){
    if(Math.abs(p-this.target)<=this.window){
     this.drop=Math.floor(this.rhythm/this.beat);this.good++;this.events.push('hit')
    }else{
     this.events.push('miss')
     if(this.activity==='tune'||this.activity==='signal')this.good=Math.max(0,this.good-1)
     this.drop=Math.floor(this.rhythm/this.beat)
    }
  }
  if(p<was){
   this.round++
   const fixed=this.activity==='chant'||this.activity==='relay'
   if(fixed&&this.round>=this.maxRounds){
    if(this.good>=3)this.finishActivity()
    else{this.left-=4;this.note('没接稳，听下一轮  −4 秒','Try the next phrase  −4s');this.enter(this.activity!)}
   }else if(!fixed&&this.good>=3)this.finishActivity()
  }
 }
 choose(yes:boolean){
  if(!this.choice||this.outcome)return
  if(this.choice==='chest'){this.chosen=true;this.chest=yes;this.signal(yes?'book':'leave')}
  if(this.choice==='help'){this.helped=true;this.commander=yes;this.left-=yes?17:6;this.signal(yes?'lift':'stay')}
  if(this.choice==='door'){if(yes)this.enter('gate');else{this.decided=true;this.signal('run')}}
  this.choice=null;this.events.push('chime')
 }
 use(m:Marker){
  this.pose=1;this.vx=this.vz=0;this.cloak=false
  if(m.type==='oil'){this.oil=100;this.events.push('pour');this.note('灯油已满','Oil replenished');return}
  if(m.type==='cat'){this.kitten=true;this.signal('cat');this.note('带回 12 米处的孩子身边，或先去送信','Back to the child at 12 m, or deliver the letter first');return}
  if(m.type==='child'){this.family=true;this.kitten=false;this.signal('reunion');this.left+=14;return}
  if(m.type==='lamp'){
   if(this.oil<9){this.signal('oil');this.note('需要 9 份油','Need 9 oil');return}
   this.oil-=9;this.mask|=1<<lanterns.indexOf(m.d);this.lit++;this.events.push('ignite')
   if(this.lit===1)this.signal('first')
   if(this.lit===6)this.note('六盏灯都亮了','All six lamps are lit')
   return
  }
  switch(this.stage){
   case 0: if(this.repair<0){this.enter('patch');this.signal('mend')}else{this.letter=true;this.signal('seal')}break
   case 1:this.enter('tune');this.signal('captain');break
   case 2:if(this.rings<3){this.enter('chant');this.signal('echo')}else{this.choice='chest';this.signal('scribe')}break
   case 3:if(this.cups<3){if(this.water)this.enter('relay');else{this.water=true;this.events.push('pour');this.signal('water')}}else{this.choice='help';this.signal('hurt')}break
   case 4:if(!this.decided){this.choice='door';this.signal('gate')}else{this.enter('signal');this.signal('signal')}break
  }
 }
 next(){
  this.stage=(this.stage+1) as Stage;this.x=0;this.d=3
  this.lastSafe=[0,4];this.h=this.air=this.vy=this.near=this.vx=this.vz=this.yaw=this.temp=this.hitCooldown=this.bruised=this.pose=0
  this.waveTime=14;this.cloak=false;this.energy=100;this.tired=false;this.passed=true
  this.signal(opening[this.stage]);this.events.push('chime')
 }
 end(late:boolean){
  this.vx=this.vz=0;this.activity=null;this.pose=0;this.cloak=false
  this.outcome=late?'late':this.chest&&this.rescued.length>=8?'books':'names'
  this.signal(this.outcome==='late'?'late':this.outcome==='books'?'saved':'names');this.events.push('end')
 }
 startJump(dir:number){
  let b=crossing(this.d)
  if(b<0&&this.near>0)b=crossing(this.lastSafe[1])
  let aim=this.d+dir*3.4,x=this.x
  if(this.stage===1&&b>=0){
    const deck=boats[b],next=boats[b+dir]
    if(next&&Math.abs(this.d-deck[dir>0?1:0])<3.35){
     aim=next[dir>0?0:1]+dir*1.25;x=clamp(this.x,next[2]-next[3]*.42,next[2]+next[3]*.42)
    }else{aim=clamp(aim,deck[0]+.4,deck[1]-.4)}
  }else if(this.stage===4&&this.beacon&&this.d>=165.8&&dir>0)aim=174
  this.air=.89;this.fromD=this.d;this.fromX=this.x;this.jumpD=aim;this.jumpX=x;this.events.push('jump')
 }
 splash(){
  this.x=this.lastSafe[0];this.d=this.lastSafe[1];this.falls++;this.air=this.h=this.near=0;this.vx=this.vz=0
  this.left-=9;this.oil=Math.max(0,this.oil-7);this.bruised=.9;this.events.push('splash')
  this.note('跌入水中，被拉回甲板  −9 秒','Hauled back on deck  −9s')
 }
 step(dt:number,i:Control){
  if(this.outcome||this.choice)return
  this.clock+=dt;this.left-=dt;this.temp+=dt
  if(this.left<=0){this.left=0;this.end(true);return}
  const press=i.act&&!this.previous, jump=i.jump&&!this.lastJump
  this.previous=i.act;this.lastJump=i.jump
  if(this.activity){this.playBeat(press,dt);return}
  this.pose=Math.max(0,this.pose-dt);this.bruised=Math.max(0,this.bruised-dt);this.hitCooldown=Math.max(0,this.hitCooldown-dt)
  this.cloak=i.cloak&&this.air===0&&this.pose===0
  this.oil=Math.max(0,this.oil-dt*(this.cloak?.016:.092))
  if(this.oil<13&&!this.faint){this.faint=true;this.signal('oil')}
  if(this.oil>20)this.faint=false
  if(this.wall){
   const prev=this.waveTime;this.waveTime-=dt
   if(prev>=3.2&&this.waveTime<3.2){this.signal('danger');this.events.push('warning')}
   if(this.waveTime<=0){
    this.events.push('dust')
    if(!this.safe)this.hurt(9,'碎石打翻了油壶','Spilled lamp oil')
    else this.note('躲过了落石','Clear of the rubble')
    this.waveTime=this.stage===0?24:9+this.lit*.9+this.repair
   }
  }
  if(this.stage===1&&this.d>6&&this.temp>3.6&&this.side===0){this.side++;this.signal('child')}
  if(this.stage===1&&this.d>13&&this.temp>7.1&&this.side===1){this.side++;if(this.d<92)this.signal('jump')}
  if(press&&!this.pose&&this.nearby){this.use(this.nearby);return}
  const mag=Math.hypot(i.x,i.z),m=Math.max(1,mag)
  const fast=i.fast&&!this.tired&&!this.cloak&&mag>.1&&this.energy>0
  this.energy=clamp(this.energy+dt*(fast?(this.chest?-10:-7):mag>.1?4.5:10),0,100)
  if(!this.energy)this.tired=true
  if(this.energy>=24)this.tired=false
  const v=(this.pose||this.bruised?0:this.cloak?1.5:fast?4.6:2.42)*(this.chest?.82:1)*(this.water?.84:1)
  const a=1-Math.exp(-dt*16)
  this.vx+=(v*i.x/m-this.vx)*a;this.vz+=(v*i.z/m-this.vz)*a
  if(this.speed>.3){const dy=Math.atan2(-this.vx,this.vz)-this.yaw;this.yaw+=Math.atan2(Math.sin(dy),Math.cos(dy))*(1-Math.exp(-dt*13))}
  if(jump&&!this.air&&!this.bruised&&!this.pose)this.startJump((i.z<-.1||Math.abs(i.z)<=.1&&Math.cos(this.yaw)<0)?-1:1)
  if(this.air>0){
   this.air=Math.max(0,this.air-dt)
   const t=1-this.air/.89
   this.h=4*t*(1-t)*1.21;this.x=this.fromX+(this.jumpX-this.fromX)*t;this.d=this.fromD+(this.jumpD-this.fromD)*t
  }else{
   this.x+=this.vx*dt;this.d+=this.vz*dt
  }
  this.d=clamp(this.d,1,lengths[this.stage])
  if(this.stage===1){
   const j=crossing(this.d),b=boats[j]
   if(!this.air&&(!b||Math.abs(this.x-b[2])>b[3]/2+.08)){
    this.near+=dt
    if(this.near>.23)this.splash()
   }else if(!this.air&&b){
    this.near=0;this.h=wave(j,this.clock)
    this.lastSafe=[b[2],clamp(this.d,b[0]+1.55,b[1]-1.55)]
   }
  }else{
   const w=range(this.stage,this.d);this.x=clamp(this.x,-w,w)
  }
  if(this.stage===4){
    if(!this.decided)this.d=Math.min(this.d,61)
    if(this.wind&&!this.cloak&&!this.hitCooldown){this.hurt(10,'风吹灭了灯芯','Wind caught your flame');this.d-=3.2}
    for(const [d,x] of hazards)if(Math.abs(this.d-d)<1.05&&Math.abs(this.x-x)<1.27&&this.h<.85&&!this.hitCooldown){this.hurt(6,'衣角被烫伤','Singed cloak');this.x+=this.x>x?1:-1}
    if(!this.beacon)this.d=Math.min(this.d,166)
    else if(!this.air&&this.d>169&&this.d<172){this.lastSafe=[0,166];this.splash()}
    if(!this.air&&this.d>=172&&this.beacon){this.end(false);return}
  }
  const push=(x:number,d:number,r:number,npc=false)=>{
    const len=this.distance(x,d)
    if(len>=r||this.h>1.02&&!npc)return
    if(npc&&this.speed>3.18&&!this.hitCooldown)this.hurt(3,'撞到了路人','Bumped into someone')
    this.x+=len<.0001?r:(this.x-x)/len*(r-len);this.d+=(this.d-d)/(len||1)*(r-len)
  }
  for(const [x,d] of people[this.stage])push(x,d,.67,true)
  for(const [x,d] of oil[this.stage])push(x,d,.57)
  if(this.wall)for(const [x,d] of furniture)push(x,d,.57)
  if((this.stage===0&&this.repair>0)||this.stage===3)for(let j=0;j<3;j++)push(-1.93,64+j*.81,.61)
  if(this.stage===4){
   push(.5,159,.4)
   for(const [i,d] of [75,87,110,123,136,146].entries()){
    const side=i%2?1:-1
    if(this.x*side>2.5&&Math.abs(this.d-d)<1.84)this.x=side*2.5
   }
  }
  if(this.stage===2){
   for(const [x,d] of taps)push(x,d,.56)
   if(!this.chosen)push(2.25,71,.62)
  }
  if(this.stage===3){
   for(const [x,d] of wells)push(x,d,.66)
   for(const [x,d] of stations)push(x,d,.31)
  }
  const w=range(this.stage,this.d);this.x=clamp(this.x,-w,w)
  if(this.stage!==4&&this.d>=lengths[this.stage]-.05&&!this.air){
   if(this.point.type==='exit')this.next()
   else{this.d-=.42;if(i.z>0)this.note('还有事没做完，请看地图','Check the map before leaving')}
  }
 }
}
