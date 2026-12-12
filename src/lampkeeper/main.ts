// The Lamp-Keeper — look-and-feel demo of chapter IV (Constantinople, night of 28 May 1453).
// Pipeline under test: painted backdrop layers + Blender-built glb assets + the series' shared ink-outline pass.
import './style.css'
import { Color, MathUtils, PerspectiveCamera, Quaternion, Vector3, WebGLRenderer } from 'three'
import { OutlineCompositePass } from '../render/outline'
import { World, B } from './world'
import { Sound } from './audio'
import { LINES, LineId, lang, setLang, t, tf } from './text'

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T
const params = new URLSearchParams(location.search)
const coarse = matchMedia('(pointer:coarse)').matches
if (coarse) document.documentElement.classList.add('touch')

// ------------------------------------------------------------------ renderer + shared outline pass
const canvas = $<HTMLCanvasElement>('#view')
const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2)
renderer.setPixelRatio(dpr)
const camera = new PerspectiveCamera(60, 1, .1, 2400)
const outline = new OutlineCompositePass(renderer, 2, 2, coarse ? 0 : 2, coarse ? .75 : 1)
outline.config.lineWidth = 1.25; outline.config.outlineOpacity = .85
function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false); camera.aspect = w / h
  camera.fov = w < h ? 72 : 58; camera.updateProjectionMatrix()
  outline.resize(Math.round(w * dpr), Math.round(h * dpr))
}
addEventListener('resize', resize); resize()

const world = new World()
const sound = new Sound()

// ------------------------------------------------------------------ state
const S = {
  started: false, paused: false, over: false,
  pos: new Vector3(), vel: new Vector3(), yaw: Math.PI, camYaw: 0, camPitch: .2, dragT: 0,
  oil: .72, lit: 0, hits: 0, time: 0,
  crouch: false, pouring: 0, pourTarget: -1 as number, refill: 0,
  knocked: 0, shake: 0,
  shot: { phase: 'idle' as 'idle' | 'fuse' | 'fired', t: 0, next: 9999, count: 0 },
  lowSaid: false,
}
;(window as any).__lk = { world, S, camera }

// ------------------------------------------------------------------ subtitles (Greek original + translation)
let subTimer = 0
function say(id: LineId, dur = 3.6) {
  const L = LINES[id]; $('#sub .orig').textContent = L.gr; $('#sub .tr').textContent = lang === 'zh' ? L.zh : L.en
  $('#sub').classList.add('on'); subTimer = dur
}
function prompt(text: string | null) { const p = $('#prompt'); if (text) { p.textContent = text; p.classList.add('on') } else p.classList.remove('on') }

