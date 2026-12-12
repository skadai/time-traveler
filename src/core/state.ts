// Single source of truth for game rules (docs/tech-spec.md §3). Gameplay code emits events;
// only this module changes the numbers. UI and director read `state.snapshot`.

export type Severity = 'light' | 'heavy'
export type PackItemId = 'photo' | 'fuel' | 'watch' | 'ration'

export interface PackSlot {
  count: number
  used: boolean
}

export interface Flags {
  dog: boolean
  watch: boolean
  photo: boolean
}

export interface Snapshot {
  phase: 'intro' | 'playing' | 'arriving' | 'ended'
  timeLeft: number // seconds
  warmth: number // 0..100
  supplies: number // 0..100
  progress: number // 0..1
  failure?: 'lost' | 'time' | 'cold' | 'supplies' | 'crevasse'
  stillSeconds: number // time spent (almost) stopped
  flags: Flags
  inventory: Record<PackItemId, PackSlot>
}

export interface GameEvents {
  dogCache: Record<string, never>
  nearMiss: Record<string, never>
  cleanFlip: { combo?: boolean }
  hit: { severity: Severity }
  fall: { reason: 'crash' | 'crevasse' | 'ice' | 'landing' }
  pickup: { id: string; supplies?: number; flag?: keyof Flags }
  useItem: { id: PackItemId }
  flag: { flag: keyof Flags }
  arrive: Record<string, never>
  deliver: Record<string, never>
  start: Record<string, never>
  end: { reason: 'lost' | 'time' | 'cold' | 'supplies' | 'crevasse' | 'delivered' }
}

type Handler<T> = (payload: T) => void

