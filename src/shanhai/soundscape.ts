import surf from './field/surf.mp3'
import river from './field/river.mp3'
import wind from './field/wind.mp3'
import crowd from './field/crowd.mp3'
import kids from './field/kids.mp3'
import plane from './field/plane.mp3'
import chain from './field/chain.mp3'
import {clamp} from './ride'
import type {Adventure} from './story'

const clips={surf,river,wind,crowd,kids,plane,chain}
type Name=keyof typeof clips
type Track={buffer:AudioBuffer,volume:GainNode,pan?:StereoPannerNode,source?:AudioBufferSourceNode}
// Fade across metres instead of using hard switches at section boundaries.
function zone(x:number,a:number,b:number,edge:number){
 const u=clamp(Math.min(x-a,b-x)/edge)
 return u*u*(3-2*u)
}
export class Soundscape {
 private tracks=new Map<Name,Track>()
 private planeTime=-1
 private previous=-1
 private clock=-1
 private ctx:AudioContext
 private bus:GainNode
 constructor(ctx:AudioContext,bus:GainNode){
   this.ctx=ctx;this.bus=bus
   for(const key of Object.keys(clips) as Name[])void this.load(key)
 }
 get loaded(){return this.tracks.size}
 private async load(name:Name){
   const ctx=this.ctx
   try{
     const response=await fetch(clips[name])
     if(!response.ok)throw new Error(String(response.status))
     const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
     const volume=ctx.createGain(),pan=ctx.createStereoPanner?.()
     volume.gain.value=0
     if(pan)volume.connect(pan).connect(this.bus)
     else volume.connect(this.bus)
     this.tracks.set(name,{buffer,volume,pan})
   }catch{console.warn('Could not decode field recording',name)}
 }
 private mix(name:Name,gain:number,balance=0,rate=1,offset=0){
   const track=this.tracks.get(name)
   if(!track)return
   const {buffer,pan,volume}=track,now=this.ctx.currentTime
   if(!gain&&!track.source)return
   if(!gain&&volume.gain.value<.001){
     track.source?.stop();track.source=undefined;return
   }
   if(!track.source){
     const source=track.source=this.ctx.createBufferSource()
     source.buffer=buffer;source.loop=name!=='plane'
     source.connect(volume);source.playbackRate.value=rate
     source.start(now,offset%buffer.duration)
   }
   track.source.playbackRate.setTargetAtTime(rate,now,.08)
   volume.gain.setTargetAtTime(gain,now,name==='chain'?.075:.19)
   pan?.pan.setTargetAtTime(balance,now,.09)
 }
 tick(r:Adventure,speaking=false){
   const now=this.ctx.currentTime
   if(now-this.previous<.03&&this.clock<=r.time)return
   this.previous=now
   const m=r.m,v=clamp(r.speed/26),fly=r.flight
   const outdoor=!r.ending&&!r.mini&&!r.sliding
   const park=Math.max(zone(m,2680,3080,122),zone(m,5620,5900,106))
   const plaza=zone(m,5450,6210,208)
   const gust=zone(m,4470,4940,142)
   const water=zone(m,1390,2580,192)
   const beach=Math.max(zone(m,-300,1480,270)*.44,zone(m,3860,5650,280))
   const passing=zone(fly,.05,13.5,3.5)
   const duck=speaking?.42:1
   const bg=(r.ending?.08:1-.39*passing)*duck
   this.mix('river',.56*water*bg,-.56)
   this.mix('surf',.34*beach*bg,-.69)
   this.mix('kids',.61*park*bg,.62)
   this.mix('crowd',.44*plaza*bg*(1-.52*park),.27)
   this.mix('wind',outdoor?(.25*v*v+.107*r.surge+.37*gust+.085*water)*bg:0,-.11,.75+.43*v+.12*gust)
   this.mix('chain',outdoor&&r.pedalling&&r.speed>.1?(.07+.085*r.effort)*bg:0,.09,.48+.55*r.cadence/65)
   // Seek to the moving aircraft on unlock or resume. Never repeat the flyover
   // at a standstill or trigger a second take when the pointing prompt appears.
   const jet=this.tracks.get('plane')
   if(jet?.source&&(this.clock>r.time||Math.abs(fly-this.planeTime-(now-this.clockAudio))>.35)){
     jet.source.stop();jet.source=undefined
   }
   this.mix('plane',r.ending?0:.92*passing*duck,clamp((5.25-fly)*.29,-.89,.89),.96,Math.max(0,fly*.96))
   this.planeTime=fly;this.clockAudio=now;this.clock=r.time
 }
 private clockAudio=0
}
