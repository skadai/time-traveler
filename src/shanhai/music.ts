import guitar from './wind-and-bicycle.mp3'
import {Soundscape} from './soundscape'
import {mediaPlayback,recoverAudio,resumeAudio} from '../audio/playback'
import type {Adventure} from './story'

// Only recorded takes physically present at build time may be played. No synthesis service.
const voices=import.meta.glob<string>('./mandarin/*.mp3',{eager:true,query:'?url',import:'default'})
export const samples=['X01','B01','X02','X37','B13']
const note=(key:number)=>440*2**((key-69)/12)
const span=(m:number)=>m<1500||m>=2500&&m<5480
export class Soundtrack {
 private ctx?:AudioContext
 private bus!:GainNode
 private echo!:GainNode
 private noise!:AudioBuffer
 // Stream the long stereo recording, without keeping four minutes of PCM in memory.
 private music?:HTMLAudioElement
 private musicGain?:GainNode
 private level=0
 private musicActive=false
 private field?:Soundscape
 private pause=false
 private quiet=false
 private bridge=false
 private voice?:AudioBufferSourceNode
 private serial=0
 private replies:string[]=[]
 speaking=''
 private decoded=new Map<string,AudioBuffer>()
 readonly events:Record<string,number>={}
 get status(){
   return {recordings:this.field?.loaded??0,state:this.ctx?.state||'locked',muted:this.quiet,paused:this.pause,
     echo:this.bridge,instrument:'guitar',takes:Object.keys(voices).length,
     musicTime:this.music?.currentTime??0,musicPlaying:!!this.music&&!this.music.paused,
     musicLevel:this.musicGain?.gain.value??this.music?.volume??0}
 }
 private playMusic(){
   if(!this.musicActive||this.pause||this.quiet||!this.ctx)return
   if(!this.music){
     const track=this.music=new Audio(guitar)
     track.loop=true
     try{
       const gain=this.ctx.createGain()
       gain.gain.value=0
       this.ctx.createMediaElementSource(track).connect(gain).connect(this.bus)
       this.musicGain=gain
     }catch{
       // Embedded browsers without media routing still have a volume control.
       track.volume=.2
     }
   }
   if(this.music.paused)void this.music.play().catch(()=>{ /* Retry on the next gesture. */ })
 }
 rewind(){
   this.musicActive=false
   if(this.music){this.music.pause();this.music.currentTime=0}
 }
 unlock(withMusic=true){
   if(this.quiet||typeof AudioContext==='undefined')return
   if(!this.ctx){
     mediaPlayback()
     const ctx=this.ctx=new AudioContext()
     this.bus=ctx.createGain();this.bus.gain.value=.72
     this.bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
     this.field=new Soundscape(ctx,this.bus)
     this.echo=ctx.createGain();this.echo.gain.value=0
     const delay=ctx.createDelay(),filter=ctx.createBiquadFilter(),bounce=ctx.createGain()
     delay.delayTime.value=.159;filter.frequency.value=2100;bounce.gain.value=.31
     this.echo.connect(delay).connect(filter).connect(this.bus)
     filter.connect(bounce).connect(delay)
     this.noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
     const a=this.noise.getChannelData(0)
     for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
     recoverAudio(ctx,()=>this.quiet||this.pause)
   }
   resumeAudio(this.ctx)
   if(withMusic){this.musicActive=true;this.playMusic()}
 }
 damp(quiet:boolean,paused:boolean){
   this.quiet=quiet;this.pause=paused
   if(quiet||paused){this.stopSpeech();this.music?.pause()}
   else if(this.music)this.playMusic()
   if(this.ctx)this.bus.gain.setTargetAtTime(quiet||paused?0:.72,this.ctx.currentTime,.012)
 }
 private env(a:AudioScheduledSourceNode,at:number,level:number,duration:number,attack=.003,filter?:BiquadFilterNode){
   const ctx=this.ctx!,v=ctx.createGain()
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(level,at+attack)
   v.gain.exponentialRampToValueAtTime(.00001,at+duration)
   if(filter)a.connect(filter).connect(v);else a.connect(v)
   v.connect(this.bus);v.connect(this.echo)
   a.start(at);a.stop(at+duration+.02)
 }
 private tone(hz:number,at:number,level:number,seconds:number,to=hz,type:OscillatorType='sine',attack=.004){
   const o=this.ctx!.createOscillator()
   o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(to,at+seconds*.72)
   this.env(o,at,level,seconds,attack)
 }
 private air(hz:number,at:number,level:number,duration:number,attack=.01){
   const ctx=this.ctx!,a=ctx.createBufferSource(),f=ctx.createBiquadFilter()
   a.buffer=this.noise;a.loop=true;f.type='bandpass';f.frequency.value=hz;f.Q.value=.85
   this.env(a,at,level,duration,attack,f)
 }
 play(id:string){
   if(!this.ctx||this.quiet||this.pause)return
   const t=this.ctx.currentTime
   this.events[id]=(this.events[id]||0)+1
   switch(id){
    case 'pedal':case 'plane':break
    case 'bell':
     for(const dt of [0,.115])for(const [k,hz] of [1244,1702,3103,4921].entries())this.tone(hz,t+dt,.087/(k+1),1.68/(1+k*.7))
     break
    case 'chain':case 'shift':
     for(let i=0;i<(id==='shift'?2:11);i++){
       const at=t+i*.051;this.air(3800,at,.16,.071);this.tone(i%2?580:840,at,.047,.058,240,'triangle')
     }
     break
    case 'ping':case 'ball':
     for(let i=0;i<5;i++){
       const ball=id==='ball',at=t+i*(ball?.395:.263),f=ball?159:i%2?1272:1660
       this.tone(f,at,.123-i*.014,ball?.243:.115,f*(ball?.37:.87));this.air(ball?516:4200,at,.14,.076)
     }
     break
    case 'drum':this.tone(156,t,.162,.241,39);this.air(6123,t+.15,.039,.084);break
    case 'brake':case 'flat':case 'splash':case 'wet':
     this.air(id==='brake'?2200:760,t,.23,.69);break
    case 'runner':case 'crash':case 'bump':
     this.tone(124,t,.15,.27,32);this.air(610,t,.19,.22);break
    case 'bark':for(const d of [0,.28])this.tone(380,t+d,.081,.192,127,'triangle');break
    case 'rare':case 'bird':case 'laugh':
     for(const d of [0,.17,.283])this.tone(id==='laugh'?585:1600,t+d,.036,.166,id==='laugh'?792:2520,'sine',.038)
     break
    case 'boat':this.tone(97,t,.082,1.66,95,'triangle',.25);break
    case 'bonus':for(const [i,n] of [74,78,81].entries())this.tone(note(n),t+i*.071,.049,.49);break
    case 'star':
     this.tone(note(83),t,.042,.24)
     this.tone(note(90),t+.079,.036,.41)
     break
    case 'chirp':case 'swoop':case 'flip':
     for(let i=0;i<3;i++)this.tone((id==='flip'?290:1120)+i*180,t+i*.082,.085,.21,id==='swoop'?520:1950+i*260)
     break
    case 'splat':case 'land':
     this.tone(290,t,.22,.38,61);this.air(id==='land'?620:1760,t,.18,.24)
     if(id==='splat')this.tone(520,t+.08,.105,.26,1300)
     break
    case 'spit':
     this.air(720,t,.119,.16);this.air(2950,t+.17,.21,.21);this.tone(311,t+.35,.093,.128,84);break
    case 'scooter':
     for(const delay of [0,.18])this.tone(824,t+delay,.071,.217,810,'square')
     this.tone(334,t+.08,.041,1.17,123,'triangle');break
    case 'karaoke':{
     const f=note([67,70,74,72,70,66][this.events[id]%6])
     this.tone(f,t,this.voice?.028:.067,.41,f*.98,'triangle')
     this.tone(f*.5,t+.04,.049,.25,f*.5,'triangle');break
    }
    case 'sing':this.tone(note([62,64,66,69,71,69][this.events[id]%6]),t,.113,.56);break
    default:this.tone(392,t,.04,.22,id==='lift'?788:311,'triangle')
   }
 }
 tick(r:Adventure){
   const ctx=this.ctx
   if(!ctx||this.quiet||this.pause||ctx.state!=='running')return
   const now=ctx.currentTime
   const end=r.ending>0&&r.ending<3
   if(this.bridge!==(!end&&span(r.m))){
     this.bridge=!this.bridge;this.echo.gain.setTargetAtTime(this.bridge?.24:0,now,.15)
   }
   this.field?.tick(r,!!this.voice)
   // Lower the guitar alone. Keep bells, hazards, ambience and voices on
   // their existing paths. Let the guitar breathe again between lines.
   const level=this.speaking ? .095 : r.sleeping||r.ending ? .21 : r.mini ? .24 : .34
   if(this.music&&this.level!==level){
     const fade=level<this.level ? .035 : .32
     this.level=level
     if(this.musicGain)this.musicGain.gain.setTargetAtTime(level,now,fade)
     else this.music.volume=level*.72
   }
 }
 stopSpeech(){
   this.serial++;this.speaking='';this.replies.length=0
   this.voice?.stop();this.voice=undefined
 }
 // Let the question finish even if the player immediately checks the tyre
 // or taps the cabin window. The simulation does not wait for the audio.
 async speak(id:string,replace=false){
   if(replace||!id)this.stopSpeech()
   const url=voices['./mandarin/'+id+'.mp3'],ctx=this.ctx
   if(!url||!ctx||this.quiet||this.pause)return
   if(this.speaking){
     // A penalty and the resulting prompt can announce the same event.
     if((this.replies.at(-1)??this.speaking)===id)return
     if(this.replies.length<2)this.replies.push(id)
     return
   }
   const turn=++this.serial
   this.speaking=id
   const next=()=>{
     if(turn!==this.serial)return
     this.speaking='';this.voice=undefined
     const reply=this.replies.shift()
     if(reply)void this.speak(reply)
   }
   try{
     if(!this.decoded.has(id)){
       const bytes=await (await fetch(url)).arrayBuffer()
       const clip=await ctx.decodeAudioData(bytes)
       if(turn!==this.serial||this.quiet||this.pause)return
       // Keep a small working set on phones instead of 72 uncompressed takes.
       if(this.decoded.size>=12)this.decoded.delete(this.decoded.keys().next().value!)
       this.decoded.set(id,clip)
     }
     if(turn!==this.serial||this.quiet||this.pause)return
     const o=this.voice=ctx.createBufferSource();o.buffer=this.decoded.get(id)!
     o.connect(this.bus);o.onended=next;o.start()
   }catch{next()} // Missing takes still leave subtitles available.
 }
}
