// Original procedural ambience under recorded local dialogue: night wind, distant Ottoman mehter drums and zurna drone,
// brazier crackle, fuse hiss, the bombard's boom, falling stone, oil pouring, flame catching, footsteps.
import { mediaPlayback, resumeAudio } from '../audio/playback'
import { asset } from './media'
import type {Cue} from './run'
import { Chapel } from './score'
import recordings from './recordings.json'

export type Recording=Cue|'vespers'|'alternate'
export function isMusic(id:Recording):id is 'vespers'|'alternate'{
  return id==='vespers'||id==='alternate'
}
export const hasTake=(id:string)=>(recordings.seed as string[]).includes(id)
export class Sound {
  muted=false
  stage=0
  quiet=false
  answering=false
  voice?:AudioBufferSourceNode
  token=0
  private clips=new Map<string,Promise<AudioBuffer>>()
  private chapel?:Chapel
  private inService=false
  private effects!:GainNode
  private sceneLevel=-1
  private preview?:AudioBufferSourceNode
  private previewToken=0
  private score=0
  private step=0
  private heard=0
  private recording(id:Recording,original=false){
    const path=isMusic(id)?(id==='vespers'?recordings.service:recordings.alternate):
      (!original&&hasTake(id)?'seed/':'voices/')+id+'.mp3'
    if(!this.clips.has(path)){
      const ctx=this.ctx!
      const src=asset(path)
      const load=async()=>{
        if(src.startsWith('data:'))return Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer
        const control=new AbortController()
        const timer=setTimeout(()=>control.abort(),7500)
        try{
          const res=await fetch(src,{signal:control.signal})
          if(!res.ok)throw Error('audio')
          return await res.arrayBuffer()
        }finally{clearTimeout(timer)}
      }
      const result=load().then(b=>ctx.decodeAudioData(b))
      this.clips.set(path,result)
      result.catch(()=>{if(this.clips.get(path)===result)this.clips.delete(path)})
    }
    return this.clips.get(path)!
  }
  stop(){this.token++;this.voice?.stop();this.voice=undefined}
  async say(id:Cue){
    this.stop()
    if(!this.ctx||this.muted)return
    const key=this.token
    for(let tryNo=0;tryNo<2;tryNo++){
      try{
        const buf=await this.recording(id,tryNo>0&&hasTake(id))
        if(key!==this.token||this.muted)return
        const src=this.ctx.createBufferSource()
        src.buffer=buf;src.connect(this.master);src.start();src.onended=()=>{if(this.voice===src)this.voice=undefined};this.voice=src;this.heard++;return buf.duration
      }catch{if(this.token!==key)return}
    }
  }
  cancelPreview(){
    this.previewToken++
    this.preview?.stop()
    this.preview=undefined
  }

  async listen(id:Recording,done:()=>void,original=false){
    this.start()
    this.cancelPreview()
    const ctx=this.ctx,key=this.previewToken
    if(!ctx)return false
    try{
      const buf=await this.recording(id,original)
      if(key!==this.previewToken)return false
      const src=ctx.createBufferSource(),gain=ctx.createGain()
      src.buffer=buf
      gain.gain.value=isMusic(id)?.76:.9
      src.connect(gain)
      // A deliberate audition never changes the player's mute setting.
      gain.connect(this.output)
      src.onended=()=>{
        src.disconnect();gain.disconnect()
        if(key===this.previewToken){this.preview=undefined;done()}
      }
      src.start()
      this.preview=src
      return true
    }catch{return false}
  }