export const RULES = {
  startTime: 240,
  cacheTime: 10,
  cacheSupplies: 15,
  closePassBonus: 1,
  flipBonus: 3,
  iceTime: 5,
  comboBonus: 6,
  fallSupplies: { crash: 12, ice: 8, crevasse: 20, landing: 15 },
  fallTime: 8,
  respawnTime: 15,
  stillWarmthLoss: 1, // per second after stillGrace
  stillGrace: 3,
  whiteoutWarmthLoss: 0.4, // per second at whiteout = 1
  fallWarmth: 5,
  hitSupplies: { light: 4, heavy: 12 } as Record<Severity, number>,
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export class GameState {
  snapshot: Snapshot = GameState.initial()
  private handlers = new Map<keyof GameEvents, Handler<unknown>[]>()

  static initial(): Snapshot {
    return {
      phase: 'intro',
      timeLeft: RULES.startTime,
      warmth: 100,
      supplies: 100,
      progress: 0,
      stillSeconds: 0,
      flags: { dog: false, watch: false, photo: false },
      inventory: {
        photo: { count: 0, used: false },
        fuel: { count: 0, used: false },
        watch: { count: 0, used: false },
        ration: { count: 0, used: false },
      },
    }
  }

  // Reserve the last second of a mistaken route for the search at the empty camp.
  emptyCamp = false

  reset() {
    this.emptyCamp = false
    this.snapshot = GameState.initial()
  }

  on<K extends keyof GameEvents>(type: K, fn: Handler<GameEvents[K]>) {
    const list = this.handlers.get(type) ?? []
    list.push(fn as Handler<unknown>)
    this.handlers.set(type, list)
    return () =>
      this.handlers.set(
        type,
        (this.handlers.get(type) ?? []).filter((h) => h !== fn),
      )
  }

  /** Report something that happened. Rules are applied first, then listeners run. */
  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]) {
    if (this.snapshot.phase === 'ended') return
    this.apply(type, payload)
    for (const h of this.handlers.get(type) ?? []) h(payload)
    if (type === 'hit' || type === 'fall' || type === 'useItem') this.checkFailure()
  }

  /** Per-frame bookkeeping. `speed` in m/s, `whiteout` 0..1. */
  tick(dt: number, progress: number, speed: number, whiteout: number) {
    const s = this.snapshot
    s.progress = clamp(progress, 0, 1)
    if (s.phase !== 'playing') return
    s.timeLeft = Math.max(0, s.timeLeft - dt)
    s.stillSeconds = speed < 1 ? s.stillSeconds + dt : 0
    let loss = whiteout * RULES.whiteoutWarmthLoss
    if (s.stillSeconds > RULES.stillGrace) loss += RULES.stillWarmthLoss
    s.warmth = clamp(s.warmth - loss * dt, 0, 100)
    this.checkFailure()
  }

  private checkFailure() {
    const s = this.snapshot
    if (s.phase !== 'playing') return
    if (this.emptyCamp && s.timeLeft < 1) s.timeLeft = 1
    if (s.failure === 'crevasse') this.emit('end', { reason: 'crevasse' })
    else if (s.timeLeft <= 0) this.emit('end', { reason: 'time' })
    else if (s.warmth <= 0) this.emit('end', { reason: 'cold' })
    else if (s.supplies <= 0) this.emit('end', { reason: 'supplies' })
  }

  private apply<K extends keyof GameEvents>(type: K, payload: GameEvents[K]) {
    const s = this.snapshot
    switch (type) {
      case 'dogCache':
        if (s.phase === 'playing' && s.flags.dog) {
          s.timeLeft += RULES.cacheTime
          s.supplies = Math.min(100, s.supplies + RULES.cacheSupplies)
          s.inventory.ration.count += 1
        }
        break
      case 'cleanFlip':
        if (s.phase === 'playing') s.timeLeft += (payload as GameEvents['cleanFlip']).combo ? RULES.comboBonus : RULES.flipBonus
        break
      case 'nearMiss':
        if (s.phase === 'playing') s.timeLeft += RULES.closePassBonus
        break
      case 'start':
        s.phase = 'playing'
        break
      case 'hit': {
        const { severity } = payload as GameEvents['hit']
        s.supplies = clamp(s.supplies - RULES.hitSupplies[severity], 0, 100)
        break
      }
      case 'fall': {
        const { reason } = payload as GameEvents['fall']
        s.timeLeft = Math.max(0, s.timeLeft - (reason === 'crevasse' ? RULES.respawnTime : reason === 'ice' ? RULES.iceTime : RULES.fallTime))
        s.warmth = clamp(s.warmth - RULES.fallWarmth, 0, 100)
        s.supplies = clamp(s.supplies - RULES.fallSupplies[reason], 0, 100)
        if (reason === 'crevasse') s.failure = 'crevasse'
        break
      }
      case 'pickup': {
        const p = payload as GameEvents['pickup']
        if (p.supplies) s.supplies = clamp(s.supplies + p.supplies, 0, 100)
        if (p.flag) s.flags[p.flag] = true
        if (p.id === 'pickup.photo') s.inventory.photo.count = 1
        if (p.id === 'pickup.fuel') s.inventory.fuel.count += 1
        if (p.id === 'pickup.watch') s.inventory.watch.count = 1
        break
      }
      case 'useItem': {
        const { id } = payload as GameEvents['useItem']
        const slot = s.inventory[id]
        if (s.phase !== 'playing' || !slot || slot.count <= 0) break
        if (id === 'photo') {
          if (slot.used) break
          slot.used = true
          s.warmth = clamp(s.warmth + 18, 0, 100)
          s.timeLeft += 5
        } else if (id === 'fuel') {
          if (s.supplies <= 5) break
          slot.count -= 1
          slot.used = true
          s.warmth = clamp(s.warmth + 28, 0, 100)
          s.supplies = clamp(s.supplies - 5, 0, 100)
        } else if (id === 'watch') {
          if (slot.used) break
          slot.used = true
          s.timeLeft += 12
        } else if (id === 'ration') {
          slot.count -= 1
          slot.used = true
          s.warmth = clamp(s.warmth + 14, 0, 100)
          s.timeLeft += 6
        }
        break
      }
      case 'flag':
        s.flags[(payload as GameEvents['flag']).flag] = true
        break
      case 'arrive':
        if (s.phase === 'playing') s.phase = 'arriving'
        break
      case 'end': {
        const { reason } = payload as GameEvents['end']
        if (reason !== 'delivered') s.failure = reason
        s.phase = 'ended'
        break
      }
    }
  }
}

export const state = new GameState()
