// Pure fixed-step checks. The test driver uses the same stick, steering and gears as the UI.
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {createServer} from 'vite'
import {Ride,SCALE,energyStars,starReach,starEnergy,hhmm,START,GONDOLA_OFFSET,zone,hills,uphill,glide,bend,preferred,LIMIT,traffic} from '../src/shanhai/ride.ts'
for(let minute=0;minute<=85;minute++){
 const time=START+minute
 assert.equal(hhmm(minute/85*LIMIT),Math.floor(time/60)+':'+String(time%60).padStart(2,'0'))
}
const ride=(m=0)=>Object.assign(new Ride(),{m,automatic:false})
for(const g of [4,5,6])assert.equal(zone(400,g),'green')
for(const g of [1,2,3])assert.equal(zone(3505,g),'green')
import {stickAxes,rideInput} from '../src/shanhai/controls.ts'
const controls=(dx,dy,...keys)=>rideInput(new Set(keys),stickAxes(dx,dy,40))
const bike=new Ride()
assert.equal(bike.automatic,true)
assert.equal(controls(3,2).drive,0)
assert.equal(controls(0,0,'ArrowLeft').side,-1)
assert.equal(controls(0,0,'KeyD').side,1)
assert(controls(0,0,'KeyW','KeyS').brake)
assert.equal(controls(0,0,'ArrowUp','ArrowDown').drive,0)
assert.equal(controls(0,0,'ArrowUp').drive,1)
assert.equal(controls(0,0,'KeyW').drive,1)
Object.assign(bike,controls(0,-20));bike.advance(2)
assert(bike.speed>7&&bike.speed<14)
const launch=new Ride()
Object.assign(launch,controls(0,-90));launch.advance(1);assert(launch.speed>7.7&&launch.speed<7.9&&launch.surge>.96)
launch.advance(2);assert(launch.speed===21.6)
launch.advance(.3);assert(Math.abs(launch.speed-21.6)<.01)
launch.advance(1.2)
assert(Math.abs(launch.speed-24.84)<.01&&launch.cruise&&launch.m>52&&launch.m<54)
const half=bike.speed
Object.assign(bike,controls(0,-90));bike.advance(.6)
assert(bike.speed>half+3&&bike.surge>.87)
bike.advance(3.9)
assert(bike.speed>19&&bike.cruise&&bike.m>75)
Object.assign(bike,controls(30,-40));bike.advance(.55)
assert(bike.x>.3&&bike.drive>0&&bike.pedalling)
Object.assign(bike,controls(-30,-40));bike.advance(1)
assert(bike.x<0&&bike.speed>10)
Object.assign(bike,controls(0,0));const coasting=bike.speed;bike.advance(.5)
assert(!bike.pedalling&&bike.speed>0&&bike.speed<coasting)
Object.assign(bike,controls(0,24));bike.advance(2)
assert(!bike.hard&&bike.speed===0)
Object.assign(bike,controls(0,0));const parked=bike.m;bike.advance(1)
assert.equal(bike.m,parked)
for(const m of [200,895,1700,3510]){
 const test=Object.assign(new Ride(),{m,drive:1})
 test.advance(1)
 assert.equal(test.gear,preferred(m));assert.equal(test.zone,'green')
}
const hill=ride(3500);hill.gear=6;hill.drive=1;hill.advance(1);assert(Math.abs(hill.stamina-94)<.01)
const shift=ride(826);shift.speed=19;shift.shift(-1);shift.shift(-1);assert.equal(shift.combo,1)
for(const load of [true,false]){
 let count=0
 for(let i=0;i<20;i++){
   const r=ride(3510);r.random=()=>(i+.5)/20
   r.drive=1;r.advance(.1);if(!load)r.drive=0
   r.shift(-1)
   if(r.penalties.includes('chain'))count++
 }
 assert.equal(count,load?5:0)
}
const low=ride(3600);low.gear=6;low.stamina=1;low.speed=18;low.drive=1;low.advance(1.1)
assert(low.walking);assert.equal(low.speed,7.2);const before=low.stamina;low.use('drink');assert.equal(low.stamina,before+50)
const lift=ride(176);lift.speed=19;lift.hop();lift.advance(.4)
assert.equal(lift.combo,1);assert.equal(lift.happy,73)
const miss=ride(176);miss.speed=19;miss.advance(.4);assert.equal(miss.happy,66)
const down=ride(1281);down.speed=24;down.drive=1;down.advance(.7)
assert.equal(down.happy,60);down.brake=true;down.advance(.17);assert.equal(down.happy,60)
down.advance(.32);assert.equal(down.happy,52)
const draft=ride(2040);draft.gear=8;draft.npc=2046;draft.x=.66;draft.flags.add('rider');draft.speed=13
draft.drive=1;draft.advance(.3);assert(draft.drafting);assert(Math.abs(draft.stamina-(100-.3*.285/2))<.001)
draft.ring();draft.x=-.55;draft.advance(2);assert(draft.civility>80)
// Loss and pickup use simulation time, not screen frames. Starting at a
// checkpoint, riding past a star or stopping on it must never double-pay.
assert.equal(starEnergy,12)
assert.equal(energyStars.length,15)
for(const [i,{m,x}] of energyStars.entries()){
 assert(Math.abs(x)+starReach<2)
 if(i)assert(m-energyStars[i-1].m>155)
 const r=Object.assign(new Ride(),{m:m-1,x,stamina:30,speed:24,drive:1})
 r.advance(.1)
 assert.equal(r.stars,1)
 assert.equal(r.starGain,12)
 assert(Math.abs(r.stamina-42)<.05)
 r.speed=r.drive=0;r.advance(1);assert.equal(r.stars,1)
}
const capped=Object.assign(new Ride(),{m:119,speed:17,drive:1,stamina:99})
capped.advance(.1)
assert.equal(capped.stars,1);assert.equal(capped.starGain,1);assert(capped.stamina<=100)
const tired=Object.assign(new Ride(),{m:118,drive:1})
tired.penalize('stamina');tired.advance(1)
assert.equal(tired.stars,1);assert(tired.stamina<24&&!tired.walking&&tired.pedalling)
const atZero=Object.assign(new Ride(),{m:119.9,speed:24,stamina:.001,drive:1})
atZero.advance(.05);assert(!atZero.walking&&!atZero.penalties.includes('stamina'))
const partial=Object.assign(new Ride(),{m:115,speed:25,drive:1,x:starReach+.01})
partial.advance(.4);assert.equal(partial.stars,0)
partial.x=0;partial.advance(.2);assert.equal(partial.stars,0)
for(const hz of [10,60,120])for(const route of ['all','straight','miss']){
 const r=Object.assign(new Ride(),{drive:1})
 let chimes=0
 r.sound=id=>{if(id==='star')chimes++}
 while(!r.ending){
   const x=r.star?.x??0
   const aim=route==='all'?x:route==='straight'?0:x>0?-1.32:1.32
   r.side=Math.max(-1,Math.min(1,(aim-r.x)*2))
   r.advance(1/hz)
   assert(!r.walking&&r.stamina<=100)
 }
 assert.equal(r.stars,route==='all'?15:route==='straight'?9:0)
 assert.equal(chimes,r.stars);assert.equal(r.bag.drink,1);assert.equal(r.m,6000)
 if(route==='all')assert(!r.penalties.includes('crash'))
 if(hz===60)console.log('Energy',route,r.stars,'stars, finish',r.stamina.toFixed(1),'stamina',r.time.toFixed(1),'seconds')
}
const lane=ride();lane.speed=18;lane.x=1.99;lane.side=1;lane.advance(.18)
lane.x=1.88;lane.advance(.13);assert.equal(lane.lane,1)
assert.deepEqual(lane.penalties,[]);assert.equal(lane.civility,80)
for(const dir of [-1,1]){
 const slow=Object.assign(new Ride(),{side:dir})
 slow.advance(.5);assert(Math.abs(slow.steer*180/Math.PI-25*dir)<.1)
 Object.assign(slow,{speed:20,steady:4,drive:1});slow.advance(.45)
 assert(Math.abs(slow.steer*180/Math.PI-8*dir)<.1);assert(dir*slow.lean<-.18)
 slow.side=0;slow.advance(.65)
 assert(Math.abs(slow.steer)<.001&&Math.abs(slow.lean)<.001)
}
// A continuous scrape counts once. Releasing the turn or steering back, even
// after coasting to a complete stop, must get the family clear of the edge.
for(const [dir,edge] of [[-1,-1.94],[1,7.19]])for(const hz of [10,60,120]){
 const run=(r,t)=>{for(let n=0;n<Math.round(t*hz);n++)r.advance(1/hz)}
 const drive=dir<0?'ArrowLeft':'KeyD',away=dir<0?'ArrowRight':'KeyA'
 const near=()=>Object.assign(ride(41),{x:edge-dir*.24,speed:14},controls(0,0,'ArrowUp',drive))
 const r=near()
 let bumps=0
 r.sound=id=>{if(id==='bump')bumps++}
 run(r,2.2)
 assert.equal(bumps,1,'only one slowdown per scrape')
 assert.equal(r.vx,0)
 assert(r.speed>16&&Math.abs((edge-r.x)*dir-.3)<.01)
 const m=r.m
 Object.assign(r,controls(0,-50));run(r,1)
 assert((edge-r.x)*dir>1 && r.m>m+12 && r.speed>16,'straight ahead must leave the edge')
 const x=r.x
 run(r,.5)
 assert(Math.abs(x-r.x)<.03,'stay in the same lane once clear')
 Object.assign(r,controls(44*dir,-35));run(r,1)
 assert.equal(bumps,2,'a new collision still counts')
 assert.deepEqual(r.penalties,[])
 const stopped=near()
 run(stopped,.4);Object.assign(stopped,controls(0,0));run(stopped,3)
 assert.equal(stopped.speed,0)
 const at=stopped.m,parked=stopped.x
 Object.assign(stopped,controls(0,0,away));run(stopped,.8)
 assert((parked-stopped.x)*dir>.7&&stopped.m===at,'opposite key alone must free a stopped bike')
 Object.assign(stopped,controls(0,-40));run(stopped,1)
 assert(stopped.m>at+2)
 const reverse=near()
 run(reverse,.4);Object.assign(reverse,controls(-dir*42,-36));run(reverse,.2)
 assert((edge-reverse.x)*dir>.22,'reverse stick must work immediately')
 const bendRide=Object.assign(near(),{m:dir<0?2750:2690})
 const contact=bendRide.contact.bind(bendRide)
 let scrapes=0
 bendRide.contact=type=>{if(type==='rail')scrapes++;contact(type)}
 run(bendRide,10)
 assert((edge-bendRide.x)*dir>.29&&bendRide.speed>16)
 Object.assign(bendRide,controls(0,-50));run(bendRide,9)
 assert(bendRide.m>3000&&(edge-bendRide.x)*dir>1)
 assert.equal(scrapes,1,'S bend must not pull a released bike back into the rail')
}
const safe=Object.assign(new Ride(),{x:4.41,drive:1})
while(safe.m<1501&&!safe.ending){if(safe.bump-safe.m<7)safe.hop();safe.advance(.05);assert.equal(safe.lane,1)}
assert(safe.m>=1500);assert.deepEqual(safe.penalties,[]);assert.equal(safe.civility,80)
for(const a of traffic.filter(v=>v.type==='runner')){
 const contact=Object.assign(new Ride(),{m:a.m-28,x:a.x,speed:18,drive:1})
 contact.advance(2)
 assert.deepEqual(contact.penalties,['runner']);assert.equal(contact.civility,68)
 assert(contact.m>a.m&&contact.speed>12&&Math.abs(contact.elapsed-10)<.001)
}
// Runner plants a foot and clears the wheel, including at top speed.
for(const speed of [7,18,30])for(const offset of [-.48,0,.48]){
 const r=Object.assign(new Ride(),{m:228,x:3.18+offset,speed,drive:1})
 const runner=r.visitors.find(v=>v.type==='runner')
 let beside=0
 for(let frame=0;frame<215;frame++){
   r.advance(1/60)
   if(Math.abs(runner.at-r.m)/SCALE<.86){
     beside++
     assert(Math.abs(r.visitorX(runner)-r.x)>.61,'runner clips frame at '+speed)
   }
 }
 assert(beside>0&&Math.abs(runner.deflect)>1&&r.penalties.join()==='runner')
 if(!offset)assert(runner.deflect<0,'Head-on runner must exit opposite the right shoulder camera')
}
for(let i=0;i<50;i++){
 const r=ride();r.combo=4;const living=i%5<3
 r.contact(['person','bike','dog','pier','rail'][i%5])
 assert.equal(r.penalties.includes('crash'),living);assert.equal(r.combo,0)
}
for(const auto of [false,true]){const idle=ride();idle.auto=auto;idle.advance(LIMIT+.1);assert.equal(idle.ending,3);assert(idle.m<6000)}
export function run(r,expert,events=()=>{}){
 r.random=()=>.72
 while(!r.ending && r.time<550){
   const turn=r.m>2710&&r.m<3010
   const obstacle=traffic.find(a=>a.m>r.m-6&&a.m-r.m<32&&Math.abs(a.x)<.86)
   const x=obstacle?-1.18:turn?-bend(r.m+4):r.m>1965&&r.m<2310?-.33:0
   r.side=Math.max(-1,Math.min(1,(x-r.x)*2))
   r.brake=glide(r.m)&&r.speed>23
   const g=preferred(uphill(r.m)?r.m:r.m+16)
   if(!r.automatic&&g!==r.gear)r.shift(Math.sign(g-r.gear))
   if(r.bump-r.m<8&&expert)r.hop()
   if(r.distanceToRider>0&&r.distanceToRider<5&&r.time-r.bell>5)r.ring()
   r.drive=glide(r.m)&&r.speed>=1?0:expert?1:.86
   if(r.stamina<20&&r.bag.drink)r.use('drink')
   events(r)
   r.advance(.05)
 }
 console.log(expert?'Fast':'Regular',r.m,r.time.toFixed(1),r.clock,r.ending,'best combo',r.best,'penalties',r.penalties.join(','))
 return r
}
const ascent=ride(850);ascent.gear=2;ascent.speed=18
for(let i=0;i<30&&uphill(ascent.m);i++){ascent.drive=1;ascent.advance(.5)}
assert(ascent.perfectAscent&&ascent.combo>0)
const coast=ride(1280);coast.speed=18;coast.advance(5);assert(coast.speed>25&&coast.happy===60)
for(const a of traffic.filter(x=>['bike','person','dog'].includes(x.type))){
 const visitor=ride(a.m-40);visitor.x=a.x;visitor.speed=18;visitor.advance(.5)
 assert(visitor.visitors.find(v=>v.m===a.m).at<a.m)
 visitor.advance(15);assert(visitor.penalties.includes('crash'))
}
const fast=run(ride(),true),normal=run(new Ride(),false)
assert(fast.m===6000&&normal.m===6000&&fast.time<normal.time&&fast.best>=3)
assert(Math.abs(normal.time-360)<42&&Math.abs(fast.time-300)<32)
console.log('Ride: 8 gears, load/release, 50 contacts, controls, lane discipline, 2 full routes, idle and unattended deadline OK')
import {Adventure, wishes, pointables} from '../src/shanhai/story.ts'
import {penalties} from '../src/shanhai/ride.ts'
import {lines} from '../src/shanhai/lines.ts'
assert.equal(Object.keys(lines).length,80)
const family=Object.keys(lines).filter(id=>/^[XB]/.test(id)).sort()
assert.equal(family.length,72)
const takes=readdirSync('src/shanhai/mandarin').filter(f=>f.endsWith('.mp3')).sort()
assert.deepEqual(takes,family.map(id=>id+'.mp3'))
for(const file of takes)assert(readFileSync('src/shanhai/mandarin/'+file).length>5000,file)
console.log('Mandarin: 55 child and 17 father lines matched to the bilingual script')
assert.equal(Object.keys(penalties).length,15)
for(const key of Object.keys(penalties)){
 const r=new Adventure();r.penalize(key);assert(r.penalties.includes(key))
}
for(const key of 'pee play plane bird thirst hungry bell steer why sleep sing'.split(' ')){
 const r=new Adventure();r.ask(key);r.ask('dog')
 if(key==='sleep'){assert(r.sleeping&&!r.request);continue}
 assert.equal(r.task,key)
 if(pointables.includes(key)){
   r.resolve('point');assert.equal(r.task,key);r.resolve('point');assert(r.finds.includes(key))
 }
}
for(const buckled of [false,true]){
 const r=new Adventure()
 Object.assign(r,{m:1278,buckled,speed:16})
 r.advance(.3)
 assert.equal(r.penalties.includes('helmet'),!buckled)
 assert(r.buckled)
}
const pact=new Adventure();pact.ask('play');pact.resolve('later');assert.equal(pact.delta,25)
pact.advance(25.1);assert.equal(pact.happy,50);assert(pact.banned>pact.time+59)
const tears=Object.assign(new Adventure(),{happy:0,speed:16,drive:1});tears.advance(.1);assert.equal(tears.task,'comfort')
for(const n of ['0','1','2'])tears.resolve(n)
assert.equal(tears.happy,30);assert(tears.speed>15&&!tears.stopped&&tears.elapsed<.2)
const fuel=new Adventure();fuel.penalize('chain');assert(!fuel.give('biscuit'));assert(fuel.oily)
const wet=new Adventure();wet.ask('pee');wet.advance(40.05);assert(wet.penalties.includes('wet'));assert(!wet.hold&&Math.abs(wet.elapsed-60.05)<.001)
const cheap=new Adventure();cheap.random=()=>.12;cheap.ask('fork');cheap.resolve('short');assert(cheap.elapsed===40&&!cheap.walking)
for(const checked of [true,false]){
 const r=new Adventure();r.random=()=>.32;r.checked=checked;r.ask('fork');r.resolve('short')
 assert.equal(r.penalties.includes('flat'),!checked)
}
const wall=new Adventure();wall.ask('climb');wall.resolve('0')
assert.equal(wall.request.step,0);wall.advance(.5);wall.resolve('0');wall.resolve('1')
assert.equal(wall.request.step,1)
const point=new Adventure();point.ask('plane');point.resolve('point');point.advance(.78)
assert.equal(point.request.step,0);point.resolve('point');point.resolve('point');assert(point.finds.includes('plane'))
const slide=new Adventure()
slide.m=5750;slide.ask('slide');slide.resolve('stop')
assert(slide.sliding);slide.advance(1);slide.resolve('catch')
assert.equal(slide.task,'catch');assert(!slide.stickers.includes('slide'))
slide.advance(1.34);slide.resolve('catch')
assert(slide.sliding&&!slide.request&&!slide.moving)
assert.equal(slide.happy,85)
slide.advance(.91);assert(!slide.sliding&&slide.moving)
assert(Math.abs(slide.elapsed-24)<.02);assert.equal(slide.stickers.filter(x=>x==='slide').length,1)
const missed=new Adventure();missed.advance(LIMIT+.1);assert.equal(missed.ending,3)
for(const [time,happy,end] of [[539,60,1],[539,59,2],[540,100,3]]){
 const r=new Adventure();Object.assign(r,{elapsed:time,happy});r.finish();assert.equal(r.ending,end)
 assert.equal(r.entering(1),end!==3)
 assert(!r.entering(3.8))
}
const memories=new Adventure()
memories.finds.push('dog','rare');memories.thanks=true;memories.penalties.push('redlight','crash','wet')
assert.equal(memories.recall.length,6)
assert.equal(hhmm(0),'17:20');assert.equal(hhmm(540),'18:45')
const chosen=new Set()
function play(r){
 const ask=r.request
 if(!ask)return
 const id=ask.id
 chosen.add(id)
 if(pointables.includes(id)){r.resolve('point');return}
 if(['why','fish','helmetWhy'].includes(id))r.resolve(String(r.answer))
 else if(id==='dog')r.resolve(ask.step?'pet':'ask')
 else if(id==='climb'||id==='comfort')r.resolve(String(ask.step%3===ask.step||id==='climb'?ask.step:ask.step%3))
 else if(id==='sing'){if(r.cue>.5&&r.cue<.62)r.resolve('sing')}
 else if(id==='steer'||id==='bell'||id==='help')r.resolve('yes')
 else if(id==='thirst')r.give('water')
 else if(id==='hungry')r.give('biscuit')
 else if(id==='photo')r.resolve('wait')
 else if(id==='pee')r.resolve(ask.choice?'stop':'ahead')
 else if(['play','signal','slide'].includes(id))r.resolve('stop')
 else if(id==='catch'){if(r.cue>.74)r.resolve('catch')}
 else r.resolve('skip')
}
// Ride the first three bumps in the default story mode. An automatic
// downshift at 850 m is not a trick. The rider still earns the climb.
const streak=new Adventure()
Object.assign(streak,controls(0,-40))
const rideUntil=m=>{
 while(streak.m<m&&!streak.ending)streak.advance(.05)
 assert(!streak.ending)
}
for(const [i,marker] of [180,520,1010].entries()){
 rideUntil(marker-7)
 assert.equal(streak.combo,i)
 if(i===2)assert.equal(streak.gear,2)
 streak.hop()
 rideUntil(marker+1)
 assert.equal(streak.combo,i+1)
}
rideUntil(1026)
assert.equal(streak.combo,3)
assert(Math.abs(streak.speed-(21.6-1.6)*1.15*1.1)<.01)
rideUntil(1032)
assert.equal(streak.combo,4)
assert.equal(streak.best,4)
assert.equal(streak.gear,5)
Object.assign(streak,controls(0,40))
streak.advance(.55)
assert(streak.hard);assert.equal(streak.combo,0);assert.equal(streak.best,4)
for(const automatic of [false,true]){
 const r=Object.assign(new Adventure(),{automatic,m:175,speed:18,drive:1})
 r.hop();r.advance(.5)
 assert.equal(r.combo,1);assert.equal(r.happy,73)
 r.automatic=!automatic;r.advance(.5)
 assert.equal(r.combo,1)
 r.seam();assert.equal(r.combo,0);assert.equal(r.best,1)
}
for(const [id,cost] of Object.entries({crash:8,runner:8,flat:40,redlight:15,chain:8,wet:20,helmet:5,queue:18})){
 const fine=Object.assign(new Adventure(),{speed:16,drive:1,elapsed:90,happy:4})
 fine.penalize(id)
 assert.equal(fine.cost,id);assert.equal(fine.speed,16);assert.equal(fine.elapsed,90+cost)
 assert.equal(fine.clock,hhmm(90+cost));assert(!fine.hold&&!fine.stopped)
 fine.advance(.5);assert(fine.m/SCALE>2.4&&fine.speed>16&&!fine.stopped)
 const late=Object.assign(new Adventure(),{m:5987,speed:17,elapsed:LIMIT-cost+.1})
 late.penalize(id);late.advance(1);assert.equal(late.ending,3);assert.equal(late.clock,'18:45')
 assert(!late.photos.includes('wheel'));assert(late.history.length>=2)
}
const passing=Object.assign(new Adventure(),{m:632})
passing.advance(4);assert.equal(passing.task,'plane')
passing.resolve('point');passing.resolve('point')
passing.advance(14);assert(passing.flight>15&&!passing.request)
const crossing=Object.assign(new Adventure(),{m:3809,speed:18,drive:1})
crossing.advance(8)
assert.deepEqual(crossing.penalties,['redlight']);assert(crossing.m>3925&&crossing.speed>16)
assert(Math.abs(crossing.elapsed-23)<.001)
const stopLight=Object.assign(new Adventure(),{m:3809,speed:18,drive:1})
stopLight.advance(.12);assert.equal(stopLight.task,'signal')
Object.assign(stopLight,controls(0,28));stopLight.advance(2)
assert.equal(stopLight.task,'sing');assert.equal(stopLight.speed,0);assert(!stopLight.penalties.includes('redlight'))
const caring=run(new Adventure(),true,play)
console.log('Story:',[...chosen].join(' '),caring.stickers,caring.memory,caring.photos,caring.elapsed)
assert.equal(caring.ending,1)
assert(caring.automatic&&caring.best>=3,"Story mode should earn a riding combo without manual shifting")
assert(caring.thanks&&caring.flags.has('dry')&&caring.photos.includes('wheel')&&caring.photos.includes('climb'))
const asleep=run(new Adventure(),true,r=>{
 if(!r.task)return
 if(r.task==='comfort'||r.task==='signal')r.resolve('stop')
 else if(r.task==='pee')r.refuse()
 else if(r.task!=='sing')r.refuse()
})
assert.equal(asleep.ending,2)
// Continuous riding saves a restart after the queue. Leave five seconds
// later to exercise the late ending on the leisurely, two-climb route.
const delayed=new Adventure();delayed.advance(5)
const late=run(delayed,false,r=>{
 if(r.task==='again')r.resolve('stop')
 else play(r)
})
console.log('Story: alternate runs',asleep.ending,asleep.happy,late.ending,late.elapsed)
assert.equal(late.ending,3)
console.log('Story: 80 lines, 11 wishes, deadlines, 15 consequences, 6 recalls, 3 ending conditions OK')


