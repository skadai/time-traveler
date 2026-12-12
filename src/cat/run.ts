import { Lesson } from './lesson'
import {
  A,
  kittens,
  chorus,
  dog,
  people,
  returns,
  ropes,
  windowAt,
  START,
  FINISH,
  checkpoints,
  finds,
  floorAt,
  floors,
  height,
  obstacles,
  patrol,
  regions,
  type Point,
} from './course'

export const RULES = {
  seconds: 360,
  fall: 7,
  caught: 5,
  run: 5.9,
  sprint: 8.4,
  gravity: 22,
  hop: 6.85,
  extension: 0.32,
  extraLift: 20,
  buffer: 0.18,
  mantle: 0.9,
  climb: 3.2,
  beatWindow: 0.13,
}
export const SPB = 0.6
export type Input = { side: number; ahead: number; sprint: boolean; jump: boolean }
export type Event =
  | 'hop'
  | 'leap'
  | 'climb'
  | 'land'
  | 'onBeat'
  | 'fall'
  | 'caught'
  | 'talk'
  | 'voice'
  | 'dog'
  | 'mew'
  | 'rescue'
  | 'attic'
  | 'out'
  | number
export type Rhythm = null | 'single' | 'full'
const approach = (v: number, w: number, d: number) => v + Math.max(-d, Math.min(d, w - v))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const R = RULES

