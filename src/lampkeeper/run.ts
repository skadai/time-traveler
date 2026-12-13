import type lines from './voices.json'
export type Cue=keyof typeof lines
export type Stage=0|1|2|3|4
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export const names=['安娜','狄奥','玛丽亚','海伦娜','尼科','莉娅','安德烈','索菲娅','马可','伊奥','佐伊','米哈伊尔']
export const latin=['Anna','Theo','Maria','Helena','Niko','Lia','Andreas','Sophia','Marco','Io','Zoe','Michael']
export const titles=[['布雷赫奈城墙','Blachernae'],['金角湾','The Golden Horn'],['圣索菲亚','Hagia Sophia'],['圣罗曼努斯门','St Romanus'],['凯尔科小门','Kerkoporta']]
export const lengths=[144,142,84,145,180]
export const lanterns=[11.25,20.5,46.1,57.2,66.45,92.4]
export const taps=[[0,18],[0,41],[0,60]]
export const pages=[[-4.36,28],[4.47,47],[-4.42,56]]
export const screens=[[0,26],[-2.15,37],[2.3,49],[0,57]]
export const forks=[16,58,109]
export const patrols=[19,36,49]
export const sweepX=(index:number,t:number)=>2.96*Math.sin(t*1.49+index*2.35)
export const refuge=[-1,1,-1]
export const stations=[[-1.3,36],[1.3,76],[-1.3,120]]
export const wells=[[1.25,9],[-1.25,49],[1.2,96]]
export const oil=[[[1.96,33.5],[1.96,96.5]],[[-1.7,9],[1.8,103]],[[2.3,9],[-2.4,51]],[[1.96,33.5],[1.96,96.5]],[[-2,6],[2.3,84],[-1.7,149]]]
export const hazards=[[88,1.8],[103,-1.8],[118,.8],[133,-1.6],[142,1.6]]
export const people=[[[ -1.55,16.2],[-1.55,50.6],[1.3,62.5],[-1.55,101.5],[.6,141],[1.24,67]],
 [[2,12],[1.7,113]],[[3,71],[-2,79],[4.4,20],[-4.4,45],[4.6,52],[-3.45,21],[3.3,28],[-2.5,30],[1.08,34],[-3.6,40],[4.92,38],[1.91,44],[-2.21,51],[2.13,59],[-3.92,65],[4.02,66]],[[ -1.55,21.2],[-1.55,50.6],[1.3,62.5],[-1.55,101.5],[.6,141],[1.24,67]],[[2.1,59],[-2.1,72],[2.3,156]]]
