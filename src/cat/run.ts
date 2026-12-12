// One night's run over the roofs: movement, jumps, climbing, the beat and the story beats.
// No rendering here, so scripts/check-cat.mjs can drive the whole route in Node.
import { A, CHECKPOINTS, DRUMMER, START, STICK, WINDOW, blockedAt, makeCourse, surfaceAt, type Solid } from './course'
import type { Rhythm } from './text'

export const RULES = {
  candleSeconds: 200, fallSeconds: 10,
  walk: 5.2, sprint: 8.2, beatBoost: 1.1, crouchSpeed: .5,
  gravity: 20, hop: 6.0, leap: 6.6, leapExtra: 2.2, leapPush: 2.6,
  tap: .18, charge: .5, leapBreath: .25, tiredLeap: .4,
  climbSpeed: 3.6, climbReach: 4.6, mantle: 1.2,
  breathUse: 1 / 8, breathBack: 1 / 5, beatBreath: .2, beatWindow: .13, beatBoostTime: 1.1,
}
export const SPB = .6 // seconds per beat at 100 BPM; the score in sound.ts uses the same tempo.

export type Input = { turn: number, ahead: number, sprint: boolean, jump: boolean }
export type Event = 'hop' | 'leap' | 'tired' | 'climb' | 'mantle' | 'land' | 'onBeat' | 'offBeat' | 'fall' | 'stick' | 'drumSingle' | 'drumFull' | 'attic' | 'candleOut'

const dist = (x: number, y: number, z: number, p: { x: number, y: number, z: number }) => Math.hypot(x - p.x, y - p.y, z - p.z)

