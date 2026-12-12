import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { Run, SPB, RULES } = await server.ssrLoadModule('/src/cat/run.ts')
  const { path } = await server.ssrLoadModule('/src/cat/guide.ts')
  const { A, finds, floors, height, kittens, ropes, people, returns, chorus, FINISH } =
    await server.ssrLoadModule('/src/cat/course.ts')
  const { Lesson, march, piano, bells } = await server.ssrLoadModule('/src/cat/lesson.ts')
  // Use seconds on the audio clock, including long frames, pauses and extra taps.
  function perform(a, choice = 0) {
    const l = a.lesson
    assert.equal(l.q, a.quest)
    assert(a.talking)
    if (l.q === 0) {
      assert(!a.acceptDrums())
      assert(l.begin(10))
      assert(!l.begin(11))
      for (const [i, [, key]] of march.entries()) a.playNote(key, l.due(i))
      assert(!a.acceptDrums())
      l.tick(l.end + 0.01)
      assert(a.acceptDrums())
      assert.equal(a.drumScore, 12)
      assert(!a.acceptDrums())
    } else if (l.q === 4) {
      let t = 2
      for (const pattern of bells) {
        assert.equal(a.playNote(pattern[0], t), 'idle')
        assert(l.begin(t))
        assert.equal(a.playNote(pattern[0], t + 0.4), 'idle')
        for (const [i, time] of l.times.entries()) assert.equal(l.sounding(l.start + time + 0.01), i)
        t = l.end + 1
        l.tick(t)
        assert.equal(a.playNote((pattern[0] + 1) % 3, t), 'retry')
        for (const key of pattern) a.playNote(key, t++)
      }
    } else if (l.q === 3) a.playNote(choice, 0)
    else {
      if (l.q === 2) {
        assert(l.begin(1))
        assert.equal(a.playNote(0, 1.2), 'idle')
        l.tick(l.end + 1)
      }
      for (const key of l.pattern) a.playNote(key, 20)
    }
    assert(!a.talking)
  }
  const practice = new Lesson(0)
  assert.equal(practice.play(0, 0), 'idle')
  assert(practice.begin(0))
  practice.tick(practice.end + 1)
  assert(!practice.passed && practice.hits === 0 && practice.phase === 'result')
  assert(practice.begin(20, true))
  practice.play(0, practice.start + 0.1)
  assert.equal(practice.feedback, 'good')
  practice.play(0, practice.start + 0.32)
  assert.equal(practice.feedback, 'early')
  practice.play(0, practice.due(1))
  assert.equal(practice.feedback, 'wrong')
  for (let i = 2; i < 8; i++) practice.play(march[i][1], practice.due(i))
  practice.tick(practice.end + 1)
  assert(practice.passed && practice.best === 6 && practice.hits === 7)
  for (const fps of [20, 30, 60, 120]) {
    for (const hitCount of [7, 8, 12]) {
      const drum = new Lesson(0)
      drum.begin(0)
      for (let frame = 0; frame < fps * 10; frame++) {
        const s = frame / fps
        drum.tick(s)
        if (drum.next < hitCount && s >= drum.due(drum.next)) drum.play(march[drum.next][1], s)
      }
      assert.equal(drum.passed, hitCount >= 8)
      assert.equal(drum.perfect, hitCount)
    }
  }
  const staff = new Lesson(2)
  assert.equal(staff.play(piano[0], 0), 'more')
  assert.equal(staff.play(1, 0.4), 'retry')
  assert.equal(staff.phrase.length, 1, 'Keep correct notes after a mistake')
  const idle = { side: 0, ahead: 0, jump: false, sprint: false }
  function drive(r, t, input = {}, rate = 60) {
    const events = []
    for (let j = 0; j < Math.round(t * rate); j++)
      events.push(...r.step(1 / rate, { ...idle, ...input }, (r.time + 1 / rate) / SPB))
    return events
  }
  const fresh = (x, z) => {
    const r = new Run()
    r.quest = ropes.filter((d) => -z > d).length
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
  assert(drive(r, RULES.seconds + 1).includes('out') && r.done && !r.won)
  // A sprint cannot skip any delivery. Each missed turn has a safe route back.
  for (const [q, d] of ropes.entries()) {
    const c = returns[q]
    const a = fresh(c.x, -d + 1)
    drive(a, 1.35, { ahead: 1, jump: true, sprint: true })
    assert(!a.done && a.z >= -d && a.onGround, 'gate ' + q)
    a.retrace()
    assert(a.y > 0 && a.quest === q)
    if (q >= 5) continue
    const p = people[q]
    a.place({ x: p.x, z: p.z + 1 })
    drive(a, 0.2)
    assert(!a.talking)
    a.bag[q] = true
    assert(drive(a, 0.15).includes('talk'))
    const time = a.clock
    drive(a, 2, forward)
    assert.equal(a.clock, time)
    if (q === 1 || q === 2) assert.equal(a.playNote(1, 0), 'retry')
    perform(a)
    assert.equal(a.quest, q + 1)
    assert(!a.talking)
    if (q === 3) assert.equal(a.clock, time + 30)
  }
  for (const p of kittens) {
    const a = fresh(p.x, p.z)
    const ev = drive(a, 0.05)
    assert(ev.includes('rescue') && a.family === 1 && a.clock > RULES.seconds + 14.9)
    assert(!drive(a, 0.1).includes('rescue'))
  }
  // Deliver while still standing on the bridge. The opposite bank ends here.
  r = fresh(-2.45, -57)
  r.bag[0] = true
  assert(drive(r, 0.1).includes('talk'))
  perform(r)
  assert.equal(path(r)[0].x, A)
  assert.equal(path(r)[0].z, r.z)
  // A player follows the actual gold waypoints, pausing at each lip. No position resets.
  for (const hz of [24, 30, 60, 120])
    for (const sprint of [false, true])
      for (const sideTrip of [false, true]) {
        r = new Run()
        let hold = 0,
          stall = 0,
          total = 0
        const seen = []
        for (let tick = 0; tick < hz * 210 && !r.done; tick++) {
          if (r.talking) {
            seen.push(r.quest)
            perform(r, 1)
            continue
          }
          let p = path(r)[0]
          if (sideTrip) {
            if (r.quest === 0 && !r.rescued[0] && r.z < -18) p = kittens[0]
            if (r.quest === 3 && !r.rescued[1] && r.z < -171) p = kittens[1]
            if (r.quest === 6 && !r.rescued[2] && r.z < -274) p = kittens[2]
          }
          const dx = p.x - r.x,
            dz = r.z - p.z
          const scale = Math.max(1, Math.hypot(dx, dz))
          if (r.onGround && hold === 0 && ((r.atLip && dz > 0.5) || (r.quest === 3 && !r.bag[3] && scale < 1.3)))
            hold = Math.ceil(hz * (r.highWall || r.longGap ? 0.53 : 0.08))
          const last = [r.x, r.z]
          const ev = r.step(1 / hz, { side: dx / scale, ahead: dz / scale, sprint, jump: hold > 0 }, r.time / SPB)
          if (ev.includes('voice')) total++
          hold = Math.max(hold - 1, 0)
          if (Math.hypot(r.x - last[0], r.z - last[1]) < 0.002) stall++
          else stall = 0
          if (stall > hz * 1.8) break
        }
        assert(
          r.won && r.falls === 0 && r.count === 5 && r.rhythm === 'full' && r.metDog && total === chorus.length,
          JSON.stringify({
            hz,
            sprint,
            seen,
            total,
            t: r.time,
            x: r.x,
            y: r.y,
            z: r.z,
            quest: r.quest,
            bag: r.bag,
            falls: r.falls,
            path: path(r),
          }),
        )
        assert.deepEqual(seen, [0, 1, 2, 3, 4])
        assert(Math.abs(r.z - FINISH) < 2)
        assert.equal(r.family, sideTrip ? 3 : 0)
        if (hz === 60)
          console.log(
            'Gold trail',
            hz,
            sprint ? 'sprint' : 'run',
            r.time.toFixed(2),
            's plus conversations',
            r.family,
            'kittens',
          )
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
    'hop trials, 16 complete runs (8 with all kittens) following the live guide, five pickups, breath, patrol, timer, climb, bypass. Heights',
    heights.map((x) => x.toFixed(2)),
  )
} finally {
  await server.close()
}
