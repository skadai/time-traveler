// Exercise the actual terrain and fixed-step controls without a GPU.
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { routeOffset } = await server.ssrLoadModule('/src/world/navigation.ts')
  const { centerAt, features, iceOffset, riftSection, LENGTH } = await server.ssrLoadModule('/src/world/course.ts')
  const { advance, startRun } = await server.ssrLoadModule('/src/player/motion.ts')
  const { environmentAt } = await server.ssrLoadModule('/src/story/acts.ts')
  const hazards = features.filter(f => ['crevasse', 'ridge', 'crate', 'ice'].includes(f.kind))

  // A turn must be possible at cruise speed. Sampling only for intersections
  // misses abrupt sideways jumps where two steering cues overlap.
  let previous = routeOffset(0)
  for (let i = 1; i <= LENGTH * 10; i++) {
    const d = i / 10
    const x = routeOffset(d)
    assert(Math.abs(x - previous) < .04, 'Trail discontinuity at ' + d + ' m')
    previous = x
    for (const f of hazards) {
      const gap = Math.abs(f.distance - d)
      if (f.kind === 'crevasse') {
        if (gap > 16) continue
        for (const edge of [-.5, 0, .5]) {
          const cut = riftSection(f, centerAt(d) + x + edge)
          assert(d <= cut.near || d >= cut.far, 'Trail crosses a fissure at ' + d + ' m')
        }
      } else if (gap < f.length / 2) {
        assert(Math.abs(x - (f.kind === 'ice' ? iceOffset(f, d) : f.x)) > f.width / 2 + .7, 'Trail hits ' + f.kind + ' at ' + d + ' m')
      }
    }
  }

  const { createWildlife } = await server.ssrLoadModule('/src/world/wildlife.ts')
  const { createStormWalker } = await server.ssrLoadModule('/src/world/storm-walker.ts')
  const { elevation } = await server.ssrLoadModule('/src/world/course.ts')
  const { collideBody } = await server.ssrLoadModule('/src/player/encounters.ts')
  const scene = new Scene()
  const wildlife = createWildlife(scene)
  const walker = createStormWalker(scene, 1088, 1152, elevation)
  globalThis.window = new EventTarget()
  for (const fps of [30, 60, 120]) {
    wildlife.reset()
    walker.reset()
    const s = startRun()
    for (let frame = 0; frame < fps * 300 && s.distance < LENGTH; frame++) {
      wildlife.update(s.distance,s.x,1/fps)
      walker.update(s.distance,1/fps)
      const wind = environmentAt(s.distance / LENGTH).windStrength * Math.sin(s.distance / 52)
      const dx = routeOffset(s.distance + Math.max(1, s.speed * .2)) - s.x - s.sideways * .12
      const steer = Math.abs(dx) > .22 ? Math.sign(dx) : 0
      for (let step = 0; step < 120 / fps; step++) {
        const event = advance(s, { steer, brake: false, jump: false }, 1 / 120, wind)
        const actor = collideBody(s, 'walker', walker.root) || wildlife.collide(s)
        assert.equal(actor, undefined, actor + ' on the marked trail at ' + s.distance + ' m')
        assert.equal(event, undefined, event + ' at ' + s.distance + ' m')
      }
    }
    assert.equal(s.distance, LENGTH, 'Did not reach the tent at ' + fps + ' FPS')
  }
  console.log('Route clear and continuous. Reached the tent at 30, 60 and 120 FPS.')
  const { ramps } = await server.ssrLoadModule('/src/world/ramps.ts')
  const { GameState, RULES } = await server.ssrLoadModule('/src/core/state.ts')
  const dt = 1 / 120
  const coast = { steer: 0, brake: false, jump: false }
  // All ramps launch passively. Only deliberately timed jumps should flip.
  for (const ramp of ramps) for (const active of [false, true]) {
    const s = { ...startRun(), speed: 8.5, distance: ramp.distance - 8, x: ramp.lane }
    let flips = 0, maxHeight = 0
    for (let i = 0; i < 410; i++) {
      const wasAirborne = s.altitude > 0
      const event = advance(s, { ...coast, jump: active && i === 16 }, dt, 0)
      if (wasAirborne && !s.altitude) {
        assert(!event, 'Unsafe landing at ' + ramp.distance)
        if (s.flipTime) flips++
      }
      maxHeight = Math.max(maxHeight, s.altitude)
    }
    assert(maxHeight > 1, 'No launch at ' + ramp.distance)
    assert.equal(flips, Number(active), 'Flip count at ' + ramp.distance)
  }
  const sheets = features.filter(f => f.kind === 'ice')
  for (const ice of sheets) for (const jump of [false, true]) {
    const d = ice.distance - ice.length/2 - .9
    const s = { ...startRun(), speed: 8.5, distance: d, x: iceOffset(ice, d) }
    let slips = 0
    for (let i = 0; i < 480 && s.distance < ice.distance + ice.length/2 + 1; i++) {
      if (advance(s, { ...coast, jump: jump && i === 0 }, dt, 0) === 'iceFall') slips++
    }
    assert.equal(slips, jump ? 0 : 1, 'Ice at ' + ice.distance)
  }
  const score = new GameState()
  score.emit('start', {})
  score.emit('cleanFlip', {})
  assert.equal(score.snapshot.timeLeft, RULES.startTime + 3)
  score.emit('fall', { reason: 'ice' })
  assert.equal(score.snapshot.timeLeft, RULES.startTime - 2)
  assert.equal(score.snapshot.warmth, 95)
  for (const steer of [-1, 0, 1]) {
    const g = new GameState()
    g.emit('start', {})
    const s = startRun()
    while (g.snapshot.phase === 'playing' && s.distance < LENGTH) {
      const env = environmentAt(s.distance / LENGTH)
      const hit = advance(s, { ...coast, steer }, dt, env.windStrength * Math.sin(s.distance / 52))
      if (hit && hit !== 'lightHit') g.emit('fall', {
        reason: hit === 'iceFall' ? 'ice' : hit === 'crevasseFall' ? 'crevasse' : 'crash',
      })
      g.tick(dt, s.distance / LENGTH, s.speed, env.whiteout)
    }
    assert(s.distance < LENGTH, 'Constant steering cleared the course: ' + steer)
  }
  console.log('Checked', ramps.length, 'ramps and', sheets.length, 'ice patches. Idle and fixed steering fail.')
} finally {
  await server.close()
}
