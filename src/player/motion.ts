import { label, type Shape } from './aerial'
import { t } from '../core/language'
import { ramps, halfWidth } from '../world/ramps'
import { EDGE, LENGTH, centerAt, elevation, features, iceOffset, riftSection, stormStart, whiteoutStart, type Feature } from '../world/course'

export interface SkiInput { steer: number; brake: boolean; jump: boolean; push?: boolean }
export interface SkiState {
  x: number
  distance: number
  speed: number
  sideways: number
  rampFlight: boolean
  queuedLip: number
  flipTime: number
  bigAir: boolean
  sequence: string
  shape: Shape | null
  shapeTime: number
  sign: number
  twistTime: number
  drive: number
  energy: number
  exhausted: boolean
  stride: number
  altitude: number
  lift: number
  wind: number
  surface: Feature['kind'] | 'snow'
  knockback: number
  recovery: number
  lastHit?: Feature
}

export function startRun(): SkiState {
  return { x: 0, distance: 0, speed: 0, sideways: 0, rampFlight: false, queuedLip: -1, flipTime: 0, bigAir: false, twistTime: 0, sequence:'', shape:null, shapeTime:0, sign:1, drive: 0, energy: 1, exhausted: false, stride: 0, altitude: 0, lift: 0, wind: 0, surface: 'snow', knockback: 0, recovery: 0 }
}

export type MotionEvent = 'lightHit' | 'heavyHit' | 'crevasseFall' | 'iceFall' | 'badLanding'

export const flipDuration = .92
export const twistDuration = .76
export const minLaunchSpeed = 6.2
export const maxSpeed = 45 / 3.6
export const comboOpen = .35
export function safeTwist(s: SkiState) {
  return s.altitude + s.lift * twistDuration - 6 * twistDuration**2 > .12
}
export const iceRecovery = 1.28
export const trickWindow = 9

