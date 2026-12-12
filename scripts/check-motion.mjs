// Numerical pose checks use the same Three.js meshes as the game.
import { Scene, PerspectiveCamera, Vector3 } from 'three'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({
  server: { middlewareMode: true, hmr: false }, appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const load = name => server.ssrLoadModule('/src/' + name + '.ts')
  const { addCourse } = await load('world/terrain')
  const { createRunningHusky } = await load('world/running-husky')
  const { createStormWalker } = await load('world/storm-walker')
  const { snowContact } = await load('world/snow-contact')
  const { routeOffset } = await load('world/navigation')
  const { riftSection, features, LENGTH } = await load('world/course')
  const { startRun } = await load('player/motion')
  const { createSkier } = await load('player/skier')
  const camera = new PerspectiveCamera(68, 1.6)
  const scene = new Scene()
  addCourse(scene, camera)
  const ground = snowContact(scene)
  const dog = createRunningHusky(scene, ground)
  const actor = scene.getObjectByName('RunningHusky')
  const paws = ['ForeLeft','ForeRight','HindLeft','HindRight'].map(n => actor.getObjectByName(n))
  const rifts = features.filter(f => f.kind === 'crevasse')
  const point = new Vector3()
  let airborne = 0
  for (let i = 0; i < 8800; i++) {
    const d = Math.min(LENGTH, 575 + i*8/60)
    dog.update(d, i < 230 ? 8 : routeOffset(d), 1/60)
    actor.updateMatrixWorld()
    let lowest = Infinity
    for (const paw of paws) {
      point.setFromMatrixPosition(paw.matrixWorld)
      const gap = point.y - .044 - ground(point.x, -point.z)
      assert(gap > -.001 && gap < .22, 'Paw height at ' + d)
      lowest = Math.min(lowest, gap)
      for (const f of rifts) {
        if (Math.abs(-point.z - f.distance) > 13) continue
        const cut = riftSection(f, point.x)
        assert(-point.z <= cut.near || -point.z >= cut.far, 'Dog crossed open rift at ' + d)
      }
    }
    airborne = lowest > .01 ? airborne + 1 : 0
    assert(airborne <= 4, 'Sustained float at ' + d)
  }
  dog.reset()
  assert(!actor.visible)

  const walker = createStormWalker(scene, 1088, 1152, ground)
  const man = scene.getObjectByName('StormWalker')
  for (const speed of [4, 14]) {
    walker.reset()
    assert(!man.visible)
    let passed = false
    for (let frame = 0; frame <= 1200; frame++) {
      const d = 1088 + speed*frame/60
      walker.update(d, 1/60)
      if (frame === 120) assert(Math.abs(-man.position.z - 1121.22) < .1, 'Walker follows skier speed')
      if (d > -man.position.z) {
        console.log('Passed walker at', speed, 'm/s after', (frame/60).toFixed(2), 's')
        passed = true
        break
      }
    }
    assert(passed)
  }

  const { GameState, RULES } = await load('core/state')
  const { advance } = await load('player/motion')
  // A lower visual mesh must not lower the jump threshold of the original seal.
  const { createWildlife } = await load('world/wildlife')
  const wildlife = createWildlife(new Scene())
  const calls = []
  const previousWindow = globalThis.window
  globalThis.window = new EventTarget()
  try {
    window.addEventListener('ski:wildlife', e => calls.push(e.detail.species))
    for (const d of [282,464,838]) {
      wildlife.update(d,0,0)
      wildlife.update(d,0,0)
    }
    assert.deepEqual(calls,['penguin','skua','seal'])
    for (const elapsed of [0,0.25,0.5,1,2,4]) {
      wildlife.reset()
      wildlife.update(838,4.2,0)
      wildlife.update(838,4.2,elapsed)
      const pose = {...startRun(),distance:838+1.15*elapsed,x:4.2+2.9*elapsed}
      const clearance = 1.28 + 0.11 * Math.sin(elapsed * 9)
      assert.equal(wildlife.collide({...pose,altitude:clearance-0.001}),'seal')
      assert.equal(wildlife.collide({...pose,altitude:clearance+0.001}),undefined)
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
  const { collideBody } = await load('player/encounters')
  const { centerAt, elevation } = await load('world/course')
  const { createLandmarks } = await load('world/landmarks')
  const { Director } = await load('story/director')
  const ui = { showLines(){}, showPrompt(){}, toast(){} }
  const landmarks = createLandmarks(scene)
  for (const [rescue,lane] of [[false,-4],[true,-10],[true,12],[true,0],[false,0]]) {
    const game = new GameState()
    const director = new Director(game,ui)
    game.emit('start',{})
    game.emit('hit',{severity:'heavy'})
    let grants = 0
    game.on('dogCache', () => grants++)
    landmarks.reset()
    const tick = (distance, x) => landmarks.update({distance,x,dt:.05}, id => director.collect(id))
    if (rescue) for (let i=0;i<55;i++) tick(575.5,8)
    for (let d=1253;d<1350;d+=.8) tick(d,lane)
    assert.equal(grants, Number(rescue))
    assert.equal(game.snapshot.timeLeft, RULES.startTime + Number(rescue)*RULES.cacheTime)
    assert.equal(game.snapshot.supplies, rescue ? 100 : 88)
  }
  for (const kind of ['penguin','walker','seal']) {
    const game = new GameState()
    game.emit('start',{})
    const d=kind === 'walker'?1121:284
    const x=centerAt(d)
    const body={position:{x,y:elevation(x,d),z:-d}, visible:false}
    const slide={...startRun(),speed:18,distance:d-.25}
    assert(!collideBody(slide,kind,body))
    body.visible=true
    assert(!collideBody({...slide, x:2},kind,body))
    assert(!collideBody({...slide, altitude:2.2},kind,body))
    assert.equal(collideBody(slide,kind,body),kind)
    game.emit('fall',{reason:'crash'})
    assert.equal(game.snapshot.timeLeft,RULES.startTime - RULES.fallTime)
    assert.equal(game.snapshot.warmth,95)
    assert.equal(slide.speed,0)
    for(let i=0;i<180;i++){
      advance(slide,{steer:0,brake:false,jump:false},1/120,0)
      assert(!collideBody(slide,kind,body),'Repeated penalty')
    }
    assert(slide.speed>0 && Math.abs(slide.x)>1)
  }
  console.log('Rescue vs no rescue, restart, collision clearance, fall cost and recovery passed.')

  const skier = createSkier()
  const skis = ['LeftSki','RightSki'].map(n => skier.root.getObjectByName(n))
  const s = { ...startRun(), stride: Math.PI/2, speed: 4 }
  const pose = () => skier.update(camera,s,1/60,false,true)
  pose()
  assert(Math.abs(skis[0].position.z - skis[1].position.z) > .9)
  assert(skis.every(ski => ski.rotation.y === 0))
  for (s.speed of [8,14]) {
    pose()
    assert.equal(skis[0].position.z, skis[1].position.z)
  }
  s.speed=11.5
  s.drive=1
  pose()
  assert(skis[0].rotation.y*skis[1].rotation.y < 0, 'Power stride should push the tails inward')
  assert(Math.abs(skis[0].position.z-skis[1].position.z)>.7,'Skis should alternate when pushing')
  s.drive=0
  s.sideways = 6
  pose()
  assert(skis[0].rotation.z * skis[1].rotation.z > 0)
  console.log('Dog paw contact, walker overtake and parallel ski checks passed.')
} finally {
  await server.close()
}
