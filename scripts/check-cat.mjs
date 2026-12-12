// Drive chapter 3's rooftop route without a browser: hop and leap heights, the gap that needs
// a big jump, climbing, the drumstick, the beat stacks and the attic window.
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try {
  const { Run, RULES, SPB } = await server.ssrLoadModule('/src/cat/run.ts')
  const { A, STACK_START, STACK_STEP, STACK_TOPS } = await server.ssrLoadModule('/src/cat/course.ts')
  const dt = 1/60, idle = {turn:0,ahead:0,sprint:false,jump:false}
  const go = (run, n, input={}, beat=0) => { const ev=[]; for(let i=0;i<n;i++)ev.push(...run.step(dt,{...idle,...input},beat)); return ev }
  const fresh = (x,y,z,yaw=0) => { const r=new Run(); r.place(x,y,z,yaw); go(r,5); return r }
  const air = (run, input={}) => { let top=run.y,t=0; do { go(run,1,input); top=Math.max(top,run.y); t++ } while((!run.onGround||t<3)&&t<300); return {rise:top,t:t*dt} }

  // Start on the first ridge.
  const start = new Run()
  assert(start.y > 10 && start.onGround, 'starts on the roof')

  // A tap is a hop of about 0.85 m that lasts one beat at sprint pace.
  let r = fresh(A, 8.6, -68.9)
  const y0 = r.y; go(r,1,{jump:true}); const hop = air(r)
  assert.ok(hop.rise-y0 > .75 && hop.rise-y0 < 1, 'hop height '+(hop.rise-y0))
  assert.ok(Math.abs(hop.t-SPB) < .1, 'hop lasts a beat '+hop.t)
  assert.ok(Math.abs(STACK_STEP-RULES.sprint*SPB) < .05)

  // Holding then releasing is a leap: higher, further, and it costs breath.
  r = fresh(A, 10.9, -59, Math.PI)
  go(r,45,{jump:true}); assert(r.crouched,'crouches while charging')
  go(r,1); const spent = r.breath; const leap = air(r)
  assert.ok(leap.rise-10.9 > 1.8, 'leap height '+(leap.rise-10.9))
  assert.ok(spent < .8, 'leap uses breath '+spent)

  // The 6 m gap before the drummer's house needs the big jump.
  r = fresh(A, 10.4, -47)
  go(r,12,{ahead:1,sprint:true}); go(r,30,{ahead:1,sprint:true,jump:true}); go(r,1,{ahead:1,sprint:true}); go(r,90,{ahead:1})
  assert.equal(r.falls,0,'big jump clears the gap'); assert.ok(r.z < -58 && r.y > 7, 'lands on the drummer’s roof '+r.z)
  r = fresh(A, 10.4, -49.5)
  go(r,10,{ahead:1,sprint:true}); go(r,1,{ahead:1,sprint:true,jump:true}); go(r,1,{ahead:1,sprint:true}); go(r,80,{ahead:1})
  assert.equal(r.falls,1,'a hop falls short of the gap')

  // Holding jump against a gable wall climbs it.
  r = fresh(A, 10.9, -17.6)
  go(r,12,{ahead:1}); go(r,2,{ahead:1,jump:true})
  const climbed = go(r,110,{ahead:1,jump:true}); go(r,40,{ahead:1})
  assert(climbed.includes('climb') && r.y > 9.6 && r.falls===0, 'climbs onto the stork roof')

  // Fetch the stick across the canal, then the drummer plays the full beat.
  r = fresh(7, 11, -49)
  assert(r.hasStick && !r.stickOnRoof, 'picks up the drumstick')
  r.place(-3.4, 8.1, -61.5, -Math.PI/2); const met = go(r,30)
  assert(met.includes('drumFull') && r.rhythm==='full' && !r.hasStick)
  const lonely = fresh(-3.4, 8.1, -61.5, -Math.PI/2)
  assert.equal(lonely.rhythm,'single','without the stick he plays one-handed')

  // Hop the beat stacks at sprint pace, landing on every beat.
  r = fresh(A, 10.9, -63)
  let beat = 0, onBeat = 0
  for (let i=0;i<60*8&&r.z>-108;i++) {
    const pad = r.pads.find(p=>r.z<=p.z1+.01&&r.z>=p.z0-.01)
    const tap = r.onGround && !r.jumpHeld && ((pad && r.z < (pad.z0+pad.z1)/2+.3) || (r.z>-66&&r.z<-65.2))
    if (tap) beat = Math.round(beat) // the player times the take-off; landing then falls on the next beat
    const ev = go(r,1,{ahead:1,sprint:true,jump:tap},beat)
    beat += dt/SPB
    onBeat += ev.filter(e=>e==='onBeat').length
  }
  assert.equal(r.falls,0,'crosses the stacks'); assert.ok(r.z < -107, 'reaches Rouget’s street '+r.z)
  assert.ok(onBeat >= STACK_TOPS.length-3, 'lands on the beat '+onBeat)
  assert.ok(STACK_START > -70)

  // The lit attic window ends the run.
  r = fresh(-3.1, 10.7, -130.8, Math.PI/2)
  assert(r.done, 'reaching the window ends the run')

  // The candle burns out after 200 s, and a fall costs 10 s of it.
  r = new Run(); const out = go(r, 60*201)
  assert(out.includes('candleOut') && r.done)
  console.log('Chapter 3 route checked: hop', (hop.rise-y0).toFixed(2), 'm, leap', (leap.rise-10.9).toFixed(2), 'm, stacks', onBeat+'/'+r.pads.length, 'on the beat.')
} finally {
  await server.close()
}
