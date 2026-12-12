import * as T from 'three'
import { createScene } from '../core/scene'
import { language, restoreLanguage, selectLanguage, t } from '../core/language'
import { thumbControls } from '../core/thumb'
import { paper } from '../pardon/finish'
import { A, FINISH, floorAt, height } from './course'
import { Run, RULES, SPB, type Event, type Input } from './run'
import { buildTown } from './town'
import { loadMinette, type Minette } from './minette'
import { night } from './night'
import { Sound } from './sound'
import { controls, lines, lore, notes, objective, pickup, stages, tokens, type Pair } from './text'
import './style.css'

const $ = (id: string) => document.getElementById(id)!
const offline = import.meta.env.VITE_CAT_OFFLINE === 'true'
const plates: string[] = offline ? JSON.parse(import.meta.env.VITE_CAT_PLATES) : []
const canvas = $('city') as HTMLCanvasElement
const { scene, camera, renderer } = createScene(canvas)
restoreLanguage()
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
camera.near = 0.055
camera.far = 760
scene.background = new T.Color(0x202749)
const fog = new T.FogExp2(0x594d6b, 0.012)
scene.fog = fog
const sunrise = new T.Color(0xffdbad)
const ambient = new T.HemisphereLight(0x94a9ed, 0x765778, 1.43)
const moon = new T.DirectionalLight(0xc6ccff, 1.72)
moon.castShadow = true
moon.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 1536)
Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 100 })
moon.shadow.camera.updateProjectionMatrix()
moon.shadow.bias = -0.00035
moon.shadow.normalBias = 0.022
scene.add(ambient, moon, moon.target)
const town = buildTown(scene),
  street = night(scene),
  audio = new Sound()
paper()
let cat: Minette
try {
  cat = await loadMinette()
} catch (err) {
  $('arrival')?.remove()
  $('interface').inert = false
  $('panel').innerHTML =
    '<h2>' + t('The cat could not load', '小猫模型载入失败') + '</h2><a href="">' + t('Retry', '重试') + '</a>'
  throw err
}
scene.add(cat.root, cat.shadow)
const landing = new T.Mesh(
  new T.RingGeometry(0.29, 0.32, 40),
  new T.MeshBasicMaterial({ color: 0xffd689, transparent: true, depthWrite: false, side: T.DoubleSide }),
)
landing.rotation.x = -Math.PI / 2
scene.add(landing)
type Mode = 'title' | 'play' | 'pause' | 'attic' | 'end' | 'archive'
let mode: Mode = 'title',
  run = new Run(),
  first = false,
  now = 0,
  finale = -1,
  cinema = 0,
  slide = 0
let lastLand = -1,
  lastHud = '',
  subLeft = 0,
  toastLeft = 0,
  lastLine: Pair | null = null
let thumbHeld = false,
  pressed = false
