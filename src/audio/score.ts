// Long stereo tracks stay streamed. Only overlap two players during the
// original recording's quiet tail, without decoding minutes of PCM in RAM.
type Player = { media: HTMLAudioElement; envelope: GainNode }

export class ChapterScore {
  private readonly level: GainNode
  private readonly players: Player[] = []
  private current = 0
  private active = false
  private blocked = false
  private speaking = false
  private intensity = 1
  private target = 0

  constructor(
    private ctx: AudioContext, master: GainNode, private url: string,
    private volume: number, private overlap: number,
  ) {
    this.level = ctx.createGain()
    this.level.gain.value = 0
    this.level.connect(master)
    ctx.addEventListener('statechange', this.sync)
    document.addEventListener('visibilitychange', this.sync)
    // A phone may require another gesture after an auto-advanced prologue.
    window.addEventListener('pointerdown', this.sync, true)
    window.addEventListener('keydown', this.sync, true)
    window.addEventListener('online', this.sync)
  }

  private player(index: number) {
    if (this.players[index]) return this.players[index]
    const media = new Audio(this.url)
    const envelope = this.ctx.createGain()
    this.ctx.createMediaElementSource(media).connect(envelope).connect(this.level)
    media.addEventListener('timeupdate', () => {
      if (index !== this.current || media.paused || !this.active) return
      const left = media.duration - media.currentTime
      if (!(left > 0 && left < this.overlap)) return
      this.swap(left)
    })
    media.addEventListener('ended', () => {
      // Also works on browsers that throttle timeupdate during a slow frame.
      if (index === this.current && this.active) this.swap(0)
    })
    return this.players[index] = {media, envelope}
  }

  private swap(remaining: number) {
    const previous = this.players[this.current]
    this.current = 1 - this.current
    const next = this.player(this.current)
    next.media.currentTime = 0
    const now = this.ctx.currentTime
    previous.envelope.gain.setTargetAtTime(0, now, Math.max(.03, remaining * .45))
    next.envelope.gain.setValueAtTime(0, now)
    next.envelope.gain.setTargetAtTime(1, now, Math.max(.08, remaining * .19))
    this.sync()
  }

  private sync = () => {
    const audible = this.active && !this.blocked && !document.hidden && this.ctx.state === 'running'
    this.players.forEach(({media}, index) => {
      if (!audible) { media.pause(); return }
      if (index !== this.current && !(media.currentTime > 0 && !media.ended)) return
      if (media.paused) {
        if (media.error) media.load()
        void media.play().catch(() => { /* Retry on gesture or reconnect. */ })
      }
    })
  }

  start() {
    this.stop()
    try {
      this.player(0).envelope.gain.setValueAtTime(1, this.ctx.currentTime)
    } catch {
      // A missing media element API must not break the existing voice and effects.
      return
    }
    this.active = true
    this.adjust()
    this.sync()
  }

  stop() {
    this.active = false
    this.current = 0
    this.intensity = 1
    this.target = 0
    this.level.gain.setValueAtTime(0, this.ctx.currentTime)
    for (const {media} of this.players) {
      media.pause()
      media.currentTime = 0
    }
  }

  block(value: boolean) {
    if (value === this.blocked) return
    this.blocked = value
    this.sync()
  }

  duck(speaking: boolean) {
    this.speaking = speaking
    this.adjust()
  }

  setIntensity(value: number) {
    if (this.intensity === value) return
    this.intensity = value
    this.adjust()
  }

  private adjust() {
    const target = this.active ? this.volume * this.intensity * (this.speaking ? .22 : 1) : 0
    if (target === this.target) return
    this.level.gain.setTargetAtTime(target, this.ctx.currentTime, target < this.target ? .032 : .32)
    this.target = target
  }
}
