import assert from 'node:assert/strict'
import {build} from 'esbuild'

// Resolve decoding in a controlled order so race conditions are reproducible.
export async function score(){
 const js=(await build({entryPoints:['src/lampkeeper/score.ts'],write:false,bundle:true,format:'esm'})).outputFiles[0].text
 const {Chapel}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
 const sources=[],pending=[]
 const ctx={
  currentTime:0,
  createGain:()=>({gain:{setTargetAtTime(level){this.value=level}},connect(){},disconnect(){}}),
  createBufferSource(){
   const s={connect(gain){this.gain=gain.gain},start(time,pos){this.offset=pos},stop(time){this.stopAt=time},disconnect(){}}
   sources.push(s)
   return s
  }
 }
 const music=new Chapel(ctx,{},()=>new Promise((resolve,reject)=>pending.push({resolve,reject})))
 const step=(hall,pause=false,speech=false,chant=false)=>music.mix(hall,pause,speech,chant)
 const ready=async (index,duration=76)=>{pending[index].resolve({duration});await Promise.resolve()}
 step(true)
 step(false)
 await ready(0)
 assert.equal(sources.length,0,'Leaving during loading must not start a track')
 step(true)
 step(true)
 assert.equal(pending.length,2)
 await ready(1)
 const first=sources[0],base=first.gain.value
 assert(first.loop&&first.offset===0&&base>0)
 assert.deepEqual([first.loopStart,first.loopEnd],[3,73],'Loop inside the matched audio before the preview fades')
 step(true,false,true)
 const underVoice=first.gain.value
 assert(underVoice>0&&underVoice<base)
 step(true,false,true,true)
 assert(first.gain.value<underVoice)
 step(true)
 assert.equal(first.gain.value,base)
 ctx.currentTime=147
 step(true,true)
 assert(first.stopAt>147&&first.gain.value===0)
 ctx.currentTime=180
 step(true)
 await ready(2)
 assert.equal(sources[1].offset,7,'After two loops, resume without replaying the intro')
 step(false)
 assert(sources[1].stopAt>180)
 step(true)
 await ready(3)
 assert.equal(sources[2].offset,0,'New visits should restart the music')
 ctx.currentTime=181
 step(true,true)
 ctx.currentTime=190
 step(true)
 await ready(4)
 assert.equal(sources[3].offset,1,'A pause inside the intro must stay inside the intro')
 step(false)
 step(true)
 await ready(5,60)
 assert.equal(sources[4].loopEnd,undefined,'A shorter substitute must not use out-of-range markers')
 ctx.currentTime=254
 step(true,true)
 step(true)
 await ready(6,60)
 assert.equal(sources[5].offset,4)
 step(false)
 step(true)
 pending[7].reject(new Error('unavailable recording'))
 await Promise.resolve()
 assert.equal(step(true),false,'Load failure must allow the existing score to continue')
 assert.equal(pending.length,8,'Do not retry on every frame')
 console.log('Chapel music: cancellation, crossfade markers, intro and multi-loop resume, ducking, pause, exit and decode error passed.')
}