const keys = new Set<string>()
const touch = () => document.documentElement.classList.contains('thumb-play')
const thumbs = thumbControls({
  ski: false,
  cat: true,
  hold: (v) => {
    thumbHeld = v
    if (v) pressed = true
  },
  jump: () => {
    pressed = true
  },
  reach: view,
  pages: (bag) => notes(run, bag),
  pause: (p) => {
    if ((p && mode === 'play') || (!p && mode === 'pause')) pause()
  },
})
function clear() {
  keys.clear()
  thumbs.reset()
  thumbHeld = pressed = run.jumpHeld = false
  run.buffer = 0
}
function key(...codes: string[]) {
  return codes.some((k) => keys.has(k))
}
function input(): Input {
  const a = thumbs.axis
  const cmd = {
    side: +key('ArrowRight', 'KeyD') - +key('ArrowLeft', 'KeyA') + a.x,
    ahead: +key('KeyW', 'ArrowUp') - +key('KeyS', 'ArrowDown') + a.y,
    sprint: key('ShiftLeft', 'ShiftRight', 'KeyK') || a.y > 0.88,
    jump: key('Space', 'KeyJ') || thumbHeld || pressed,
  }
  pressed = false
  return cmd
}
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLElement && e.target.closest('dialog')) return
  if (e.code === 'Escape' && !e.repeat) {
    if (mode === 'archive') {
      mode = 'end'
      screen()
    } else pause()
    return
  }
  if (mode === 'archive' && ['ArrowRight', 'ArrowLeft'].includes(e.code)) {
    advance(e.code === 'ArrowRight' ? 1 : -1)
    return
  }
  if (
    mode === 'title' &&
    (e.code === 'Enter' || e.code === 'Space') &&
    !e.repeat &&
    !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)
  ) {
    e.preventDefault()
    start()
    return
  }
  if (mode !== 'play') return
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
  if (!e.repeat) {
    if (e.code === 'KeyV') view()
    if (e.code === 'Space' || e.code === 'KeyJ') pressed = true
  }
  keys.add(e.code)
})
addEventListener('keyup', (e) => keys.delete(e.code))
function away() {
  if (mode === 'play') pause()
  else if (mode === 'attic') audio.suspend(true)
  clear()
}
addEventListener('blur', away)
addEventListener('focus', () => {
  if (mode === 'attic') audio.suspend(false)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) away()
  else if (mode === 'attic') audio.suspend(false)
})
function say(pair: Pair, secs = 3.5) {
  lastLine = pair
  subLeft = secs
  $('sub').textContent = t(...pair)
  audio.speak(pair[0])
}
function toast(text: string, duration = 1.45) {
  $('toast').textContent = text
  toastLeft = duration
}
function hud() {
  if (mode !== 'play') return
  const sec = Math.ceil(run.clock),
    stage = Math.max(0, run.stage),
    hint = objective(run)
  const k = [sec, stage, hint, run.count, run.hits, run.landings, language].join()
  $('breath').style.setProperty('--amount', run.breath * 100 + '%')
  $('trail').style.setProperty('--amount', Math.min(100, (run.z / FINISH) * 100) + '%')
  if (lastHud === k) return
  lastHud = k
  $('clock').classList.toggle('low', sec <= 30)
  $('clock').querySelector('strong')!.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')
  $('clock').querySelector('span')!.textContent = t(...stages[stage])
  $('breath').title = t('Stamina', '体力')
  $('items').innerHTML = tokens
    .map(
      (pair, i) => '<span class="' + (run.bag[i] ? 'got' : i === stage ? 'next' : '') + '">' + t(...pair) + '</span>',
    )
    .join('')
  $('help').textContent = hint
  $('beats').textContent = run.landings ? t('On beat ', '踩拍 ') + run.hits + '/' + run.landings : ''
}
const btn = (id: string, name: string, cls = '') =>
  '<button type="button" class="' + cls + '" data-do="' + id + '">' + name + '</button>'
