// 《屋顶上的猫》 The Cat on the Roofs. Part 1: the rooftops of Petite France, Strasbourg, night of 25 April 1792.
import * as T from 'three'
import { createScene } from '../core/scene'
import { language, restoreLanguage, selectLanguage, t } from '../core/language'
import { thumbControls } from '../core/thumb'
import { npc } from '../pardon/people'
import { Paint } from '../pardon/paint'
import { pigment } from '../winter/pigment'
import { paper } from '../pardon/finish'
import { buildTown, meshOf } from './town'
import { A, STICK } from './course'
import { Run, type Event, type Input } from './run'
import { loadMinette, type Minette } from './minette'
import { Sound, SPB } from './sound'
import { french, spoken, words, type Line } from './text'
import '../core/thumb.css'
import './style.css'

const $ = (id: string) => document.getElementById(id)!
const canvas = $('city') as HTMLCanvasElement
const { scene, camera, renderer } = createScene(canvas)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap
camera.fov = 62; camera.near = .05; camera.far = 900; camera.updateProjectionMatrix()
scene.background = new T.Color(0x141a36)
scene.fog = new T.FogExp2(0x1f2648, .0115)
restoreLanguage()

const hemi = new T.HemisphereLight(0x8193d8, 0x3d2c30, 1.55)
const moon = new T.DirectionalLight(0xc6d3ff, 2.3)
moon.castShadow = true; moon.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048)
Object.assign(moon.shadow.camera, { left: -16, right: 16, bottom: -16, top: 16, near: 1, far: 90 })
moon.shadow.camera.updateProjectionMatrix(); moon.shadow.bias = -.0004; moon.shadow.normalBias = .03
scene.add(hemi, moon, moon.target)
const town = buildTown(scene)
const { attic } = town
paper()

let cat: Minette
try { cat = await loadMinette() } catch (err) {
  document.querySelector('#arrival')?.remove()
  $('panel').textContent = 'Unable to open the cat model. Please use a recent browser. / 无法载入小猫模型，请用新版浏览器。'
  throw err
}
scene.add(cat.root)

// The drummer boy on his balcony, and the stick he lost on the far roofs.
const drummer = npc(2, 'tambour'); drummer.scale.setScalar(.82); drummer.position.set(-2.35, 4.8, -61.5); drummer.rotation.y = Math.PI / 2; scene.add(drummer)
const lantern = new T.PointLight(0xffc070, 9, 8, 1.6); lantern.position.set(-2, 6.2, -61.5); scene.add(lantern)
const stickPaint = new Paint(); stickPaint.pole(0xf3dfa8, 0, 0, 0, .05, .6); stickPaint.o(0xc9955a, 0, .3, 0, .07, .07, .07)
const lostStick = meshOf(stickPaint, pigment('detail')); lostStick.rotation.z = Math.PI / 2.4
lostStick.position.set(STICK.x, STICK.y, STICK.z); scene.add(lostStick)
const halo = new T.PointLight(0xffe9a8, 4, 4); lostStick.add(halo)

const audio = new Sound()
type Menu = 'title' | 'play' | 'pause' | 'attic' | 'end'
let run = new Run()
const S = { menu: 'title' as Menu, view: 'third' as 'third' | 'first', time: 0, subtitle: null as Line | null, subT: 0 }
function reset() { run = new Run(); lostStick.visible = true; cat.stick.visible = false }
const surfaceAt = (x: number, z: number, maxY: number) => run.surface(x, z, maxY)

