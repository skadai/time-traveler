// Pure fixed-step checks. The test driver uses the same pedals, steering and gears as the UI.
import assert from 'node:assert/strict'
import {Ride,zone,hills,uphill,glide,bend,preferred,LIMIT,traffic} from '../src/shanhai/ride.ts'
const ride=(m=0)=>Object.assign(new Ride(),{m})
for(const g of [4,5,6])assert.equal(zone(400,g),'green')
for(const g of [1,2,3])assert.equal(zone(3505,g),'green')
const hill=ride(3500);hill.gear=6;hill.pedal(1);hill.advance(1);assert(Math.abs(hill.stamina-94)<.01)
const feet=ride()
for(let i=0;i<12;i++){feet.pedal(1);feet.advance(.45)}
assert(!feet.cruise)
for(let i=0;i<8;i++){feet.pedal(i%2?1:-1);feet.advance(.45)}
assert(feet.cruise)
const shift=ride(826);shift.speed=19;shift.shift(-1);shift.shift(-1);assert.equal(shift.combo,1)
for(const load of [true,false]){
 let count=0
 for(let i=0;i<20;i++){
   const r=ride(3510);r.random=()=>(i+.5)/20
   r.pedal(-1);if(!load)r.advance(.4)
   r.shift(-1)
   if(r.penalties.includes('chain'))count++
 }
 assert.equal(count,load?5:0)
}
const low=ride(3600);low.gear=6;low.stamina=1;low.speed=18;low.pedal(1);low.advance(1.1)
assert(low.walking);assert.equal(low.speed,6);const before=low.stamina;low.use('drink');assert.equal(low.stamina,before+50)
const lift=ride(176);lift.speed=19;lift.hop();lift.advance(.4)
assert.equal(lift.combo,1);assert.equal(lift.happy,73)
const miss=ride(176);miss.speed=19;miss.advance(.4);assert.equal(miss.happy,66)
const down=ride(1281);down.speed=24;down.pedal(1);down.advance(.7)
assert.equal(down.happy,60);down.brake=true;down.advance(.17);assert.equal(down.happy,60)
down.advance(.32);assert.equal(down.happy,52)
const draft=ride(2040);draft.gear=8;draft.npc=2046;draft.x=.66;draft.flags.add('rider');draft.speed=13
draft.pedal(1);draft.advance(.3);assert(draft.drafting);assert(Math.abs(draft.stamina-99.925)<.001)
draft.ring();draft.x=-.55;draft.advance(2);assert(draft.civility>80)
const lane=ride();lane.speed=18;lane.x=1.99;lane.side=1;lane.advance(.18)
lane.x=1.88;lane.advance(.13);assert(lane.penalties.includes('whistle'))
for(let i=0;i<50;i++){
 const r=ride();r.combo=4;const living=i%5<3
 r.contact(['person','bike','dog','pier','rail'][i%5])
 assert.equal(r.penalties.includes('crash'),living);assert.equal(r.combo,0)
}
for(const auto of [false,true]){const idle=ride();idle.auto=auto;idle.advance(LIMIT+.1);assert.equal(idle.ending,3);assert(idle.m<6000)}
export function run(r,expert,events=()=>{}){
 let next=0
 r.random=()=>.72
 while(!r.ending && r.time<550){
   const turn=r.m>2710&&r.m<3010
   const obstacle=traffic.find(a=>a.m>r.m-6&&a.m-r.m<32&&Math.abs(a.x)<.86)
   const x=obstacle?-1.18:turn?-bend(r.m+4):r.m>1965&&r.m<2310?-.33:0
   r.side=Math.max(-1,Math.min(1,(x-r.x)*2))
   r.brake=glide(r.m)&&r.speed>23
   const g=preferred(uphill(r.m)?r.m:r.m+16)
   if(g!==r.gear)r.shift(Math.sign(g-r.gear))
   if(r.bump-r.m<8&&expert)r.hop()
   if(r.distanceToRider>0&&r.distanceToRider<5&&r.time-r.bell>5)r.ring()
   if(r.time>=next&&!glide(r.m)){
      r.pedal(r.foot===1?-1:1);next=r.time+(expert?.46:.91)
   }
   if(r.stamina<20&&r.bag.drink)r.use('drink')
   events(r)
   r.advance(.05)
 }
 console.log(expert?'Fast':'Regular',r.m,r.time.toFixed(1),r.clock,r.ending,'best combo',r.best,'penalties',r.penalties.join(','))
 return r
}
const ascent=ride(850);ascent.gear=2;ascent.speed=18
for(let i=0;i<30&&uphill(ascent.m);i++){ascent.pedal(i%2?1:-1);ascent.advance(.5)}
assert(ascent.perfectAscent&&ascent.combo>0)
const coast=ride(1280);coast.speed=18;coast.advance(5);assert(coast.speed>25&&coast.happy===60)
for(const a of traffic.filter(x=>['bike','person','dog'].includes(x.type))){
 const visitor=ride(a.m-40);visitor.x=a.x;visitor.speed=18;visitor.advance(.5)
 assert(visitor.visitors.find(v=>v.m===a.m).at<a.m)
 visitor.advance(15);assert(visitor.penalties.includes('crash'))
}
const fast=run(ride(),true),normal=run(ride(),false)
assert(fast.m===6000&&normal.m===6000&&fast.time<normal.time&&fast.best>=3)
assert(Math.abs(normal.time-360)<42&&Math.abs(fast.time-300)<32)
console.log('Ride: 8 gears, load/release, 50 contacts, controls, lane discipline, 2 full routes, idle and unattended deadline OK')