// The rail gap is also a rideable exit. Keep the stick and the timer live
// throughout, without awarding main-road distance for a lap of the island.
import {bridgeX,deckHeight,gate,riverM,span} from '../src/shanhai/bridge.ts'
for(const fps of [20,30,60,120]){
 const straight=Object.assign(ride(1531),{drive:1,speed:22,x:-1.56})
 straight.advance(5)
 assert(!straight.crossing&&straight.m>1610&&straight.x===-1.56)
 const cancel=Object.assign(ride(1532),{drive:1,side:-1,speed:19})
 cancel.advance(1)
 assert(cancel.turnLeft)
 cancel.side=1;cancel.advance(.24);cancel.side=0;cancel.advance(6)
 assert(!cancel.crossing&&!cancel.turnLeft&&cancel.m>1620)
 for(const start of [1534,1581,1595]){
   const r=Object.assign(ride(start),{drive:1,side:-1,speed:start===1595?0:18,x:start===1595?-1.45:0})
   const contacts=[]
   r.contact=k=>contacts.push(k)
   let entered=false,island=false,paused=false,laps=0,wasOnDeck=false
   for(let i=0;i<48*fps;i++){
     const old=r.m
     r.advance(1/fps)
     assert(r.m>=old&&r.m-old<1.6)
     if(!r.crossing){if(entered)break;continue}
     entered=true;r.side=0
     const {x,y,z}=r.crossing.sample()
     assert.equal(x,r.x)
     assert(Number.isFinite(r.steer)&&Math.abs(r.steer)<=.43)
     if(x< -2.07&&x>bridgeX)assert(Math.abs(z)<gate-.34,'handlebar clips gate')
     const deck=x<=bridgeX&&x>=bridgeX-span
     if(deck&&!wasOnDeck)laps++
     wasOnDeck=deck
     if(deck){
       assert(Math.abs(z)<1.02)
       assert.equal(y,deckHeight(x))
     }
     if(x< -40)island=true
     if(x< -10&&!paused){
       r.drive=0;r.brake=true;r.brakeForce=1;r.advance(1.5)
       const stop=r.crossing.distance
       r.advance(.5)
       assert(r.speed===0&&r.crossing.distance===stop)
       r.drive=1;r.brake=false;paused=true
     }
   }
   assert(entered&&island&&paused&&laps===2&&!r.crossing)
   assert(r.m>1607&&r.m<1609&&r.x===-.46&&!contacts.length)
   r.advance(11)
   assert(r.m>1700&&r.stars===1,JSON.stringify([fps,start,r.m,r.gear,r.x,r.stars]))
 }
}
const bridgeStop=Object.assign(new Adventure(),{m:1584,x:-1.35,speed:8,side:-1,drive:1})
bridgeStop.advance(4)
assert(bridgeStop.crossing&&bridgeStop.x< -6&&!bridgeStop.cruise)
bridgeStop.drive=0;bridgeStop.side=0;bridgeStop.brake=true;bridgeStop.advance(1.3)
assert.equal(bridgeStop.speed,0)
assert(!bridgeStop.penalties.includes('mosquito'),'stopping over the water is not parking in the grass')
const riverStop=Object.assign(new Adventure(),{m:1810,x:-1.38})
riverStop.advance(.2)
assert(riverStop.penalties.includes('mosquito'))
console.log('Xixiang: straight, cancel, 3 entries, gate clearance, stop/resume, both crossings, island, exit and star at 20–120 Hz OK')

