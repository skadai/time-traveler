// Vespers A crossfades 71–72.5 s into 1–2.5 s. Both markers are inside
// the matching audio, away from MP3 padding and the one-shot preview fades.
const loopStart=3,loopEnd=73

// One looping track per visit. An old decode may resolve after a retry or a change of scene.
export class Chapel {
  private revision=0
  private position=0
  private source?:AudioBufferSourceNode
  private started=0
  private gain?:GainNode
  private target=0
  private active=false
  private failed=false

  constructor(private ctx:AudioContext,private destination:AudioNode,private load:()=>Promise<AudioBuffer>){}

  private async enter(version:number){
    try{
      const buffer=await this.load()
      if(version!==this.revision)return
      const src=this.ctx.createBufferSource(),gain=this.ctx.createGain()
      src.buffer=buffer
      src.loop=true
      if(buffer.duration>=loopEnd){
        src.loopStart=loopStart
        src.loopEnd=loopEnd
        // Play the intro only once per visit, even across long pauses.
        if(this.position>=loopEnd)this.position=loopStart+(this.position-loopEnd)%(loopEnd-loopStart)
      }else this.position%=buffer.duration
      src.connect(gain)
      gain.connect(this.destination)
      this.started=this.ctx.currentTime
      gain.gain.value=0
      gain.gain.setTargetAtTime(this.target,this.started,.42)
      src.start(this.started,this.position)
      this.source=src
      this.gain=gain
    }catch{
      if(version===this.revision)this.failed=true
    }
  }

  mix(inHall:boolean,paused:boolean,speaking:boolean,answering:boolean){
    const play=inHall&&!paused
    const level=answering?.065:speaking?.115:.43
    const now=this.ctx.currentTime
    if(this.active!==play){
      this.active=play
      this.target=level
      this.failed=false
      const version=++this.revision
      if(play)void this.enter(version)
      else if(this.source&&this.gain){
        const src=this.source,g=this.gain
        this.position+=now-this.started
        g.gain.setTargetAtTime(0,now,paused?.022:.115)
        src.onended=()=>{src.disconnect();g.disconnect()}
        src.stop(now+(paused?.135:.68))
        this.source=this.gain=undefined
      }
    }
    if(!inHall)this.position=0
    if(level!==this.target){
      this.gain?.gain.setTargetAtTime(level,now,level<this.target?.035:.32)
      this.target=level
    }
    return inHall&&!this.failed
  }
}