export class Run {
  x = START.x
  z = START.z
  y = height(this.x, this.z)
  vx = 0
  vz = 0
  vy = 0
  yaw = 0
  onGround = true
  climbing = false
  edge = false
  done = false
  won = false
  clock = R.seconds
  time = 0
  breath = 1
  tired = false
  boost = 0
  falls = 0
  hits = 0
  landings = 0
  caught = false
  rhythm: Rhythm = null
  bag = finds.map(() => false)
  quest = 0
  talking = false
  metDog = false
  rescued = kittens.map(() => false)
  private heard = kittens.map(() => false)
  get family() {
    return this.rescued.filter(Boolean).length
  }
  // Each encounter leaves one piece of music. A wrong note never costs time.
  lesson = new Lesson(0)
  drumScore = 0
  drumCombo = 0
  mistakes = 0
  keepsake = false
  get target() {
    return this.quest < finds.length
      ? this.bag[this.quest]
        ? people[this.quest]
        : finds[this.quest]
      : (chorus[this.quest - finds.length] ?? windowAt)
  }
  get limit() {
    return -(ropes[this.quest] ?? Infinity)
  }
  playNote(key: number, now: number) {
    if (!this.talking) return 'idle'
    const status = this.lesson.play(key, now)
    if (status === 'retry') this.mistakes++
    if (status === 'done') this.complete(key)
    return status
  }
  acceptDrums() {
    if (!this.talking || this.quest !== 0 || !this.lesson.passed) return false
    this.rhythm = 'full'
    this.drumScore = this.lesson.hits
    this.drumCombo = this.lesson.best
    this.complete(0)
    return true
  }
  private complete(key: number) {
    if (this.quest === 3) {
      this.keepsake = key === 1
      if (this.keepsake) this.boost = 18
      else this.clock += 30
    }
    this.quest++
    this.talking = false
  }
  // The map can recall a lost player to a safe approach on the current roof.
  retrace() {
    if (this.talking || this.done) return
    this.place(returns[this.quest])
    this.checkpoint = returns[this.quest]
    this.savedZ = this.z
  }
  jumpHeld = false
  buffer = 0
  flight = 0
  extending = false
  checkpoint = START
  private savedZ = START.z
  private climbTo = { x: 0, y: 0, z: 0 }
  private launchY = this.y
  get speed() {
    return Math.hypot(this.vx, this.vz)
  }
  get count() {
    return this.bag.filter(Boolean).length
  }
  get stage() {
    return Math.max(0, regions.filter((d) => -this.z >= d).length - 1)
  }
  get atLip() {
    const f = floorAt(this.x, this.z)
    return !!f && this.onGround && this.z - f.z0 < 0.44 && !height(this.x, f.z0 - 0.05)
  }
  get longGap() {
    return this.z <= -137 && this.z >= -144.1 && this.x > -8.2
  }
  get highWall() {
    return this.z <= -99 && this.z >= -105.1
  }
  place(p: Point) {
    this.x = p.x
    this.z = p.z
    this.y = height(this.x, this.z)
    this.vx = this.vz = this.vy = this.yaw = this.buffer = this.flight = 0
    this.onGround = true
    this.edge = this.climbing = this.extending = false
  }
  private recover(ev: Event[]) {
    this.falls++
    this.clock -= R.fall
    this.place(this.checkpoint)
    this.breath = Math.max(0.5, this.breath)
    ev.push('fall')
  }
  // A soft brake at a drop lets a player line up a jump. Leaving the tiles in the air
  // is deliberate. On the way down, a paw within reach can still hook the near lip.
  private move(dx: number, dz: number, held: boolean, ev: Event[]) {
    if (dz < 0 && this.z + dz < this.limit) return false
    const x = this.x + dx,
      z = this.z + dz,
      y = height(x, z)
    if (
      obstacles.some(
        (o) =>
          (o.clearsAfter === undefined || this.quest <= o.clearsAfter) &&
          this.y < o.y + o.height &&
          Math.abs(x - o.x) < o.radius &&
          Math.abs(z - o.z) < o.radius,
      )
    )
      return false
    if (this.onGround) {
      if (!y || y < this.y - 0.85 || y > this.y + 0.55) {
        this.edge = true
        return false
      }
      this.y = y
    } else if (y > this.y + 0.08) {
      if (this.vy > 2) return false
      if (y - this.y <= R.mantle && this.flight > 0.15 && !(held && y - this.launchY > 1.9)) {
        this.y = y
        this.vy = 0
      } else if (held && y - this.y <= R.climb && this.flight > 0.14) {
        this.climbTo = { x, y, z }
        this.climbing = true
        this.extending = false
        this.vx = this.vz = this.vy = 0
        ev.push('climb')
        return false
      } else return false
    }
    this.x = x
    this.z = z
    return true
  }
  private catchLip() {
    if (this.flight < 0.3 || this.vy >= 0 || height(this.x, this.z)) return
    // Only help a shortfall in the direction of travel, never pull a cat back across a gap.
    const reach = 0.72
    for (const f of floors) {
      const x = Math.max(f.x0 + 0.06, Math.min(f.x1 - 0.06, this.x)),
        z = Math.max(f.z0 + 0.06, Math.min(f.z1 - 0.06, this.z))
      const dx = x - this.x,
        dz = z - this.z
      if (dx * this.vx + dz * this.vz <= 0 || Math.hypot(dx, dz) > reach) continue
      const dy = f.top(x) - this.y
      if (dy < -0.04 || dy > R.mantle) continue
      this.x = x
      this.z = z
      this.y = f.top(x)
      return
    }
  }
  private advance(dt: number, i: Input, beat: number, ev: Event[]) {
    this.time += dt
    this.clock -= dt
    if (this.clock <= 0) return this.expire(ev)
    const len = Math.max(1, Math.hypot(i.side, i.ahead)),
      sx = i.side / len,
      sz = -i.ahead / len
    const sprint = i.sprint && !this.tired && Math.abs(sx) + Math.abs(sz) > 0.1
    this.boost = Math.max(0, this.boost - dt)
    this.breath = Math.min(1, Math.max(0, this.breath + dt * (sprint ? -1 / 21 : 0.17)))
    if (this.breath <= 0.01) this.tired = true
    if (this.breath > 0.36) this.tired = false
    if (i.jump && !this.jumpHeld) this.buffer = R.buffer
    this.jumpHeld = i.jump
    if (this.climbing) {
      this.y = Math.min(this.y + dt * 4.6, this.climbTo.y)
      if (this.y >= this.climbTo.y) {
        this.x = this.climbTo.x
        this.z = this.climbTo.z
        this.climbing = false
        this.onGround = true
        this.buffer = 0
        ev.push('land')
      }
      return
    }
    const top = (sprint ? R.sprint : R.run) * (this.boost > 0 ? 1.09 : 1)
    const launchForward = this.atLip
    this.edge = false
    if (this.buffer > 0 && this.onGround) {
      this.launchY = this.y
      this.flight = this.buffer = 0
      this.onGround = false
      this.extending = true
      this.vy = R.hop
      this.vx = sx * top
      this.vz = (sz < -0.12 ? Math.min(sz, -0.84) : sz) * top
      if (launchForward && !sx && !sz) this.vz = -R.run
      ev.push('hop')
    }
    this.buffer = Math.max(0, this.buffer - dt)
    if (!this.onGround) {
      this.flight += dt
      if (!i.jump || this.flight > R.extension) this.extending = false
      if (this.extending && this.flight > 0.085) {
        this.vy += R.extraLift * dt
        if (this.flight - dt <= 0.16 && this.flight > 0.16) {
          this.breath = Math.max(0, this.breath - 0.075)
          ev.push('leap')
        }
      }
      this.vy -= R.gravity * dt
    }
    const airborne = !this.onGround
    const push = airborne && this.flight > 0.16 && i.jump ? 1.45 : 0
    // Releasing forward mid-hop preserves momentum; a counter-input still brakes.
    this.vx = approach(this.vx, sx * (top + push), dt * (airborne ? (sx ? 26 : 9) : 48))
    if (!airborne || sz)
      this.vz = approach(
        this.vz,
        (airborne && sz < -0.12 ? Math.min(sz, -0.84) : sz) * (top + push),
        dt * (airborne ? 26 : 48),
      )
    if (sx || sz) {
      const delta = Math.atan2(-sx, -sz) - this.yaw
      this.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 15)
    }
    if (this.vx && !this.move(this.vx * dt, 0, i.jump, ev)) this.vx = 0
    if (this.vz && !this.move(0, this.vz * dt, i.jump, ev)) this.vz = 0
    if (this.climbing) return
    if (airborne) {
      this.y += this.vy * dt
      this.catchLip()
      const h = height(this.x, this.z)
      if (h && this.y <= h + 0.02 && this.vy <= 0) {
        this.y = h
        this.vy = 0
        this.onGround = true
        this.extending = false
        ev.push('land')
        if (this.rhythm && this.flight > 0.26) {
          this.landings++
          if (Math.abs(beat - Math.round(beat)) * SPB <= R.beatWindow) {
            this.hits++
            this.boost = Math.max(this.boost, 1.35)
            this.breath = Math.min(1, this.breath + 0.18)
            ev.push('onBeat')
          }
        }
      }
    }
    if (this.y < height(this.checkpoint.x, this.checkpoint.z) - 4.1) this.recover(ev)
    if (this.onGround)
      for (const c of checkpoints) {
        if (c.z < this.savedZ && this.z <= c.z) {
          this.checkpoint = c
          this.savedZ = c.z
        }
      }
    if (this.z < -85 && this.z > -91 && this.y < 10.41) {
      const guard = patrol(this.time),
        d = distance(this, guard)
      if (!this.caught && d < 1.15 && this.y < 9.65) {
        this.caught = true
        this.clock -= R.caught
        this.vz = 2
        ev.push('caught')
      }
      if (d < 0.58) {
        this.z = guard.z + (this.z >= guard.z ? 1 : -1) * Math.sqrt(0.58 ** 2 - (this.x - guard.x) ** 2)
        this.vz = 0
      }
    }
    if (this.clock <= 0) return this.expire(ev)
    kittens.forEach((p, k) => {
      if (this.rescued[k]) return
      if (!this.heard[k] && distance(this, p) < 12) {
        this.heard[k] = true
        ev.push('mew')
      }
      if (distance(this, p) < 1.48 && this.onGround) {
        this.rescued[k] = true
        this.clock += 15
        ev.push('rescue')
      }
    })
    if (!this.metDog && distance(this, dog) < 4) {
      this.metDog = true
      ev.push('dog')
    }
    finds.forEach((p, k) => {
      if (k !== this.quest) return
      if (this.bag[k] || distance(this, p) > 1.42 || Math.abs(this.y - p.y) > (k === 3 ? 3 : 2.3)) return
      if (k === 3 && this.y - p.y < 0.54) return
      this.bag[k] = true
      ev.push(k)
      if (k === 4) this.clock += 20
    })
    if (this.onGround && distance(this, this.target) < 2.05) {
      if (this.quest < finds.length && this.bag[this.quest]) {
        this.lesson = new Lesson(this.quest)
        this.talking = true
        this.vx = this.vz = 0
        this.yaw = Math.atan2(this.x - this.target.x, this.z - this.target.z)
        ev.push('talk')
      } else if (this.quest >= finds.length && this.quest < finds.length + chorus.length) {
        this.checkpoint = this.target
        this.savedZ = this.target.z
        this.quest++
        this.breath = 1
        ev.push('voice')
      }
    }
    if (this.target === windowAt && this.z <= FINISH + 1.7) {
      if (Math.abs(this.x - A) < 1.8 && this.onGround) {
        this.won = this.done = true
        this.vx = this.vy = this.vz = 0
        ev.push('attic')
      } else this.z = FINISH + 1.7
    }
  }
  private expire(ev: Event[]) {
    this.clock = 0
    this.done = true
    ev.push('out')
  }
  step(dt: number, i: Input, beat: number) {
    const ev: Event[] = []
    const n = Math.ceil(dt * 120)
    for (let j = 0; j < n && !this.done && !this.talking; j++)
      this.advance(dt / n, i, beat - ((n - 1 - j) * dt) / n / SPB, ev)
    return ev
  }
}