// ---------------------------------------------------------------------------
// Input: keyboard, and the shared two-thumb layout on touch screens
// ---------------------------------------------------------------------------
const keys = new Set<string>()
let thumbJump = false
const thumbs = thumbControls({
  ski: false, cat: true,
  jump: () => { thumbJump = true; setTimeout(() => { thumbJump = false }, 90) },
  hold: down => { thumbJump = down },
  reach: () => toggleView(),
  pause: paused => { if (paused ? S.menu === 'play' : S.menu === 'pause') togglePause() },
  pages: () => words.notes(),
})
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
  if (e.code === 'Escape' && !e.repeat) { if (S.menu === 'play' || S.menu === 'pause') togglePause(); return }
  if (S.menu === 'title' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { start(); return }
  keys.add(e.code)
  if (e.code === 'KeyV' && !e.repeat && S.menu === 'play') toggleView()
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', () => { keys.clear(); if (S.menu === 'play') togglePause() })
document.addEventListener('visibilitychange', () => { if (document.hidden && S.menu === 'play') togglePause() })
const key = (...codes: string[]) => codes.some(c => keys.has(c))
const dialHeld = () => !!document.querySelector('#trail-controls .compass.held')
function input(): Input {
  const touch = document.documentElement.classList.contains('thumb-play')
  return {
    turn: (key('KeyA', 'ArrowLeft') ? 1 : 0) - (key('KeyD', 'ArrowRight') ? 1 : 0) - thumbs.axis.x,
    ahead: Math.min(1, (key('KeyW', 'ArrowUp') ? 1 : 0) - (key('KeyS', 'ArrowDown') ? .6 : 0) + (touch && dialHeld() && !thumbs.axis.brake ? 1 : 0)),
    sprint: key('ShiftLeft', 'ShiftRight', 'KeyK') || thumbs.axis.push,
    jump: key('Space', 'KeyJ') || thumbJump,
  }
}
function toggleView() {
  S.view = S.view === 'third' ? 'first' : 'third'
  document.documentElement.classList.toggle('cat-eye', S.view === 'first')
  cat.root.visible = S.view === 'third'
}

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------
function say(line: Line, secs = 4.5) { S.subtitle = line; S.subT = secs; renderSub() }
function renderSub() {
  const el = $('sub')
  if (!S.subtitle || S.subT <= 0) { el.classList.remove('on'); return }
  el.innerHTML = '<p lang="fr">' + french(S.subtitle) + '</p><p>' + spoken(S.subtitle) + '</p>'; el.classList.add('on')
}
let toastTimer = 0
function toast(text: string) { const el = $('toast'); el.textContent = text; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => el.classList.remove('on'), 1600) }
let lastHud = ''
function hud() {
  const r = run, k = [language, S.menu, Math.round(r.candle * 200), Math.round(r.breath * 50), r.rhythm, r.beatsHit, r.beatsTotal, r.hasStick].join()
  if (k === lastHud) return
  lastHud = k
  $('hud').hidden = S.menu !== 'play' && S.menu !== 'attic'
  $('candle').style.setProperty('--left', (r.candle * 100) + '%')
  $('candle').setAttribute('aria-label', words.candle() + ' ' + Math.round(r.candle * 100) + '%')
  $('candleLabel').textContent = words.candle()
  $('breath').style.setProperty('--left', (r.breath * 100) + '%')
  $('breath').title = words.stamina()
  $('items').innerHTML = [0, 1, 2, 3, 4].map(i => i === 0
    ? '<span class="' + (r.rhythm ? 'got' : r.hasStick ? 'carry' : '') + '">' + words.rhythm(r.rhythm) + '</span>'
    : '<span title="' + words.later() + '">?</span>').join('')
  $('beats').textContent = r.beatsTotal ? words.onBeat() + ' ' + r.beatsHit + '/' + r.beatsTotal : ''
  $('help').textContent = words.keys()
}
function button(id: string, text: string, cls = '') { return '<button type="button" data-do="' + id + '" class="' + cls + '">' + text + '</button>' }
const langButton = () => button('lang', t('中文', 'English'), 'quiet')
const chapters = () => '<a class="back" href="/#cat">‹ ' + words.chapters() + '</a>'
function panel(html: string) { const el = $('panel'); el.innerHTML = html; el.hidden = !html }
function titleScreen() {
  panel('<small>' + t('Chapter 3', '第三章') + ' · ' + words.subtitle() + '</small><h1>' + words.title() + '</h1>' +
    '<p lang="fr" class="fr">' + french('intro') + '</p><p>' + spoken('intro') + '</p><p class="goal">' + words.goal() + '</p>' +
    '<p class="keys">' + words.keys() + '</p><div class="row">' + button('start', words.start(), 'main') + langButton() + chapters() + '</div>')
}
function pauseScreen() {
  panel('<h2>' + words.paused() + '</h2><p class="keys">' + words.keys() + '</p><div class="row">' + button('resume', words.resume(), 'main') + button('restart', words.restart()) + langButton() + chapters() + '</div>')
}
function endScreen() {
  const r = run, win = r.candle > 0, acc = r.beatsTotal ? Math.round(100 * r.beatsHit / r.beatsTotal) : 0
  panel('<h2>' + (win ? words.winTitle() : words.loseTitle()) + '</h2><p>' + (win ? words.winText() : words.loseText()) + '</p>' +
    '<dl><dt>' + words.candle() + '</dt><dd>' + Math.round(r.candle * 100) + '%</dd><dt>' + t('Beat', '鼓点') + '</dt><dd>' + words.rhythm(r.rhythm) + '</dd><dt>' + words.onBeat() + '</dt><dd>' + acc + '%</dd><dt>' + words.falls() + '</dt><dd>' + r.falls + '</dd></dl>' +
    '<p class="keys">' + words.nextPart() + '</p><div class="row">' + button('restart', words.restart(), 'main') + (win ? button('replay', words.replay()) : '') + langButton() + chapters() + '</div>')
}
function screen() {
  if (S.menu === 'title') titleScreen(); else if (S.menu === 'pause') pauseScreen(); else if (S.menu === 'end') endScreen(); else panel('')
  $('tools').innerHTML = S.menu === 'play' ? button('pause', '❚❚ ' + t('Pause', '暂停')) + button('view', words.view()) : ''
  lastHud = ''; hud(); renderSub()
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
}
document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-do]'); if (!b) return
  const id = b.dataset.do
  if (id === 'start') start()
  else if (id === 'resume') togglePause()
  else if (id === 'restart') { S.menu = 'title'; start(true) }
  else if (id === 'replay') audio.opening(run.rhythm)
  else if (id === 'pause') togglePause()
  else if (id === 'view') toggleView()
  else if (id === 'lang') { selectLanguage(language === 'en' ? 'zh' : 'en'); screen() }
})