  scene(inGame:boolean,inHall:boolean,paused:boolean){
    if(!this.ctx)return
    this.inService=this.chapel?.mix(inHall,paused||this.muted,!!this.voice,this.answering)??false
    const level=!inGame||paused?0:inHall?.22:this.voice?.48:1
    if(level!==this.sceneLevel){
      this.effects.gain.setTargetAtTime(level,this.ctx.currentTime,.04)
      this.sceneLevel=level
    }
  }
  toggle(){
    if(!this.ctx){this.start();this.muted=false}else this.muted=!this.muted
    if(this.muted)this.stop()
    if(this.ctx)this.master.gain.setTargetAtTime(this.muted?0:.86,this.ctx.currentTime,.018)
  }
  beat(key:string){
    if(!this.ctx)return
    if(key==='call'||key==='answer'){
      const ans=key==='answer'
      if(this.stage===2){
        const f=ans?329.63:246.94
        for(const n of [1,2,3,4,5])this.tone(f*n,1.48,.096/(1+n*.68),'sine')
        this.tone(f*.501,1.3,.067,'triangle')
      }else{
        this.tone(ans?108:66,.45,.28,'sine',0,ans?71:44)
        this.burst(.13,ans?3000:460,1,.082,'bandpass')
      }
    }else if(key==='hit'){this.tone(988,.55,.096);this.tone(1318,.6,.07,'sine',.065)}
    else if(key==='rubble')return
    else if(key==='warning')this.fuse()
    else if(key==='dust')this.boom(87)
    else if(key==='splash')this.burst(1.7,970,.8,.38)
    else if(key==='jump')this.burst(.31,740,1,.05)
    else if(key==='pour')this.pour()
    else if(key==='ignite')this.ignite()
    else if(key==='chime'||key==='end')this.chime()
    else this.thud()
  }
  ctx: AudioContext | null = null
  master!: GainNode
  private output!:DynamicsCompressorNode
  private noise!: AudioBuffer
  private crackle!: GainNode
  private drumTimer = 0
  private stepTimer = 0