const lang = () => btn('lang', t('中文', 'English'), 'link')
const chapters = () => (offline ? '' : '<a href="/#cat">‹ ' + t('Chapters', '选章') + '</a>')
const sound = () => btn('sound', audio.muted ? t('Sound off', '已静音') : t('Sound on', '有声'), 'link')
function panel() {
  const row = (s: string) => '<div class="row">' + s + '</div>'
  if (mode === 'title')
    return (
      '<div class="top">' +
      chapters() +
      lang() +
      sound() +
      '</div><article><small>III　 /　 STRASBOURG　 ·　 1792</small><h1>' +
      t('The Cat on the Roofs', '屋顶上的猫') +
      '</h1><p class="place">' +
      t('25 April  ·  On the eve of a song', '四月二十五日夜　·　《马赛曲》诞生前夕') +
      '</p></article><footer><p>' +
      t(...lines.opening) +
      '</p>' +
      row(btn('start', t('Take to the roofs', '跃上屋顶'), 'main') + btn('test', t('Test audio', '试听'))) +
      '<p class="keys">' +
      controls(touch()) +
      '</p></footer>'
    )
  if (mode === 'pause')
    return (
      '<article><small>III　 /　 ' +
      t(...stages[run.stage]) +
      '</small><h2>' +
      t('Paused', '暂停') +
      '</h2><p>' +
      controls(touch()) +
      '</p><p>' +
      t('Land on the beat to regain breath. Each fall costs 7 seconds.', '跟着鼓点落地可回体力，摔落一次扣 7 秒。') +
      '</p>' +
      row(
        btn('resume', t('Resume', '继续'), 'main') +
          btn('restart', t('Restart', '重新开始')) +
          sound() +
          lang() +
          chapters(),
      ) +
      '</article>'
    )
  if (mode === 'end')
    return (
      '<article><small>' +
      t('STRASBOURG　 /　 26 APRIL 1792', '斯特拉斯堡　 /　 1792 年 4 月 26 日') +
      '</small><h2>' +
      (run.won
        ? run.count === 5
          ? t('A city in chorus', '全城的合奏')
          : t('The first refrain', '战歌初成')
        : t('The candle went out', '烛火熄灭了')) +
      '</h2><p>' +
      (run.won
        ? t(
            'Rouget sets down the first notes of the War Song for the Army of the Rhine. The world will call it La Marseillaise.',
            '鲁热写下了《莱茵军战歌》开头的音符。后来，世界记住了它的另一个名字——《马赛曲》。',
          )
        : t(
            'The song is still unfinished. Try the wooden shortcut at the long gap.',
            '笔尖停在谱纸上。再试一次，试试从长缺口左侧的木架绕行。',
          )) +
      '</p><p class="stat">' +
      t('Finds ', '收集 ') +
      run.count +
      '/5　 ·　' +
      t('On beat ', '踩拍 ') +
      run.hits +
      '/' +
      run.landings +
      '　 ·　' +
      t('Falls ', '摔落 ') +
      run.falls +
      '</p>' +
      row(
        btn('restart', t('Run again', '再跑一次'), 'main') +
          btn('history', t('Behind the story', '幕后故事')) +
          (run.won ? btn('replay', t('Play again', '重听序曲')) : ''),
      ) +
      row(lang() + sound() + chapters()) +
      '</article>'
    )
  if (mode === 'archive') {
    const [title, body, label] = lore[slide]
    return (
      '<article><img src="' +
      (plates[slide] || '/rouget/' + slide + '.webp') +
      '" alt="' +
      t(...label) +
      '"><div><small>' +
      t('BEHIND THE STORY', '幕后故事') +
      '　0' +
      (slide + 1) +
      ' / 03</small><h2>' +
      t(...title) +
      '</h2><p>' +
      t(...body) +
      '</p><p class="credit">' +
      t(...label) +
      '<br><a target="_blank" rel="noopener" href="https://www.elysee.fr/la-presidence/la-marseillaise-de-rouget-de-lisle">' +
      t('National Assembly Library · Élysée ↗', '法国国民议会图书馆 · 爱丽舍宫 ↗') +
      '</a></p>' +
      row(
        btn('prev', '‹ ' + t('Previous', '上页')) +
          btn('next', t('Next', '下页') + ' ›') +
          btn('back', t('Back', '返回'), 'main'),
      ) +
      '</div></article>'
    )
  }
  return ''
}
const viewName = () => (first ? t('Follow', '跟随') : t('Cat eye', '猫眼'))
function screen() {
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
  $('interface').dataset.mode = mode
  $('panel').innerHTML = panel()
  $('panel').hidden = !$('panel').innerHTML
  $('tools').innerHTML =
    mode === 'play'
      ? btn('view', viewName()) + btn('pause', t('Pause', '暂停'))
      : mode === 'attic'
        ? btn('skip', t('Skip', '跳过'))
        : ''
  $('hud').hidden = mode !== 'play'
  $('whiskers').hidden = mode !== 'play' || !first
  if (lastLine) $('sub').textContent = t(...lastLine)
  thumbs.update(mode === 'play', viewName())
  if (mode !== 'attic' && mode !== 'play') {
    $('sub').classList.remove('on')
    $('toast').classList.remove('on')
  }
  lastHud = ''
  hud()
}
function view() {
  if (mode === 'play') {
    first = !first
    screen()
    snap = true
  }
}
function pause() {
  if (mode === 'play') {
    mode = 'pause'
    clear()
    audio.suspend(true)
  } else if (mode === 'pause') {
    audio.suspend(false)
    mode = 'play'
  } else return
  screen()
}
function start() {
  audio.silence()
  audio.init()
  audio.startNight()
  run = new Run()
  clear()
  mode = 'play'
  first = false
  finale = -1
  toastLeft = 0
  lastLand = -1
  snap = true
  screen()
  say(lines.intro, 5.8)
}
function advance(n: number) {
  slide = (slide + n + lore.length) % lore.length
  screen()
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-do]')
  if (!b) return
  switch (b.dataset.do) {
    case 'start':
    case 'restart':
      start()
      return
    case 'view':
      view()
      return
    case 'pause':
    case 'resume':
      pause()
      return
    case 'replay':
      audio.init()
      audio.opening(run.rhythm)
      return
    case 'sound':
      audio.mute(!audio.muted)
      break
    case 'test':
      audio.init()
      audio.mute(false)
      audio.chime()
      audio.speak(lines.opening[0])
      break
    case 'history':
      mode = 'archive'
      slide = 0
      break
    case 'skip':
      audio.stopScore()
      audio.silence()
      mode = 'end'
      break
    case 'back':
      mode = 'end'
      break
    case 'prev':
      advance(-1)
      return
    case 'next':
      advance(1)
      return
    case 'lang':
      selectLanguage(language === 'zh' ? 'en' : 'zh')
      break
  }
  screen()
})
function react(e: Event) {
  if (typeof e === 'number') {
    audio.setLayers(run.bag)
    audio.chime()
    say(pickup[e])
    toast(t(...tokens[e]) + '　' + run.count + ' / 5')
    return
  }
  switch (e) {
    case 'hop':
      audio.hop()
      break
    case 'leap':
      audio.scrabble()
      break
    case 'climb':
      audio.scrabble()
      break
    case 'land':
      lastLand = now
      audio.land()
      break
    case 'onBeat':
      audio.chime()
      toast(t('On beat  ·  + Breath', '正中鼓点  ·  体力恢复'))
      break
    case 'fall':
      audio.meow()
      toast(t('Back on the roof  −7s', '回到屋顶  −7 秒'))
      snap = true
      break
    case 'caught':
      toast(t('Spotted  −5s', '被巡夜人发现  −5 秒'))
      break
    case 'drum':
      audio.setDrums(run.rhythm)
      say(run.rhythm === 'full' ? lines.full : lines.single)
      break
    case 'attic':
      mode = 'attic'
      clear()
      finale = 0
      first = false
      toastLeft = 0
      cinema = audio.opening(run.rhythm)
      say(lines.singing, 4)
      snap = true
      screen()
      break
    case 'out':
      mode = 'end'
      clear()
      audio.stopScore()
      say(lines.out)
      screen()
      break
  }
}

