import {Crossing,riverM,exitZ,exitX} from './bridge.ts'
// Each route metre now covers 20% more ground in the 3D scene. Faster wheels,
// scenery and cadence, without cutting the response time between story beats.
// The physics clock advances in real seconds, independent of render refresh rate.
export const SCALE=2.75, LIMIT=540, START=17*60+20
const leftEdge=-1.94,rightEdge=7.19,railGap=.30,clearance=1.24
// The observation car runs in front of the A-frame. Keep its entire shell clear.
export const GONDOLA_OFFSET=18
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const sections=[0,1500,2500,3500,4500,5500,6000]
export const bumps=[180,520,1010,1490,2320,2700,3020,3440,3710,4140,4590,4970,5130,5610,5830]
// All pickups sit inside the blue lane. Straight riders get regular refills,
// with a few wider lines for players who want to collect every star.
export const energyStars=[
 {m:120,x:0},{m:406,x:1.08},{m:904,x:-.24},{m:1195,x:-1.08},
 {m:1700,x:.18},{m:1900,x:-1.08},{m:2265,x:-.22},{m:2608,x:1.08},
 {m:3187,x:.15},{m:3545,x:0},{m:4242,x:-1.08},{m:4490,x:.22},
 {m:4815,x:-1.08},{m:5328,x:.44},{m:5680,x:.24}
] as const
export const starEnergy=12,starReach=.86
const flatSpeed=21.6,acceleration=7.8
export const hills=[850,3500]
export const drops=[1280,4000,5530]
export const glide=(m:number)=>drops.some(x=>m>=x&&m<x+185)
export const uphill=(m:number)=>hills.some(x=>m>=x&&m<x+178)
export const wind=(m:number)=>m>=1620&&m<2310
export const slope=(m:number)=>uphill(m)?.09:glide(m)?-.085:0
export const bend=(m:number)=>m>2730&&m<3000?Math.sin((m-2730)*Math.PI/135)*1.48:0
export const height=(m:number)=>[...hills,...drops].reduce((y,h)=>y+slope(h)*clamp(m-h,0,uphill(h)?178:185)/SCALE,0)
export function preferred(m:number){return uphill(m)?2:wind(m)?8:5}
export function zone(m:number,gear:number){
 const g=preferred(m)
 return glide(m)?'green':gear<g-1?'blue':gear>g+1?'red':'green'
}
export function hhmm(t:number){
 const minutes=START+Math.floor(Math.min(t,LIMIT)*85/LIMIT+1e-8)
 return Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')
}
export const traffic=[
 {type:'runner',x:3.18,m:245},{type:'runner',x:3.67,m:1160},
 {type:'runner',x:2.96,m:1710},{type:'runner',x:3.48,m:2600},
 {type:'runner',x:3.24,m:3410},{type:'runner',x:3.63,m:4450},
 {type:'runner',x:3.10,m:5220},{type:'runner',x:3.42,m:5890},
 {type:'bike',x:-1.23,m:429},{type:'bike',x:1.2,m:666},
 {type:'dog',x:1.32,m:1960},{type:'person',x:2.34,m:1960},
 {type:'ball',x:0,m:2670},{type:'person',x:-1.42,m:3250},
 {type:'person',x:1.28,m:4220},{type:'puddle',x:.12,m:5395},
 {type:'person',x:-1.3,m:5690}
]
// Seconds deducted from the 540-second ride budget. Never advance animation time.
export const costs:Record<string,number>={crash:8,runner:8,flat:40,redlight:15,chain:8,wet:20,helmet:5,queue:18}
export const penalties:Record<string,[string,string]>={
 crash:['摔车','Fall'],flat:['扎胎 · 已补好','Tyre patched'],
 redlight:['闯红灯','Red light'],runner:['撞到跑者','Hit a runner'],
 chain:['掉链子 · 已挂好','Chain refitted'],stamina:['没力气了 · 下车推行','Exhausted · walk'],
 shoe:['鞋子飞了','Lost a shoe'],snack:['饼干掉了','Dropped snack'],wet:['换条裤子','Change of clothes'],
 sun:['晒红了 · 喝点水','Sunburn · drink water'],mosquito:['蚊子包','Mosquito bite'],
 splash:['溅了水','Splashed'],helmet:['头盔歪了 · 重新扣紧','Refit helmet'],promise:['忘了拉钩','Broken promise'],queue:['亮灯前的长队','Long queue']
}
export type Request={id:string,left:number,step:number,started:number,choice:string,score:number}
export class Ride {
 climbClean=false; perfectAscent=false
 visitors=traffic.map(a=>({...a,at:a.m,met:false,walked:0,impact:-10,deflect:0}))
 m=0; x=0; vx=0; speed=0; gear=5; stamina=100; happy=70; civility=80
 stars=0; starTime=-10; starGain=0
 private nextStar=0
 get star(){return energyStars[this.nextStar]}
 private collectStars(old:number){
   // The route only moves forward. Consume each crossing once, including
   // misses. A checkpoint start must not award earlier stars.
   while(this.star&&this.m>=this.star.m){
     const {m,x}=this.star
     this.nextStar++
     if(m<=old||Math.abs(this.x-x)>starReach)continue
     const before=this.stamina
     this.stamina=Math.min(100,before+starEnergy)
     this.starGain=Math.ceil(this.stamina)-Math.ceil(before)
     this.flags.delete('tired')
     this.stars++;this.starTime=this.time;this.sound('star')
   }
 }
 private rail=0
 crossing:Crossing|null=null
 turnLeft=false
 get nearBridge(){return !this.crossing&&this.m>=1530&&this.m<=riverM+1}
 private followBridge(delta:number){
   const path=this.crossing!
   path.distance+=delta/SCALE
   const exit=riverM-exitZ*SCALE
   this.m=path.start+(exit-path.start)*clamp(path.distance/path.length)
   const pos=path.sample()
   this.x=pos.x
   this.vx=0
   const a=path.sample(-.6),b=path.sample(.6),c=path.sample(1.8)
   const yaw=Math.atan2(b.x-a.x,b.z-a.z)-Math.atan2(c.x-b.x,c.z-b.z)
   this.steer=clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.43,.43)
   if(path.distance>=path.length){
     this.x=exitX;this.steer=0;this.crossing=null
     this.tip('回到主路','Back on the main path')
   }
 }
 elapsed=0; time=0; hold=0; ending=0; automatic=true; auto=false; stopped=false
 cadence=0; steady=0; drive=0; pedalPhase=0; wheel=0
 combo=0; best=0; drafting=false; overtake=0; bell=-20; npc=0
 pressed=0; hard=false; lift=-4; hit=-5; tilt=0; pedalling=false
 oneHand=0; sleeping=false; hot=false; oily=false; bitten=0; banned=0; wobbly=0
 helmet=0; buckled=true; checked=false; bumps=0; barefoot=false
 bag={water:3,biscuit:1,candy:1,drink:1}; request:Request|null=null
 penalties:string[]=[]; stickers:string[]=[]; photos:string[]=[]; finds:string[]=[]
 history=[[0,70]]; flags=new Set<string>()
 steer=0; effort=0; surge=0; wobble=-2
 cost=''; costUntil=0
 message=['','']; messageUntil=0; shining=0; side=0; brake=false; brakeForce=1
 sound=(s:string)=>{}; say=(s:string)=>{}
 random=()=>Math.random()
 visitorX(a:Ride['visitors'][number]){
   return a.x+a.deflect*(1-(1-clamp((this.time-a.impact)/.31))**3)
 }
 get lean(){return -.078*this.vx*clamp(this.speed/8)}
 get shake(){
   const t=clamp(this.time-this.wobble)
   return Math.sin(17*t)*(1-t)**2
 }
 get km(){return this.m/1000}
 get position(){return this.m}
 get clock(){return hhmm(this.elapsed)}
 get zone(){return zone(this.m,this.gear)}
 get section(){return sections.slice(1,-1).filter(x=>this.m>=x).length}
 get cruise(){return this.steady>=3.6}
 get moving(){return this.hold<=0&&!this.ending&&!this.stopped}
 get airborne(){return false}
 get walking(){return this.stamina<=0||this.flags.has('tired')}
 get lane(){return this.x<2?0:this.x<4.5?1:2}
 get distanceToRider(){return (this.npc-this.m)/SCALE}
 get effectiveGear(){return preferred(this.m)}
 get bump(){return bumps.find(b=>b>this.m)??Infinity}
 get liftHeight(){return .15*Math.sin(Math.PI*clamp((this.time-this.lift)/.88))}
 tip(zh:string,en:string,t=2.4){this.message=[zh,en];this.messageUntil=this.time+t}
 once(id:string){if(this.flags.has(id))return false;this.flags.add(id);return true}
 mood(n:number){this.happy=clamp(this.happy+n,0,100);this.history.push([this.elapsed,this.happy])}
 civil(n:number){this.civility=clamp(this.civility+n,0,100)}
 addTime(t:number){this.elapsed+=t;if(this.elapsed>=LIMIT&&!this.ending)this.finish(3)}
 finish(id=0){this.ending=id||(this.elapsed>=LIMIT?3:this.happy>=60?1:2);this.speed=0;this.request=null}
 wait(t:number){this.hold=Math.max(this.hold,t);this.speed=0;this.steady=0}
 breakCombo(){this.combo=this.steady=0}
 trick(zh:string,en:string){
   // Only shift() requires manual gears. Riding skills count in either mode.
   this.combo++;this.best=Math.max(this.best,this.combo)
   this.shining=this.time+.75;this.tip(zh,en,1.85);this.sound('bonus')
 }
 shift(change:number){
   if(!this.moving||this.walking||this.automatic)return
   const next=clamp(this.gear+change,1,8)
   if(next===this.gear)return
   const loaded=uphill(this.m)&&this.drive>.3&&!this.brake
   this.gear=next;this.sound('shift')
   if(loaded&&this.random()<.25){this.penalize('chain');return}
   for(const hill of hills){
     const ahead=(hill-this.m)/Math.max(10,this.speed*SCALE/3.6)
     if(ahead>0&&ahead<2.35&&this.gear<=3&&this.once('shift'+hill))this.trick('完美换挡','Perfect shift')
   }
 }
 hop(){if(this.moving&&!this.walking&&this.time-this.lift>.92){this.lift=this.time;this.sound('lift')}}
 ring(){
   if(this.time-this.bell<.35)return
   this.bell=this.time;this.sound('bell')
   if(this.m>4860&&this.m<5070){this.civil(-6);this.tip('嘘，叔叔在睡觉','Quiet, he’s asleep')}
 }
 use(item:keyof Ride['bag']){
   if(this.bag[item]<=0||this.ending)return false
   if(item==='biscuit'&&this.oily){this.say('X48');this.tip('先擦手','Wipe your hands first');return false}
   this.bag[item]--
   if(item==='drink'){this.stamina=clamp(this.stamina+50,0,100);this.flags.delete('tired')}
   if(item==='water')this.hot=false
   if(item==='candy')this.mood(30)
   this.oneHand=this.time+2.8
   this.sound('bonus')
   return true
 }
 penalize(id:string){
   if(this.ending||!Object.hasOwn(penalties,id))return
   this.penalties.push(id);this.tip(...penalties[id]);this.sound(id)
   switch(id){
    case 'runner':case 'crash':
     this.mood(id==='runner'?-15:-30);this.civil(-12);this.wobble=this.hit=this.time;this.breakCombo();this.say('X47');break
    case 'flat':this.breakCombo();break
    case 'redlight':this.civil(-30);this.breakCombo();this.say('X46');break
    case 'chain':this.climbClean=false;this.oily=true;this.breakCombo();this.say('B16');break
    case 'stamina':this.stamina=0;this.flags.add('tired');this.say('X42');break
    case 'shoe':this.barefoot=true;this.say('X43');break
    case 'snack':this.bag.biscuit=0;this.mood(-5);break
    case 'wet':this.mood(-30);this.say('X30');break
    case 'sun':this.hot=true;this.say('X44');break
    case 'mosquito':this.bitten=this.time+30;this.say('X45');break
    case 'splash':this.civil(-7);this.mood(-10);this.sleeping=false;break
    case 'helmet':this.buckled=true;this.mood(-5);break
    case 'promise':this.mood(-20);this.banned=this.time+60;this.say('X20');break
   }
   if(costs[id]){
     this.cost=id;this.costUntil=this.time+2.6
     this.addTime(costs[id])
   }
 }
 contact(type:string){
   if(type==='runner'){this.penalize('runner');return}
   if(['bike','dog','person'].includes(type)){this.penalize('crash');return}
   if(type==='puddle'){if(this.speed>10)this.penalize('splash');return}
   if(type==='ball'&&this.speed<=7)return
   this.speed*=.45;this.breakCombo();this.sound('bump')
   this.tip('擦碰 · 减速','Glancing hit · slow down',1)
 }
 seam(){
   if(this.time-this.lift<.88){this.sound('laugh');this.trick('提车 · 轻轻落地','Smooth landing');if(!this.sleeping)this.mood(3);return}
   this.breakCombo();this.hit=this.time;this.sound('bump')
   if(this.oneHand>this.time){
     if(this.flags.has('eating'))this.penalize('snack')
     if(this.flags.has('eating')||this.speed>23){this.penalize('crash');return}
     this.tip('单手过坎 · 车把晃了','One hand · unsteady');this.speed*=.62;this.mood(-5);return
   }
   if(this.sleeping){this.sleeping=false;this.mood(-10);this.tip('敦敦醒了','Dundun woke up');return}
   this.mood(-4);this.tip('颠了一下 · 过坎前提车','Lift just before a bump')
   if(++this.bumps===2)this.penalize('shoe')
 }
 // A ride is also usable without the story, for deterministic handling tests.
 events(_dt:number,_old:number){}
 private steerAcross(dt:number,old:number){
   // An explicit left input in the approach arms the turn. A right
   // correction before the gate cancels it. Straight riders never detour.
   if(this.nearBridge){
     if(this.side>.18)this.turnLeft=false
     if(this.side<-.26&&this.x<=-1.22)this.turnLeft=true
     if(this.turnLeft){
       this.rail=0;this.vx=0;this.steer=0
       this.x+=(-1.38-this.x)*Math.min(1,dt*7)
       if(this.m>=riverM-4*SCALE){
         this.crossing=new Crossing(this.x,this.m,SCALE)
         this.turnLeft=false
       }
       return
     }
   }else this.turnLeft=false
   // One contact lasts until we clear the shoulder. Follow the boundary
   // through bends instead of feeding road curvature back into the impact.
   if(this.rail){
     const edge=this.rail<0?leftEdge:rightEdge
     const gap=(edge-this.x)*this.rail
     const inward=this.side*this.rail<0
     const target=this.side*this.rail>0||(!inward&&this.speed===0)?railGap:clearance
     const assist=clamp((target-gap)*8,0,2)
     // A foot on the ground can push the bike away even at zero speed.
     const move=inward?Math.max(assist,-this.rail*this.vx):assist
     this.x-=this.rail*move*dt
     // On a bend, leave the bike parallel to the road until the player
     // steers again, otherwise the next curve can drag it into the same rail.
     if((edge-this.x)*this.rail>=clearance-.01&&(this.side||!bend(this.m)))this.rail=0
     return
   }
   // Side input alone can walk the bike at up to 1.2 m/s without pedalling.
   const roll=clamp(this.speed/5,this.side&&!this.brake?.42:0)
   this.x+=this.vx*dt*roll+bend(old)-bend(this.m)
   if(this.x<=leftEdge||this.x>=rightEdge){
     this.rail=this.x<0?-1:1
     this.x=clamp(this.x,leftEdge,rightEdge)
     this.vx=this.steer=0
     this.contact('rail')
   }
 }
 advance(seconds:number){
   while(seconds>1e-8&&!this.ending){const d=Math.min(seconds,1/60);this.step(d);seconds-=d}
 }
 step(dt:number){
   this.time+=dt;this.addTime(dt)
   if(this.ending)return
   const old=this.m, section=this.section
   if(this.hold>0||this.stopped){
     this.pedalling=false;this.steady=this.cadence=this.vx=this.steer=this.effort=this.surge=0
     this.hold=Math.max(0,this.hold-dt);this.stamina=Math.min(100,this.stamina+dt*1.8)
     this.events(dt,old);return
   }
   if(this.airborne){
     // Momentum carries the bicycle until the wheels are back on the ground.
     const metres=this.speed*dt/3.6
     this.m+=metres*SCALE;this.wheel+=metres/.343
     this.vx=this.steer=this.cadence=0;this.pedalling=false
     this.events(dt,old);return
   }
   const descending=glide(this.m), walking=this.walking
   const up=uphill(old)
   if(up&&this.once('climbing'+hills.find(h=>old>=h&&old<h+178)))this.climbClean=true
   if(this.automatic)this.gear=preferred(this.m)
   if(up&&(this.zone!=='green'||walking||this.hard))this.climbClean=false
   // The stick requests a speed, independent of pointer event frequency.
   const push=this.brake?0:clamp(this.drive)
   this.pedalling=push>0&&!walking
   const cruising=this.cruise
   this.steady=!this.crossing&&!this.turnLeft&&this.pedalling&&this.zone==='green'&&push>=.75?this.steady+dt:0
   if(!cruising&&this.cruise){
     this.tip('巡航 · 速度 +15%','Cruise · +15%');this.say('X39');this.sound('bonus')
   }
   const normal=flatSpeed+(this.gear-preferred(this.m))*.52+(wind(this.m)?3:up?-1.6:0)
   const target=this.zone==='red'?11:this.zone==='blue'?14:normal
   let wanted=this.pedalling?target*(.24+.76*push)*(this.cruise?1.15:1)*(this.combo>=3?1.1:1):0
   if(this.auto)wanted=10.7
   if(this.turnLeft||this.crossing){
     const island=this.x< -34
     wanted=Math.min(wanted,island?10:14)
   }
   if(descending&&this.speed>0)wanted=28+2*push
   if(walking)wanted=flatSpeed/3*(this.auto?1:push)
   if(this.brake){
     this.pressed=this.brakeForce>.8?this.pressed+dt:0;wanted=0
     if(!this.hard&&this.pressed>.43&&this.speed>6){
       this.hard=true;this.tilt=this.time+.72;this.breakCombo();this.mood(descending?-8:-5);this.tip('急刹 · 敦敦往前一扑','Sharp braking');this.sound('brake')
     }
   }else {this.pressed=0;this.hard=false}
   // Reach 21.6 km/h in 2.8 s, then settle into cruise at 24.84 km/h.
   const gain=clamp(wanted-this.speed,-dt*(this.brake?8+13*this.brakeForce:walking?16:3.6),dt*(descending?1.9:acceleration))
   this.speed+=gain
   this.effort+=((this.pedalling?push:0)-this.effort)*(1-Math.exp(-6*dt))
   this.surge+=(clamp(gain/(dt*acceleration))-this.surge)*(1-Math.exp(-4*dt))
   if(this.speed>25&&descending&&this.once('fast'+drops.filter(d=>d<=this.m).length)){this.say('X41');this.mood(-10)}
   const drift=this.wobbly>this.time?.88*Math.sin(this.time*1.8):this.oneHand>this.time?.3:0
   const steering=this.rail*this.side>0?0:this.side*(this.sleeping?1.75:2.85)+(this.rail?0:drift)
   this.vx+=(steering-this.vx)*Math.min(1,dt*(this.sleeping?3.4:9))
   const limit=(25-17*clamp(this.speed/20))*Math.PI/180
   const turn=walking?0:clamp(steering/2.85,-1,1)
   this.steer+=(turn*limit-this.steer)*(1-Math.exp(-13*dt))
   const delta=this.speed*dt*SCALE/3.6
   if(this.crossing)this.followBridge(delta)
   else{
     this.m=Math.min(6000,this.m+delta)
     this.steerAcross(dt,old)
   }
   if(this.speed>25&&Math.abs(this.vx)>2.68&&descending&&this.once('turn'+section))this.contact('bike')
   this.wheel+=delta/SCALE/.343
   this.cadence=this.pedalling?Math.round(30+this.speed*1.9):0
   if(this.pedalling){
     const prev=this.pedalPhase
     this.pedalPhase+=dt*this.cadence*Math.PI/30
     if(Math.floor(prev/Math.PI)!==Math.floor(this.pedalPhase/Math.PI))this.sound('pedal')
   }
   if(this.m>=2020&&this.m<2550&&this.once('rider'))this.npc=this.m+33
   if(this.npc){
     const gap=this.distanceToRider
     this.npc+=dt*13*SCALE/3.6
     this.drafting=gap>=1&&gap<=3&&Math.abs(this.x-.66)<.65
     if(gap<.8&&gap>-.8&&Math.abs(this.x-.66)<.59&&this.once('rear'))this.contact('bike')
     if(gap<=0&&this.once('pass')){
       if(this.x<.05&&this.time-this.bell<6){this.civil(9);this.trick('礼貌超车','Polite pass');this.say('P04')}
       else if(!this.lane&&!this.flags.has('rear')){this.civil(-8);this.say('P07')}
     }
   }
   const effort=this.zone==='red'?6:this.zone==='blue'?.65:up?.45:.285
   const charge=walking?3.6:descending&&!this.pedalling?3.2:this.pedalling?-effort*push*(this.drafting?.5:1):1.6
   this.stamina=clamp(this.stamina+dt*charge,0,100)
   this.collectStars(old)
   if(this.stamina<=0&&!walking)this.penalize('stamina')
   if(this.stamina>=24)this.flags.delete('tired')
   if(walking||this.hot||this.bitten>this.time){
     if(this.once('unhappy'+Math.floor(this.time/2)))this.mood(-1)
   }
   for(const b of bumps)if(b>old&&this.m>=b&&!walking)this.seam()
   for(const a of this.visitors){
     if(a.m-this.m>100||a.at<old-12)continue
     if(a.type==='runner'&&a.met){
       // Plant a foot, recoil and sidestep before the front hub reaches the runner.
       const t=this.time-a.impact
       a.at=a.m+(.36*(1-(1-clamp(t/.27))**2)-a.walked)*SCALE
       if(t>1.1)a.walked+=dt*1.18
       continue
     }
     const v=a.type==='runner'?2.8:a.type==='bike'?3.82:a.type==='person'?1.05:a.type==='dog'?1.27:0
     const prev=a.at
     a.walked+=dt*v; a.at-=dt*v*SCALE
     const runner=a.type==='runner'
     if(!a.met&&prev>=old-.45*SCALE&&a.at<=this.m+(runner?1.38:.58)*SCALE&&Math.abs(this.x-a.x)<(a.type==='puddle'?.72:.58)){
       if(runner){
         a.impact=this.time
         // In a head-on encounter use the side away from the right shoulder
         // camera, unless the rider is already steering that way.
         const side=Math.abs(a.x-this.x)<.06?(this.vx<-.1?1:-1):Math.sign(a.x-this.x)
         a.deflect=side*1.19
       }
       a.met=true;this.contact(a.type)
       if(this.ending)return
     }
   }
   if(up&&!uphill(this.m)&&this.climbClean&&this.speed>=15){
     this.perfectAscent=true;this.trick('完美上坡','Perfect ascent')
   }
   for(const d of drops){
     if(old<d&&this.m>=d&&!this.buckled)this.penalize('helmet')
     if(old<d+185&&this.m>=d+185&&!this.flags.has('fast'+(drops.indexOf(d)+1))&&this.speed>=14){this.mood(5);this.say('X40')}
   }
   if(old<3000&&this.m>=3000&&this.speed>=16&&this.x<2&&!this.flags.has('badbend'))this.trick('弯道流畅','Flowing turn')
   if(bend(this.m)&&Math.abs(this.x)>.96)this.flags.add('badbend')
   this.events(dt,old)
   if(this.m>=6000&&!this.ending&&!this.hold)this.finish()
 }
}