export function advance(s: SkiState, input: SkiInput, dt: number, wind: number): MotionEvent | undefined {
  s.wind = wind
  if (s.recovery > 0) {
    s.drive = 0
    if (s.knockback) {
      s.x = Math.max(-EDGE, Math.min(EDGE, s.x + s.knockback * dt))
      s.knockback *= Math.exp(-dt * 3.4)
      if (s.recovery <= dt) s.knockback = 0
    } else if (s.lastHit?.kind === 'ice') {
      s.speed *= Math.exp(-dt * 2.5)
      s.distance += dt * s.speed
    }
    s.recovery = Math.max(0, s.recovery - dt)
    return
  }
  const feature = features.find(f => {
    if (f.kind === 'crevasse') {
      if (Math.abs(s.distance - f.distance) > 15) return false
      const cut = riftSection(f, centerAt(s.distance) + s.x)
      return s.distance > cut.near && s.distance < cut.far
    }
    if (f.kind === 'ice') return Math.abs(s.distance - f.distance) < f.length / 2
      && Math.abs(iceOffset(f, s.distance) - s.x) < f.width / 2 + .2
    return Math.abs(f.x - s.x) < f.width / 2 + .2 && Math.abs(f.distance - s.distance) < f.length / 2
  })
  const grounded = s.altitude <= 0
  s.surface = grounded && feature ? feature.kind : 'snow'
  if(!grounded && s.shape)s.shapeTime+=dt
  if (grounded) {
    s.shape=null; s.shapeTime=0; s.sequence=''
    const lip = ramps.find(r => Math.abs(s.x - r.lane) < halfWidth - .8
      && s.distance >= r.distance - trickWindow && s.distance <= r.distance)
    // Reserve an on-slope jump for the lip. Never turn a normal hop into a flip.
    if (!lip || s.speed < minLaunchSpeed || input.brake) s.queuedLip = -1
    else if (input.jump) s.queuedLip = lip.distance
    s.rampFlight = !!lip && lip.distance - s.distance <= .28 && s.speed >= minLaunchSpeed
    s.bigAir = s.rampFlight && lip!.runUp > 15
    s.flipTime = s.twistTime = 0
    if (s.rampFlight) {
      if (s.queuedLip >= 0) s.flipTime = dt
      s.lift = s.bigAir ? (s.flipTime ? 10.2 : 7.4) : (s.flipTime ? 7.5 : 6.3)
      s.queuedLip = -1
    } else if (input.jump && s.queuedLip < 0) s.lift = 5.65
  } else if (s.flipTime > 0) {
    s.flipTime += dt
    if (s.twistTime || (s.bigAir && !s.shape && input.jump && s.flipTime >= comboOpen)) s.twistTime += dt
  } else if (s.rampFlight && !s.shape && input.jump && s.lift > 4.7) {
    s.flipTime = dt
    s.lift = s.bigAir ? 10.2 : 7.5
  }

  const xx = centerAt(s.distance) + s.x
  const slope = elevation(xx, s.distance) - elevation(xx, s.distance + 1)
  const drift = Math.max(0, Math.abs(s.x) - 9.5)
  const pushing = grounded && input.push && !input.brake && !s.exhausted
  s.energy = Math.max(0, Math.min(1, s.energy + dt * (pushing ? -1/9 : 1/5)))
  if (s.energy <= 0) s.exhausted = true
  if (s.energy >= .65) s.exhausted = false
  s.drive += ((pushing ? 1 : 0) - s.drive) * (1 - Math.exp(-dt * 9))
  const cruise = drift ? 8.5 - 2.2*drift : s.surface === 'powder' ? 5.1 : 8.45
  const stormLimit = s.distance >= whiteoutStart - 18 ? 9 : s.distance >= stormStart ? 11 : maxSpeed
  const target = input.brake ? 3 : Math.min(stormLimit, cruise + (slope>0?10:5)*slope + 3.5*s.drive)
  // Momentum carries through the jump. Steering and braking take full effect on snow.
  if (grounded) {
    const adjustment = Math.min((input.brake ? 9 : pushing ? 7 : 4.5) * dt, Math.abs(target - s.speed))
    s.speed = Math.max(0, Math.min(maxSpeed, s.speed + Math.sign(target - s.speed) * adjustment))
    s.stride += dt * Math.min(s.speed / 2, 1) * ((s.speed < 6 ? 5.15 : 6.05) + 2.1*s.drive)
  }
  const guide = Math.max(-6, Math.min(6, Math.round(s.x / 6) * 6))
  const spring = input.steer === 0 ? (guide - s.x) * 0.45 : 0
  const desired = input.steer * 7 + wind * 0.27 + spring
  const grip = (grounded ? 6 : 3) * (s.surface === 'ice' ? 0.4 : 1)
  s.sideways += (desired - s.sideways) * (1 - Math.exp(-dt * grip))
  s.x = Math.max(-EDGE, Math.min(EDGE, s.x + s.sideways * dt))
  if (!grounded || s.lift > 0) {
    // Integrate world height so the trajectory clears the curved back of the ramp.
    const next = Math.min(LENGTH, s.distance + dt*s.speed)
    const groundDelta = elevation(centerAt(next) + s.x, next) - elevation(xx, s.distance)
    s.altitude = Math.max(0, s.altitude + (s.lift - 6*dt)*dt - groundDelta)
    s.lift = s.altitude ? s.lift - 12*dt : 0
  }

  let event: MotionEvent | undefined
  if (!grounded && s.altitude === 0 && s.twistTime > 0 && s.twistTime < twistDuration) {
    s.recovery = 1.28
    s.speed = s.sideways = s.flipTime = s.twistTime = 0
    s.knockback = s.x > 0 ? -4 : 4
    event = 'badLanding'
  } else if (feature && feature !== s.lastHit && s.altitude < feature.height) {
    if (feature.kind === 'crevasse') {
      // Falling into an open Antarctic crevasse is immediately fatal — no respawn bounce-back.
      s.sideways = 0
      s.speed = 0
      s.altitude = -1.6
      s.recovery = 1.0
      event = 'crevasseFall'
    } else if (feature.kind === 'ice' && s.altitude === 0) {
      s.speed *= .34
      s.sideways = 0
      s.recovery = iceRecovery
      event = 'iceFall'
    } else if (feature.kind === 'crate') {
      // Smoothly carve/deflect around crates with zero clipping and zero fall.
      const side = s.x === feature.x ? (feature.x > 0 ? -1 : 1) : Math.sign(s.x - feature.x)
      const escapeX = feature.x + side * (feature.width / 2 + 0.56)
      s.x = Math.max(-EDGE, Math.min(EDGE, escapeX))
      s.sideways = side * Math.max(3.6, Math.abs(s.sideways))
      s.speed = Math.max(2.8, s.speed * 0.9)
      s.lastHit = feature
    } else if (feature.kind === 'ridge') {
      event = s.speed < 7 ? 'lightHit' : 'heavyHit'
      s.recovery = event === 'heavyHit' ? 1.2 : 0
      s.speed *= 0.6
    }
    if (event) s.lastHit = feature
  }
  if (!feature) s.lastHit = undefined
  s.distance = Math.min(LENGTH, s.distance + dt * s.speed)
  return event
}