export const furniture=[[1.9,6],[1.8,7.1],[1.8,15],[1.9,40],[1.7,52],[1.9,53.2],[-1.5,88],[1.9,99],[1.8,112],[1.9,141],[1.7,142.3],[1.9,20],[1.9,64],[1.9,117]]
export const boats=[[-6,17,0,6],[19,32,-1,5],[34,48,1,5.5],[50,61,2,5],[63,78,-.4,6],[80,92,-1.8,5],[94,126,0,7],[126,151,0,6]]
export function deck(i:number,t:number){
 const [lo,hi,x,width]=boats[i]
 if(i===0||i>5)return [lo,hi,x,width]
 const surge=.64*Math.sin(t*1.37+2.36*i)
 return [lo+surge,hi+surge,x+.89*Math.sin(1.12*t+i*2.2),width]
}
export const crossing=(d:number,t=0)=>boats.findIndex((_,i)=>{const [a,b]=deck(i,t);return d>=a&&d<=b})
export const wave=(i:number,t:number)=>i>0&&i<6?Math.sin(i*2+t*1.6)*.13:0
export const tower=(d:number)=>[28,78,128].some(y=>Math.abs(y-d)<5.7)
export const range=(s:Stage,d:number)=>s===1?7:s===2?5.6:s===4?3.45:tower(d)?1.45:1.97
export const waterLevel=12
export type Control={x:number;z:number;fast:boolean;act:boolean;jump:boolean;cloak:boolean}
export const rest:Control={x:0,z:0,fast:false,act:false,jump:false,cloak:false}
export type Activity='chant'
export type Decision='chest'|'help'|'door'
export const budgets=[0,108,194,274,385]
export const opening:Cue[]=['task','port','choir','drums','drums']
export type Marker={x:number;d:number;name:string;en:string;type:string}
// Stage IDs also address locations, models and sound. Story order is independent.
export const story:Stage[]=[0,2,4]
export const defaultTime=360
// A single turn owns both the rig and the actor. Repeated taps never queue.
export class DeckTurn {
 reversed=false
 angle=0
 private start=0
 private actor=0
 private time=1
 get busy(){return this.time<.46}
 begin(heading:number,yaw:number){
  if(this.time<.68)return false
  this.start=this.angle+heading
  this.angle=this.start
  this.reversed=!this.reversed
  this.actor=yaw
  this.time=0
  return true
 }
 advance(dt:number){
  this.time+=dt
  const u=Math.min(1,this.time/.46),k=u*u*(3-2*u)
  const goal=this.reversed?Math.PI:0,d=goal-this.actor
  this.angle=this.start+(goal-this.start)*k
  return this.actor+Math.atan2(Math.sin(d),Math.cos(d))*k
 }
}
export class Run{
 impulse=0
 stage:Stage=0; d=3; x=.1; h=0; vx=0; vz=0; vy=0; yaw=0; air=0; jumpD=0; jumpX=0; fromD=0; fromX=0
 clock=0; left=defaultTime; oil=82; energy=100; tired=false; cloak=false
 lit=0; mask=0; repair=-1; letter=false; glass=false; family=false; kitten=false; chest=false; chosen=false
 rings=0; hymn=0; cups=0; water=false; commander=false; helped=false; bolted=false; decided=false; beacon=false
 hits=0; falls=0; bruised=0; hitCooldown=0; pose=0; warnings=0; faint=false; waveTime=11; near=0
 trial=false; outcome:''|'books'|'names'|'late'=''; cue:Cue|null=null; notices:string[]=[]; events:string[]=[]
 activity:Activity|null=null; choice:Decision|null=null; rhythm=0; round=0; good=0;
 pages=0;spilled=false;guided=0;route=0;load=0;spotted=0;wait=0;arrivals=0;brace=false;
 strikeX=0;strikeD=0
 drop=-1;side=0;lastSafe=[0,4];temp=0;lastJump=false;previous=false;passed=false
 constructor(stage:Stage=0,public acts:Stage[]=story){
  if(!this.acts.includes(stage))this.acts=[0,1,2,3,4]
  if(!this.short)this.left=540
  if(stage){this.trial=true; this.stage=stage; this.left-=budgets[stage];this.lit=5;this.mask=31;this.letter=true;this.repair=3;this.glass=stage>=2;this.letter=stage===1;this.rings=stage>=3?3:0;this.chest=this.chosen=stage>=3;this.helped=stage===4;this.cups=stage===4?3:0;this.pages=stage>=3?3:0;this.guided=stage===4?1:0}
  if(this.short){
   this.left=defaultTime-[0,98,182][this.number-1]
   this.guided=this.cups=0;this.helped=false
   if(!this.acts.includes(2)){this.rings=this.pages=0;this.chest=this.chosen=false}
  }
 }
 get wall(){return this.stage===0||this.stage===3}
 get bonus(){return this.trial&&this.stage===1&&!story.includes(1)&&!this.short}
 get bonusDone(){return this.bonus&&this.glass&&this.d>=this.distanceLimit-.05}
 get short(){return this.acts.length===3}
 get number(){return this.acts.indexOf(this.stage)+1}
 get distanceLimit(){
  if(this.short&&this.stage===0)return this.acts[1]===2?98:144
  if((this.short||this.bonus)&&this.stage===1)return 118
  if(this.short&&this.stage===2)return 76
  return lengths[this.stage]
 }
 get speed(){return Math.hypot(this.vx,this.vz)}
 get impact(){return this.wall&&this.waveTime<3.2}
 get underRoof(){return this.wall&&tower(this.d)}
 get atParapet(){return this.x<=-.62}
 get safe(){return this.underRoof||this.atParapet&&this.cloak}
 get pagesHeld(){return pages.filter((_,i)=>this.pages&1<<i).length}
 get scan(){return patrols.findIndex(d=>Math.abs(this.d-d)<1.88)}
 get seen(){return this.scan>=0&&Math.abs(sweepX(this.scan,this.clock)-this.x)<1.22}
 get closeToGate(){return this.stage===4&&!this.decided&&this.d>54}
 get waterQuality(){return this.load>.48}
 
