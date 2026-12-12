import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { Run, SPB, RULES } = await server.ssrLoadModule('/src/cat/run.ts')
  const { A, finds, floors, height } = await server.ssrLoadModule('/src/cat/course.ts')
  const idle = { side: 0, ahead: 0, jump: false, sprint: false }
  function drive(r, t, input = {}, rate = 60) {
    const events = []
    for (let j = 0; j < Math.round(t * rate); j++)
      events.push(...r.step(1 / rate, { ...idle, ...input }, (r.time + 1 / rate) / SPB))
    return events
  }
  const fresh = (x, z) => {
    const r = new Run()
    r.place({ x, z })
    return r
  }
  const forward = { ahead: 1 }
  let r = new Run()
  drive(r, 0.52, { side: 1 })
  drive(r, 0.4)
  assert(r.x > A + 2 && r.z === -3, 'strafe with no forward drift')
  const rest = r.x
  drive(r, 6)
  assert.equal(r.x, rest, 'no idle slide')
  drive(r, 2, { side: -1 })
  assert(r.x < A - 3.5 && r.onGround, 'walk to other eave')
  for (const d of [143, 143.5, 143.95]) {
    for (const speed of [0.3, 0.6, 1]) {
      const cat = fresh(A, -d)
      drive(cat, 0.38, { ahead: speed, jump: true })
      drive(cat, 0.89, { ahead: speed })
      assert(cat.onGround && cat.z < -148.6 && !cat.falls, 'leap from prompt at ' + d + ' speed ' + speed)
    }
  }
  const heights = []
  for (const held of [false, true]) {
    const a = new Run()
    let peak = 0
    assert(drive(a, 1 / 60, { jump: true }).includes('hop') && !a.onGround)
    while (!a.onGround && a.time < 2) {
      drive(a, 1 / 60, { jump: held })
      peak = Math.max(peak, a.y)
    }
    heights.push(peak - a.y)
    assert(a.onGround)
  }
  assert(heights[0] > 0.93 && heights[1] > heights[0] + 0.85, JSON.stringify(heights))
  r = fresh(A, -12)
  drive(r, 2, forward)
  assert(r.edge && r.falls === 0)
  drive(r, 0.03, { ...forward, jump: true })
  drive(r, 0.5, forward)
  assert(drive(r, 0.3, { ...forward, jump: true }).includes('hop'), 'early press buffered')
  r = fresh(A, -14)
  drive(r, 0.06, { ...forward, jump: true })
  drive(r, 0.31, { ...forward, side: 1 })
  drive(r, 0.6, forward)
  assert(r.z < -18 && r.x > A + 1 && r.onGround, 'air steering')
  let passes = 0
  for (const hz of [24, 30, 60, 120])
    for (const sprint of [false, true])
      for (const offset of [0, 0.3, 1, 1.7, 2.2]) {
        for (const x of [A - 1.8, A, A + 1.8]) {
          r = fresh(x, -16 + offset)
          drive(r, 0.07, { ...forward, jump: true, sprint }, hz)
          drive(r, 0.88, { ...forward, sprint }, hz)
          assert(r.z < -17.6 && r.onGround && r.falls === 0, `missed hop ${hz} ${sprint} ${offset} ${x} ${r.z}`)
          passes++
        }
      }
  r = fresh(A, -143)
  drive(r, 1.05, { ...forward, jump: true })
  assert(r.z < -148.6 && r.onGround, 'walking leap')
  r = fresh(-9.15, -141)
  drive(r, 1.8, forward)
  assert(r.z < -150 && r.onGround, 'scaffold bypass')
  r = fresh(A, -105)
  assert(drive(r, 1.4, { ...forward, jump: true }).includes('climb') && r.y > 10.65, 'climb')
  r = fresh(A, -14)
  drive(r, 0.35, { side: 1, jump: true })
  drive(r, 1.6, { side: 1 })
  assert.equal(r.falls, 1)
  assert(r.clock < RULES.seconds - RULES.fall && r.onGround)
  for (const [k, p] of finds.entries()) {
    assert(height(p.x, p.z) > 0)
    r = fresh(p.x, p.z)
    r.clock = 100
    if (k === 3) {
      drive(r, 0.15)
      assert(!r.bag[k])
    }
    assert(drive(r, 0.35, { jump: k === 3 }).includes(k))
    if (k === 4) assert(r.clock > 119)
    assert(!drive(r, 0.25).includes(k))
  }
  r = fresh(A, -88)
  assert(drive(r, 0.1).includes('caught'))
  assert(!drive(r, 3).includes('caught'))
  r = new Run()
  assert(drive(r, 181).includes('out') && r.done && !r.won)
  // No teleportation or beat resets. Deliberately wait at each lip as a novice would.
  for (const fps of [24, 60, 120])
    for (const sprint of [false, true]) {
      r = new Run()
      const events = []
      let hold = 0,
        brake = 0
      for (let frame = 0; frame < fps * 115 && !r.done; frame++) {
        if (r.edge && r.onGround && !hold) {
          if (++brake > fps * 0.23) {
            hold = Math.round(fps * (r.highWall || r.longGap ? 0.42 : 0.07))
            brake = 0
          }
        }
        const dx = r.z < -228 && r.z > -245 ? -8.55 - r.x : A - r.x
        events.push(
          ...r.step(
            1 / fps,
            { ahead: 1, side: Math.max(-1, Math.min(1, dx * 1.8)), sprint, jump: hold > 0 },
            r.time / SPB,
          ),
        )
        if (hold) hold--
      }
      assert(
        r.won && r.falls === 0 && events.includes('drum') && events.includes('attic') && r.bag[4],
        JSON.stringify([fps, sprint, r.x, r.y, r.z, r.falls, events.slice(-12)]),
      )
    }
  // Play the detours from spawn, including the return crossing and the airborne catch.
  const itinerary = [
    [A, 40],
    [4.4, 41],
    [5, 51],
    [A, 53],
    [A, 80],
    [-9.1, 85],
    [-9.1, 94],
    [A, 101],
    [A, 112],
    [-4.85, 118],
    [A, 119],
    [A, 172],
    [-1.4, 178],
    [-1.4, 185],
    [A, 189],
    [A, 230],
    [-8.6, 240],
    [A, 241],
    [A, 284],
  ]
  for (const hz of [30, 60, 120]) {
    r = new Run()
    let target = 0,
      hold = 0
    for (let tick = 0; tick < hz * 135 && !r.done; tick++) {
      const [x, d] = itinerary[target],
        dx = x - r.x,
        dz = d + r.z
      if (Math.hypot(dx, dz) < 0.53 && target < itinerary.length - 1) {
        target++
        continue
      }
      const scale = Math.max(1, Math.hypot(dx, dz))
      if (r.onGround && hold === 0 && (r.edge || (target === 13 && -r.z < 179)))
        hold = Math.ceil(hz * (r.highWall || r.longGap ? 0.56 : 0.08))
      r.step(1 / hz, { side: dx / scale, ahead: dz / scale, sprint: false, jump: hold > 0 }, r.time / SPB)
      hold = Math.max(hold - 1, 0)
    }
    assert(r.won && r.falls === 0 && r.count === 5 && r.rhythm === 'full', JSON.stringify({ hz, target, r }))
  }
  r = fresh(A, -15.96)
  drive(r, 1)
  drive(r, 0.05, { jump: true })
  drive(r, 0.71)
  assert(r.onGround && r.z < -18, 'stationary jump from lip')
  r = fresh(A, -65)
  r.rhythm = 'single'
  r.breath = 0.52
  drive(r, 1 / 60, { jump: true })
  const beatEvents = drive(r, 0.65)
  assert(beatEvents.includes('onBeat') && r.boost > 0 && r.breath > 0.75)
  console.log(
    'Rooftops:',
    passes,
    'hop trials, six straight runs and three full-collection runs, five pickups, breath, patrol, timer, climb, bypass. Heights',
    heights.map((x) => x.toFixed(2)),
  )
} finally {
  await server.close()
}