// ---------------------------------------------------------------------------
// Flow
// ---------------------------------------------------------------------------
function start(again = false) {
  if (S.menu !== 'title') return
  if (again) reset()
  audio.init(); audio.startNight()
  S.menu = 'play'; screen(); say('meow', 3)
}
function togglePause() {
  if (S.menu === 'play') { S.menu = 'pause'; audio.suspend(true); keys.clear(); thumbs.reset() }
  else if (S.menu === 'pause') { S.menu = 'play'; audio.suspend(false) }
  screen()
}
function reachAttic() {
  S.menu = 'attic'; screen()
  audio.stopScore()
  const dur = audio.opening(run.rhythm)
  say('rouget', 6)
  setTimeout(() => { if (S.menu === 'attic') { S.menu = 'end'; screen() } }, dur * 1000 + 800)
}
// Story and sound for what happened in the run this frame.
function react(ev: Event) {
  switch (ev) {
    case 'hop': audio.hop(); break
    case 'leap': audio.hop(); audio.meow(); toast(words.bigJump()); break
    case 'tired': audio.hop(); toast(words.tired()); break
    case 'climb': case 'mantle': audio.scrabble(); break
    case 'land': audio.land(); break
    case 'onBeat': toast(words.perfect()); audio.chime(); break
    case 'offBeat': toast(words.offBeat()); break
    case 'fall': toast(words.fell()); audio.meow(); break
    case 'stick': lostStick.visible = false; cat.stick.visible = true; toast(words.gotStick()); audio.chime(); break
    case 'drumSingle': audio.setDrums('single'); say('drumLost', 6); toast(words.rhythm('single')); break
    case 'drumFull': cat.stick.visible = false; audio.setDrums('full'); say('drumThanks', 5); toast(words.rhythm('full')); break
    case 'attic': reachAttic(); break
    case 'candleOut': S.menu = 'end'; audio.stopScore(); screen(); break
  }
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------
const fwd = new T.Vector3(), tmp = new T.Vector3()
function update(dt: number) {
  S.time += dt
  if (S.subT > 0) { S.subT -= dt; if (S.subT <= 0) renderSub() }
  const beat = S.menu === 'play' || S.menu === 'attic' ? audio.beat() : 0, phase = beat % 1
  drummer.userData.pose(run.rhythm ? beat * SPB : S.time * .3, 0, 0)
  for (const g of town.glows) (g.material as T.MeshBasicMaterial).opacity = (run.rhythm ? .7 : .28) * Math.exp(-phase * 7)
  attic.userData.light.intensity = 5 + run.candle * 7 + Math.sin(S.time * 13) * .8
  lostStick.rotation.y = S.time * 1.4; lostStick.position.y = STICK.y + Math.sin(S.time * 2) * .06
  if (S.menu === 'play') for (const ev of run.step(dt, input(), beat)) react(ev)
  const r = run, speed = r.speed
  if (S.menu !== 'play') cat.play('idle')
  else if (r.climbing) cat.play('climb', 1.4)
  else if (r.crouched) cat.play('crouch')
  else if (!r.onGround) cat.play('jump')
  else if (speed > .4) cat.play('run', Math.max(.7, speed / 5))
  else cat.play('idle')
  cat.mixer.update(dt)
  cat.root.position.set(r.x, r.y, r.z); cat.root.rotation.y = r.yaw
  cat.root.rotation.x = r.climbing ? .9 : r.onGround ? 0 : -Math.max(-.35, Math.min(.35, r.vy * .04))
  const under = surfaceAt(r.x, r.z, r.y + .05)
  cat.shadow.visible = under !== null && !r.climbing
  if (under !== null) cat.shadow.position.y = under - r.y + .03
}

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------
const camPos = new T.Vector3(), look = new T.Vector3()
function updateCamera(dt: number) {
  const r = run
  fwd.set(-Math.sin(r.yaw), 0, -Math.cos(r.yaw))
  if (S.menu === 'title') {
    const a = S.time * .08; camPos.set(A + Math.sin(a) * 9, 13, -6 + Math.cos(a) * 9)
    camera.position.lerp(camPos, 1 - Math.pow(.05, dt)); camera.lookAt(A, 9, -20)
  } else if (S.menu === 'attic' || S.menu === 'end') {
    camera.position.lerp(tmp.set(1.8, 11.9, -127.8), 1 - Math.pow(.05, dt)); camera.lookAt(-3, 11.2, -131)
  } else if (S.view === 'first') {
    camera.position.set(r.x + fwd.x * .3, r.y + .42, r.z + fwd.z * .3)
    look.set(r.x + fwd.x * 5, r.y + .2 + (r.onGround ? 0 : r.vy * .05), r.z + fwd.z * 5); camera.lookAt(look)
  } else {
    camPos.set(r.x - fwd.x * 2.0, r.y + .95, r.z - fwd.z * 2.0)
    // Pull the camera in front of any wall or roof between it and the cat.
    tmp.set(r.x, r.y + .45, r.z)
    let reach = 1
    for (let k = 1; k <= 10; k++) {
      const f = k / 10, x = tmp.x + (camPos.x - tmp.x) * f, y = tmp.y + (camPos.y - tmp.y) * f, z = tmp.z + (camPos.z - tmp.z) * f
      const top = surfaceAt(x, z, 999)
      if (top !== null && top > y - .2) { reach = Math.max(.15, (k - 1) / 10); break }
    }
    camPos.sub(tmp).multiplyScalar(reach).add(tmp)
    camera.position.lerp(camPos, 1 - Math.pow(.0008, dt))
    const under = surfaceAt(camera.position.x, camera.position.z, 999)
    if (under !== null && camera.position.y < under + .4) camera.position.y = under + .4
    look.set(r.x + fwd.x * 2, r.y + .3, r.z + fwd.z * 2); camera.lookAt(look)
  }
  // The moon's shadow box follows the action.
  const focus = S.menu === 'title' ? tmp.set(A, 8, -12) : tmp.set(r.x, r.y, r.z)
  moon.target.position.copy(focus); moon.position.set(focus.x - 30, focus.y + 45, focus.z - 40)
}

let before = performance.now()
function frame(now: number) {
  const dt = Math.min(.05, (now - before) / 1000); before = now
  if (S.menu !== 'pause') { update(dt); updateCamera(dt) }
  town.update(S.time, audio.beat(), camera)
  thumbs.update(S.menu === 'play', words.view())
  hud()
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
camera.position.set(A + 6, 14, 4)
screen()
document.querySelector('#arrival')?.remove()
$('interface').inert = false
requestAnimationFrame(frame)

// Hooks for the headless route checks (scripts/check-cat.mjs drives `sim`).
Object.assign(window, { __cat: { S, get run() { return run }, keys, start, camera, renderer, scene,
  sim(sec: number, step = 1 / 60) { for (let s = 0; s < sec; s += step) update(step) },
  settle() { for (let i = 0; i < 60; i++) updateCamera(.05) } } })