export class Run {
  solids: Solid[]
  pads
  x = START.x; y = 0; z = START.z; yaw = 0
  vx = 0; vy = 0; vz = 0
  onGround = true; climbing = false; climbTop = 0
  candle = 1; breath = 1; boost = 0; airBoost = 0
  charge: number | null = null; jumpHeld = false; airFrom = 0; time = 0
  falls = 0; hasStick = false; stickOnRoof = true; rhythm: Rhythm = null
  beatsHit = 0; beatsTotal = 0; done = false
  checkpoint = { x: 0, y: 0, z: 0, yaw: 0 }
  passed = CHECKPOINTS.map(() => false)
  constructor() {
    const c = makeCourse(); this.solids = c.solids; this.pads = c.pads
    this.y = surfaceAt(this.solids, this.x, this.z, 99) ?? 8
    this.checkpoint = { x: this.x, y: this.y, z: this.z, yaw: 0 }
  }
  get speed() { return Math.hypot(this.vx, this.vz) }
  get crouched() { return this.charge !== null && this.charge > .12 }
  surface(x: number, z: number, maxY: number) { return surfaceAt(this.solids, x, z, maxY) }
  place(x: number, y: number, z: number, yaw = this.yaw) {
    Object.assign(this, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, climbing: false, charge: null })
  }

  /** Advance by dt seconds. `beat` is the score position in beats, for judging landings. */
  step(dt: number, input: Input, beat: number): Event[] {
    const ev: Event[] = []
    if (this.done) return ev
    this.time += dt
    this.candle -= dt / RULES.candleSeconds
    if (this.candle <= 0) { this.candle = 0; this.done = true; return ['candleOut'] }
    const R = RULES
    const sprint = input.sprint && this.breath > .05
    this.yaw += input.turn * dt * 2.6
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw)
    const crouch = this.charge !== null && this.charge > R.tap
    const top = (sprint ? R.sprint : R.walk) * (this.boost > 0 ? R.beatBoost : 1) * (crouch ? R.crouchSpeed : 1) + (this.onGround ? 0 : this.airBoost)
    this.boost = Math.max(0, this.boost - dt)
    this.breath = Math.min(1, Math.max(0, this.breath + (sprint && input.ahead > 0 ? -dt * R.breathUse : dt * R.breathBack)))
    const want = Math.max(-1, Math.min(1, input.ahead)) * top, cur = this.vx * fx + this.vz * fz
    const sp = cur + (want - cur) * Math.min(1, (this.onGround ? 12 : 3) * dt)
    this.vx = fx * sp; this.vz = fz * sp

    // Tap for a hop, hold and release for a leap, hold against a wall to climb.
    const jump = input.jump
    const ax = this.x + fx * .35, az = this.z + fz * .35
    const wall = blockedAt(this.solids, ax, az, this.y)
    if (this.climbing) {
      this.vx = this.vz = 0; this.vy = R.climbSpeed
      if (!jump || (!wall && this.y > this.climbTop - .1)) this.climbing = false
      if (this.y >= this.climbTop + .05) { this.climbing = false; this.x = ax + fx * .2; this.z = az + fz * .2; this.vy = 0 }
    } else if (jump && wall && wall - this.y < R.climbReach && input.ahead > 0 && (!this.jumpHeld || !this.onGround) && this.charge === null) {
      this.climbing = true; this.climbTop = wall; ev.push('climb')
    } else if (jump && !this.jumpHeld && this.onGround) this.charge = 0
    if (this.charge !== null) {
      if (!this.onGround || this.climbing) this.charge = null
      else if (jump) this.charge += dt
      else {
        const held = this.charge; this.charge = null
        if (held <= R.tap) { this.vy = R.hop; this.airBoost = 0; ev.push('hop') }
        else {
          const c = Math.min(1, (held - R.tap) / R.charge), tired = this.breath <= .1, eff = tired ? c * R.tiredLeap : c
          this.vy = R.leap + R.leapExtra * eff; this.airBoost = R.leapPush * eff
          this.breath = Math.max(0, this.breath - R.leapBreath * eff)
          const launch = (input.ahead > 0 ? (sprint ? R.sprint : R.walk) : 0) + this.airBoost
          this.vx = fx * launch; this.vz = fz * launch
          ev.push(tired && c > .3 ? 'tired' : 'leap')
        }
        this.onGround = false; this.airFrom = this.time
      }
    }
    this.jumpHeld = jump
    if (!this.climbing) this.vy -= R.gravity * dt

    // Axis-separated movement so the cat slides along walls.
    let ny = this.y + this.vy * dt
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt
    // A leap that comes up a little short catches the edge and scrambles over it.
    if (!this.climbing && !this.onGround && this.vy < 4) {
      const edge = blockedAt(this.solids, nx, nz, Math.max(this.y, ny))
      if (edge && edge - Math.max(this.y, ny) < R.mantle) { ny = edge; this.vy = 0; ev.push('mantle') }
    }
    if (!this.climbing) {
      if (blockedAt(this.solids, nx, this.z, Math.max(this.y, ny))) nx = this.x
      if (blockedAt(this.solids, nx, nz, Math.max(this.y, ny))) nz = this.z
    }
    this.x = nx; this.z = nz
    const ground = this.surface(this.x, this.z, Math.max(this.y, ny) + .35)
    const was = this.onGround
    if (ground !== null && ny <= ground && this.vy <= 0 && !this.climbing) { this.y = ground; this.vy = 0; this.onGround = true }
    else { this.y = ny; this.onGround = false }
    // Standing still on a steep slope slowly slides the cat off the ridge.
    if (this.onGround && Math.abs(sp) < .5) {
      const r = this.solids.find(s => s.kind === 'roof' && this.x >= s.x0 && this.x <= s.x1 && this.z >= s.z0 && this.z <= s.z1)
      if (r) { const c = (r.x0 + r.x1) / 2; if (Math.abs(this.x - c) > .4) this.x += Math.sign(this.x - c) * dt * .5 }
    }
    if (this.onGround && !was) {
      this.airBoost = 0; ev.push('land')
      const pad = this.pads.find(p => Math.abs(this.x - A) < 1.2 && this.z <= p.z1 && this.z >= p.z0 && Math.abs(this.y - p.top) < .1)
      if (pad && this.time - this.airFrom > .2) {
        this.beatsTotal++
        const off = Math.min(beat % 1, 1 - beat % 1) * SPB
        if (off < R.beatWindow) { this.beatsHit++; this.boost = R.beatBoostTime; this.breath = Math.min(1, this.breath + R.beatBreath); ev.push('onBeat') }
        else ev.push('offBeat')
      }
    }
    if (this.y < 1.2) {
      this.falls++; this.candle = Math.max(0, this.candle - R.fallSeconds / R.candleSeconds)
      const c = this.checkpoint; this.place(c.x, c.y, c.z, c.yaw); ev.push('fall')
    }
    CHECKPOINTS.forEach((z, i) => {
      if (!this.passed[i] && this.z < z && this.onGround && this.y > 4) { this.passed[i] = true; this.checkpoint = { x: this.x, y: this.y, z: this.z, yaw: this.yaw } }
    })
    if (this.stickOnRoof && dist(this.x, this.y, this.z, STICK) < 1.3) { this.stickOnRoof = false; this.hasStick = true; ev.push('stick') }
    if (dist(this.x, this.y, this.z, DRUMMER) < 3.4) {
      if (this.hasStick && this.rhythm !== 'full') { this.hasStick = false; this.rhythm = 'full'; ev.push('drumFull') }
      else if (!this.rhythm) { this.rhythm = 'single'; ev.push('drumSingle') }
    }
    if (dist(this.x, this.y, this.z, WINDOW) < 1.6) { this.done = true; this.vx = this.vy = this.vz = 0; ev.push('attic') }
    return ev
  }
}
