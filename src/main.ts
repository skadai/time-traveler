import {TrailChoice, forkAt, forkScenery, steerTrail, chooseTrail} from './world/fork'
import {direction, label, recordDirection, stickDirection} from './player/aerial'
import {introSnow} from './world/intro-snow'
import { language, restoreLanguage, t } from './core/language'
import { bindLanguage, translateMenu, translatePage } from './ui/language'
import { addNavigation, navigationSolids } from './world/navigation'
import { createSkier, iceSlip, moveTips } from './player/skier'
import { collideBody } from './player/encounters'
import { deflectFromProps } from './player/deflect'
import { createClosePassJudge } from './player/close-pass'
import { RULES, type PackItemId } from './core/state'
import { showPrologue } from './ui/prologue'
import { createDelivery } from './world/delivery'
import { DIALOGUE, survivorCountFor } from './story/script'
import { Vector3 } from 'three'
import { createScene } from './core/scene'
import { setupTouch } from './player/touch'
import { setupSettings } from './ui/settings'
import { actionHint, advance, startRun } from './player/motion'
import { createRenderPipeline } from './render/pipeline'
import { actAt, environmentAt } from './story/acts'
import { createStory } from './story'
import { LENGTH, centerAt, elevation, stormWarning } from './world/course'
import { createLandmarks } from './world/landmarks'
import { createWildlife } from './world/wildlife'
import { addCourse } from './world/terrain'
import { requestedShot } from './dev/shots'
import './player/graybox.css'
import { thumbControls } from './core/thumb'
import { ARCHIVE_ENTRIES } from './story/archive'

