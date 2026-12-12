// All judgement uses the audio clock. No dependence on animation frame counts.
export const march = [
  [0, 0],
  [1, 1],
  [2, 0],
  [3, 0],
  [3.5, 1],
  [4, 0],
  [5, 1],
  [6, 1],
  [7, 0],
  [7.5, 1],
  [8, 0],
  [9, 1],
] as const
// A two-bar classroom arrangement of the opening in G, counted in eighths.
export const piano = [0, 0, 0, 1, 1, 2, 2, 4, 3]
export const pitch = [62, 67, 69, 71, 74]
export const eighths = [0, 1, 2, 4, 6, 8, 10, 12, 15]
export const bells = [
  [0, 2, 1],
  [1, 0, 2, 1],
  [2, 1, 0, 1, 2],
]
type Grade = 'perfect' | 'good' | 'wrong' | 'miss' | 'early'
export type Reply = 'idle' | 'more' | 'retry' | 'done' | 'round'
export class Lesson {
  phase: 'ready' | 'drum' | 'listen' | 'result' = 'ready'
  start = 0
  spacing = 0.625
  next = 0
  streak = 0
  best = 0
  hits = 0
  perfect = 0
  round = 0
  attempts = 0
  extra = 0
  feedback: Grade | null = null
  feedbackAt = -1
  phrase: number[] = []
  retry = false
  get pattern() {
    return [march.map((n) => n[1]), [2, 0, 3, 1], piano, [0], bells[this.round]][this.q]
  }
  get times(): number[] {
    return this.q === 0
      ? march.map((n) => n[0] * this.spacing)
      : this.q === 2
        ? eighths.map((n) => n * 0.28)
        : this.pattern.map((_, i) => i * 0.65)
  }
  get need() {
    return this.spacing > 0.7 ? 7 : 8
  }
  get passed() {
    return this.phase === 'result' && this.hits - Math.floor(this.extra / 3) >= this.need
  }
  get window() {
    return this.spacing > 0.7 ? 0.22 : 0.158
  }
  constructor(readonly q: number) {}
  begin(now: number, slow = false) {
    if (this.phase === 'listen' || this.phase === 'drum' || this.passed || this.q === 1 || this.q === 3) return false
    this.retry = false
    this.feedback = null
    if (this.q === 0) {
      this.phase = 'drum'
      this.attempts++
      this.spacing = slow ? 0.84 : 0.625
      this.start = now + this.spacing * 3 + 0.14
      this.hits = this.streak = this.best = this.perfect = this.next = this.extra = 0
    } else {
      this.phase = 'listen'
      this.start = now + 0.27
    }
    return true
  }
  // Listen first, then answer. The bell sequence is hidden during recall.
  get end() {
    const times = this.times
    return this.start + times[times.length - 1] + (this.q === 0 ? 0.46 : 0.67)
  }
  sounding(t: number) {
    if (this.phase !== 'listen') return -1
    const elapsed = t - this.start
    return this.times.findIndex(
      (time, i, a) => elapsed >= time && elapsed < time + Math.min(0.45, (a[i + 1] ?? time + 1) - time - 0.05),
    )
  }
  due(i: number) {
    return this.start + march[i][0] * this.spacing
  }
  private mark(grade: Grade, now: number) {
    this.feedback = grade
    this.feedbackAt = now
    if (grade === 'perfect' || grade === 'good') {
      this.hits++
      if (grade === 'perfect') this.perfect++
      this.best = Math.max(this.best, ++this.streak)
    } else this.streak = 0
    if (grade !== 'early') this.next++
    else this.extra++
  }
  tick(now: number) {
    if (this.phase === 'listen' && now >= this.end) {
      this.phase = 'ready'
      this.heard = true
      return true
    }
    if (this.phase !== 'drum') return false
    while (this.next < march.length && now > this.due(this.next) + this.window) this.mark('miss', now)
    if (this.next === march.length && now >= this.end) {
      this.phase = 'result'
      return true
    }
    return false
  }
  heard = false
  play(key: number, now: number): Reply {
    if (!Number.isInteger(key) || key < 0 || key >= [2, 4, 5, 2, 3][this.q]) return 'idle'
    if (this.phase === 'listen') return 'idle'
    if (this.q === 0) {
      if (this.phase !== 'drum') return 'idle'
      this.tick(now)
      if (this.next === march.length) return 'idle'
      const delta = now - this.due(this.next)
      if (delta < -this.window) {
        if (now >= this.start - this.window) this.mark('early', now)
        return 'more'
      }
      this.mark(key !== march[this.next][1] ? 'wrong' : Math.abs(delta) < 0.078 ? 'perfect' : 'good', now)
      return 'more'
    }
    if (this.q === 4 && !this.heard) return 'idle'
    if (this.q !== 3 && this.pattern[this.phrase.length] !== key) {
      this.retry = true
      if (this.q !== 2) this.phrase = []
      return 'retry'
    }
    this.retry = false
    this.phrase.push(key)
    if (this.phrase.length < this.pattern.length) return 'more'
    if (this.q === 4 && this.round < bells.length - 1) {
      this.round++
      this.heard = false
      this.phrase = []
      return 'round'
    }
    return 'done'
  }
}
