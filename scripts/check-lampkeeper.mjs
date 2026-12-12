// Exercise the same movement, hit detection, countdown and timing code as the game.
// Both crossings below start at the title spawn and use controls only.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const js=(await build({entryPoints:['src/lampkeeper/run.ts'],write:false,bundle:true,format:'esm'})).outputFiles[0].text
const {Run,boats,crossing,rest,hazards}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const frame=(r,input={})=>{r.step(1/60,{...rest,...input});r.events.length=0}
function walk(carry,cat){
 const r=new Run(),sections=[],played=new Set()
 let done=0
 for(let i=0;i<60*580&&!r.outcome;i++){
  const control={...rest}
  if(r.passed){r.passed=false;sections.push(Math.round(r.clock))}
  if(r.choice){r.choose(r.choice==='help'?!carry:carry);continue}
  if(r.activity){
   played.add(r.activity)
   if(r.activity==='gate')control.act=i%22===0
   else if(r.activity==='patch')control.act=!r.previous&&r.delay<=0&&r.basket[r.column]<2
   else control.act=r.phase>=r.target-.03&&r.phase<r.target+.02
  }else{
   const p=r.point,near=r.nearby
   const side=cat&&r.stage===1&&!r.family&&(!r.kitten||r.d>13)
   const back=side&&r.kitten
   let dx=0
   if(r.stage===1&&cat&&!r.kitten&&!r.family&&r.d>50)dx=3.25
   if(r.stage===2&&p.d===71&&r.d>65)dx=1.47
   if(r.stage===4&&r.d>74&&r.d<148){
     const next=hazards.find(([d])=>d>r.d-1.8)
     if(next)dx=-Math.sign(next[1])*1.76
   }
   if(r.stage===1&&r.family&&r.d<14)dx=0
   control.x=Math.abs(r.x-dx)>.14?Math.sign(dx-r.x):0
   control.z=back?-1:1
   control.cloak=r.impact||(r.stage===4&&r.d<52)
   if(r.stage===1){
    const idx=crossing(r.d)
    if(idx>=0&&!r.air&&(back?idx>0:idx<6)&&Math.abs(r.d-boats[idx][back?0:1])<1.76)control.jump=true
   }
   if(near&&!r.pose&&(near.type!=='oil'||r.oil<68)){
    control.act=true;control.x=control.z=0
   }
   if(r.stage===4&&r.d>166.4&&r.beacon&&!r.air)control.jump=true
   if(!r.pose&&!r.air&&!r.bruised&&(near&&control.act||control.jump))done++
  }
  frame(r,control)
  if(i%600===0&&process.env.TRACE)console.log(Math.round(r.clock),r.stage,r.d.toFixed(2),r.x.toFixed(2),r.lit,r.point.name,r.activity,r.oil.toFixed(1),r.falls)
 }
 console.log('Route',r.outcome,sections,'total',Math.round(r.clock),'s /',r.rescued.length,'passengers /',r.falls,'falls /',done,'actions')
 assert.equal(sections.length,4)
 assert.equal(r.outcome,carry?'books':'names')
 assert(r.clock>=330&&r.clock<=495)
 assert.equal(r.lit,6)
 assert.equal(r.cups,3);assert.equal(r.rings,3)
 assert.equal(r.family,cat)
 assert.equal(r.falls,0)
 for(const game of ['patch','tune','chant','relay','signal',...carry?['gate']:[]])assert(played.has(game),game)
 return r
}
const main=walk(true,true),fast=walk(false,false)
assert(main.rescued.length>fast.rescued.length)
assert(main.bolted&&!fast.bolted)
for(let stage=0;stage<5;stage++){
 const r=new Run(stage)
 for(let i=0;i<60*565&&!r.outcome;i++)frame(r)
 assert.equal(r.outcome,'late');assert.equal(r.rescued.length,0);assert.equal(r.stars,0)
}
const s=new Run(1)
for(let i=0;i<405;i++)frame(s,{z:1})
assert(s.falls>0&&s.d<17&&s.left<440)
const c=new Run(2);c.enter('chant')
for(let i=0;i<650;i++)frame(c,{act:true})
assert.equal(c.rings,0);assert.equal(c.activity,'chant')
const city=new Run()
for(let i=0;i<60*85;i++)frame(city,{z:1})
assert.equal(city.stage,0);assert(!city.outcome);assert(city.hits>0)
const low=new Run()
low.oil=2;assert.equal(low.point.type,'oil')
const fire=new Run(4)
for(let i=0;i<60*8;i++)frame(fire,{z:1})
assert(fire.hits>0&&!fire.beacon)
const restored=Object.assign(new Run(),JSON.parse(JSON.stringify(main)))
assert.deepEqual(restored.rescued,main.rescued)
console.log('Passed all five legs, both successful endings, timeout in every leg, water, low oil, shelter, and input gating.')