 get rescued(){
   if(this.outcome==='late')return []
   const a=[0,1]
   if(this.family)a.push(2,3)
   if(this.lit>=5)a.push(4)
   if(this.lit===6)a.push(5)
   if(this.repair>=3)a.push(6)
   if(this.pages===7&&this.chest)a.push(7)
   if(this.guided>=2||this.guided>=1&&!this.commander)a.push(8)
   if(this.decided)for(let i=0;i<this.arrivals;i++)a.push(9+i)
   return a
 }
 get stars(){return this.outcome==='late'?0:1+Number(this.rescued.length>=6)+Number(this.outcome==='books')}
 get beat(){return 1.58}
 get target(){return .73}
 get phase(){return this.rhythm/this.beat%1}
 get window(){return .174}
 get wind(){return this.stage===4&&this.scan>=0}
 get point():Marker{
   const m=(x:number,d:number,name:string,en:string,type='use')=>({x,d,name,en,type})
   const next=this.acts[this.number]
   const end=m(0,this.distanceLimit,next===2?'去圣索菲亚，参加最后的礼拜':next===4?'钟声停了，赶往小门':next===1?'赶往码头':'走向下一段',
     next===2?'Join the last service':next===4?'To the little gate':next===1?'To the quay':'Continue onward','exit')
   if(this.stage===0){
    if(this.brace&&this.repair<0&&this.d>58&&this.d<74)return m(1.24,67,'把支木交给修墙人','Bring timber to the mason','brace')
    if(!this.brace&&this.repair<0&&this.d>47&&this.d<55)return m(1.7,52,'可选 · 取支木救修墙人','Optional · fetch timber','wood')
    if(this.lit<4||this.lit<6&&this.d<96){
     const dark=lanterns.map((d,i)=>({i,d})).filter(p=>!(this.mask&1<<p.i))
     const i=dark.find(p=>p.d>=this.d-1.85)||dark.at(-1)!
     if(this.oil<9)return this.jar
     return m(-1.92,i.d,this.lit<4?'点亮左侧哨灯':'可选 · 点齐六盏灯','Light the left beacon','lamp')
    }
    if(this.acts[1]===1&&!this.letter)return m(.6,141,'接过给船长的信','Take the letter')
   }
   if(this.stage===1){
    if(this.bonus&&this.glass)return m(0,118,'走到船尾，结束番外','Finish at the stern','exit')
    if(!this.glass)return m(1.7,113,'把信交给迪耶多','Deliver the letter')
   }
   if(this.stage===2){
    if(!this.rings)return this.oil<6?this.jar:m(0,18,'听领唱，点亮穹顶','Answer the choir')
    const i=pages.findIndex(([,d],i)=>!(this.pages&1<<i)&&(this.pagesHeld<2||d>=this.d-2))
    if(i>=0&&!this.chosen)return m(pages[i][0],pages[i][1],this.pagesHeld===2?'可选 · 找回索菲娅的家书':'找蓝封书页','Find blue pages','page')
    if(!this.chosen)return m(3,71,'找到白头巾抄写员','Find the white turban')
   }
   if(this.stage===3){
    if(this.cups<3){
     if(this.water&&!this.route){
       const d=forks[this.cups]
       return m(refuge[this.cups]*1.37,d,'金旗送水给人家 · 蓝旗走近路','Gold for families · blue shortcut','fork')
     }
     const [x,d]=(this.water?stations:wells)[this.cups]
     return this.water?m(x,d,'把水送到蓝旗下','Deliver the water'):m(x,d,'提起水桶','Lift the bucket')
    }
    if(!this.helped)return m(.6,141,'救护队在等你','Join the helpers')
   }
   if(this.stage===4){
    if(!this.decided)return m(-1.66,59,'等人过门，再落闩','Wait for the last arrivals')
    if(!this.beacon)return this.oil<8?this.jar:m(.5,159,'举起红玻璃引船靠岸','Raise the signal')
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
   if(!['exit','board','fork'].includes(p.type)&&this.distance(p.x,p.d)<(p.type==='lamp'?1.68:p.type==='page'?1.62:2.08))return p
   if(this.stage===0&&this.repair<0&&!this.brace&&this.distance(1.7,52)<1.99)return {x:1.7,d:52,name:'取支木',en:'Pick up timber',type:'wood'}
   if(this.stage===2&&this.rings&&!this.chosen){
    for(const [i,[x,d]] of pages.entries())if(!(this.pages&1<<i)&&this.distance(x,d)<1.66)return {x,d,name:'捡起书页',en:'Collect the leaf',type:'page'}
   }
   if(this.stage===0&&this.oil>=9)for(const [i,d] of lanterns.entries())if(!(this.mask&1<<i)&&this.distance(-1.92,d)<1.68)return {x:-1.92,d,type:'lamp',name:'点亮哨灯',en:'Light the beacon'}
   if(this.stage===1&&!this.family){
    const [l,,x]=deck(3,this.clock)
    if(!this.kitten&&this.distance(x+1.55,l+4)<1.87)return {type:'cat',name:'抱起小猫',en:'Pick up kitten',x:x+1.55,d:l+4}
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
 playBeat(tap:boolean,dt:number){
  const was=this.phase
  this.rhythm+=dt
  const p=this.phase
  if(p<was||was===0)this.events.push('call')
  if(p>=this.target&&was<this.target)this.events.push('answer')
  if(tap&&this.drop!==this.round){
    this.drop=this.round
    if(Math.abs(p-this.target)<=this.window){this.good++;this.events.push('hit')}
    else this.events.push('miss')
  }
  if(p<was&&++this.round===6){
    if(this.good>=3){
      this.hymn=this.good;this.rings=3;this.activity=null
      this.events.push('chime');this.signal('emperor');this.oil=Math.max(0,this.oil-6)
      this.note('去两侧人群中找蓝封书页','Find the blue folios in the aisles')
    }else{
      this.left-=4;this.events.push('miss');this.signal('echo')
    }
    this.drop=-1;this.rhythm=this.good=this.round=0;this.pose=0
  }
 }
 choose(yes:boolean){
  if(!this.choice||this.outcome)return
  if(this.choice==='chest'){this.chosen=true;this.chest=yes;this.signal(yes?'book':'leave')}
  if(this.choice==='help'){this.helped=true;this.commander=yes;this.left-=yes?17:6;this.signal(yes?'lift':'stay')}
  if(this.choice==='door'){
    this.bolted=yes;this.decided=yes||this.arrivals===3
    if(!this.decided)this.note('门外还有脚步声。等人走过，再回来落闩。','More footsteps. Let them through, then return.')
    if(yes)this.left+=12
    if(this.decided)this.signal(yes?'latch':'run')
  }
  this.choice=null;this.events.push('chime')
 }
 use(m:Marker){
  this.pose=.68;this.vx=this.vz=0;this.cloak=false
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
   case 0:
    if(m.type==='wood'){
     this.brace=true;this.signal('mend');this.note('带支木到右侧修墙人身边','Take the timber to the mason')
    }else if(m.type==='brace'){
     this.brace=false;this.repair=5;this.events.push('drop');this.note('支架稳了，安德烈可以撤了','Andreas is free to leave')
    }else{this.letter=true;this.signal('seal')}
    break
   case 1:this.glass=true;this.letter=false;this.signal('captain');break
   case 2:
    if(!this.rings){this.activity='chant';this.drop=-1;this.signal('echo')}
    else if(m.type==='page'){
      this.pages|=1<<pages.findIndex(([,d])=>d===m.d);this.events.push('chime')
      this.note(this.pages===7?'家书找到了。带上书箱，索菲娅就能同行。':'书页已收好  '+this.pagesHeld+'/3',this.pages===7?'Take the chest to bring Sophia along.':'Pages  '+this.pagesHeld+'/3')
    }else{this.choice='chest';this.signal('scribe')}
    break
   case 3:
    if(this.cups<3){
      if(this.water){
        if(this.route===1&&this.waterQuality)this.guided++
        this.cups++;this.route=0;this.water=false;this.events.push('pour')
        this.note('送达 '+this.cups+'/3　·　照料人家 '+this.guided,'Delivered '+this.cups+'/3　·　Households '+this.guided)
      }else{this.spilled=false;this.water=true;this.load=1;this.events.push('pour');this.signal('water')}
    }else{this.choice='help';this.signal('hurt')}
    break
   case 4:
    if(!this.decided){this.choice='door';this.signal('gate')}
    else{this.beacon=true;this.oil-=8;this.signal('signal');this.events.push('chime')}
    break
  }
 }
 next(){
  const next=this.acts[this.number]
  this.brace=false
  if(this.stage===0&&next===2)this.glass=true
  this.stage=next;this.x=0;this.d=3
  this.lastSafe=[0,4];this.h=this.air=this.vy=this.near=this.vx=this.vz=this.yaw=this.temp=this.hitCooldown=this.bruised=this.pose=0
  this.waveTime=11;this.impulse=0;this.cloak=false;this.energy=100;this.tired=false;this.passed=true
  this.signal(opening[this.stage]);this.events.push('chime')
 }
 end(late:boolean){
  this.vx=this.vz=0;this.activity=null;this.pose=0;this.cloak=false
  this.outcome=late?'late':this.chest&&this.rescued.length>=(this.short?6:8)?'books':'names'
  this.signal(this.outcome==='late'?'late':this.outcome==='books'?'saved':'names');this.events.push('end')
 }
 startJump(dir:number){
  let b=crossing(this.d,this.clock)
  if(b<0&&this.near>0)b=crossing(this.lastSafe[1],this.clock)
  let aim=this.d+dir*3.4,x=this.x
  if(this.stage===1&&b>=0){
    const here=deck(b,this.clock)
    if(boats[b+dir]&&Math.abs(this.d-here[dir>0?1:0])<3.25){
      const dest=deck(b+dir,this.clock+.89)
      const distance=dir*(dest[dir>0?0:1]-this.d)
      aim=this.d+dir*Math.min(5.18,distance+1.06)
      x+=clamp(dest[2]-x,-.78,.78)
    }else aim=clamp(aim,here[0]+.44,here[1]-.44)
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
  if(this.stage===1&&!this.air&&!this.near){
   const j=crossing(this.d,this.clock)
   if(j>0&&j<6){
    const a=deck(j,this.clock),b=deck(j,this.clock+dt)
    this.x+=b[2]-a[2];this.d+=b[0]-a[0]
   }
  }
  this.clock+=dt;this.left-=dt;this.temp+=dt
  if(this.left<=0){this.left=0;this.end(true);return}
  const press=i.act&&!this.previous, jump=i.jump&&!this.lastJump
  this.previous=i.act;this.lastJump=i.jump
  if(this.activity){this.playBeat(press,dt);return}
  this.pose=Math.max(0,this.pose-dt);this.bruised=Math.max(0,this.bruised-dt);this.hitCooldown=Math.max(0,this.hitCooldown-dt)
  this.cloak=i.cloak&&this.air===0&&(this.wall||this.pose===0)
  this.oil=Math.max(0,this.oil-dt*(this.cloak?.016:.092))
  if(this.oil<13&&!this.faint){this.faint=true;this.signal('oil')}
  if(this.oil>20)this.faint=false
  if(this.wall){
   const prev=this.waveTime;this.waveTime-=dt
   if(prev>=3.2&&this.waveTime<3.2){
     this.warnings=0
     this.events.push('warning')
   }
   if(this.impact&&!this.underRoof&&!this.warnings){this.signal('danger');this.warnings++}
   if(prev>.78&&this.waveTime<=.78&&!this.underRoof)this.events.push('rubble')
   if(this.waveTime<=0){
    this.strikeD=this.d;this.strikeX=this.safe?.8:this.x
    if(!this.underRoof)this.events.push('dust')
    if(!this.safe){
     this.hitCooldown=0
     this.hurt(9,'落石击中 · 灯油 −9','Hit by rubble · oil −9')
    }
    else if(this.underRoof)this.note('塔内有顶，安全','Sheltered by the tower')
    else this.note('蹲在垛口后，躲过落石','Crouched safely behind the wall')
    this.waveTime=this.stage===0?(this.short?17:11):7+this.lit*.41+Math.max(0,this.repair)*.5
   }
  }
  if(this.stage===1&&this.acts.includes(2)&&!this.bonus&&this.glass&&this.side<3&&this.d>=117){this.side=3;this.signal('glass')}
  if(this.stage===1&&this.d>6&&this.temp>3.6&&this.side===0){this.side++;this.signal('child')}
  if(this.stage===1&&this.d>13&&this.temp>7.1&&this.side===1){this.side++;if(this.d<92)this.signal('jump')}
  if(press&&!this.pose&&this.nearby&&!(this.wall&&this.cloak)){this.use(this.nearby);return}
  const mag=Math.hypot(i.x,i.z),m=Math.max(1,mag)
  const fast=i.fast&&!this.tired&&!this.cloak&&mag>.1&&this.energy>0
  this.energy=clamp(this.energy+dt*(fast?(this.chest?-10:-7):mag>.1?4.5:10),0,100)
  if(!this.energy)this.tired=true
  if(this.energy>=24)this.tired=false
  const v=(this.pose||this.bruised?0:this.cloak?2.14:fast?4.6:2.42)*(this.chest?.82:1)*(this.water?.84:1)
  // Brake to rest before a reversal. A walking stop travels about 25 cm.
  const speed=this.speed,opposed=this.vx*i.x+this.vz*i.z<-.15
  const targetX=opposed?0:v*i.x/m,targetZ=opposed?0:v*i.z/m
  const dx=targetX-this.vx,dz=targetZ-this.vz
  const brake=Math.hypot(targetX,targetZ)<speed
  const rate=brake?(speed>2.42?17:11.4):fast?7.4:5.55
  const gain=Math.min(1,dt*rate/(Math.hypot(dx,dz)||1))
  this.vx+=dx*gain;this.vz+=dz*gain
  this.impulse+=(clamp((this.speed-speed)/dt/6,-1,1)-this.impulse)*(1-Math.exp(-14*dt))
  if(this.speed>.3){const dy=Math.atan2(-this.vx,this.vz)-this.yaw;this.yaw+=Math.atan2(Math.sin(dy),Math.cos(dy))*(1-Math.exp(-dt*13))}
  if(jump&&!this.air&&!this.bruised&&!this.pose&&!(this.wall&&this.cloak))this.startJump((i.z<-.1||Math.abs(i.z)<=.1&&Math.cos(this.yaw)<0)?-1:1)
  if(this.air>0){
   this.air=Math.max(0,this.air-dt)
   const t=1-this.air/.89
   if(this.stage===1)this.jumpX+=i.x*dt*2.45
   this.h=4*t*(1-t)*1.21;this.x=this.fromX+(this.jumpX-this.fromX)*t;this.d=this.fromD+(this.jumpD-this.fromD)*t
  }else{
   this.x+=this.vx*dt;this.d+=this.vz*dt
  }
  this.d=clamp(this.d,1,this.distanceLimit)
  if(this.stage===1){
   const j=crossing(this.d,this.clock),b=j>=0?deck(j,this.clock):undefined
   if(!this.air&&(!b||Math.abs(this.x-b[2])>b[3]/2+.08)){
    this.near+=dt
    if(this.near>.155)this.splash()
   }else if(!this.air&&b){
    this.near=0;this.h=wave(j,this.clock)*(1+(this.x-b[2])*.073)
    this.lastSafe=[b[2],clamp(this.d,b[0]+1.55,b[1]-1.55)]
   }
  }else{
   const w=range(this.stage,this.d);this.x=clamp(this.x,-w,w)
  }
  if(this.stage===4){
    if(!this.decided)this.d=Math.min(this.d,61)
    if(this.wind&&(!this.cloak||this.seen)){
      const i=this.scan
      this.d=patrols[i]-5.35;this.air=this.h=this.vz=0;this.bruised=.6
      this.spotted++;this.left-=3;this.events.push('miss')
      this.note('巡灯照到了你 · 遮灯并绕开光斑  −3 秒','Spotted · cover and skirt the light  −3s')
    }
    if(this.closeToGate){this.wait+=dt;this.arrivals=Math.min(3,Math.floor(this.wait/2.35))}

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
   for(const [x,d] of screens){
     if(Math.abs(this.x-x)<1.88&&Math.abs(this.d-d)<.82){
       this.d=d+(this.d>=d?.82:-.82);this.vz=0
     }
   }
   if(this.rings&&!this.chosen)pages.forEach(([x,d],i)=>{if(!(this.pages&1<<i))push(x,d,.76)})
   push(0,18,.56)
   if(!this.chosen)push(2.25,71,.62)
  }
  if(this.stage===3){
   for(const [k,d] of forks.entries()){
    if(Math.abs(this.d-d)<1.68&&Math.abs(this.x)<.82){
      if(Math.abs(this.d-d)>1.54){this.d=d+Math.sign(this.d-d)*1.68;this.vz=0}
      else this.x=this.x>0?.82:-.82
    }
    if(this.cups===k&&this.water&&!this.route&&this.d>d+.42){
      this.route=this.x*refuge[k]>0?1:2
      if(this.route===1){
        this.left-=4;this.note('绕去救人 · 至少保住半桶水  −4 秒','Family lane · keep half the water  −4s')
      }else{
        this.left+=4;this.note('走了近路，节省 4 秒','Shortcut · 4s saved')
      }
      this.events.push('chime')
    }
   }
   if(this.water){
    this.load=Math.max(0,this.load-dt*(this.air?.69:this.speed>3?.133:this.bruised?.46:0))
    if(!this.load){
      this.spilled=true;this.water=false;this.route=0;this.note('水洒光了，返回水桶','Spilled it all. Return to the well.')
    }
   }
   for(const [x,d] of wells)push(x,d,.66)
   for(const [x,d] of stations)push(x,d,.31)
  }
  const w=range(this.stage,this.d);this.x=clamp(this.x,-w,w)
  if(this.stage===2&&!this.rings)this.d=Math.min(this.d,22)
  if(this.stage===3&&this.cups<3&&!this.water&&this.d>wells[this.cups][1]+3.1&&!this.load&&this.bruised===0){
    // Keep the first trip at the well. After a spill, let the player walk back.
    if(!this.spilled)this.d=wells[this.cups][1]+3.1
   }
  if(this.stage!==4&&this.d>=this.distanceLimit-.05&&!this.air){
   if(this.bonusDone)return
   if(this.point.type==='exit')this.next()
   else{this.d-=.42;if(i.z>0)this.note('还有事没做完，请看地图','Check the map before leaving')}
  }
 }
}