  start() {
    mediaPlayback()
    if (this.ctx) { resumeAudio(this.ctx); return }
    if (!window.AudioContext && !(window as any).webkitAudioContext) return
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    this.ctx = ctx
    resumeAudio(ctx)
    for(const evt of ['pageshow','focus','pointerdown'])window.addEventListener(evt,()=>{if(!document.hidden)resumeAudio(ctx)})
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.stop();void ctx.suspend()}else resumeAudio(ctx)})
    this.master = ctx.createGain(); this.master.gain.value = .9
    this.output=ctx.createDynamicsCompressor()
    this.master.connect(this.output);this.output.connect(ctx.destination)
    this.effects=ctx.createGain();this.effects.gain.value=0;this.effects.connect(this.master)
    if(recordings.service)this.chapel=new Chapel(ctx,this.master,()=>this.recording('vespers'))
    const len = ctx.sampleRate * 2; this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    // wind: band-passed noise with a slow swell
    const wind = this.loopNoise(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .6
    const wg = ctx.createGain(); wg.gain.value = .09; wind.connect(bp); bp.connect(wg); wg.connect(this.effects)
    const lfo = ctx.createOscillator(); lfo.frequency.value = .07; const lg = ctx.createGain(); lg.gain.value = .05; lfo.connect(lg); lg.connect(wg.gain); lfo.start()
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = .11; const lg2 = ctx.createGain(); lg2.gain.value = 180; lfo2.connect(lg2); lg2.connect(bp.frequency); lfo2.start()
    // zurna-like distant drone from the camp (two detuned saws, heavily filtered)
    const dg = ctx.createGain(); dg.gain.value = .018; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700
    for (const f of [293.7, 295.1, 440.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start() }
    lp.connect(dg); dg.connect(this.effects)
    const vib = ctx.createOscillator(); vib.frequency.value = .23; const vg = ctx.createGain(); vg.gain.value = .012; vib.connect(vg); vg.connect(dg.gain); vib.start()
    // crackle bus (gain follows distance to the nearest fire)
    this.crackle = ctx.createGain(); this.crackle.gain.value = 0; this.crackle.connect(this.effects)
  }
  private loopNoise() { const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(); return s }
  private burst(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass', at = 0, dest?: AudioNode) {
    const ctx = this.ctx!; const t = ctx.currentTime + at
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = .5 + Math.random()
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    s.connect(f); f.connect(g); g.connect(dest || this.master); s.start(t, Math.random()); s.stop(t + dur + .05)
    return { f, g, t }
  }
  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', at = 0, slideTo?: number) {
    const ctx = this.ctx!; const t = ctx.currentTime + at
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .05)
  }
  /** called every frame */
  update(dt: number, fireDist: number, moving: number, running: boolean) {
    if (!this.ctx) return
    // mehter: davul pattern  DUM . dum DUM . . dum .  with an occasional zil crash, far away
    this.score-=dt
    // Leave space for the response notes and the last footsteps at the gate.
    if(this.score<=0&&!this.inService&&!this.quiet&&!this.answering){
      const mix=this.voice?.32:1
      const tunes=[[0,7,12,7,3,7,10,7],[0,5,7,12,10,7,3,5],[0,0,2,3,2,0,-2,0],[0,1,0,7,3,1,7,10],[0,7,14,12,10,7,5,3]]
      const f=146.83*Math.pow(2,tunes[this.stage][this.step%8]/12)
      this.score=[.82,.66,1.8,.49,.68][this.stage];this.step++
      this.tone(f,2.2,.045*mix,'triangle')
      this.tone(f*2.001,1.72,.021*mix)
      if(this.stage===2){this.tone(f*1.5,2.9,.034*mix);this.tone(146.83,3.7,.043*mix)}
      if(this.stage===1||this.stage===4)this.burst(1.8,460,.54,.04,'lowpass')
    }
    this.drumTimer -= dt
    if (this.drumTimer <= 0 && !this.quiet && this.stage!==2 && this.stage!==3) {
      const pat = [1, 0, .5, 1, 0, 0, .5, 0]; const step = (performance.now() / 420 | 0) % 8
      if (pat[step]) { this.tone(62, .5, .16 * pat[step], 'sine', 0, 44); this.burst(.12, 180, 1, .05 * pat[step], 'lowpass') }
      if (step === 0 && Math.random() < .3) this.burst(1.2, 6000, .7, .02, 'highpass')
      this.drumTimer = .42
    }
    // brazier crackle
    this.crackle.gain.setTargetAtTime(Math.max(0, 1 - fireDist / 9) * .9, this.ctx.currentTime, .2)
    if (fireDist < 9 && Math.random() < dt * 14) this.burst(.03 + Math.random() * .04, 2500 + Math.random() * 3000, 2, .12 * Math.random(), 'bandpass', 0, this.crackle)
    // footsteps on stone
    if (moving > .1) {
      this.stepTimer -= dt * (running ? 1.7 : 1)
      if (this.stepTimer <= 0) { this.burst(.07, 900, 1.2, .07, 'bandpass'); this.stepTimer = .5 }
    }
  }
  fuse() { if (!this.ctx) return; const b = this.burst(2.2, 5200, .8, .05, 'highpass'); b.g.gain.setValueAtTime(.015, b.t); b.g.gain.linearRampToValueAtTime(.06, b.t + 2) }
  boom(dist: number) {
    if (!this.ctx) return
    const k = Math.max(.35, 1 - dist / 120)
    this.tone(48, 2.6, .9 * k, 'sine', 0, 26); this.tone(90, .8, .4 * k, 'triangle', 0, 40)
    this.burst(2.8, 220, .5, .8 * k, 'lowpass'); this.burst(.5, 1400, .6, .35 * k, 'bandpass')
    for (let i = 0; i < 14; i++) this.burst(.12, 600 + Math.random() * 1500, 2, .2 * k * Math.random(), 'bandpass', .35 + Math.random() * 1.6)   // falling stones
  }
  pour() { if (!this.ctx) return; const b = this.burst(1.0, 900, 3, .08, 'bandpass'); b.f.frequency.linearRampToValueAtTime(1800, b.t + 1) }
  ignite() { if (!this.ctx) return; const b = this.burst(.6, 400, .7, .25, 'lowpass'); b.f.frequency.linearRampToValueAtTime(2400, b.t + .25); this.tone(660, .5, .05, 'sine') }
  thud() { if (!this.ctx) return; this.tone(80, .35, .4, 'sine', 0, 50); this.burst(.25, 500, 1, .3, 'lowpass') }
  chime() { if (!this.ctx) return; for (const [f, a] of [[523.3, 0], [659.3, .12], [784, .24]]) this.tone(f, 1.4, .08, 'triangle', a) }
}