// ------------------------------------------------------------------ input
const keys = new Set<string>()
addEventListener('keydown', e => {
  keys.add(e.code)
  if (e.code === 'KeyM') toggleMap()
  if (e.code === 'Escape' && !$('#bigmap').hidden) toggleMap(false)
})
addEventListener('keyup', e => keys.delete(e.code))
const stick = { x: 0, y: 0, id: -1 }
const pad = $('#pad'), knob = $('#pad i')
pad.addEventListener('pointerdown', e => { stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); moveStick(e) })
pad.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e) })
const endStick = (e: PointerEvent) => { if (e.pointerId === stick.id) { stick.id = -1; stick.x = stick.y = 0; knob.style.transform = '' } }
pad.addEventListener('pointerup', endStick); pad.addEventListener('pointercancel', endStick)
function moveStick(e: PointerEvent) {
  const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2)
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m }
  stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 40}px, ${y * 40}px)`
}
const hold = { act: false, duck: false }
for (const [id, k] of [['#b-act', 'act'], ['#b-duck', 'duck']] as const) {
  const b = $(id)
  b.addEventListener('pointerdown', e => { e.preventDefault(); hold[k] = true; b.setPointerCapture(e.pointerId) })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { hold[k] = false })
}
$('#b-map').addEventListener('click', () => toggleMap())
// drag to look (anywhere on the canvas)
let look = { id: -1, x: 0, y: 0 }
canvas.addEventListener('pointerdown', e => { look = { id: e.pointerId, x: e.clientX, y: e.clientY } })
addEventListener('pointermove', e => {
  if (e.pointerId !== look.id) return
  S.camYaw -= (e.clientX - look.x) * .006; S.camPitch = MathUtils.clamp(S.camPitch + (e.clientY - look.y) * .004, -.05, .75)
  look.x = e.clientX; look.y = e.clientY; S.dragT = 2.5
})
addEventListener('pointerup', e => { if (e.pointerId === look.id) look.id = -1 })

// ------------------------------------------------------------------ HUD
function applyLang() {
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(el => { const k = el.dataset.t === 'keys' && coarse ? 'keysTouch' : el.dataset.t; el.textContent = t(k as any) })
  document.querySelectorAll<HTMLElement>('[data-lang]').forEach(el => el.classList.toggle('on', el.dataset.lang === lang))
  $('#b-act').textContent = '✋ ' + t('act'); $('#b-duck').textContent = t('duck'); $('#b-map').textContent = t('map')
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  legend(); hud()
}
document.querySelectorAll<HTMLElement>('[data-lang]').forEach(el => el.addEventListener('click', () => { setLang(el.dataset.lang as any); applyLang() }))
const JUG = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2b0" stroke-width="1.6"><path d="M9 3h6M10 3v3q-5 3-4 9 1 5 6 6 5-1 6-6 1-6-4-9V3"/><path d="M16 9q3 0 3 3t-3 3"/></svg>'
const LETTER = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2b0" stroke-width="1.6"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>'
function hud() {
  $('#goal-text').textContent = S.shot.phase === 'fuse' ? t('goalCover') : tf('goal', S.lit, world.lamps.length || 6)
  $('#oil-fill').style.width = `${Math.round(S.oil * 100)}%`
  $('#oil-pct').textContent = tf('oilPct', Math.round(S.oil * 100))
  $('#oil-flame').style.transform = `scale(${.45 + S.oil * .65})`
  $('#pouch').innerHTML = `<div class="slot" title="${t('jug')}">${JUG}<sub>${Math.round(S.oil * 100)}%</sub></div><div class="slot empty" title="${t('letter')}">${LETTER}</div>`
}

// ------------------------------------------------------------------ map (minimap + full map)
const mini = $<HTMLCanvasElement>('#map'), big = $<HTMLCanvasElement>('#bigmap-c')
function drawMap(c: HTMLCanvasElement, full: boolean) {
  const g = c.getContext('2d')!; const W = c.width, H = c.height; g.clearRect(0, 0, W, H)
  g.fillStyle = '#f3e6cc'; g.fillRect(0, 0, W, H)
  const L = world.layout; if (!L) return
  // map space: x across (west left), z along the wall (forward = up)
  const span = full ? 160 : 46, cz = full ? -75 : S.pos.z, cx = full ? -6 : S.pos.x - 4
  const k = H / span, X = (x: number) => W / 2 + (x - cx) * k, Y = (z: number) => H / 2 + (z - cz) * k
  g.save()
  if (!full) { g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2); g.clip() }
  g.fillStyle = '#7f8fa8'; g.fillRect(X(-38), 0, X(-24) - X(-38), H)                                  // moat
  g.fillStyle = '#d9c7a3'; g.fillRect(X(-20), 0, X(-17) - X(-20), H)                                  // outer wall
  g.fillStyle = '#e8dcc0'; g.fillRect(X(-3), 0, X(3) - X(-3), H)                                      // inner wall walk
  g.strokeStyle = '#231a24'; g.lineWidth = full ? 2 : 1.5; g.strokeRect(X(-3), -5, X(3) - X(-3), H + 10); g.strokeRect(X(-20), -5, X(-17) - X(-20), H + 10)
  for (const tw of L.towers) { const z0 = -tw.y1, z1 = -tw.y0; g.fillStyle = '#c9b28e'; g.fillRect(X(-8.5), Y(z0), X(3.6) - X(-8.5), Y(z1) - Y(z0)); g.strokeRect(X(-8.5), Y(z0), X(3.6) - X(-8.5), Y(z1) - Y(z0)) }
  // breach
  g.strokeStyle = '#b4553f'; g.lineWidth = full ? 4 : 3; g.beginPath()
  for (let z = -L.breach.y0; z >= -L.breach.y1; z -= 1.5) g.lineTo(X(-18.5 + ((z * 7) % 2)), Y(z))
  g.stroke()
  // jars + lamps
  for (const j of world.jars) { g.fillStyle = '#b8643a'; g.beginPath(); g.arc(X(j.pos.x), Y(j.pos.z), full ? 9 : 6, 0, 7); g.fill(); g.stroke() }
  for (const l of world.lamps) {
    g.beginPath(); g.arc(X(l.pos.x), Y(l.pos.z), full ? 9 : 6, 0, 7)
    if (l.lit) { g.fillStyle = '#f3b45a'; g.shadowColor = '#ff9a2a'; g.shadowBlur = 10; g.fill(); g.shadowBlur = 0 } else { g.fillStyle = '#f3e6cc'; g.fill() }
    g.strokeStyle = '#231a24'; g.lineWidth = 2; g.stroke()
  }
  // the bombard's direction (west)
  g.fillStyle = '#8b3a22'; g.font = `${full ? 22 : 15}px serif`; g.fillText('✹', 6, Y(world.gunPos.z) + 6)
  // Irene
  g.save(); g.translate(X(S.pos.x), Y(S.pos.z)); g.rotate(-S.yaw + Math.PI)
  g.fillStyle = '#2b5b8a'; g.beginPath(); g.moveTo(0, -(full ? 14 : 10)); g.lineTo(full ? 9 : 6, full ? 9 : 6); g.lineTo(-(full ? 9 : 6), full ? 9 : 6); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.stroke()
  g.restore(); g.restore()
}
function legend() {
  $('#legend').innerHTML = [
    ['#2b5b8a', 'legendYou'], ['#f3b45a', 'legendLit'], ['#f3e6cc', 'legendDark'], ['#b8643a', 'legendJar'], ['#c9b28e', 'legendTower'], ['#b4553f', 'legendBreach'], ['#8b3a22', 'legendGun'],
  ].map(([c, k]) => `<li><b style="background:${c}"></b>${t(k as any)}</li>`).join('')
}
function toggleMap(on?: boolean) {
  if (!S.started || S.over) return
  const el = $('#bigmap'); const show = on ?? el.hidden
  el.hidden = !show; S.paused = show
  if (show) drawMap(big, true)
}
mini.addEventListener('click', () => toggleMap(true))
$('#bigmap-close').addEventListener('click', () => toggleMap(false))

// ------------------------------------------------------------------ collision
type Circle = { x: number; z: number; r: number }
let circles: Circle[] = []
function inTower(z: number) { return world.layout.towers.some(tw => -z > tw.y0 - .2 && -z < tw.y1 + .2) }
function collide(p: Vector3) {
  const L = world.layout
  let x0 = L.walkX[0], x1 = L.walkX[1]
  if (inTower(p.z)) { x0 = -1.65; x1 = 1.85 }
  p.x = MathUtils.clamp(p.x, x0, x1); p.z = MathUtils.clamp(p.z, -L.length + 1, -1)
  for (const c of circles) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + .32
    if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m }
  }
}

// ------------------------------------------------------------------ animation blending
let current = ''
function play(name: string, fade = .25) {
  if (current === name) return
  const a = world.actions[name]; if (!a) return
  a.reset().setEffectiveWeight(1).fadeIn(fade).play()
  if (current && world.actions[current]) world.actions[current].fadeOut(fade)
  current = name
}

// ------------------------------------------------------------------ the bombard
function scheduleShot(delay: number) { S.shot.next = S.time + delay }
function updateShot(dt: number) {
  const sh = S.shot
  if (sh.phase === 'idle' && S.time >= sh.next) {
    sh.phase = 'fuse'; sh.t = 0; sound.fuse(); say('warn', 3); $('#warn').textContent = t('incoming'); $('#warn').classList.add('on'); hud()
  }
  if (sh.phase === 'fuse') {
    sh.t += dt
    const fm = world.flash.material as any; fm.opacity = .15 + .15 * Math.sin(sh.t * 18)          // the fuse glimmers in the camp
    if (sh.t >= 3.2) {
      sh.phase = 'fired'; sh.t = 0; fm.opacity = 1; world.moon.intensity = 4; sound.boom(world.gunPos.distanceTo(S.pos))
      $('#warn').classList.remove('on')
    }
  } else if (sh.phase === 'fired') {
    sh.t += dt
    const fm = world.flash.material as any; fm.opacity = Math.max(0, 1 - sh.t * 1.6); world.moon.intensity = .9 + Math.max(0, 3 - sh.t * 6)
    if (sh.t >= .55 && sh.t - dt < .55) {
      const L = world.layout; const at = B(-18.5, (L.breach.y0 + L.breach.y1) / 2 + (Math.random() - .5) * 6, 4)
      world.impact(at); S.shake = Math.max(.5, 1.4 - at.distanceTo(S.pos) / 70)
      const safe = (S.crouch && S.pos.x < -1.2) || inTower(S.pos.z)
      if (!safe) { S.knocked = 1.6; S.hits++; S.oil = Math.max(0, S.oil - .15); sound.thud(); say('hit', 3); hud() }
      else say('safe', 2.6)
    }
    if (sh.t >= 3.6 && sh.t - dt < 3.6) say('breach', 3.4)
    if (sh.t > 4) { sh.phase = 'idle'; sh.count++; scheduleShot(30 + Math.random() * 10); hud() }
  }
}

// ------------------------------------------------------------------ main loop
let last = performance.now(), T = 0
const tmpQ = new Quaternion(), camTarget = new Vector3(), camPos = new Vector3()
function frame(now: number) {
  requestAnimationFrame(frame)
  let dt = Math.min(.05, (now - last) / 1000); last = now
  if (!world.layout) return
  if (S.paused) dt = 0
  T += dt
  if (S.started && !S.over) { S.time += dt; step(dt) } else idleCam(dt)
  const cam = camera.position
  world.update(dt, T, cam, camera.quaternion)
  if (subTimer > 0) { subTimer -= dt; if (subTimer <= 0) $('#sub').classList.remove('on') }
  if ((T * 10 | 0) % 2 === 0) drawMap(mini, false)
  outline.render(renderer, world.scene, { camera, fogDensity: .0042, whiteout: 0, saturation: 1.04, twilightTint: new Color(1, .97, 1.02), time: T })
}

function idleCam(dt: number) {   // title screen: slow drift along the walls towards the first tower and the moon
  const a = T * .05
  camera.position.copy(B(6 + Math.sin(a) * 4, 4 + T * .6 % 40, 19 + Math.sin(a * .7) * 1.5))
  camera.lookAt(B(-30, 40, 13))
}

function step(dt: number) {
  const L = world.layout
  // ---- input -> desired move in camera space
  let ix = 0, iz = 0
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1
  if (stick.id >= 0) { ix = stick.x; iz = -stick.y }
  const mag = Math.min(1, Math.hypot(ix, iz))
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || (stick.id >= 0 && mag > .92)
  S.crouch = keys.has('KeyC') || hold.duck || keys.has('ControlLeft')
  const acting = keys.has('KeyE') || keys.has('Space') || hold.act
  const busy = S.knocked > 0 || S.pouring > 0 || S.refill > 0
  const speed = busy ? 0 : S.crouch ? .9 : running ? 4.6 : 2.4
  const fx = -Math.sin(S.camYaw), fz = -Math.cos(S.camYaw), rx = -fz, rz = fx
  const want = new Vector3((fx * iz + rx * ix) * speed, 0, (fz * iz + rz * ix) * speed)
  if (mag > 1) want.multiplyScalar(1 / mag)
  S.vel.lerp(want, 1 - Math.exp(-dt * 10))
  S.pos.addScaledVector(S.vel, dt); collide(S.pos); S.pos.y = L.walkZ
  const sp = Math.hypot(S.vel.x, S.vel.z)
  if (sp > .2) { const target = Math.atan2(-S.vel.x, -S.vel.z); S.yaw += Math.atan2(Math.sin(target - S.yaw), Math.cos(target - S.yaw)) * (1 - Math.exp(-dt * 10)) }
  world.irene.position.copy(S.pos); world.irene.rotation.y = S.yaw

  // ---- oil: Irene's own lamp burns slowly; its light reach follows the oil
  S.oil = Math.max(0, S.oil - dt * .0035)
  world.ireneLight.range = 3.5 + S.oil * 6; world.ireneLight.intensity = .35 + S.oil * .7
  if (world.ireneHand) { world.ireneHand.getWorldPosition(world.ireneLight.pos); world.ireneLight.pos.y += .12; world.ireneHalo.position.copy(world.ireneLight.pos); world.ireneLight.pos.y += .6; world.ireneLight.pos.x -= Math.sin(S.yaw) * .9; world.ireneLight.pos.z -= Math.cos(S.yaw) * .9 }
  ;(world.ireneHalo.material as any).opacity = S.crouch ? .1 : .25 + S.oil * .4        // the cloak hides the flame when taking cover
  if (S.oil < .2 && !S.lowSaid) { S.lowSaid = true; say('low', 3) }
  if (S.oil > .3) S.lowSaid = false

  // ---- defenders speak when Irene passes (once each)
  for (const n of world.npcs) if (n.bark && !n.said && Math.hypot(n.pos.x - S.pos.x, n.pos.z - S.pos.z) < 3.4 && subTimer <= 0) { n.said = true; say(n.bark, 4) }

  // ---- interactions: nearest dark lamp or oil jar
  let p: string | null = null
  const lamp = world.lamps.filter(l => !l.lit).map(l => ({ l, d: Math.hypot(l.pos.x - S.pos.x, l.pos.z - S.pos.z) })).sort((a, b) => a.d - b.d)[0]
  const jar = world.jars.map(j => ({ j, d: Math.hypot(j.pos.x - S.pos.x, j.pos.z - S.pos.z) })).sort((a, b) => a.d - b.d)[0]
  if (S.pouring > 0) {
    S.pouring -= dt
    if (S.pouring <= 0) {
      const l = world.lamps[S.pourTarget]; l.lit = true; l.flame.visible = true; l.light.on = true; l.light.intensity = 2.4; (l.halo.material as any).opacity = .85
      S.oil = Math.max(0, S.oil - .12); S.lit++; sound.ignite(); hud()
      if (S.lit === 1) say('lit1', 2.6)
      if (S.lit === 2 && S.shot.next > S.time + 6) scheduleShot(5)
      if (S.lit === world.lamps.length) finish()
    }
  } else if (S.refill > 0) {
    S.refill -= dt; S.oil = Math.min(1, S.oil + dt * .45)
    if (S.refill <= 0) { say('jar', 2.2); hud() }
  } else if (lamp && lamp.d < 1.9) {
    if (S.oil < .12) p = t('noOil')
    else {
      p = coarse ? t('pourTouch') : t('pour')
      if (acting && !busy) { S.pouring = 1.25; S.pourTarget = world.lamps.indexOf(lamp.l); sound.pour(); S.yaw = Math.atan2(-(lamp.l.pos.x - S.pos.x), -(lamp.l.pos.z - S.pos.z)); world.actions.pour?.reset().play() }
    }
  } else if (jar && jar.d < 1.6 && S.oil < .97) {
    p = coarse ? t('refillTouch') : t('refill')
    if (acting && !busy) { S.refill = 1.4; sound.pour() }
  }
  prompt(S.shot.phase === 'fuse' ? null : p)
  $('#b-act').classList.toggle('hot', !!p)
  $('#b-duck').classList.toggle('hot', S.shot.phase === 'fuse')

  // ---- animation state
  if (S.knocked > 0) { S.knocked -= dt; play('crouch', .1) }
  else if (S.pouring > 0) { if (current !== 'pour') { world.actions[current]?.fadeOut(.2); current = 'pour'; world.actions.pour?.reset().fadeIn(.2).play() } }
  else if (S.crouch) play('crouch', .15)
  else if (sp > 3.2) play('run')
  else if (sp > .3) play('walk')
  else play('idle', .4)
  if (world.actions.walk) world.actions.walk.timeScale = MathUtils.clamp(sp / 2.4, .6, 1.4)
  if (world.actions.run) world.actions.run.timeScale = MathUtils.clamp(sp / 4.6, .8, 1.2)

  updateShot(dt)
  if (S.time > 55 && S.shot.next > 9000) scheduleShot(2)
  sound.update(dt, Math.min(...world.fires.map(f => f.pos.distanceTo(S.pos))), sp, sp > 3.2)

  // ---- camera: behind and above, eases behind Irene when walking; drag to orbit
  S.dragT -= dt
  if (S.dragT <= 0 && sp > .5) S.camYaw += Math.atan2(Math.sin(S.yaw - S.camYaw), Math.cos(S.yaw - S.camYaw)) * (1 - Math.exp(-dt * 1.6))
  const tower = inTower(S.pos.z)
  const dist = tower ? 2.4 : S.crouch ? 3.6 : 5.4, h = tower ? 1.3 : 2.5 + S.camPitch * 4
  camPos.set(S.pos.x + Math.sin(S.camYaw) * dist, S.pos.y + h, S.pos.z + Math.cos(S.camYaw) * dist)
  // keep the camera over the walkway (never inside masonry)
  const cx0 = tower || inTower(camPos.z) ? -1.6 : -2.15, cx1 = tower || inTower(camPos.z) ? 1.8 : 2.4
  camPos.x = MathUtils.clamp(camPos.x, cx0, cx1); camPos.y = Math.max(camPos.y, S.pos.y + .9)
  if (inTower(camPos.z) || tower) camPos.y = Math.min(camPos.y, S.pos.y + 2.9)
  camera.position.lerp(camPos, 1 - Math.exp(-dt * 8))
  if (S.shake > 0) { S.shake = Math.max(0, S.shake - dt * .9); camera.position.add(new Vector3((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(S.shake * .25)) }
  camTarget.set(S.pos.x, S.pos.y + (tower ? 1.25 : 1.05), S.pos.z)
  camera.lookAt(camTarget)
}

function finish() {
  S.over = true; say('end', 5); sound.chime()
  setTimeout(() => { $('#end-body').innerHTML = tf('end', S.lit, S.hits, Math.round(S.time)); $('#end').hidden = false }, 3200)
}

// ------------------------------------------------------------------ boot
$('#start').addEventListener('click', () => begin())
$('#again').addEventListener('click', () => location.reload())
function begin() {
  if (S.started) return
  sound.start(); $('#title').hidden = true; S.started = true
  say('omen', 4.5); setTimeout(() => say('task', 4), 4800)
  hud()
}
applyLang()
world.load('/lampkeeper/').then(() => {
  const L = world.layout
  circles = L.props.filter(p => p.kind !== 'breach-work').map(p => ({ x: p.x, z: -p.y, r: p.kind === 'spears' ? .35 : p.kind === 'brazier' ? .45 : .55 }))
  for (const j of world.jars) circles.push({ x: j.pos.x, z: j.pos.z, r: .4 })
  for (const n of world.npcs) if (Math.abs(n.pos.y - L.walkZ) < 1) circles.push({ x: n.pos.x, z: n.pos.z, r: .42 })
  S.pos.copy(B(.4, 2.5, L.walkZ)); S.yaw = 0; S.camYaw = 0
  world.irene.position.copy(S.pos); play('idle', 0)
  hud(); legend()
  // capture hooks for screenshots: ?play&at=<blender y>&yaw=<rad>&pitch=<p>
  if (params.has('play')) {
    begin(); const at = Number(params.get('at') || 2.5); S.pos.copy(B(Number(params.get('x') || .4), at, L.walkZ))
    S.camYaw = Number(params.get('yaw') || 0); S.camPitch = Number(params.get('pitch') || .2); S.dragT = 999
    camera.position.set(S.pos.x + Math.sin(S.camYaw) * 4.4, S.pos.y + 2.4, S.pos.z + Math.cos(S.camYaw) * 4.4)
    if (params.has('lit')) for (let i = 0; i < Number(params.get('lit')); i++) { const l = world.lamps[i]; l.lit = true; l.flame.visible = true; l.light.on = true; l.light.intensity = 2.4; (l.halo.material as any).opacity = .85; S.lit++ }
    if (params.has('fire')) scheduleShot(Number(params.get('fire')))
    hud()
  }
  ;(window as any).__lkReady = true
})
requestAnimationFrame(frame)
