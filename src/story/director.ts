// Story director: fires act triggers as the player crosses them and turns them into
// UI cues and state events. Spatial gameplay (forks, the dog, the tent) reports back via
// `director.interact(id)` or GameState events; the director never touches the world.

import { language, t as local } from '../core/language'
import { ACTS, actAt, type Trigger } from './acts'
import { DIALOGUE, PICKUPS } from './script'
import { RULES, type GameState } from '../core/state'

export interface StoryUI {
  showLines(lines: (typeof DIALOGUE)[string]): void
  showPrompt(text: string | null): void
  toast(text: string): void
}

export type CueListener = (trigger: Trigger) => void

const TRIGGERS: Trigger[] = ACTS.flatMap((a) => a.triggers).sort((a, b) => a.at - b.at)

export class Director {
  private next = 0
  private listeners: CueListener[] = []
  private pendingInteraction: string | null = null
  actIndex = 0
  /** When true, pressing E only emits 'deliver'; call finishDelivery() after the tent scene. */
  deferDeliveryEnd = false

  constructor(
    private state: GameState,
    private ui: StoryUI,
  ) {}

  reset() {
    this.next = 0
    this.pendingInteraction = null
    this.actIndex = 0
    this.ui.showPrompt(null)
  }

  /** Subscribe to every trigger (world/audio/render can react to ids like 'sfx.iceCrack'). */
  onCue(fn: CueListener) {
    this.listeners.push(fn)
  }

  update(progress: number) {
    this.actIndex = actAt(progress).index
    while (this.next < TRIGGERS.length && progress >= TRIGGERS[this.next].at) {
      this.fire(TRIGGERS[this.next++])
    }
  }

  /** Resolves a pending interaction (the tent flap fires it automatically). Returns true if consumed. */
  interact(): boolean {
    const id = this.pendingInteraction
    if (!id) return false
    this.pendingInteraction = null
    this.ui.showPrompt(null)
    if (id === 'arrive.tentFlap') {
      if (!this.deferDeliveryEnd) this.ui.showLines(DIALOGUE['arrive.tentFlap'])
      this.state.emit('deliver', {})
      // with deferDeliveryEnd the main loop plays the tent scene, then calls finishDelivery()
      if (!this.deferDeliveryEnd) this.finishDelivery()
    }
    return true
  }

  /** Ends the run with the delivered outcome (no-op unless a delivery happened and the run is still open). */
  finishDelivery() {
    if (this.state.snapshot.phase === 'ended') return
    this.state.emit('end', { reason: 'delivered' })
  }

  /** World code calls this when the player actually reaches a pickup or frees the dog. */
  collect(id: keyof typeof PICKUPS | 'side.dog' | 'dog.cache') {
    if (id === 'dog.cache') {
      const before = this.state.snapshot.supplies
      this.state.emit('dogCache', {})
      const gain = this.state.snapshot.supplies - before
      this.ui.toast(local('Dog retrieved rations  +' + RULES.cacheTime + ' s · ' + (gain ? 'Supplies +' + gain + '%' : 'Pack full') + ' · Added to Pack [4]',
        '雪橇犬衔回口粮  +' + RULES.cacheTime + ' 秒 · ' + (gain ? '补给 +' + gain + '%' : '背包已满') + ' · 已入右侧道具箱 [4]'))
      return
    }
    if (id === 'side.dog') {
      this.state.emit('flag', { flag: 'dog' })
      this.ui.toast(local('Your dog can fetch lost supplies', '雪橇犬跟上了你 · 它能帮你找回补给'))
      return
    }
    const p = PICKUPS[id]
    const effect = p.effect as { supplies?: number; flag?: 'photo' | 'watch' }
    const before = this.state.snapshot.supplies
    this.state.emit('pickup', { id, supplies: effect.supplies, flag: effect.flag })
    const keyHint = id === 'pickup.photo' ? '1' : id === 'pickup.fuel' ? '2' : '3'
    this.ui.toast(
      p.name[language] +
      (effect.supplies ? local(' · Supplies +', ' · 补给 +') + (this.state.snapshot.supplies - before) + '%' : '') +
      local(` · In Pack [${keyHint}]`, ` · 已入右侧道具箱 [${keyHint}]`),
    )
    if (id === 'pickup.photo') this.ui.showLines(DIALOGUE['memory.photo'])
    if (id === 'pickup.watch') {
      this.ui.showLines(DIALOGUE['memory.watch'])
      for (const fn of this.listeners) fn({ at: this.state.snapshot.progress, kind: 'event', id: 'sfx.timeStop' })
    }
  }

  private fire(t: Trigger) {
    for (const fn of this.listeners) fn(t)
    const s = this.state.snapshot
    switch (t.id) {
      case 'tutorial.steer':
        this.ui.toast(local('A / D or ← → to steer','A / D 或 ← → 左右移动'))
        break
      case 'tutorial.jump':
        this.ui.toast(local('Space on a ramp to flip · +3 s','滑上坡面按空格翻滚 · 落地 +3 秒'))
        break
      case 'tutorial.brake':
        this.ui.toast(local('Hold W to push · S to brake','按住 W 加速 · S 减速'))
        break
      case 'dog.lead':
        if (s.flags.dog) this.ui.toast(local('Follow your dog through the storm','雪橇犬跑到前面，替你找路'))
        break
      case 'arrive.tentFlap':
        if (s.phase !== 'playing') break
        this.state.emit('arrive', {})
        // reaching the flap delivers on its own; no button press needed
        this.pendingInteraction = t.id
        this.interact()
        break
      default:
        if (t.kind === 'dialogue' || DIALOGUE[t.id]) this.ui.showLines(DIALOGUE[t.id] ?? [])
    }
  }
}
