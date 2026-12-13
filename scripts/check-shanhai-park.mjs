import assert from 'node:assert/strict'
import {Adventure} from '../src/shanhai/story.ts'
import {lips,incidents} from '../src/shanhai/park.ts'
const start=(m,x=0)=>Object.assign(new Adventure(),{m,x,speed:20,drive:1})
for(const lip of lips){
 const r=start(lip-12)
 r.hop()
 r.advance(.9)
 assert(r.airborne&&r.park.trick&&r.park.pose(r).y>1)
 const speed=r.speed,x=r.x
 r.brake=true;r.side=1;r.advance(.3)
 assert.equal(r.speed,speed)
 assert.equal(r.x,x)
 r.brake=false;r.side=0;r.advance(1.2)
 assert(!r.airborne&&r.park.flips===1&&r.park.points===100)
 assert.equal(r.park.pose(r).turn,0)
 const bypass=start(lip-10,1.7)
 bypass.advance(1)
 assert.equal(bypass.park.ramps,0)
 const late=start(lip-4)
 late.advance(1);late.hop();late.advance(1.4)
 assert(late.park.missed&&!late.airborne&&!late.park.flips&&Math.abs(late.elapsed-5.4)<.01)
 late.advance(.5);assert(late.m>lip+24&&late.x===0)
 const early=start(lip-4);early.advance(.4);early.hop();early.advance(1.66)
 assert.equal(early.park.flips,1)
}
const friend=start(32)
friend.park.useBird(friend);assert(friend.park.pet)
friend.park.useBird(friend);assert.equal(friend.park.target,-1)
const targets=[]
for(const [index,p] of incidents.entries()){
 const r=start(p.m-54),events=[]
 r.sound=id=>events.push(id)
 r.park.useBird(r)
 assert.equal(r.park.target,-1) // capture first
 r.advance(.12);r.park.useBird(r)
 assert.equal(r.park.target,index)
 r.advance(1.2);r.park.useBird(r)
 assert.equal(r.park.hits,1)
 assert(events.includes('splat')&&events.includes(p.kind))
 r.advance(1.1);r.park.useBird(r)
 assert(r.park.target===-1&&r.park.points===50)
 targets.push(p.kind)
}
for(const x of [0,-1.46]){
 const r=start(2110,x)
 r.advance(.66)
 assert.equal(r.penalties.includes('crash'),x!==0)
 assert.equal(r.elapsed>8,x!==0)
}
const bystander=start(185)
bystander.park.pet=true;bystander.park.useBird(bystander)
assert.equal(bystander.park.target,-1)
assert.equal(bystander.park.points,0)
console.log('Sports park: early, late, skip, landing and three ramps OK. Bird and scooter:',targets.join(', '))