// Loader contract. Validate the actual exported scene, including names referenced by rig variants.
import {gunzipSync} from 'node:zlib'
import {readFileSync,readdirSync} from 'node:fs'
const raw=gunzipSync(readFileSync('src/shanhai/ride.glb.gz'))
assert.equal(raw.toString('ascii',0,4),'glTF')
const glb=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)))
const names=new Set(glb.nodes.map(x=>x.name))
const parts='ChildSeat Panniers Basket Bottle Visor StreetHead Cuff Crop Silver Pony Bob Coils Bun Tee TeeTrim Jacket JacketTrim Smock SmockTrim Jersey JerseyTrim Frame Steering Bower Islet RiverArch Swings SwingSeat Rainbow PlaySurface Wheel Crank Pedal Arm ArmKid Skin Shorts Shin Hand Oil Bite Shoe Sock Dino Paw Ball Corgi Span Rail Bump Hedge Banyan Palm Post Climb Slide Ping Hoop Lounge Sails Cone Barrier Signal Lens Plane Boat Egret Feather Marina Pier Truss Lights Cabin Gondola Dress Veil Fringe Bouquet Bench PalmFar BanyanFar HedgeFar Sleeping'.split(' ')
for(const size of ['Little','Big'])for(const part of ['Body','Head','Cap','Vents'])parts.push(size+part)
for(const n of parts){
 assert(names.has(n),'Missing model '+n)
 const node=glb.nodes.find(x=>x.name===n)
 assert(glb.meshes[node.mesh].primitives.every(x=>x.attributes.COLOR_0!=null),n+' lost baked colours')
}
// The camera looks through the car from +Z. A front strut used to cover
// the whole image near 7.8s. Test the exported extents, including the back wall.
function bounds(name){
 const node=glb.nodes.find(x=>x.name===name)
 return glb.meshes[node.mesh].primitives.map(p=>glb.accessors[p.attributes.POSITION])
}
const front=Math.max(...bounds('Pier').map(a=>a.max[2]))
const rear=GONDOLA_OFFSET+Math.min(...bounds('Gondola').map(a=>a.min[2]))
assert(rear>front,'Observation car intersects the wheel support')
console.log('Gondola clearance:',(rear-front).toFixed(2),'m')
console.log('Stage:',parts.length,'painted parts including both rigs and the wheel')

