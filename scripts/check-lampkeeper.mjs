// Feed only ordinary controls from a fresh start. No teleportation or timers overwritten.
import assert from 'node:assert/strict'
import {walkable} from './lampkeeper/ground.mjs'
import {feet} from './lampkeeper/feet.mjs'
import {score} from './lampkeeper/score.mjs'
await score()
await walkable()
await feet()
import {build} from 'esbuild'
const js=(await build({entryPoints:['src/lampkeeper/run.ts'],write:false,bundle:true,format:'esm'})).outputFiles[0].text
const {Run,DeckTurn,deck,crossing,rest,hazards,patrols,sweepX,refuge,lanterns}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const frame=(r,input={})=>{r.step(1/60,{...rest,...input});r.events.length=0}
// The same ground and turning rules apply with different rendering cadences.
for(const fps of [30,60,120]){
 const run=new Run(),dt=1/fps
 function hold(t,z=0,fast=false){
  for(let i=0;i<Math.round(t*fps);i++)run.step(dt,{...rest,z,fast})
 }
 hold(.2,1);assert(run.vz>.9&&run.vz<1.4&&run.impulse>.5)
 hold(.35,1);assert.equal(run.vz,2.42)
 const start=run.d
 hold(.1);assert(run.vz>1&&run.vz<1.45&&run.impulse<-.3)
 hold(.25);assert.equal(run.speed,0)
 assert(run.d-start>.2&&run.d-start<.27)
 hold(.7,-1,true);assert.equal(run.vz,-4.6)
 hold(.1,1);assert(run.vz<0&&Math.cos(run.yaw)<0)
 hold(.7,1);assert(run.vz>2.4&&Math.cos(run.yaw)>.99)
 const turn=new DeckTurn()
 for(const goal of [Math.PI,0,Math.PI,0]){
  assert(turn.begin(0,turn.angle))
  let prev=turn.angle
  for(let i=0;i<Math.ceil(.66*fps)-1;i++){
   assert(!turn.begin(0,0))
   turn.advance(dt)
   assert(Math.abs(turn.angle-prev)<10.3*dt)
   assert(Math.abs(goal-turn.angle)<=Math.abs(goal-prev))
   prev=turn.angle
  }
  assert(!turn.busy&&Math.abs(turn.angle-goal)<1e-6)
  turn.advance(.1)
 }
}
for(const [x,d,cloak,safe] of [[-1,8,false,false],[0,8,true,false],[1,8,false,false],[-1,8,true,true],[0,28,false,true]]){
 const r=new Run()
 Object.assign(r,{x,d,waveTime:3.3})
 for(let j=0;j<15;j++)frame(r,{cloak})
 assert(r.impact)
 assert.equal(r.cue,r.underRoof?null:'danger')
 for(let j=0;j<186;j++)frame(r,{cloak})
 assert.equal(r.hits,safe?0:1)
 assert.equal(r.cloak,cloak)
 assert.equal(r.oil>80,safe)
 assert.equal(r.bruised>0,!safe)
}
const runner=new Run()
for(let i=0;i<664;i++)frame(runner,{z:1,fast:true})
assert(runner.hits>0&&!runner.cloak,'Running past the old red circle still takes damage')
console.log('Passed acceleration, braking, reversals, debounced 460 ms turns and manual cover.')
const steer=(v,goal)=>Math.abs(v-goal)<.095?0:Math.sign(goal-v)
function walk(full,acts){
 const r=new Run(0,acts),sections=[],seen=[0]
 let through=-1,steps=0
 for(let i=0;i<60*580&&!r.outcome;i++){
  const c={...rest}
  if(r.passed){r.passed=false;seen.push(r.stage);sections.push(Math.round(r.clock))}
  if(r.choice){r.choose(r.choice==='help'?!full:full||r.choice==='door');continue}
  const p=r.point,near=r.nearby,d=r.d,x=r.x
  let tx=0
  c.z=1
  if(r.activity){c.act=r.phase>=r.target-.03&&r.phase<r.target+.02}
  else if(r.stage===0){
   const remaining=lanterns.find((y,k)=>!(r.mask&1<<k)&&y>=d-1.2&&(full||k<4))
   if(remaining&&remaining<d+5)tx=-.91
   if(full&&d>47&&d<53&&!r.brace)tx=1.04
   if(full&&d>63&&d<67&&r.brace&&r.mask&16)tx=.42
   if(d>29&&d<34&&r.oil<80)tx=.86
   if(d>93&&d<98&&r.oil<80)tx=.82
   if(d>135)tx=-.29
   if(r.impact&&!r.underRoof&&r.waveTime<2.4){
    tx=-1.21;c.z=0;c.cloak=true
   }
  }else if(r.stage===1){
    const back=full&&r.kitten&&!r.family
    c.z=back?-1:1
    const j=crossing(d,r.clock)
    if(r.air){
     const k=crossing(r.jumpD,r.clock+r.air)
     tx=k>=0?x+deck(k,r.clock+r.air)[2]-r.jumpX:x
    }else if(j>=0){
     const b=deck(j,r.clock)
     tx=b[2]
     if(back&&d<16)tx=1.08
     if(full&&j===3&&!r.kitten&&!r.family)tx+=.91
     if((back?j>0&&j<7:j<6)){
      const dist=Math.abs(d-b[back?0:1]),next=deck(j+c.z,r.clock+.89)
      if(dist<4)tx=Math.max(b[2]-1.62,Math.min(next[2],b[2]+1.62))
      if(dist<1.25&&!r.pose)c.jump=true
     }
     if(d>99&&d<104&&r.oil<80)tx=.94
     if(d>108&&d<115)tx=.74
    }
  }else if(r.stage===2){
   tx=d<19?-.84:d<29?-4.21:d<30?-4.14:d<40?-.05:d<47?4.01:d<51?4.41:d<60&&full?-4.04:d<61?5.41:1.26
   if(d>30.88&&d<33&&x<-.18)c.z=0
   if(d>40&&d<41&&x<3.92)c.z=0
   if(d>51&&d<52&&full&&x> -3.8)c.z=0
   if(d>63&&x<1)c.z=0
  }else if(r.stage===3){
   if(r.cups<3){
    if(!r.water)tx=[.51,-.68,.55][r.cups]
    else if(d<[10,50,97][r.cups])tx=0;else if(!r.route||d<[19,61,111][r.cups])tx=refuge[r.cups]*(full?1.17:-1.12)
    else if(d>[31,71,115][r.cups])tx=[-.72,.71,-.67][r.cups]
   }
   if(d>91&&d<97&&r.oil<55)tx=.74
   if(d>136)tx=-.23
   if(r.impact&&!r.underRoof&&r.waveTime<2.4){
    tx=-1.21;c.z=0;c.cloak=true
   }
  }else if(r.stage===4){
   c.cloak=d<52
   const k=patrols.findIndex(y=>y>d-2.65)
   if(k>=0){
    tx=-3.27
    if(patrols[k]-d<=2.92&&through!==k){
     const clear=Array.from({length:29},(_,i)=>sweepX(k,r.clock+.05+i*.097)).every(a=>a>-1.97)
     if(clear)through=k
     else c.z=0
    }
   }else if(!r.decided){tx=-1.71;if(d>56.42&&full&&r.arrivals<3)c.z=0}
   else if(d>74&&d<148){
     const next=hazards.find(([a])=>a>d-1.8)
     if(next)tx=-Math.sign(next[1])*1.71
   }
   if(d>145&&d<150&&r.oil<64)tx=-.91
   if(d>156&&d<163)tx=-.57
   if(d>166.54&&r.beacon&&!r.air)c.jump=true
  }
  if(!r.activity){
   // Release the axis before the mark, allowing the braking step to land.
   c.x=steer(x+r.vx*Math.abs(r.vx)/22.8,tx)
   const skip=near&&((near.type==='oil'&&r.oil>67)||(!full&&['wood','brace','cat'].includes(near.type))||
    (!full&&r.stage===0&&near.type==='lamp'&&r.lit>=4)||(!full&&near.type==='page'&&r.pagesHeld>=2)||
    (r.closeToGate&&full&&r.arrivals<3))
   if(near&&!skip&&!r.pose&&!r.previous&&!(r.wall&&c.cloak)){c.act=true;c.z=c.x=0;steps++}
  }
  frame(r,c)
  if(i%300===0&&process.env.TRACE)console.log(Math.round(r.clock),r.stage,d.toFixed(2),x.toFixed(2),r.mask,r.brace,r.repair,r.pages,r.point.name,r.activity,r.oil.toFixed(1),r.falls,r.spotted,r.cups,r.route)
 }
 console.log('Route',r.outcome,sections,'total',Math.round(r.clock),'s /',r.rescued,'passengers /',r.falls,'falls /',steps,'actions',r.spotted,'spotted')
 assert.deepEqual(seen,r.acts)
 assert.equal(sections.length,r.acts.length-1)
 assert.equal(r.glass,true)
 assert.equal(r.letter,false)
 assert.equal(r.outcome,full&&r.acts.includes(2)?'books':'names')
 assert.equal(r.lit,full?6:4)
 assert.equal(r.cups,r.acts.includes(3)?3:0);assert.equal(r.rings,r.acts.includes(2)?3:0)
 assert.equal(r.family,full&&r.acts.includes(1))
 assert.equal(r.pagesHeld,r.acts.includes(2)?full?3:2:0)
 assert.equal(r.falls,0)
 assert.equal(r.spotted,0)
 assert.equal(r.guided,full&&r.acts.includes(3)?3:0)
 assert.equal(r.arrivals,full?3:0)
 return r
}
const main=walk(true),fast=walk(false)
assert.equal(main.rescued.length,main.acts.includes(1)?10:9)
const legacy=[0,1,2,3,4]
assert.equal(walk(true,legacy).rescued.length,12)
walk(false,legacy)
const opened=new Run(4)
opened.choice='door';opened.arrivals=3;opened.choose(false)
assert(!opened.bolted&&opened.decided&&opened.rescued.includes(11))
assert.deepEqual(fast.rescued,[0,1])
for(let stage=0;stage<5;stage++){
 const r=new Run(stage)
 for(let i=0;i<60*565&&!r.outcome;i++)frame(r)
 assert.equal(r.outcome,'late');assert.equal(r.rescued.length,0);assert.equal(r.stars,0)
}
const s=new Run(1)
for(let i=0;i<423;i++)frame(s,{z:1})
assert(s.falls>0&&s.d<17)
const c=new Run(2)
for(let i=0;i<1200;i++)frame(c,{z:1,act:i>345})
assert.equal(c.rings,0);assert.equal(c.activity,'chant')
const city=new Run()
for(let i=0;i<60*85;i++)frame(city,{z:1})
assert.equal(city.stage,0);assert(!city.outcome)
const low=new Run();low.oil=2;assert.equal(low.point.type,'oil')
const fire=new Run(4)
for(let i=0;i<60*8;i++)frame(fire,{z:1})
assert(fire.spotted>0&&!fire.beacon)
const restored=Object.assign(new Run(),JSON.parse(JSON.stringify(main)))
assert.deepEqual(restored.rescued,main.rescued)
console.log('Passed the five watches, alternative passengers, timeout, water, low oil, sentries and input gating.')
