// One-call integration for the main loop:
//   const story = createStory()
//   story.start()                                   // after the intro / first input
//   story.update(dt, progress, speedMps)            // every frame
//   if (story.interact()) ...                       // on E key
//   ctx.actIndex / ctx.whiteout / wind from story.env
// Gameplay reports hits/falls through `story.state.emit(...)`.

import { language, t } from '../core/language'
import { state } from '../core/state'
import { Overlay } from '../ui/overlay'
import { Director } from './director'
import { ACTS, environmentAt, type Environment } from './acts'
import { pickEnding } from './script'
import { Mixer } from '../audio/mixer'

export function createStory(parent: HTMLElement = document.body) {
  const audio = new Mixer()
  const ui = new Overlay(parent, audio)
  const director = new Director(state, ui)
  let env: Environment = environmentAt(0)
  let arrived = false
  let delivered = false
  state.on('hit', (e) => audio.thud(e.severity === 'heavy'))
  state.on('fall', () => audio.thud(true))
  state.on('deliver', () => (delivered = true))
  state.on('dogCache', () => { audio.bark(); audio.pickup() })
  state.on('pickup', () => audio.pickup())
  state.on('flag', (e) => e.flag === 'dog' && audio.bark())
  state.on('cleanFlip', () => audio.pickup())
  state.on('nearMiss', () => audio.nearMiss())
  // world events from the ski loop (see main.ts / world/wildlife.ts)
  type Detail<T> = CustomEvent<T>
  addEventListener('ski:takeoff', (e) => audio.takeoff((e as Detail<{ ramp: boolean }>).detail.ramp))
  addEventListener('ski:land', (e) => {
    const d = (e as Detail<{ speed: number; ramp: boolean }>).detail
    audio.land(d.speed, d.ramp)
  })
  addEventListener('ski:wildlife', (e) =>
    audio.wildlife((e as Detail<{ species: 'penguin' | 'skua' | 'seal' }>).detail.species),
  )
  director.onCue((t) => {
    if (t.id === 'sfx.iceCrack') audio.crack()
    if (t.id === 'sfx.timeStop') audio.timeStop()
  })
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) {
      audio.setMuted(!audio.muted)
      ui.toast(audio.muted ? t('Muted (M)', '已静音 (M)') : t('Sound on (M)', '声音开启 (M)'))
    }
  })
  let lastAct = 0

  state.on('arrive', () => (arrived = true))
  state.on('end', () => {
    audio.score?.stop()
    audio.settle(delivered)
    const s = state.snapshot
    ui.showPrompt(null)
    const ending = pickEnding({ arrived, timeLeft: s.timeLeft, warmth: s.warmth, supplies: s.supplies })
    const reveal = () => ui.showEnding(ending, s.flags.watch, undefined, s.failure, s.supplies, s.timeLeft)
    // Some translations take longer than the camera move. Let the last line finish.
    if (delivered) window.setTimeout(() => ui.afterDialogue(reveal), 2600)
    else window.setTimeout(reveal, s.failure === 'crevasse' ? 850 : 600)
  })

  const api = {
    state,
    director,
    ui,
    get env() {
      return env
    },
    audio,
    start() {
      audio.start()
      audio.score?.start()
      state.emit('start', {})
      audio.prepare('brief-2','photo-1','photo-2','watch','oates','tent')
    },
    /** `airborne` silences ski hiss while jumping. */
    update(dt: number, progress: number, speed: number, airborne = false) {
      env = environmentAt(progress)
      if (env.actIndex !== lastAct) {
        lastAct = env.actIndex
        const t = ACTS[lastAct].title
        if (lastAct > 0) ui.toast(t[language])
      }
      state.tick(dt, progress, speed, env.whiteout)
      if (state.snapshot.phase === 'playing') director.update(progress)
      ui.update(state.snapshot)
      audio.update(dt, {
        speed,
        airborne,
        wind: env.windStrength,
        whiteout: env.whiteout,
        warmth: state.snapshot.warmth,
        muffle: delivered ? 1 : 0,
      })
    },
    interact() {
      return director.interact()
    },
    /** Opt in to playing a delivery scene before the ending; then call finishDelivery(). */
    deferDeliveryEnd(on = true) {
      director.deferDeliveryEnd = on
    },
    finishDelivery() {
      director.finishDelivery()
    },
    reset() {
      state.reset()
      director.reset()
      ui.stopLines()
      ui.hideEnding()
      arrived = false
      delivered = false
      lastAct = 0
      env = environmentAt(0)
    },
  }
  ui.onRetry = () => {
    api.reset()
    onRetry?.()
  }
  let onRetry: (() => void) | null = null
  return Object.assign(api, {
    /** Main loop hook to respawn the player when "Try again" is clicked. */
    setRetryHandler(fn: () => void) {
      onRetry = fn
    },
  })
}

export type Story = ReturnType<typeof createStory>
