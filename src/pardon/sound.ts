import scoreUrl from './ch2-pardon-B.mp3'
import {ChapterScore} from '../audio/score'
import {mediaPlayback,recoverAudio,resumeAudio} from '../audio/playback'
import {recording} from '../audio/recording'
import type { Line } from './text'
import { deadline, length,type Cue,type Run } from './ride'
const clips=import.meta.glob('./ru/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>
export class Sound {
  readonly canReplay=Boolean(clips['./ru/N03.mp3'])
  score?:ChapterScore
  ctx?:AudioContext
  bus?:GainNode
  noise?:AudioBuffer
  voice?:AudioBufferSourceNode
  queue:Line[]=[]
  line?:Line
  ends=Infinity
  serial=0
  drum=0;hoof=0;foot=0
  volume=.82
  private windLevel?: GainNode
  paused=false
  pause(){
    this.paused=true
    this.score?.block(true)
    void this.ctx?.suspend()
  }
  start(test=false){
    this.paused=false
    if(this.volume>0)mediaPlayback()
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      recoverAudio(c,()=>this.paused)
      this.bus=c.createGain()
      this.bus.gain.value=this.volume
      this.bus.connect(c.destination)
      this.score=new ChapterScore(c,this.bus,scoreUrl,.26,1.55)
      this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      const wind=c.createBufferSource()
      wind.buffer=this.noise;wind.loop=true
      const f=c.createBiquadFilter(),g=c.createGain()
      f.type='lowpass';f.frequency.value=345;g.gain.value=0;this.windLevel=g
      wind.connect(f).connect(g).connect(this.bus);wind.start()
    }
    if (!test && this.windLevel) this.windLevel.gain.setTargetAtTime(.056,this.ctx.currentTime,.08)
    this.score?.block(!this.volume)
    resumeAudio(this.ctx)
  }
  setVolume(v:number){
    this.volume=v
    this.score?.block(this.paused||!v)
    if(this.bus)this.bus.gain.value=v
  }
  stop(){
    this.serial++;this.line=undefined;this.queue=[]
    this.score?.duck(false)
    this.voice?.stop();this.voice=undefined
    this.ends=Infinity
  }
  speak(...ids:Line[]){
    this.stop()
    this.queue=ids;void this.next()
  }
  async next(){
    const id=this.line=this.queue.shift()
    const c=this.ctx,serial=++this.serial
    this.ends=Infinity
    this.score?.duck(!!id)
    if(!id||!c)return
    const url=clips['./ru/'+id+'.mp3']
    if(url)try{
      const data=await recording(c,url)
      if(this.serial!==serial)return
      const voice=this.voice=c.createBufferSource()
      voice.buffer=data;voice.connect(this.bus!)
      voice.onended=()=>{if(serial===this.serial)void this.next()}
      voice.start()
      return
    }catch { /* A browser without MP3 decoding retains the translated captions. */ }
    if(this.serial===serial)this.ends=c.currentTime+(id==='N01'||id==='N03'?5:3.8)
  }
  tone(hz:number,to:number,time:number,vol:number,delay=0,noise=false){
    const c=this.ctx
    if(!c)return
    const start=c.currentTime+delay,g=c.createGain()
    g.gain.setValueAtTime(.0001,start)
    g.gain.exponentialRampToValueAtTime(vol,start+.007)
    g.gain.exponentialRampToValueAtTime(.0001,start+time)
    g.connect(this.bus!)
    if(noise){
      const src=c.createBufferSource(),f=c.createBiquadFilter()
      src.buffer=this.noise!;f.type='bandpass';f.frequency.value=hz
      src.connect(f).connect(g);src.start(start);src.stop(start+time)
    }else{
      const o=c.createOscillator()
      o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(to,start+time)
      o.connect(g);o.start(start);o.stop(start+time)
    }
  }
  cue(id:Cue){
    if(id==='mallet'){
      for(const delay of [0,.23]){
        this.tone(465,260,.16,.16,delay)
        this.tone(1180,520,.1,.21,delay,true)
      }
    }else if(id==='pick'||id==='bell'||id==='rewind'){
      const base=id==='bell'?220:550
      for(const [i,r] of [1,1.5,2,3.03].entries()){
        const hz=base*r
        this.tone(hz,id==='rewind'?hz/2:hz,1.8,.075/(i+1),i*.075)
      }
    }else if(id==='impact'||id==='stamp'){
      this.tone(137,49,.52,.28);this.tone(1234,300,.4,.27,0,true)
    }else this.tone(id==='jump'?410:1950,500,.72,.22,0,true)
  }
  exhale(){
    if(!this.ctx)return
    this.tone(620,380,1.45,.075,0,true)
    this.tone(1250,740,1.15,.032,.18,true)
  }
  gunshot(){
    if(!this.ctx)return
    // Sharp percussion crack + low chest punch + cold square echo
    this.tone(2400,260,.22,.46,0,true)
    this.tone(185,36,.38,.44,0)
    this.tone(920,210,.95,.22,.08,true)
    this.tone(680,180,1.35,.11,.36,true)
  }
  tenseDrum(dt:number){
    this.drum-=dt
    if(this.drum<=0){
      this.tone(134,48,.34,.18)
      this.tone(1780,520,.18,.11,0,true)
      this.drum=.165
    }
  }
  update(dt:number,s:Run,active:boolean){
    if(this.ctx&&this.ctx.currentTime>=this.ends)void this.next()
    // Keep the last eight seconds and the approach to the square for the live drum.
    const room=Math.min((deadline-8-s.clock)/12,(length-44-s.d)/80)
    this.score?.setIntensity(Math.max(0,Math.min(1,room)))
    if(!active)return
    this.hoof-=dt;this.drum-=dt
    if(s.v>1&&s.y===0&&this.hoof<=0){
      this.foot=(this.foot+1)%4
      const vol=this.line?.052:.115
      this.tone(230+this.foot*24,88,.116,vol)
      this.tone(s.ice&&s.stage===2?2900:1260,500,.086,vol*.96,0,true)
      this.hoof=[1,.6,1,1.4][this.foot]*.95/(3+s.v*.52)
    }
    if(this.drum<=0){
      const v=.028+.175*(s.clock/deadline)**3
      this.tone(138,49,.46,v)
      this.tone(1860,500,.26,v*.6,0,true)
      this.drum=s.clock>=deadline-8?.115:s.clock>deadline-24?.33:2.7-2*s.clock/deadline
    }
  }
}