const byId = (id: string) => document.getElementById(id)!
function launch() {
  const canvas = byId('world') as HTMLCanvasElement
  const { scene, camera, renderer } = createScene(canvas)
  const pipeline = createRenderPipeline(renderer)
  const skiTips = addCourse(scene, camera)
  const updateFlags = addNavigation(scene)
  const skier = createSkier()
  scene.add(skier.root)
  const wildlife = createWildlife(scene)
  const landmarks = createLandmarks(scene)
  const trail=new TrailChoice(), blackTent=forkScenery(scene), snow=introSnow(scene)
  let lastStick='',searchTime=0,searchStart=0,pan=0
  let lastPrompt: string | null = null
  const closePass = createClosePassJudge()
  const state = startRun()
  const story = createStory()
  const delivery = createDelivery(camera)
  story.deferDeliveryEnd(true)
  const preferences = setupSettings(camera, story.audio, pipeline)
  story.ui.setHudVisible(false)
  type Mode = 'fork' | 'search' | 'ready' | 'running' | 'paused' | 'delivering' | 'finished'
  let mode: Mode = 'ready'
  const keys = new Set<string>()
  let jump = false
  let previous = 0
  let accumulator = 0
  let calmStormTimer = 0
  let rationSprintTimer = 0
  const step = 1 / 120
  const wind = new Vector3()
  const panel = document.querySelector<HTMLElement>('.panel')!
  const action = byId('action')
  const hud = byId('hud')
  const feedback = byId('feedback')
  const distance = byId('distance')
  const speed = byId('speed')
  const act = byId('act')
  const bar = byId('progress')
  const controls = new Set(['KeyW', 'ArrowUp', 'KeyA', 'KeyD', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'])
  const header = document.querySelector<HTMLElement>('#interface header')!

  const touch = setupTouch(canvas, () => { jump = true })
  const thumbs = thumbControls({
    ski:true, jump:()=>{jump=true},pause:paused=>setMode(paused?'paused':'running'),
    pages:bag=>{
      if(!bag)return [
        {title:t('On the trail','滑行要领'),body:t('Steer with the left thumb. Push up for speed and pull down to brake. Tap Jump at the lip. In the air try ↑↑, ↓↓, ←→, →→, ↑↓ or ←↑ on the stick or keys.','左拇指左右转向，上推加速，下拉减速。在坡顶点跳跃，腾空后拨摇杆或按方向键，试试 ↑↑ 展翅、↓↓ 抱膝、←→ 交叉、→→ 侧翻、↑↓ 双周、←↑ 螺旋。')},
        ...ARCHIVE_ENTRIES.map(e=>({title:e.name[language],body:e.role[language]+' · '+e.bio[language]}))
      ]
      const s=story.state.snapshot
      const list=[
        ['photo',t('Team photo','探险队合影'),t('Restore stamina · +18 warmth · +5 s','回满体力，保暖 +18，时间 +5 秒')],
        ['fuel',t('Stove','煤油暖炉'),s.supplies>5?t('Warmth +28 · costs 5 supplies','保暖 +28，消耗 5% 补给'):t('Requires over 5% supplies','需要超过 5% 补给')],
        ['watch',t('Pocket watch','怀表'),t('Calm wind for 6 s · +12 s','风停 6 秒，时间 +12 秒')],
        ['ration',t('Hot ration','热口粮'),t('8 s sprint · warmth +14 · +6 s','冲刺 8 秒，保暖 +14，时间 +6 秒')]
      ] as const
      const entries=list.flatMap(([id,title,body])=>{
        const item=s.inventory[id]
        if(!item.count&&!item.used)return []
        const spent=id==='photo'||id==='watch'?item.used:!item.count
        return [{title,body:spent?t('Already used','已经使用'):body,icon:id,action:t('Use','使用'),
          use:spent||(id==='fuel'&&s.supplies<=5)?undefined:()=>usePackItem(id)}]
      })
      return entries.length?entries:[{title:t('Pack is empty','行囊还空着'),body:t('Ski close to a supply cache to pick it up. Stop beside the dog to help.','贴近雪道上的物品就能拾取。滑到雪橇犬身边可以帮它解绳。'),icon:'bag'}]
    }
  })
  const runControls = byId('run-controls')
  const pauseButton = byId('pause')
  const viewButton = byId('switch-view')
  const touchPad = byId('touch-pad')
  const power = byId('power')
  const settingsPanel = byId('settings') as HTMLDetailsElement
  document.body.dataset.mode = mode
  pauseButton.addEventListener('click', () => setMode('paused'))

  bindLanguage(() => {
    preferences.refresh()
    story.ui.refreshLanguage()
    story.ui.update(story.state.snapshot)
    lastPrompt = null
  })

  function setMode(next: Mode) {
    mode = next
    document.body.dataset.mode = mode
    touch.enable(mode === 'running')
    thumbs.update(mode==='running')
    touchPad.hidden = runControls.hidden = mode !== 'running'
    settingsPanel.open = false
    story.audio.setPaused(mode === 'paused')
    keys.clear()
    jump = false
    accumulator = 0
    previous = 0
    panel.hidden = mode !== 'paused' && mode !== 'ready'
    hud.hidden = mode !== 'running'
    header.hidden = mode !== 'ready'
    story.ui.setHudVisible(mode === 'running' || mode === 'paused')
    if (mode === 'paused') {
      translateMenu(true)
      action.focus({ preventScroll: true })
    }
  }

  byId('listen').addEventListener('click', () => {
    const volume = byId('volume') as HTMLInputElement
    if (!volume.valueAsNumber) {
      volume.value = '80'
      volume.dispatchEvent(new Event('input'))
    }
    story.audio.setMuted(false)
    story.audio.start()
    story.audio.pickup()
  })
  action.addEventListener('click', () => {
    if (story.state.snapshot.phase !== 'intro') return setMode('running')
    // Unlock Web Audio with the start gesture, before the first spoken card.
    story.audio.start()
    byId('interface').inert = true
    showPrologue(story.audio, () => {
      byId('interface').inert = false
      story.start()
      setMode('running')
    })
  })
  function usePackItem(id: PackItemId) {
    if (mode !== 'running' || story.state.snapshot.phase !== 'playing') return
    const slot = story.state.snapshot.inventory[id]
    if (!slot || slot.count <= 0) return
    if ((id === 'photo' || id === 'watch') && slot.used) return
    if (id === 'fuel' && story.state.snapshot.supplies <= 5) {
      story.ui.toast(t('Not enough supplies (needs >5% to light stove)', '剩余补给不足 5%，无法点燃暖炉'))
      return
    }
    story.state.emit('useItem', { id })
    if (id === 'photo') {
      state.energy = 1
      state.exhausted = false
      story.audio.pickup()
      story.ui.toast(t('Team photo · Warmth +18% · +5 s · Full stamina', '凝望合影 · 保暖 +18% · +5 秒 · 体力回满'))
    } else if (id === 'fuel') {
      story.audio.pickup()
      story.ui.toast(t('Stove warmed hands · Warmth +28% · Supplies −5%', '点燃便携暖炉 · 保暖 +28% · 消耗 5% 燃料'))
    } else if (id === 'watch') {
      calmStormTimer = 6
      story.audio.timeStop()
      story.ui.toast(t('Waterloo watch · +12 s · Wind calmed 6 s', '拨回怀表 · 时间 +12 秒 · 暴风雪暂息 6 秒'))
    } else if (id === 'ration') {
      rationSprintTimer = 8
      state.energy = 1
      state.exhausted = false
      story.audio.pickup()
      story.ui.toast(t('Hot rations · 8 s sprint boost · Warmth +14% · +6 s', '分食热口粮 · 8 秒免耗冲刺 · 保暖 +14% · +6 秒'))
    }
    story.ui.update(story.state.snapshot)
  }
  story.ui.onUseItem = usePackItem

  // "Try again" on the ending screen: fresh run straight away
  story.setRetryHandler(() => {
    skier.reset()
    wildlife.reset()
    delivery.reset()
    landmarks.reset()
    trail.reset();blackTent.visible=false;landmarks.tent.visible=true;lastStick='';searchTime=searchStart=0
    closePass.reset()
    lastPrompt = null
    calmStormTimer = 0
    rationSprintTimer = 0
    Object.assign(state, startRun(), { lastHit: undefined })
    story.start()
    setMode('running')
  })
  story.state.on('deliver', () => {
    landmarks.openTent()
    story.audio.settle(true)
    setMode('delivering')
    const rescued = survivorCountFor(story.state.snapshot.supplies)
    delivery.start(preferences.motion, () => story.ui.showLines(DIALOGUE['arrive.tentFlap']), () => story.finishDelivery(), rescued)
  })
  story.state.on('end', () => setMode('finished'))
  if (import.meta.env.DEV) Object.assign(window, { __game: { ski: state, story, trail, blackTent, landmarks } }) // test hook, dev only
  // dev only: ?shot=<name> freezes the camera at a concept-art pose (src/dev/shots.ts)
  const shot = import.meta.env.DEV ? requestedShot() : undefined
  if (shot) {
    story.start()
    setMode('running')
    Object.assign(state, { distance: shot.distance, x: shot.x, speed: 0 })
  }
  window.addEventListener('keydown', e => {
    if (mode === 'running' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if(direction[e.code])recordDirection(state,direction[e.code])
      if (e.code === 'KeyV') { viewButton.click(); return }
      if (e.code === 'Digit1') { usePackItem('photo'); return }
      if (e.code === 'Digit2') { usePackItem('fuel'); return }
      if (e.code === 'Digit3') { usePackItem('watch'); return }
      if (e.code === 'Digit4') { usePackItem('ration'); return }
    }
    if (e.code === 'Escape' && !e.repeat && (mode === 'running' || mode === 'paused')) {
      setMode(mode === 'running' ? 'paused' : 'running')
      return
    }
    if (mode !== 'running' || !controls.has(e.code)) return
    e.preventDefault()
    if (e.code === 'Space' && !e.repeat) jump = true
    keys.add(e.code)
  })
  window.addEventListener('keyup', e => keys.delete(e.code))
  const pause = () => { if (mode === 'running') setMode('paused') }
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

  if (!shot) action.focus({ preventScroll: true })

  function fall(reason: keyof typeof RULES.fallSupplies, label: string) {
    const seconds = reason === 'ice' ? RULES.iceTime : reason === 'crevasse' ? RULES.respawnTime : RULES.fallTime
    story.state.emit('fall', { reason })
    story.ui.toast(label + '  −' + seconds + t(' s · Warmth −', ' 秒 · 保暖 −') + RULES.fallWarmth
      + t('% · Supplies −', '% · 补给 −') + RULES.fallSupplies[reason] + '%')
  }

  renderer.setAnimationLoop(time => {
    if(mode==='running'){
      const i=story.state.snapshot.inventory
      thumbs.update(true,'',Number(i.photo.count>0&&!i.photo.used)+Number(i.watch.count>0&&!i.watch.used)+i.fuel.count+i.ration.count)
    }
    const frameTime = previous && !document.hidden ? Math.min(0.25, (time - previous) / 1000) : 0
    const dt = Math.min(0.05, frameTime)
    previous = time
    if(mode==='search'){
      // The empty camp is a separate ending. Never let the normal tent trigger run.
      searchTime=Math.min(4,searchTime+frameTime)
      const s=story.state.snapshot
      s.timeLeft=Math.max(0,searchStart*(1-searchTime/4))
      story.ui.update(s)
      if(searchTime>=4)story.state.emit('end',{reason:'lost'})
    }
    const env = environmentAt(state.distance / LENGTH)
    if (mode === 'running' && !shot) {
      if (calmStormTimer > 0) calmStormTimer = Math.max(0, calmStormTimer - dt)
      if (rationSprintTimer > 0) {
        rationSprintTimer = Math.max(0, rationSprintTimer - dt)
        state.energy = 1
        state.exhausted = false
      }
    }
    const stormScale = calmStormTimer > 0 ? 0.38 : 1
    const effectiveWhiteout = env.whiteout * stormScale
    const crosswind = env.windStrength * stormScale * Math.sin(state.distance / 52)
    if (mode === 'running' && !shot) {
      const encounter = landmarks.update({ distance: state.distance, x: state.x, dt }, id => story.director.collect(id))
      if(trail.meet(state.distance,state.x,landmarks.walker)) story.ui.toast(trail.instruction())
      if(trail.clue&&state.distance<1152)encounter.prompt=trail.instruction()
      else if(!trail.clue&&state.distance>1088&&state.distance<1122)encounter.prompt=t('Approach the traveller on the left','靠近左侧旅人，寻找线索')
      if (encounter.prompt !== lastPrompt) {
        lastPrompt = encounter.prompt
        story.ui.showPrompt(lastPrompt)
      }
      if (encounter.holding) {
        state.speed = 0
        state.sideways = 0
        accumulator = 0
        jump = false
      } else accumulator += frameTime
      const keyboardSteer = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
      const steer = keyboardSteer || thumbs.axis.x || touch.state.steer
      const stick=stickDirection(thumbs.axis.x,thumbs.axis.push,thumbs.axis.brake)
      if(stick!==lastStick)recordDirection(state,stick)
      lastStick=stick
      wildlife.update(state.distance, state.x, dt)
      while (accumulator >= step && story.state.snapshot.phase === 'playing') {
        const wasAirborne = state.altitude > 0
        const event = advance(state, { steer, push: keys.has('KeyW') || keys.has('ArrowUp') || touch.state.push || thumbs.axis.push || rationSprintTimer > 0, brake: keys.has('KeyS') || keys.has('ArrowDown') || touch.state.brake || thumbs.axis.brake, jump }, step, crosswind)
        if(!trail.chosen && state.distance>=forkAt){
          setMode('fork')
          chooseTrail(trail,side=>{
            trail.chosen=side
            story.state.emptyCamp=trail.lost
            blackTent.visible=trail.lost;landmarks.tent.visible=!trail.lost
            setMode('running')
          })
          break
        }
        if(trail.chosen)steerTrail(state,trail.chosen)
        if (!event) {
          deflectFromProps(state, navigationSolids)
          deflectFromProps(state, landmarks.solids)
        }
        const contact = !event && (collideBody(state, 'walker', landmarks.walker) || wildlife.collide(state))
        if (contact) {
          window.dispatchEvent(new CustomEvent('ski:impact', { detail: 'heavyHit' }))
          const name = { walker: t('the traveller', '行人'), penguin: t('a penguin', '企鹅'), seal: t('a seal', '海豹') }[contact]
          fall('crash', t('Hit ' + name, '撞上' + name))
        }
        if (wasAirborne !== (state.altitude > 0)) {
          const type = wasAirborne ? 'ski:land' : 'ski:takeoff'
          window.dispatchEvent(new CustomEvent(type, { detail: { speed: state.speed, ramp: state.rampFlight } }))
        }
        if (wasAirborne && !state.altitude && (state.flipTime||state.shape) && !event && story.state.snapshot.phase === 'playing') {
          const combo = state.twistTime > 0 || !!state.shape
          story.state.emit('cleanFlip', { combo })
          const bonus = combo ? RULES.comboBonus : RULES.flipBonus
          story.ui.toast((state.shape?label(state.shape):combo ? t('Flip + 360°', '翻滚接转体') : t('Clean flip', '翻滚落地')) + '  +' + bonus + t(' s',' 秒'))
        }
        if (event) {
          window.dispatchEvent(new CustomEvent('ski:impact', { detail: event }))
          if (event === 'lightHit') {
            story.state.emit('hit', { severity: 'light' })
            story.ui.toast(t('Impact · Supplies −','碰撞 · 补给 −') + RULES.hitSupplies.light + '%')
          } else if (event === 'heavyHit') fall('crash', t('Crash','撞倒'))
          else if (event === 'iceFall') fall('ice', t('Slipped on ice','蓝冰滑倒'))
          else if (event === 'badLanding') fall('landing', t('Late spin','转体过晚'))
          else {
            story.audio.crack()
            story.ui.toast(t('Fell into a crevasse!', '坠入冰缝！'))
            story.state.emit('fall', { reason: 'crevasse' })
          }
        }
        if (closePass.update(state) && story.state.snapshot.phase === 'playing') {
          story.state.emit('nearMiss', {})
          story.ui.toast(t('Close pass  +' + RULES.closePassBonus + ' s', '擦身而过  +' + RULES.closePassBonus + ' 秒'))
          window.dispatchEvent(new CustomEvent('ski:near-miss', { detail: { seconds: RULES.closePassBonus } }))
        }
        // final approach: slow from skiing to walking pace once the tent is in sight
        if (state.distance >= LENGTH * .97) {
          // cap speed by distance to the tent: glide in over ~10 s, last metres at walking pace
          const remaining = LENGTH - state.distance
          if (remaining < 30) state.x *= Math.exp(-step * 1.4)
          state.speed = remaining <= 0 ? 0 : Math.min(state.speed, Math.max(1.8, remaining * 0.35))
        }
        // easing to a stop on an item the skier chose to ski over
        if (encounter.speedCap !== undefined) state.speed = Math.min(state.speed, encounter.speedCap)
        jump = false
        accumulator -= step
      }
      const braking = keys.has('KeyS') || keys.has('ArrowDown') || touch.state.brake || thumbs.axis.brake
      story.audio.setCarve(Math.abs(steer) * 0.85 + (braking ? 0.7 : 0))
      if(trail.lost&&state.distance>=LENGTH&&story.state.snapshot.phase==='playing'){
        searchStart=story.state.snapshot.timeLeft
        story.state.snapshot.progress=1;state.speed=0;state.x=0;state.altitude=0
        setMode('search')
        story.ui.setHudVisible(true)
        story.ui.stopLines()
        story.ui.showPrompt(t('An empty black tent. You search the snow…','黑帐篷里空无一人。你在雪中寻找足迹……'))
      }else if(document.body.dataset.mode==='running')story.update(frameTime, state.distance / LENGTH, state.speed, state.altitude > 0.03)
    }
    const progress = state.distance / LENGTH
    const currentAct = actAt(progress)
    const isBraking = mode === 'running' && (keys.has('KeyS') || keys.has('ArrowDown') || touch.state.brake || thumbs.axis.brake)
    const follow = preferences.thirdPerson && !shot && (mode === 'running' || mode === 'paused' || mode === 'fork' || mode === 'ready')
    skiTips.visible = !follow && mode !== 'delivering'
    skier.root.visible = follow
    if (follow) {
      skier.update(camera, state, mode === 'running' ? dt : 0, isBraking, preferences.motion)
    } else {
      const x = centerAt(state.distance) + state.x
      moveTips(skiTips, state, isBraking, preferences.motion)
      const slip = preferences.motion ? iceSlip(state) : 0
      camera.position.set(x, elevation(x, state.distance) + 1.65 + state.altitude - slip*.63, -state.distance)
      const lean = preferences.motion ? state.sideways : 0
      camera.rotation.set(shot?.pitch ?? -0.09, (shot?.yaw ?? -(centerAt(state.distance + 1) - centerAt(state.distance))) - lean * 0.009, -lean * 0.004 + slip*.19, 'YXZ')
    }
    const inIntro=!byId('prologue').hidden
    if(inIntro){
      pan+=dt
      const x=centerAt(0)-2.1+Math.min(1.7,pan*.14)
      const h=elevation(x,0)
      camera.position.set(x+1.8,h+2.4,5.4-Math.min(3.8,pan*.26))
      camera.lookAt(-2.4+pan*.1,h+1,-8)
      skier.root.visible=skiTips.visible=false
    }else if(mode==='search'||(mode==='finished'&&trail.lost&&searchTime>0)){
      const x=centerAt(LENGTH),h=elevation(x,LENGTH)
      camera.position.set(x+1.8-searchTime*.32,h+1.7,-LENGTH+3.6-searchTime*.48)
      camera.lookAt(x,h+1.96,-LENGTH-5)
      skier.root.visible=skiTips.visible=false
    }else if(!follow){
      camera.rotation.x+=Math.atan2(elevation(centerAt(state.distance+12),state.distance+12,false)-elevation(centerAt(state.distance),state.distance,false),12)*.85
    }
    snow(inIntro||mode==='search',camera,dt)
    const signal = isBraking ? t('Braking','减速') : state.exhausted ? t('Recovering','恢复体力')
      : state.drive > .3 ? t('Power stride','蹬地加速') : state.surface === 'powder' ? t('Deep snow','深雪')
      : state.surface === 'crate' || state.surface === 'ridge' ? t('Impact','碰撞') : ''
    const cue = actionHint(state, document.documentElement.classList.contains('touch-input')) || stormWarning(state.distance) || signal
    if (feedback.textContent !== cue) feedback.textContent = cue
    power.style.transform = 'scaleX(' + state.energy + ')'
    power.classList.toggle('depleted', state.exhausted)
    speed.textContent = Math.round(state.speed * 3.6) + t(' km/h', ' 公里/时')
    distance.hidden = true // the story HUD shows distance
    act.textContent = currentAct.title[language]
    bar.style.transform = 'scaleX(' + progress + ')'
    updateFlags(mode === 'running' && !shot ? dt : 0, state.distance)
    wind.set(state.wind, 0, 0)
    if (delivery.render(frameTime, renderer)) return
    pipeline.render(scene, { dt: mode === 'running' || mode === 'search' || mode === 'ready' ? dt : 0, camera, progress, actIndex: currentAct.index, windVec: wind,
      // Keep snow cutscenes out of the depth/normal post-process on mobile GPUs.
      directScene: inIntro || mode === 'search',
      whiteout: effectiveWhiteout, speed: state.speed, lateralVel: state.sideways, altitude: state.altitude,
      sprayOrigin: follow ? skier.sprayOrigin : undefined, braking: isBraking, surface: state.surface, motionComfort: preferences.motion })
  })
}

restoreLanguage()
translatePage()
try { launch() } catch (error) {
  byId('world').hidden = true
  byId('interface').hidden = true
  byId('error').hidden = false
  console.error(error)
}

document.querySelector('#arrival')?.remove()
byId('interface').inert=false