export function actionHint(s: SkiState, touch: boolean) {
  if (s.recovery) return s.lastHit?.kind === 'ice' ? t('Slipped on ice','蓝冰滑倒') : t('Fall · Recovering','摔倒 · 重新起步')
  if (s.shape) return s.sequence+'  '+label(s.shape)
  if (s.sequence && s.altitude>0 && !s.twistTime) return s.sequence+' …'
  if (s.twistTime) return t('360° spin','空中转体 360°')
  if (s.bigAir && s.flipTime >= comboOpen) {
    if (!safeTwist(s)) return t('Land now · no spin','准备落地 · 勿再转体')
    return touch ? t('Tap Jump again · 360°','再次点跳跃 · 转体 360°') : t('Space again · 360°','再按空格 · 转体 360°')
  }
  if (s.flipTime) return t('Flipping','空中翻滚')
  if (s.altitude > .03) return t('Airborne','腾空')
  if (Math.abs(s.x) > 10) return s.x > 0 ? t('← Firm snow','← 回到硬雪') : t('Firm snow →','回到硬雪 →')
  const jump = touch ? t('Tap Jump','点跳跃') : t('Space','空格')
  const ramp = ramps.find(r => r.distance > s.distance && r.distance < s.distance + 38)
  if (ramp) {
    const delta = ramp.lane - s.x
    if (Math.abs(delta) >= halfWidth - .8) return delta < 0 ? t('← Ramp','← 左侧跳台') : t('Ramp →','跳台在右 →')
    if (ramp.runUp > 15 && ramp.distance - s.distance > trickWindow) return t('Air tricks · ← → / ↑ ↓ / → →','空中连招 · ← → / ↑ ↓ / → →')
    if (s.queuedLip >= 0) return t('Flip ready','准备翻滚')
    if (s.speed < minLaunchSpeed) return t('Release brake','松开减速再起跳')
    return ramp.distance - s.distance <= trickWindow ? t(jump + ' to flip!', jump + '翻滚！') : t(jump + ' at the lip', '到坡顶' + jump + '翻滚')
  }
  const ice = features.find(f => f.kind === 'ice' && f.distance > s.distance && f.distance - s.distance < 36)
  if (ice && ice !== s.lastHit && Math.abs(ice.x - s.x) < ice.width/2 + .7) {
    return ice.x > s.x ? t('← Avoid ice','← 左绕蓝冰') : t('Avoid ice →','蓝冰右绕 →')
  }
  return ''
}