// Exercise the same meshes, local transforms and leg IK as the game.
const server=await createServer({
 server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',
 optimizeDeps:{noDiscovery:true,include:[]},
})
try{
 const {atelier,bicycle,person}=await server.ssrLoadModule('/src/shanhai/actors.ts')
 const {walkers,runners,cyclists}=await server.ssrLoadModule('/src/shanhai/neighbours.ts')
 const make=await atelier()
 for(const [list,type] of [[walkers,'person'],[runners,'runner']]){
   assert.equal(list.length,traffic.filter(a=>a.type===type).length)
   for(const look of list){
     const p=person(new Scene(),make,false,look)
     assert(!p.cap.visible&&!p.vents.visible&&p.head.getObjectByName(look.hair))
     assert(p.torso.name!=='BigBody'&&p.head.getObjectByName('StreetHead'))
   }
 }
 assert.equal(cyclists.length,traffic.filter(a=>a.type==='bike').length+1)
 const family=bicycle(new Scene(),make,true)
 assert(family.child&&family.frame.getObjectByName('ChildSeat'))
 const kits=new Set()
 for(const [index,look] of cyclists.entries()){
   const c=bicycle(new Scene(),make,false,index)
   assert(!c.child&&!c.frame.getObjectByName('ChildSeat')&&!c.root.getObjectByName('BigBody'))
   assert(c.frame.getObjectByName(look.kit)&&!kits.has(look.kit))
   assert(c.adult.cap.visible&&!c.adult.cap.material.color.equals(family.adult.cap.material.color))
   kits.add(look.kit)
 }
 console.log('Pedestrians and runners unhelmeted, three unique cycles and one passenger seat OK')
 for(const passenger of [true,false]){
   const rig=bicycle(new Scene(),make,passenger)
   const axle=rig.frame.getObjectByName('Crank')
   const pedals=rig.frame.children.filter(o=>o.name==='Pedal')
   const r=Object.assign(new Ride(),{drive:1})
   for(let i=0;i<120;i++){
     r.advance(1/30)
     rig.pose(r,r.pedalPhase,r.wheel)
     assert(rig.front.rotation.x<0&&rig.rear.rotation.x<0&&axle.rotation.x<0,'Crank must turn forward with both wheels')
     const [l,h]=pedals.map(o=>o.position)
     assert(l.clone().lerp(h,.5).distanceTo(axle.position)<1e-6)
     rig.adult.legs.forEach(({shoe,s},index)=>{
       const foot=pedals[index].position
       assert(shoe.position.distanceTo(foot)<1e-6,'Shoe lifted off pedal')
       // Local forward is -Z. The rear pedal rises, crosses the top, then pushes down in front.
       const end=new Vector3(.143*s,.163*s*Math.sin(r.pedalPhase),.163*s*Math.cos(r.pedalPhase))
       assert(foot.distanceTo(end.add(axle.position))<1e-6,'Pedal turning backwards')
     })
   }
   const feet=pedals.map(o=>o.position.clone()),roll=rig.rear.rotation.x
   r.drive=0;r.advance(.5);rig.pose(r,r.pedalPhase,r.wheel)
   assert(rig.rear.rotation.x<roll&&pedals.every((o,i)=>o.position.equals(feet[i])),'Coasting should only turn the wheels')
 }
 console.log('Pedalling: forward rotation, opposite pedals, shoe contact and coasting OK')
}finally{await server.close()}
