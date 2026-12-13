import assert from 'node:assert/strict'
import {createServer} from 'vite'

const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try {
  const {ChapterScore}=await vite.ssrLoadModule('/src/audio/score.ts')
  const {Sound}=await vite.ssrLoadModule('/src/pardon/sound.ts')
  const {deadline,length}=await vite.ssrLoadModule('/src/pardon/ride.ts')
  const tracks=[],gains=[]
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{hidden:false})
  globalThis.Audio=class extends EventTarget {
    constructor(url){super();this.src=url;tracks.push(this)}
    duration=193;currentTime=0;paused=true
    play(){this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const ctx=Object.assign(new EventTarget(),{
    state:'running',currentTime:0,
    createGain(){
      const gain={value:1,setValueAtTime(value){this.value=value},setTargetAtTime(value){this.value=value}}
      gains.push(gain)
      return {gain,connect(node){return node}}
    },
    createMediaElementSource(){return {connect(node){return node}}}
  })
  const score=new ChapterScore(ctx,{},'score.mp3',.3,3)
  assert.equal(tracks.length,0,'no music during title or narration test')
  score.start()
  const [first]=tracks
  assert.equal(first.paused,false)
  score.duck(true)
  assert.ok(gains[0].value>0&&gains[0].value<.08)
  score.duck(false)
  assert.equal(gains[0].value,.3)
  first.currentTime=32
  score.block(true)
  document.hidden=true
  document.dispatchEvent(new Event('visibilitychange'))
  score.block(false)
  assert.equal(first.paused,true,'unmuting in background cannot start playback')
  document.hidden=false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(first.currentTime,32)
  assert.equal(first.paused,false)
  first.currentTime=191
  first.dispatchEvent(new Event('timeupdate'))
  assert.equal(tracks.length,2)
  assert.ok(tracks.every(t=>!t.paused))
  assert.equal(gains[1].value,0)
  assert.equal(gains[2].value,1)
  tracks[1].currentTime=.4
  score.block(true)
  assert.ok(tracks.every(t=>t.paused))
  score.block(false)
  assert.ok(tracks.every(t=>!t.paused))
  score.start()
  assert.equal(first.currentTime,0)
  assert.equal(first.paused,false)
  assert.equal(tracks[1].paused,true)
  const audio=new Sound()
  audio.score=score
  for(const [clock,d,value] of [[deadline-8,800,0],[42,length-35,0],[54,760,.3]]){
    audio.update(.016,{clock,d},false)
    assert.equal(gains[0].value,value)
  }
  score.stop()
  window.dispatchEvent(new Event('pointerdown'))
  assert.ok(tracks.every(t=>t.paused))
  console.log('Chapter scores: duck, resume, overlap, restart and final drum verified.')
} finally { await vite.close() }
