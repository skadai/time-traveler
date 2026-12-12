// Boundary cases for the last approach, equipment losses, racing and tricks.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try {
  const load = name => server.ssrLoadModule('/src/'+name+'.ts')
  const { GameState, RULES } = await load('core/state')
  const { Director } = await load('story/director')
  const { startRun, advance, safeTwist, maxSpeed, twistDuration } = await load('player/motion')
  const { LENGTH } = await load('world/course')
  const { routeOffset } = await load('world/navigation')
  const { ramps } = await load('world/ramps')
  const { environmentAt } = await load('story/acts')
  const ui = {toast(){},showLines(){},showPrompt(){}}
  for (const reason of ['time','cold','supplies','delivered']) {
    const game = new GameState()
    const director = new Director(game,ui)
    const ends = []
    let delivered = 0
    game.on('deliver',()=>delivered++)
    game.on('end',e=>ends.push(e.reason))
    game.emit('start',{})
    game.snapshot.timeLeft = 25
    director.update(.971)
    game.tick(1,.98,3,1)
    assert.equal(game.snapshot.timeLeft,24)
    assert.equal(game.snapshot.phase,'playing')
    if (reason === 'time') game.tick(24,.9999,3,1)
    if (reason === 'cold') {
      game.snapshot.warmth = .1
      game.tick(1,.9999,3,1)
    }
    if (reason === 'supplies') {
      game.snapshot.supplies = 8
      game.emit('fall',{reason:'ice'})
      assert.equal(game.snapshot.supplies,0)
    }
    director.update(1)
    game.tick(25,1,0,1)
    assert.equal(delivered, Number(reason === 'delivered'))
    assert.deepEqual(ends,[reason])
    game.reset()
    assert.equal(game.snapshot.failure,undefined)
  }
  for (const [reason,loss] of Object.entries(RULES.fallSupplies)) {
    const game = new GameState()
    game.emit('start',{})
    game.emit('fall',{reason})
    assert.equal(game.snapshot.supplies,100-loss)
    assert.equal(game.snapshot.warmth,95)
  }
  const dt=1/120
  const coast = {steer:0,jump:false,brake:false}
  for (const ramp of ramps.filter(r=>r.runUp>15)) {
    for (const late of [false,true]) {
      const s={...startRun(),speed:8.5,distance:ramp.distance-6,x:ramp.lane}
      let twist=false, landed=false
      for (let n=0;n<480;n++) {
        const attempt=!twist && s.flipTime>.67 && (late ? s.flipTime>1.6 : true)
        if (attempt) {
          assert.equal(safeTwist(s),!late)
          twist=true
        }
        const inAir=s.altitude>0
        const hit=advance(s,{...coast,jump:n===0||attempt},dt,0)
        if(inAir && !s.altitude) {
          assert(twist)
          assert.equal(hit,late?'badLanding':undefined)
          if(!late) assert(s.twistTime>=twistDuration)
          landed=true
          break
        }
      }
      assert(landed)
    }
  }
  for (const push of [false,true]) {
    const s=startRun()
    let peak=0, elapsed=0, exhausted=false
    while(s.distance<LENGTH && elapsed<300) {
      const env=environmentAt(s.distance/LENGTH)
      const dx=routeOffset(s.distance+Math.max(1,s.speed*.2))-s.x-s.sideways*.12
      const hit=advance(s,{...coast,steer:Math.abs(dx)>.22?Math.sign(dx):0,push},dt,env.windStrength*Math.sin(s.distance/52))
      assert.equal(hit,undefined,'Collision at '+s.distance)
      if (s.distance>=.97*LENGTH) s.speed=Math.min(s.speed,Math.max(1.8,(LENGTH-s.distance)*.35))
      peak=Math.max(peak,s.speed)
      exhausted ||= s.exhausted
      elapsed+=dt
    }
    const avg=LENGTH*3.6/elapsed
    console.log({push,seconds:elapsed.toFixed(1),average:avg.toFixed(1),peak:(peak*3.6).toFixed(1)})
    assert.equal(s.distance,LENGTH)
    assert(peak<=maxSpeed && maxSpeed*3.6===45)
    assert.equal(exhausted,push)
    if (push) assert(peak*3.6>40)
    else assert(avg>=28 && avg<32 && elapsed<=205)
  }
  console.log('Timer, warmth, supplies, tent, sprint and six combo landings passed.')
} finally {
  await server.close()
}
