// Feed only ordinary controls from a fresh start. No teleportation or timers overwritten.
import assert from 'node:assert/strict'
import {walkable} from './lampkeeper/ground.mjs'
import {feet} from './lampkeeper/feet.mjs'
await walkable()
await feet()
import {build} from 'esbuild'
const js=(await build({entryPoints:['src/lampkeeper/run.ts'],write:false,bundle:true,format:'esm'})).outputFiles[0].text
const {Run,deck,crossing,rest,hazards,patrols,sweepX,refuge,lanterns}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const frame=(r,input={})=>{r.step(1/60,{...rest,...input});r.events.length=0}
const steer=(v,goal)=>Math.abs(v-goal)<.095?0:Math.sign(goal-v)
function walk(full){
 const r=new Run(),sections=[]
 let through=-1,steps=0
 for(let i=0;i<60*580&&!r.outcome;i++){
  const c={...rest}
  if(r.passed){r.passed=false;sections.push(Math.round(r.clock))}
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
   c.cloak=r.impact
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
   if(d>30.88&&d<32&&x<-.1)c.z=0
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
   c.cloak=r.impact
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
   c.x=steer(x,tx)
   const skip=near&&((near.type==='oil'&&r.oil>67)||(!full&&['wood','brace','cat'].includes(near.type))||
    (!full&&r.stage===0&&near.type==='lamp'&&r.lit>=4)||(!full&&near.type==='page'&&r.pagesHeld>=2)||
    (r.closeToGate&&full&&r.arrivals<3))
   if(near&&!skip&&!r.pose&&!r.previous){c.act=true;c.z=c.x=0;steps++}
  }
  frame(r,c)
  if(i%300===0&&process.env.TRACE)console.log(Math.round(r.clock),r.stage,d.toFixed(2),x.toFixed(2),r.mask,r.brace,r.repair,r.pages,r.point.name,r.activity,r.oil.toFixed(1),r.falls,r.spotted,r.cups,r.route)
 }
 console.log('Route',r.outcome,sections,'total',Math.round(r.clock),'s /',r.rescued,'passengers /',r.falls,'falls /',steps,'actions',r.spotted,'spotted')
 assert.equal(sections.length,4)
 assert.equal(r.outcome,full?'books':'names')
 assert.equal(r.lit,full?6:4)
 assert.equal(r.cups,3);assert.equal(r.rings,3)
 assert.equal(r.family,full)
 assert.equal(r.pagesHeld,full?3:2)
 assert.equal(r.falls,0)
 assert.equal(r.spotted,0)
 assert.equal(r.guided,full?3:0)
 assert.equal(r.arrivals,full?3:0)
 return r
}
const main=walk(true),fast=walk(false)
assert.equal(main.rescued.length,12)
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
