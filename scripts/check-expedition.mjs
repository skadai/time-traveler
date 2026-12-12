import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { createServer } from 'vite'

const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try {
  const load = name => server.ssrLoadModule('/src/'+name+'.ts')
  const { loadPaintedMeshes } = await load('core/painted-meshes')
  const payload = readFileSync(new URL('../src/world/camp.glb.gz', import.meta.url))
  const camp = await loadPaintedMeshes('data:application/gzip;base64,' + payload.toString('base64'))
  const parts = ['Camp', 'Provisions']
  for (const n of [0, 1, 2]) for (const name of ['Face', 'Quilt', 'Sleeve', 'Jacket']) parts.push(name + n)
  for (const name of parts) {
    const { geometry } = camp(name)
    const { position, color, normal } = geometry.attributes
    assert(position.count > 0 && position.count === color.count && normal.count === color.count, name)
    geometry.computeBoundingSphere()
    assert(Number.isFinite(geometry.boundingSphere.radius), name)
  }
  console.log('Loaded all 14 painted polar camp meshes, including separate animated heads and sleeves.')
  const { TrailChoice, forkAt, steerTrail } = await load('world/fork')
  const { GameState } = await load('core/state')
  const { centerAt, bowls, relief } = await load('world/course')
  const { advance, startRun } = await load('player/motion')
  const { recordDirection, airTime } = await load('player/aerial')
  const { ramps } = await load('world/ramps')
  const dt = 1/120
  for (const [start,bottom,end,drop] of bowls) {
    assert.equal(relief(start),0)
    assert.equal(relief(bottom),-drop)
    assert.equal(relief(end),0)
  }
  const runner=startRun()
  for(let i=0;i<8/dt;i++) advance(runner,{steer:0,push:true,brake:false,jump:false},dt,0)
  assert(runner.energy>.1 && !runner.exhausted)
  const moves={'↑↑':'star','↓↓':'rocket','←→':'cross','→→':'barrel','↑↓':'double','←↑':'cork'}
  for(const r of ramps)for(const [keys,move] of Object.entries(moves)){
    const s={...startRun(),speed:10,x:r.lane,distance:r.distance-1}
    const step=jump=>advance(s,{steer:0,push:false,jump,brake:false},dt,0)
    recordDirection(s,'→')
    assert.equal(s.sequence,'')
    for(let i=0;i<30&&!s.rampFlight;i++)step(i===0)
    assert(s.rampFlight&&s.flipTime)
    for(const key of keys){
      for(let i=0;i<15;i++)step(false)
      recordDirection(s,key)
    }
    assert.equal(s.shape,move)
    recordDirection(s,'←')
    assert.equal(s.shape,move)
    for(let i=0;i<360&&s.altitude>0;i++)assert.equal(step(false),undefined)
    assert.equal(s.altitude,0)
    assert(s.shapeTime>=airTime)
    step(false)
    assert(!s.shape && !s.sequence)
  }
  const walker=new Group()
  walker.position.set(centerAt(1120)-3,0,-1120)
  for(const safe of [-1,1])for(const side of [-1,1])for(const clue of [true,false]){
    const choice=new TrailChoice(), game=new GameState()
    game.emit('start',{})
    choice.safe=safe
    assert(!choice.meet(1110,-3,walker))
    assert.equal(choice.meet(1119,clue?-3:4,walker),clue)
    assert.equal(choice.clue,clue)
    choice.chosen=side
    assert.equal(choice.lost,side!==safe)
    const s=startRun()
    for(let i=0;i<500;i++){
      s.distance=forkAt+i*.08
      steerTrail(s,side)
    }
    assert(side*s.x>7)
    game.emptyCamp=choice.lost
    if(choice.lost){
      game.snapshot.timeLeft=2
      game.tick(4,.99,8,1)
      assert.equal(game.snapshot.phase,'playing')
      game.snapshot.timeLeft=0
      game.emit('end',{reason:'lost'})
      assert.equal(game.snapshot.failure,'lost')
    }
    game.reset();choice.reset()
    assert(!choice.clue&&!choice.chosen&&!choice.lost&&!game.emptyCamp)
  }
  console.log('Passed six aerial inputs on each ramp, stamina, terrain, both routes with and without a clue, and resets.')
} finally { await server.close() }
