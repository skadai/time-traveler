import { picture } from '../core/picture'
import * as T from 'three'
import { createScene, quick } from '../core/scene'
import { language, restoreLanguage, selectLanguage, t } from '../core/language'
import { thumbControls } from '../core/thumb'
import { cityRenderer } from '../render/city'
import { A, FINISH, floorAt, height, kittens, returns } from './course'
import { Run, RULES, SPB, type Event, type Input } from './run'
import { buildTown } from './town'
import { loadMinette } from './minette'
import { night } from './night'
import { Sound } from './sound'
import { challenge, paintChallenge } from './recital'
import { destination, drawMap } from './guide'
import { controls, encounters, errands, opening, lore, notes, objective, pickup, stages, tokens } from './text'
import { voices, type Voice } from './voices'
import './style.css'

const $ = (id: string) => document.getElementById(id)!
const offline = import.meta.env.VITE_CAT_OFFLINE === 'true'
const plates: string[] = offline ? JSON.parse(import.meta.env.VITE_CAT_PLATES) : []
const canvas = $('city') as HTMLCanvasElement
const { scene, camera, renderer } = createScene(canvas)
restoreLanguage()
renderer.shadowMap.enabled = !quick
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
const ink = cityRenderer(renderer, 'cat')
const cat = await loadMinette()
scene.add(cat.root, cat.shadow)
const litter = kittens.map((p, i) => {
  const { skin, animate } = cat.kitten()
  const halo = new T.Mesh(
    new T.RingGeometry(0.48, 0.54, 32),
    new T.MeshBasicMaterial({ color: 0x89f7db, side: T.DoubleSide }),
  )
  halo.rotation.x = -Math.PI / 2
  halo.position.set(p.x, p.y + 0.08, p.z)
  skin.scale.setScalar(0.79)
  scene.add(halo, skin)
  return { skin, animate, halo, p, i }
})
const landing = new T.Mesh(
  new T.RingGeometry(0.29, 0.32, 40),
  new T.MeshBasicMaterial({ color: 0xffd689, transparent: true, depthWrite: false, side: T.DoubleSide }),
)
landing.rotation.x = -Math.PI / 2
scene.add(landing)
type Mode = 'title' | 'play' | 'pause' | 'talk' | 'map' | 'attic' | 'end' | 'archive' | 'voices'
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
  lastLine: Voice | null = null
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
  if (
    !e.repeat &&
    (e.code === 'KeyM' || (mode === 'map' && e.code === 'Escape')) &&
    (mode === 'map' || mode === 'play')
  ) {
    openMap()
    return
  }
  if (mode === 'talk') {
    if (e.repeat) return
    const k = /^Digit[1-5]$/.test(e.code)
      ? Number(e.code.slice(-1)) - 1
      : run.quest === 0
        ? ['KeyD', 'KeyK'].indexOf(e.code)
        : -1
    if (k >= 0) {
      e.preventDefault()
      play(k)
    } else if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
      if (run.lesson.passed) acceptDrums()
      else beginLesson(false)
    }
    return
  }
  if (e.code === 'Escape' && !e.repeat) {
    if (mode === 'archive' || mode === 'voices') {
      if (mode === 'voices') audio.silence()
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
  else if (
    mode === 'attic' ||
    mode === 'talk' ||
    mode === 'title' ||
    mode === 'end' ||
    mode === 'voices' ||
    mode === 'archive'
  )
    audio.suspend(true)
  clear()
}
addEventListener('blur', away)
addEventListener('focus', () => {
  if (
    mode === 'attic' ||
    mode === 'talk' ||
    mode === 'title' ||
    mode === 'end' ||
    mode === 'voices' ||
    mode === 'archive'
  )
    audio.suspend(false)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) away()
  else if (
    mode === 'attic' ||
    mode === 'talk' ||
    mode === 'title' ||
    mode === 'end' ||
    mode === 'voices' ||
    mode === 'archive'
  )
    audio.suspend(false)
})
function caption(line: Voice) {
  return '<span lang="fr">' + line.fr + '</span><span>' + t(...line.translation) + '</span>'
}
function say(line: Voice) {
  lastLine = line
  subLeft = Math.max(3.2, line.seconds + 0.42)
  $('sub').innerHTML = caption(line)
  audio.speak(line)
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
  drawMap($('chart') as HTMLCanvasElement, run)
  const distance = Math.round(Math.hypot(run.target.x - run.x, run.target.z - run.z))
  const k = [sec, stage, hint, distance, run.quest, run.count, run.family, run.hits, run.landings, language].join()
  $('breath').style.setProperty('--amount', run.breath * 100 + '%')
  $('trail').style.setProperty('--amount', Math.min(100, (run.z / FINISH) * 100) + '%')
  if (lastHud === k) return
  lastHud = k
  $('map').querySelector('strong')!.textContent = '◆ ' + destination(run) + ' · ' + distance + ' m'
  $('map').querySelector('span')!.textContent = touch()
    ? t('Tap for errands', '点击查看任务')
    : t('M  /  Errands', 'M  /  任务地图')
  $('clock').classList.toggle('low', sec <= 30)
  $('clock').querySelector('strong')!.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')
  $('clock').querySelector('span')!.textContent = t(...stages[stage])
  $('breath').title = t('Stamina', '体力')
  $('items').innerHTML = tokens
    .map(
      (pair, i) =>
        '<span class="' +
        (i < run.quest ? 'sent' : run.bag[i] ? 'got' : i === run.quest ? 'next' : '') +
        '">' +
        t(...pair) +
        '</span>',
    )
    .join('')
  $('help').textContent = hint
  $('beats').textContent =
    t('Kittens ', '幼猫 ') +
    run.family +
    '/3' +
    (run.landings ? '　' + t('On beat ', '踩拍 ') + run.hits + '/' + run.landings : '')
}
const btn = (id: string, name: string, cls = '') =>
  '<button type="button" class="' + cls + '" data-do="' + id + '">' + name + '</button>'