// The camera tracks the route, not the cat's heading. A sideways step never spins the world.
const eye = new T.Vector3(),
  look = new T.Vector3(),
  target = new T.Vector3()
let snap = true,
  baseY = run.y
const angle = (x: number, z: number) => {
  const f = floorAt(x, z)
  if (!f) return 0
  const x0 = Math.max(f.x0, x - 0.12),
    x1 = Math.min(f.x1, x + 0.12)
  return Math.atan2(f.top(x1) - f.top(x0), x1 - x0)
}
function pose(dt: number) {
  const r = run,
    title = mode === 'title',
    inside = finale >= 0
  const jumping = !r.onGround && !r.climbing
  cat.root.visible = title || inside || !first
  cat.stick.visible = r.bag[0] && !r.rhythm && !inside
  cat.root.scale.setScalar(inside ? 1 : 1.21)
  if (title || inside) cat.play('idle')
  else if (r.climbing) cat.play('climb', 1.65)
  else if (jumping) cat.play('jump')
  else if (now - lastLand < 0.095) cat.play('crouch')
  else if (r.speed > 0.28) cat.play('run', Math.max(0.72, r.speed / 3.8))
  else cat.play(r.atLip ? 'crouch' : 'idle')
  cat.mixer.update(dt)
  const tilt = angle(r.x, r.z)
  cat.root.position.set(r.x, r.y + 0.008, r.z)
  cat.root.rotation.set(
    r.climbing ? 1.12 : jumping ? Math.min(0.4, Math.max(-0.37, r.vy * 0.045)) : 0,
    r.yaw,
    r.onGround ? tilt : 0,
    'ZYX',
  )
  if (title) cat.root.rotation.y = -2.46
  if (inside) {
    cat.root.position.set(81.18, 20.944, 0.7)
    cat.root.rotation.set(0, 1.05, 0)
  }
  const h = height(r.x, r.z)
  cat.shadow.visible = inside || (!first && h > 0 && r.y >= h - 0.1)
  cat.shadow.position.set(r.x, h + 0.071, r.z)
  cat.shadow.rotation.set(-Math.PI / 2, 0, tilt, 'ZXY')
  if (inside) {
    cat.shadow.position.set(81.18, 20.967, 0.7)
    cat.shadow.rotation.z = 0
  }
  landing.visible = false
  if (jumping) {
    // Show the actual ballistic landing, including any remaining lift from a held jump.
    let y = r.y,
      vy = r.vy
    for (let i = 1; i <= 60; i++) {
      const t = i / 60,
        x = r.x + r.vx * t,
        z = r.z + r.vz * t,
        ground = height(x, z)
      vy +=
        (r.extending && r.flight + t > 0.085 && r.flight + t <= RULES.extension
          ? RULES.extraLift - RULES.gravity
          : -RULES.gravity) / 60
      y += vy / 60
      if (vy < 0 && ground && y <= ground + 0.04 && y > ground - 0.88) {
        landing.visible = true
        landing.position.set(x, ground + 0.086, z)
        landing.rotation.set(-Math.PI / 2, 0, angle(x, z), 'ZXY')
        break
      }
    }
  }
}
function cameraStep(dt: number) {
  const r = run,
    narrow = camera.aspect < 0.88,
    inside = finale >= 0,
    title = mode === 'title'
  const desired = title
    ? narrow
      ? 54
      : 50
    : inside
      ? narrow
        ? 55
        : 43
      : (narrow ? 73 : 61) + Math.min(4, r.speed * 0.5)
  camera.fov = snap ? desired : T.MathUtils.damp(camera.fov, desired, 5, dt)
  camera.updateProjectionMatrix()
  if (snap) baseY = r.y
  baseY = T.MathUtils.damp(baseY, r.y, r.onGround ? 13 : 4, dt)
  if (title) {
    const a = Math.sin(now * 0.19)
    eye.set(A + 1.09 + a * 0.12, r.y + 0.81, -1.21)
    target.set(A - (narrow ? 0.48 : 1.55), r.y + 0.26, -4.04)
  } else if (inside) {
    const shift = mode === 'end' && !narrow ? -0.75 : 0
    eye.set(80.77, 21.77, narrow ? 5 : 3.46 + Math.min(1, finale * 0.11) * 0.45)
    target.set(80.18 + shift, 21.23, 0.31)
  } else if (first) {
    eye.set(r.x, Math.max(r.y + 0.52, baseY + 0.61), r.z - 0.24)
    target.set(r.x + r.vx * 0.095, eye.y - 0.76, r.z - 6)
  } else {
    const back = narrow ? 4.42 : 3.07
    const rise = narrow ? 2.94 : 1.94
    eye.set(r.x - r.vx * 0.062, baseY + rise + Math.max(0, r.y - baseY) * 0.44, r.z + back)
    target.set(r.x + r.vx * 0.18, baseY + 0.05, r.z - (narrow ? 2.25 : 2.7))
    // Keep the sightline above a roof just cleared.
    for (let j = 1; j <= 8; j++) {
      const f = j / 8
      const h = height(r.x, r.z + back * f)
      eye.y = Math.max(eye.y, r.y + 0.4 + (h - r.y - 0.15) / f)
    }
  }
  if (snap || first || title || inside) {
    camera.position.copy(eye)
    look.copy(target)
  } else {
    camera.position.lerp(eye, 1 - Math.exp(-12 * dt))
    look.lerp(target, 1 - Math.exp(-15 * dt))
  }
  camera.lookAt(look)
  snap = false
  const focus = inside ? street.chamber.group.position : cat.root.position
  moon.target.position.copy(focus)
  moon.position.set(focus.x - 22, focus.y + 36, focus.z + 19)
}
function update(dt: number) {
  now += dt
  subLeft -= dt
  toastLeft -= dt
  const beat = mode === 'title' ? now / SPB : audio.beat()
  if (mode === 'play') for (const e of run.step(dt, input(), beat)) react(e)
  if (mode === 'attic') {
    finale += dt
    if (finale > cinema + 0.6) {
      mode = 'end'
      screen()
    }
  }
  const display = mode === 'play' || mode === 'attic'
  $('sub').classList.toggle('on', display && subLeft > 0)
  $('toast').classList.toggle('on', mode === 'play' && toastLeft > 0)
  const dawn = Math.min(1, Math.max(0, (-run.z - 152) / 130))
  ambient.intensity = finale >= 0 ? 1.55 : 1.28 + dawn * 0.48
  moon.color.set(0xc6ccff).lerp(sunrise, finale >= 0 ? 1 : dawn)
  moon.intensity = finale >= 0 ? 1.8 : 1.53 + dawn * 0.43
  fog.color.setRGB(0.085 + dawn * 0.15, 0.084 + dawn * 0.051, 0.17 + dawn * 0.014)
  town.attic.userData.light.intensity = 4 + run.clock * 0.085 + Math.sin(now * 11)
  if (town.glows.length)
    (town.glows[0].material as T.MeshBasicMaterial).opacity = 0.22 + 0.62 * Math.exp(-(beat % 1) * 6)
  street.update(run, now, beat, finale)
  pose(dt)
  cameraStep(dt)
  town.update(now, beat, camera)
  hud()
}
let before = performance.now()
function frame(tick: number) {
  const dt = Math.max(0, Math.min(0.1, (tick - before) / 1000))
  before = tick
  if (mode !== 'pause' && !document.hidden) {
    update(dt)
    renderer.render(scene, camera)
  }
  requestAnimationFrame(frame)
}
function limitResolution() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, Math.max(1, Math.sqrt(2150000 / (innerWidth * innerHeight))), 1.75))
}
limitResolution()
addEventListener('resize', () => {
  limitResolution()
  snap = true
  if (mode === 'title') screen()
})
screen()
update(0)
renderer.render(scene, camera)
$('arrival')?.remove()
$('interface').inert = false
requestAnimationFrame(frame)
if (import.meta.env.DEV)
  Object.assign(window, {
    __cat: {
      get run() {
        return run
      },
      get mode() {
        return mode
      },
      get first() {
        return first
      },
      audio,
      renderer,
      camera,
      scene,
      keys,
      position(x: number, z: number) {
        run.place({ x, z })
        snap = true
        update(0)
      },
      sim(s: number) {
        for (let i = 0; i < s * 60; i++) update(1 / 60)
      },
    },
  })
