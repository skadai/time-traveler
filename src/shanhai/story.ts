import {Park} from './park.ts'
import {Ride,clamp,LIMIT} from './ride.ts'
import {lines} from './lines.ts'

// One narrator and one request can own the cockpit at a time.
// Events are spatial, so stops and missed inputs cannot skip a deadline.
export const wishes:Record<string,[number,string]>={
 plane:[3,'X04'],bird:[5,'X09'],rare:[5,'X10'],thirst:[20,'X14'],hungry:[20,'X15'],
 bell:[7,'X07'],steer:[9,''],why:[8,'X23'],fish:[8,'X24'],helmetWhy:[8,'X22'],
 play:[15,'X16'],climb:[20,''],again:[6,'X17'],slide:[15,''],catch:[6,''],
 pee:[40,'X28'],sleep:[50,'X33'],sing:[20,'X25'],comfort:[15,'X47'],
 dog:[9,'X11'],ping:[4,''],fork:[7,''],help:[9,''],photo:[7,'P05'],
 signal:[8,'X25'],boat:[5,''],shoe:[10,'X43']
}
const beats:[number,string][]=[
 [80,'X23?'],[290,'steer'],[485,'X03'],[615,'P03'],[956,'bell'],
 [1245,'B15'],[1550,'bird'],[1740,'rare'],[1890,'dog'],[2040,'fish'],[2220,'thirst'],[2430,'boat'],
 [2570,'X21'],[2850,'play'],[3150,'ping'],[3290,'helmetWhy'],[3450,'hungry'],
 [3650,'fork'],[3810,'signal'],[4160,'help'],[4290,'pee'],[4530,'P02'],[4580,'X32'],
 [4680,'sleep'],[4850,'X34'],[5120,'photo'],[5500,'X35'],[5750,'slide'],[5988,'gate']
]
export const lyrics=['红灯停','绿灯行','黄灯亮了','等一等','小手牵好','一起走']
export const spots=[['飞机','Plane'],['白鹭','Egret'],['黑脸琵鹭','Spoonbill'],['柯基','Corgi'],['帆船','Sailboat']]
export const pointables=['plane','bird','rare','ping','boat']
export class Adventure extends Ride {
 park=new Park()
 override get airborne(){return this.park.flying}
 override hop(){if(!this.park.jump(this))super.hop()}
 line='';lineUntil=0;lineQueue:string[]=[];captionTime=0
 missed:string[]=[]; promises=0; rest=0; sunTime=0; lastClang=0; seat='ride'
 caughtAt=-10; arrived=false
 get sliding(){return !this.ending&&(this.task==='catch'||this.time-this.caughtAt<.9)}
 entering(seconds:number){return this.arrived&&seconds<3.8}
 mini=false; gearHeld=0; played=0; tickets=false; signal='red'; shortcut=false; thanks=false
 memory:string[]=[]; sketch=''; trail:number[]=[]; echo=0; notes=0
 onSpeak=(id:string)=>{}
 constructor(){
   super()
   this.say=(s:string)=>{
     if(!lines[s]||this.sleeping&&s!=='X34'&&s!=='X35')return
     if(s==='X39'&&!this.once('cheer'))return
     this.lineQueue=[];this.line=s;this.lineUntil=this.time+2.45;this.onSpeak(s)
   }
 }
 // One continuous flyover. Slow riders can watch it pass while stationary.
 flightStart:number|null=null
 get flight(){return this.flightStart===null?(this.m-632)/21:this.time-this.flightStart}
 get task(){return this.request?.id||''}
 get session(){return this.request?this.time-this.request.started:0}
 get delta(){return this.request?.left||0}
 get activity(){return this.mini}
 get call(){return this.lineUntil>this.time?lines[this.line]:null}
 get brakeLine(){return this.m>3800&&this.m<3925&&this.signal==='red'}
 get answer(){return this.happy>=78?0:this.happy>=50?1:2}
 // The hold is within reach on the rising half of each beat.
 get reach(){return (this.session%1.65)/1.65}
 get canGrip(){return this.reach>=.19&&this.reach<.88}
 get cue(){return clamp((this.session%3)/3)}
 get recall(){
   const ids=[]
   if(this.penalties.includes('redlight'))ids.push('X55')
   if(this.penalties.some(id=>id==='crash'||id==='runner'))ids.push('X54')
   if(this.thanks)ids.push('X50')
   if(this.finds.includes('rare'))ids.push('X51')
   if(this.finds.includes('dog'))ids.push('X49')
   if(this.penalties.includes('wet'))ids.push('X53')
   else if(this.flags.has('dry'))ids.push('X52')
   return ids
 }
 reward(id:string,value:number){
   this.mood(value);this.stickers.push(id);this.sound('bonus')
 }
 clear(){
   this.request=null;this.mini=false;this.stopped=false;this.promises=0;this.seat='ride'
 }
 ask(id:string,replace=false){
   if(!wishes[id]||this.ending)return
   if(!replace&&(this.request&&this.task!=='comfort'||this.sleeping))return
   this.clear()
   const [left,line]=wishes[id]
   this.request={id,left,started:this.time,step:0,score:0,choice:''}
   if(line)this.say(line)
   if(pointables.includes(id)){this.oneHand=0;this.sound(id)}
   if(id==='sleep'){this.sleeping=true;this.clear();return}
   if(['climb','catch','sing'].includes(id)){
     this.stopped=true;this.speed=0;this.mini=true
     if(id==='climb'||id==='catch')this.seat='play'
   }
 }
 override penalize(id:string){
   if(id==='pee'||id==='pants')id='wet'
   super.penalize(id)
   if(this.ending)return
   if(id==='stamina')this.lineQueue=['B17']
   if(id==='shoe'&&!this.request){this.flags.add('collectShoe');this.ask('shoe')}
   if(id==='sun')this.flags.add('sunburn')
   if(id==='crash'||id==='runner')this.sleeping=false
   if(id==='queue')this.tickets=true
   if(id==='promise')this.promises=0
   if(id==='snack')this.flags.delete('eating')
 }
 override finish(id=0){
   if(this.ending)return
   this.memory=this.recall
   super.finish(id);this.clear()
   this.arrived=id===0&&this.ending!==3
   if(this.ending!==3)this.photos.push('wheel')
   this.history.push([this.elapsed,this.happy])
 }
 refuse(){
   const id=this.task
   if(!id)return
   this.missed.push(id)
   if(this.promises)this.penalize('promise')
   else if(id==='pee')this.penalize('wet')
   else if(!['shoe','again','help','photo','fork','boat','rare','ping'].includes(id)){
     this.mood(-8);this.say(id==='play'?'B03':'X18')
   }
   this.clear()
 }
 // Stationary interactions account for their total duration, including time
 // already spent playing. There is no requirement to watch a 20 s animation.
 spend(t:number){this.addTime(Math.max(0,t-this.session))}
 resolve(key:string){
   const a=this.request
   if(!a||this.ending)return
   const id=a.id
   if(key==='skip'){this.refuse();return}
   if(key==='later'&&id==='play'&&this.banned<=this.time&&!this.promises){
     a.left+=10;this.promises=this.time+10;this.say('B02');this.lineQueue=['X19'];return
   }
   if(key==='point'&&pointables.includes(id)){
     if(a.step===0){a.step=1;this.oneHand=this.time+.74;this.sound('focus');return}
     if(this.time>this.oneHand){a.step=0;return}
     if(id!=='ping'&&!this.finds.includes(id))this.finds.push(id)
     this.reward(id,5);this.say(id==='ping'?'P06':id==='plane'?'X05':id==='rare'?'X10':'X39')
     if(id==='plane')this.lineQueue=['B04']
     this.clear();return
   }
   if(id==='bell'||id==='steer'){
     if(a.step)return
     a.step=1;a.left=id==='bell'?10:8;a.started=this.time
     if(id==='bell'){this.say('X08');this.ring()}
     else this.wobbly=this.time+8
     return
   }
   if(id==='dog'){
     if(key==='ask'){a.step=1;this.say('B05');this.lineQueue=['P01'];this.addTime(1.8);return}
     if(key==='pet'&&a.step){this.say('X12');this.reward(id,12);this.finds.push('dog');this.addTime(14)}
     else {this.say('X13');this.mood(-10);this.sound('bark')}
     this.clear();return
   }
   if(id==='play'||id==='again'||id==='slide'){
     if(key!=='stop'||this.promises>this.time)return
     this.addTime(4);this.ask(id==='slide'?'catch':'climb',true);return
   }
   if(id==='climb'){
     if(!this.canGrip||this.session<a.score){this.sound('bump');return}
     a.score=this.session+.58
     if(Number(key)===a.step){
       a.step++;this.sound('pluck')
       if(a.step===5){
         this.spend(20);this.reward('play',15);this.photos.push('climb');this.say('X17')
         if(++this.played<2)this.ask('again',true);else this.clear()
       }
     } else {a.step=Math.max(0,a.step-1);this.sound('bump')}
     return
   }
   if(id==='catch'){
     if(this.cue>.69&&this.cue<.96){
       // Include the lift in the existing twenty seconds of play.
       this.spend(20-.9)
       if(this.ending)return
       this.caughtAt=this.time;this.wait(.9);this.reward('slide',15);this.clear()
     }
     else {a.score++;this.sound('bump')}
     return
   }
   if(id==='pee'){
     if(!a.choice){
       a.choice=key;this.say('B07')
       if(key==='back'){this.rest=this.m;this.addTime(24);a.left-=24}
       else this.rest=this.m+201
       return
     }
     if(this.m>=this.rest&&key==='stop'){
       this.addTime(a.choice==='back'?6:15)
       if(a.choice!=='back')this.bag.water=3
       this.flags.add('dry');this.reward(id,17);this.say('X29');this.clear()
     }
     return
   }
   if(['why','fish','helmetWhy'].includes(id)){
     if(!a.step){a.choice=key;a.step=1;if(id==='why')this.say(['B10','B11','B12'][Number(key)]);return}
     if(Number(a.choice)===this.answer){this.reward(id,10);this.addTime(6)}
     else this.mood(-2)
     this.clear();return
   }
   if(id==='help'){this.thanks=true;this.say('B06');this.addTime(10);this.civil(8);this.clear();return}
   if(id==='fork'){
     if(key==='short'){
       this.shortcut=true
       if(this.random()<(this.checked?.24:.4))this.penalize('flat')
       else {this.m=Math.min(3790,this.m+105);this.tip('抄近道 · 省了十秒','Shortcut · 10 s saved');this.addTime(-4)}
     }
     this.clear();return
   }
   if(id==='shoe'){this.addTime(10);this.barefoot=false;this.clear();return}
   if(id==='signal'){this.ask('sing',true);return}
   if(id==='photo'){
     if(key==='wait'){this.photos.push('photo');this.addTime(6);this.civil(4)}
     else this.seam()
     this.clear();return
   }
   if(id==='sing'){
     const bar=Math.floor(this.session/3)
     if(bar<6&&a.choice!==String(bar)){
       a.choice=String(bar)
       if(Math.abs(this.cue-.56)<.21){a.score++;this.sound('sing')}
       else this.sound('bump')
     }
     return
   }
   if(id==='comfort'){
     if(key===String(a.step%3)){
       a.step++;this.sound('pluck')
       this.say(a.step%2?'B08':'B09')
       if(a.step>=3){
         this.mood(Math.max(0,30-this.happy))
         this.clear()
       }
     }
   }
 }
 give(item:keyof Ride['bag']){
   const ok=this.use(item)
   if(!ok)return false
   if(item==='biscuit')this.flags.add('eating')
   if(item==='candy'||this.task==='hungry'&&item==='biscuit'||this.task==='thirst'&&item==='water'){
     if(item!=='candy')this.reward(this.task,12)
     if(['thirst','hungry','comfort'].includes(this.task))this.clear()
   }
   return true
 }
 expire(){
   const a=this.request
   if(!a)return
   const id=a.id
   if(id==='sing'){
     this.signal='green';this.say(a.score>=4?'X26':'X27')
     if(a.score>=4)this.reward('sing',15)
   }else if(id==='comfort'){this.mood(Math.max(0,30-this.happy))}
   else if(id==='bell'&&a.step)this.reward(id,3)
   else if(id==='steer'&&a.step){
     if(a.score<1.5)this.reward(id,20);else this.mood(-8)
   }else if(id==='signal'){this.signal='green';this.penalize('redlight')}
   else if(id==='pee')this.penalize('wet')
   else if(this.promises)this.penalize('promise')
   else if(id==='photo')this.seam()
   else if(!['shoe','again','help','fork','rare','boat','ping'].includes(id)){
     this.missed.push(id);this.mood(-15)
     if(id==='plane')this.say('X06')
   }
   this.clear()
 }
 override events(dt:number,old:number){
   if(this.ending)return
   this.park.step(this,old,dt)
   if(this.flightStart===null&&this.m>=632)this.flightStart=this.time-this.flight
   if(this.flight>=3.75&&this.flight<6.75&&this.once('planeCall'))this.ask('plane')
   if(this.lineQueue.length&&this.time>=this.lineUntil)this.say(this.lineQueue.shift()!)
   if(this.m>1500&&this.m<2500&&this.speed<1){
     this.sunTime+=dt
     if(this.sunTime>10&&this.once('sun'))this.penalize('sun')
     if(!this.crossing&&this.x< -1.2&&this.once('mosquito'))this.penalize('mosquito')
   }else {this.sunTime=0;if(this.m<1500||this.m>=2500)this.hot=false}
   if(this.oneHand<this.time)this.flags.delete('eating')
   if(this.barefoot&&!this.request&&!this.sleeping&&this.once('collectShoe'))this.ask('shoe')
   if(!this.happy&&!this.request&&this.hold<=0){this.sleeping=false;this.ask('comfort',true)}
   if(this.request){
     const a=this.request
     a.left-=dt
     if(a.step&&pointables.includes(a.id)&&this.time>this.oneHand)a.step=0
     if(a.id==='bell'&&a.step&&this.time>this.lastClang+1.6){
       this.lastClang=this.time;this.ring()
       if(Math.abs(this.m-1960)<22||Math.abs(this.m-3250)<18)this.civil(-5)
     }
     if(a.id==='steer'&&a.step&&(Math.abs(this.x)>.85||this.speed<3))a.score+=dt
     if(a.id==='signal'){
       // Only crossing the line can incur a fine. Coasting up to it is legal.
       if(this.m>=3925)this.expire()
       else if(this.speed<.5||this.brake&&this.speed<2)this.resolve('stop')
       else a.left=Math.max(dt,a.left)
     }
     if(a.id==='play'&&this.brake&&this.speed<1&&this.time>=this.promises)this.resolve('stop')
     if(a.id==='pee'&&a.choice&&this.m>=this.rest&&this.brake&&this.speed<1)this.resolve('stop')
     if(a.left<=0&&a===this.request)this.expire()
   }
   for(const [m,action] of beats){
     if(m<=old||m>this.m)continue
     if(action==='gate'){
       if(this.elapsed>=LIMIT*70/85&&!this.tickets)this.penalize('queue')
     }else if(action==='X35'){
       if(this.sleeping)this.reward('sleep',20)
       this.sleeping=false;this.say('X35')
     }else if(action==='P02'){
       if(this.thanks){this.bag.candy++;this.say(action);this.lineQueue=['X31'];this.mood(8)}
     }else if(action==='photo'&&this.sleeping){
       this.sleeping=false;this.ask('photo');this.sleeping=true
     }else if(action==='X23?')this.ask('why')
     else if(lines[action]){
       this.say(action)
       if(action==='X34')this.speed=Math.min(this.speed,10)
       if(action==='X21')this.sound('ball')
     }else if(action==='rare'&&this.random()>.2)continue
     else if(action==='signal'||action==='pee'||action==='slide'){if(this.task==='hungry')this.expire();this.ask(action,true)}
     else this.ask(action)
   }
 }
}