const lang = () => btn('lang', t('中文', 'English'), 'link')
const chapters = () => (offline ? '' : '<a href="/#cat">‹ ' + t('Chapters', '选章') + '</a>')
const sound = () => btn('sound', audio.muted ? t('Sound off', '已静音') : t('Sound on', '有声'), 'link')
function openMap() {
  if (mode !== 'play' && mode !== 'map') return
  clear()
  mode = mode === 'play' ? 'map' : 'play'
  audio.suspend(mode === 'map')
  screen()
}
function beginLesson(slow: boolean) {
  if (mode !== 'talk' || !run.lesson.begin(audio.now(), slow)) return
  audio.demo(run.lesson)
  screen()
}
function acceptDrums() {
  if (mode === 'talk' && run.acceptDrums()) depart(0)
}
function play(k: number) {
  if (mode !== 'talk') return
  const q = run.quest
  const phase = run.lesson.phase
  const result = run.playNote(k, audio.now())
  if (result === 'idle') {
    if (phase !== run.lesson.phase) screen()
    return
  }
  audio.note(q, k)
  if (result === 'done') return depart(q)
  if (q !== 0 || phase !== run.lesson.phase) screen()
  const pad = document.querySelector<HTMLElement>('[data-pad="' + k + '"]')
  pad?.animate?.(
    [
      { filter: 'brightness(1.8)', transform: 'translateY(2px)' },
      { filter: 'brightness(1)', transform: 'translateY(0)' },
    ],
    { duration: 130 },
  )
}
function depart(q: number) {
  mode = 'play'
  audio.conversation(false)
  audio.setDrums(run.rhythm)
  if (q === 2) audio.music(21, 17, 0.74)
  if (q === 4) audio.music(0, 80, 0.72)
  clear()
  snap = true
  say(encounters[q].after)
  toast(t(...tokens[q]) + t(' delivered', ' 已送达') + '  ·  ' + (q + 1) + '/5')
  screen()
}
function panel() {
  const row = (s: string) => '<div class="row">' + s + '</div>'
  if (mode === 'talk') {
    const q = run.quest,
      e = encounters[q],
      l = run.lesson
    const busy = l.phase === 'listen' || l.phase === 'drum'
    return (
      '<article class="recital part' +
      q +
      ' ' +
      l.phase +
      '">' +
      '<header><small>' +
      t(...stages[q]) +
      '　/　' +
      t(...tokens[q]) +
      '</small>' +
      '<h2>' +
      t(...e.title) +
      '</h2></header>' +
      '<p class="spoken">' +
      caption(e.line) +
      '</p><section class="instrument">' +
      challenge(l, touch()) +
      '</section><div class="extras">' +
      (busy ? '' : btn('speak', t('↻ Voice', '↻ 重听法语'), 'link')) +
      sound() +
      lang() +
      '</div></article>'
    )
  }
  if (mode === 'map') {
    const list = errands
      .map(
        (a, i) =>
          '<li class="' +
          (i === Math.min(5, run.quest) ? 'active' : i < run.quest ? 'finished' : '') +
          '"><strong>' +
          (i < Math.min(5, run.quest) ? '✓ ' : i === Math.min(5, run.quest) ? '◆ ' : '◇ ') +
          t(...stages[i]) +
          '</strong><span>' +
          t(...a) +
          '</span></li>',
      )
      .join('')
    return (
      '<article><div><small>STRASBOURG　 /　 ' +
      t('PAUSED', '已停表') +
      '</small><h2>' +
      t('The night route', '夜行地图') +
      '</h2><canvas id="large" width="540" height="522"></canvas><p class="credit">' +
      t('● You　◆ Goal　● Red patrol', '白点是你　◆ 目标　红点是巡夜人') +
      '</p></div><div><small>' +
      t('NEXT', '下一站') +
      '　/　' +
      destination(run) +
      '</small><ol>' +
      list +
      '</ol><div class="credit">' +
      t(
        'Optional · Follow the turquoise markers to bring three kittens home. +15s each.',
        '支线 · 循着猫叫找地图上的青色猫头。每送一只幼猫回家，加 15 秒。',
      ) +
      ' (' +
      run.family +
      '/3)</div>' +
      row(
        btn('map', t('Resume', '继续'), 'main') +
          (run.z <= returns[run.quest].z ? btn('return', t('Back to crossing', '回到当前路口')) : '') +
          lang(),
      ) +
      '</div></article>'
    )
  }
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
      t(...opening) +
      '</p>' +
      row(
        btn('start', t('Take to the roofs', '跃上屋顶'), 'main') +
          btn('test', t('▶ La Marseillaise', '▶ 试听《马赛曲》')),
      ) +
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
        ? run.family === 3
          ? t('A family in chorus', '阁楼里的小小合唱团')
          : t('A city in chorus', '全城的合奏')
        : t('The candle went out', '烛火熄灭了')) +
      '</h2><p>' +
      (run.won
        ? t(
            'Rouget sets down the first notes of the War Song for the Army of the Rhine. The world will call it La Marseillaise.',
            '鲁热写下了《莱茵军战歌》开头的音符。后来，世界记住了它的另一个名字——《马赛曲》。',
          )
        : caption(voices.out)) +
      '</p><p class="stat">' +
      t('Errands ', '送达 ') +
      Math.min(5, run.quest) +
      '/5　 ·　' +
      t('Kittens ', '幼猫 ') +
      run.family +
      '/3　 ·　' +
      t('Drum ', '鼓点 ') +
      run.drumScore +
      '/12　 ·　' +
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
          (run.won ? btn('voices', t('French voices', '法语台词回听')) : '') +
          (run.won ? btn('replay', t('Full recording', '播放全曲')) : ''),
      ) +
      row(lang() + sound() + chapters()) +
      '<div class="credit">La Marseillaise · United States Navy Band</div>' +
      '</article>'
    )
  if (mode === 'voices') {
    const lines = [
      voices.intro,
      ...encounters.flatMap((e, i) => [pickup[i], e.line, e.after]),
      voices.singing,
      voices.few,
      voices.all,
      voices.out,
    ]
    return (
      '<article><header><small>STRASBOURG　·　1792</small>' +
      lang() +
      sound() +
      btn('back', t('Back', '返回')) +
      '</header>' +
      '<h2>' +
      t('Voices of Strasbourg', '斯特拉斯堡的声音') +
      '</h2><p class="credit">Français　 /　 PowerPack SeedAudio 1.5</p>' +
      lines
        .map((line, i) => {
          const actor = encounters.find((e) => e.line === line || e.after === line)
          return (
            '<button class="track" data-voice="' +
            Object.values(voices).indexOf(line) +
            '"><b>▶ ' +
            String(i + 1).padStart(2, '0') +
            '</b><span><small>' +
            (actor ? t(...actor.title) : t('Narrator', '旁白')) +
            '</small>' +
            caption(line) +
            '</span></button>'
          )
        })
        .join('') +
      '</article>'
    )
  }
  if (mode === 'archive') {
    const [title, body, label] = lore[slide]
    return (
      '<article><img src="' +
      (plates[slide] || picture('/rouget/' + slide + '.webp')) +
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
  if (mode === 'map') drawMap($('large') as HTMLCanvasElement, run)
  $('panel').hidden = !$('panel').innerHTML
  $('tools').innerHTML =
    mode === 'play'
      ? btn('view', viewName()) + btn('pause', t('Pause', '暂停'))
      : mode === 'attic'
        ? btn('skip', t('Skip', '跳过'))
        : ''
  $('hud').hidden = mode !== 'play'
  $('whiskers').hidden = mode !== 'play' || !first
  if (lastLine) $('sub').innerHTML = caption(lastLine)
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
  say(voices.intro)
}
function advance(n: number) {
  slide = (slide + n + lore.length) % lore.length
  screen()
}
// Judge on contact. Keyboard-generated clicks still work with assistive input.
document.addEventListener('pointerdown', (e) => {
  const pad = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-pad]')
  if (!pad || pad.disabled || e.button !== 0 || run.quest !== 0) return
  e.preventDefault()
  play(Number(pad.dataset.pad))
})
document.addEventListener('click', (e) => {
  const pad = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-pad]')
  if (pad) {
    if (!pad.disabled && (run.quest !== 0 || e.detail === 0)) play(Number(pad.dataset.pad))
    return
  }
  const line = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-voice]')
  if (line && mode === 'voices') {
    if (audio.muted) {
      audio.mute(false)
      $('panel').querySelector('[data-do=sound]')!.textContent = t('Sound on', '有声')
    }
    $('panel').querySelector('.track.active')?.classList.remove('active')
    line.classList.add('active')
    audio.speak(Object.values(voices)[Number(line.dataset.voice)])
    return
  }
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-do]')
  if (!b) return
  switch (b.dataset.do) {
    case 'start':
    case 'restart':
      start()
      return
    case 'map':
      openMap()
      return
    case 'return':
      if (mode === 'map' && run.z <= returns[run.quest].z) {
        run.retrace()
        snap = true
        openMap()
      }
      return
    case 'speak':
      if (mode === 'talk') {
        audio.mute(false)
        audio.speak(encounters[run.quest].line)
        screen()
      }
      return
    case 'slow':
      beginLesson(true)
      return
    case 'begin':
      beginLesson(false)
      return
    case 'accept':
      acceptDrums()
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
      audio.mute(false)
      audio.music()
      screen()
      return
    case 'sound':
      audio.mute(!audio.muted)
      break
    case 'test':
      audio.init()
      audio.mute(false)
      audio.music(0, 21)
      break
    case 'voices':
      audio.stopScore()
      audio.silence()
      mode = 'voices'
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
      audio.silence()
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
    case 'talk':
      mode = 'talk'
      subLeft = toastLeft = 0
      snap = true
      clear()
      audio.conversation(true)
      audio.speak(encounters[run.quest].line)
      screen()
      break
    case 'mew':
      audio.meow()
      toast(t('Mew! A turquoise kitten mark nearby', '喵！附近有幼猫 · 看地图上的青色猫头'), 2.8)
      break
    case 'rescue':
      audio.chime()
      toast(t('Kitten home ', '幼猫回家 ') + run.family + '/3  ·  +15s', 2.1)
      break
    case 'dog':
      audio.bark()
      break
    case 'voice':
      audio.note(4, [0, 1, 2, 1][run.quest - 6])
      toast(t('Voices joined  ', '合唱汇入  ') + (run.quest - 5) + '/4')
      break
    case 'attic':
      mode = 'attic'
      clear()
      finale = 0
      first = false
      toastLeft = 0
      cinema = audio.opening()
      say(voices.singing)
      snap = true
      screen()
      break
    case 'out':
      mode = 'end'
      clear()
      audio.stopScore()
      say(voices.out)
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
  for (const { skin, animate, halo, p, i } of litter) {
    halo.visible = !inside && !title && !r.rescued[i] && Math.abs(r.z - p.z) < 30
    skin.visible = inside ? r.rescued[i] : halo.visible
    if (!skin.visible) continue
    if (inside) {
      skin.position.set(78.39 + i * 0.32, 20.944, 0.9 + (i % 2) * 0.2)
      skin.rotation.set(0, -2.15 + 0.47 * (i - 1), 0)
      skin.scale.setScalar(0.53)
    } else {
      skin.scale.setScalar(0.79)
      skin.position.set(p.x, p.y + 0.02, p.z)
      skin.rotation.set(0, Math.atan2(p.x - r.x, p.z - r.z), 0)
      halo.rotation.set(-Math.PI / 2, 0, angle(p.x, p.z), 'ZXY')
      halo.scale.setScalar(1 + 0.13 * Math.sin(now * 5))
    }
    animate.update(dt * (1 + i * 0.17))
  }
  cat.root.visible = title || inside || !first || mode === 'talk'
  cat.carry.forEach((g, k) => (g.visible = r.bag[k] && r.quest === k && !inside))
  cat.root.scale.setScalar(inside ? 1 : 1.21)
  if (title || inside) cat.play('idle')
  else if (r.climbing) cat.play('climb', 1.65)
  else if (jumping) cat.play('jump')
  else if (now - lastLand < 0.095) cat.play('crouch')
  // A four-beat walk while she picks her way along, a gallop once she is moving.
  // Each clip's rate follows her ground speed so the paws do not skate.
  else if (r.speed > 1.25) cat.play('run', Math.max(0.9, r.speed / 3.4))
  else if (r.speed > 0.28) cat.play('walk', Math.max(0.8, r.speed / 0.42))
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
    const pan = Math.min(1, finale / 11)
    // Frame both ends of the desk on narrow screens without raising the lens through the ceiling.
    const width = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
    const distance = Math.min(11, Math.max(3.46 + pan * 0.75, 0.96 + (3.72 + pan * 0.24) / width))
    eye.set(narrow ? 79.98 : 80.77 - 0.88 * pan, narrow ? 22.12 + pan * 0.15 : 21.77 + pan * 0.29, distance)
    target.set(narrow ? 79.96 : 80.18 + shift, narrow ? 21.35 : 21.23, 0.31)
  } else if (mode === 'talk') {
    const p = r.target
    const a = Math.atan2(r.x - p.x, r.z - p.z) + 0.85,
      back = narrow ? 5.35 : 3.36
    eye.set(p.x + Math.sin(a) * back, p.y + 1.52, p.z + Math.cos(a) * back)
    const side = narrow ? -0.89 : -1.42
    target.set(
      p.x + Math.cos(a) * side,
      p.y + (narrow ? (innerHeight < 735 ? -1.66 : -0.76) : 0.9),
      p.z - Math.sin(a) * side,
    )
  } else if (first) {
    eye.set(r.x, Math.max(r.y + 0.52, baseY + 0.61), r.z - 0.24)
    target.set(r.x + r.vx * 0.095, eye.y - 0.76, r.z - 6)
  } else {
    const reverse = r.vz > 0.3 || r.z < r.target.z - 1.6
    const side = Math.abs(r.vx) > 1.8
    const back = (narrow ? 4.42 : 3.07) + (reverse ? 3 : side ? 1.3 : 0)
    const rise = (narrow ? 2.94 : 1.94) + (reverse ? 3 : side ? 1.75 : 0)
    eye.set(r.x - r.vx * 0.062, baseY + rise + Math.max(0, r.y - baseY) * 0.44, r.z + back)
    target.set(r.x + r.vx * 0.18, baseY + 0.05, r.z - (reverse ? -1.5 : narrow ? 2.25 : 2.7))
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
    if (finale >= 6 && finale - dt < 6 && run.family) {
      audio.meow()
      say(run.family === 3 ? voices.all : voices.few)
    }
    if (finale > Math.min(13, cinema) + 0.6) {
      mode = 'end'
      screen()
    }
  }
  if (mode === 'talk') {
    const t = audio.now()
    if (run.lesson.tick(t)) screen()
    paintChallenge($('panel'), run.lesson, t)
  }
  const display = mode === 'play' || mode === 'attic'
  $('sub').classList.toggle('on', display && subLeft > 0)
  $('toast').classList.toggle('on', mode === 'play' && toastLeft > 0)
  const dawn = Math.min(1, Math.max(0, (-run.z - 190) / 232))
  ambient.intensity = finale >= 0 ? 1.55 : 1.28 + dawn * 0.48
  moon.color.set(0xc6ccff).lerp(sunrise, finale >= 0 ? 1 : dawn)
  moon.intensity = finale >= 0 ? 1.8 : 1.53 + dawn * 0.43
  fog.color.setRGB(0.085 + dawn * 0.15, 0.084 + dawn * 0.051, 0.17 + dawn * 0.014)
  town.attic.userData.light.intensity = 4 + run.clock * 0.041 + Math.sin(now * 11)
  if (town.glows.length)
    (town.glows[0].material as T.MeshBasicMaterial).opacity = 0.22 + 0.62 * Math.exp(-(beat % 1) * 6)
  street.update(run, now, beat, finale, mode === 'title')
  pose(dt)
  cameraStep(dt)
  town.update(now, beat, camera)
  hud()
}
let before = performance.now()
function frame(tick: number) {
  const dt = Math.max(0, Math.min(0.1, (tick - before) / 1000))
  before = tick
  if (mode !== 'pause' && mode !== 'map' && !document.hidden) {
    update(dt)
    ink.render(scene, camera, quick)
  }
  requestAnimationFrame(frame)
}
function limitResolution() {
  renderer.setPixelRatio(Math.min(quick ? 1 : devicePixelRatio, Math.max(1, Math.sqrt(2150000 / (innerWidth * innerHeight))), 1.75))
}
limitResolution()
addEventListener('resize', () => {
  limitResolution()
  snap = true
  if (mode === 'title' || mode === 'map' || mode === 'talk') screen()
})
screen()
update(0)
ink.render(scene, camera, quick)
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
