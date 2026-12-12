import { pitch, type Lesson } from './lesson'
// WebAudio score for the rooftops: night wind, Rouget's hesitant violin and the drum layer the cat brings back.
// The melody of La Marseillaise (Rouget de Lisle, 1792) is in the public domain.
import type { Voice } from './voices'
import recording from './marseillaise.mp3?url'
import { SPB, type Rhythm } from './run'
import { mediaPlayback, recoverAudio, resumeAudio } from '../audio/playback'

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
const N = { D4: 62, E4: 64, Fs4: 66, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74 }
// The opening phrase is always breaking off: this is the "stuck" song.
const MOTIFS: [number, number, number][][] = [
  [
    [N.D4, 0, 0.25],
    [N.D4, 0.25, 0.75],
    [N.D4, 1, 0.25],
    [N.G4, 1.25, 1],
    [N.G4, 2.25, 1],
  ],
  [
    [N.D4, 0, 0.25],
    [N.D4, 0.25, 0.75],
    [N.D4, 1, 0.25],
    [N.G4, 1.25, 1],
    [N.G4, 2.25, 1],
    [N.A4, 3.25, 1],
    [N.A4, 4.25, 1.5],
  ],
  [
    [N.G4, 0, 1],
    [N.A4, 1, 1],
    [N.D5, 2, 1.5],
    [N.B4, 3.5, 0.5],
  ],
]
export class Sound {
  ctx: AudioContext | null = null
  private master!: GainNode
  private band?: Promise<AudioBuffer>
  private bandSource?: AudioBufferSourceNode
  private cue = 0
  private dialog = false
  private verb!: ConvolverNode
  private noiseBuf!: AudioBuffer
  private wind: AudioBufferSourceNode | null = null
  private t0 = 0
  private next = 0
  private timer = 0
  private drums: Rhythm = null
  muted = false
  private paused = false
  private windLfo?: OscillatorNode
  private layers: boolean[] = []
  private sources = new Set<AudioScheduledSourceNode>()
  private track(o: AudioScheduledSourceNode) {
    this.sources.add(o)
    o.onended = () => this.sources.delete(o)
  }
  setLayers(items: boolean[]) {
    this.layers = items.slice()
  }
  private clips = new Map<string, Promise<AudioBuffer>>()
  private speech?: AudioBufferSourceNode
  private speechId = 0
  private backing!: GainNode
  // No system TTS. The same dry French takes are used on the web and offline.
  speak(line: Voice) {
    this.silence()
    const ac = this.ctx
    if (!ac) return
    const id = this.speechId
    let buffer = this.clips.get(line.url)
    if (!buffer) {
      buffer = fetch(line.url)
        .then((r) => r.arrayBuffer())
        .then((b) => ac.decodeAudioData(b))
      this.clips.set(line.url, buffer)
    }
    void buffer
      .then((clip) => {
        if (id !== this.speechId) return
        const s = (this.speech = ac.createBufferSource())
        s.buffer = clip
        s.connect(this.master)
        s.onended = () => {
          if (id === this.speechId) this.silence()
        }
        this.backing.gain.setTargetAtTime(0.36, ac.currentTime, 0.04)
        s.start()
      })
      .catch(() => {
        this.clips.delete(line.url)
        console.warn('Unable to load French voice', line.fr)
      })
  }
  silence() {
    this.speechId++
    this.speech?.stop()
    this.speech = undefined
    if (this.ctx) this.backing.gain.setTargetAtTime(1, this.ctx.currentTime, 0.12)
  }

  init() {
    mediaPlayback()
    this.paused = false
    if (this.ctx) {
      resumeAudio(this.ctx)
      return
    }
    const ac = (this.ctx = new AudioContext())
    recoverAudio(ac, () => this.paused)
    this.master = ac.createGain()
    this.backing = ac.createGain()
    this.backing.connect(this.master)
    this.master.gain.value = this.muted ? 0 : 0.85
    const limiter = ac.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.ratio.value = 8
    limiter.knee.value = 6
    this.master.connect(limiter)
    limiter.connect(ac.destination)
    this.verb = ac.createConvolver()
    const len = ac.sampleRate * 2,
      buf = ac.createBuffer(2, len, ac.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5)
    }
    this.verb.buffer = buf
    const wet = ac.createGain()
    wet.gain.value = 0.25
    this.verb.connect(wet)
    wet.connect(this.backing)
    this.noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const d = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  mute(on: boolean) {
    this.muted = on
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 0.85, this.ctx.currentTime, 0.05)
  }
  suspend(on: boolean) {
    this.paused = on
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume())
  }
  now() {
    return this.ctx ? this.ctx.currentTime : 0
  }
  /** Beats since the night score started; 0 before it starts. */
  beat() {
    return this.ctx && this.t0 ? Math.max(0, (this.ctx.currentTime - this.t0) / SPB) : 0
  }

  private out(n: AudioNode, wet = true) {
    n.connect(this.backing)
    if (wet) n.connect(this.verb)
  }
  private noise(when: number, len: number, vel: number, freq: number, type: BiquadFilterType = 'highpass', q = 1) {
    const ac = this.ctx!,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain()
    s.buffer = this.noiseBuf
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    g.gain.setValueAtTime(vel, when)
    g.gain.exponentialRampToValueAtTime(0.001, when + len)
    s.connect(f)
    f.connect(g)
    this.out(g, false)
    this.track(s)
    s.start(when, Math.random() * 0.5)
    s.stop(when + len + 0.02)
  }
  private violin(m: number, when: number, dur: number, vel = 0.16) {
    const ac = this.ctx!,
      o = ac.createOscillator(),
      o2 = ac.createOscillator(),
      f = ac.createBiquadFilter(),
      g = ac.createGain(),
      lfo = ac.createOscillator(),
      lg = ac.createGain()
    o.type = o2.type = 'sawtooth'
    o.frequency.value = hz(m)
    o2.frequency.value = hz(m) * 1.004
    lfo.frequency.value = 5.5
    lg.gain.value = hz(m) * 0.006
    lfo.connect(lg)
    lg.connect(o.frequency)
    lg.connect(o2.frequency)
    f.type = 'lowpass'
    f.frequency.value = 2400
    f.Q.value = 1.1
    const d = Math.max(0.12, dur)
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(vel, when + 0.06)
    g.gain.setValueAtTime(vel * 0.85, when + d * 0.75)
    g.gain.exponentialRampToValueAtTime(0.001, when + d + 0.3)
    o.connect(f)
    o2.connect(f)
    f.connect(g)
    this.out(g)
    for (const x of [o, o2, lfo]) {
      this.track(x)
      x.start(when)
      x.stop(when + d + 0.35)
    }
  }
  private snare(when: number, vel: number) {
    this.noise(when, 0.13, vel, 1700)
  }
  private kick(when: number, vel = 0.4) {
    const ac = this.ctx!,
      o = ac.createOscillator(),
      g = ac.createGain()
    o.frequency.setValueAtTime(105, when)
    o.frequency.exponentialRampToValueAtTime(42, when + 0.16)
    g.gain.setValueAtTime(vel, when)
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.28)
    o.connect(g)
    this.out(g, false)
    this.track(o)
    o.start(when)
    o.stop(when + 0.3)
  }
  private bell(m: number, when: number, vel = 0.08) {
    const ac = this.ctx!
    ;[1, 2.76, 5.4].forEach((r, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain()
      o.type = 'sine'
      o.frequency.value = hz(m) * r
      g.gain.setValueAtTime(vel / (i + 1), when)
      g.gain.exponentialRampToValueAtTime(0.001, when + 1.2 / (i + 1))
      o.connect(g)
      this.out(g)
      this.track(o)
      o.start(when)
      o.stop(when + 1.3)
    })
  }
  private accompany(b: number, when: number) {
    const root = [43, 48, 43, 50][Math.floor(b / 4) % 4]
    if (this.layers[1] && !(b % 2)) this.kick(when, 0.13)
    if (this.layers[2] && b % 2 === 0) this.violin(root + 12, when, SPB * 1.75, 0.025)
    if (this.layers[3]) this.bell([67, 71, 74, 71][b % 4], when + SPB / 2, 0.023)
    if (this.layers[4] && b % 8 === 0) this.bell(55, when, 0.08)
  }
  private schedule() {
    const ac = this.ctx!,
      ahead = ac.currentTime + 0.25
    this.next = Math.max(this.next, Math.floor(this.beat()))
    while (this.t0 + this.next * SPB < ahead) {
      const when = this.t0 + this.next * SPB,
        b = this.next
      this.next++
      if (this.dialog) continue
      // Stagger the sounds across the banks and leave room for the melody.
      if (b % 35 === 5) this.cannon(when)
      if (b % 43 === 12) this.volley(when)
      if (b % 37 === 18) this.bark(when, 0.55)
      if (this.bandSource) continue
      if (b % 16 === 4)
        for (const [p, at, d] of MOTIFS[((b / 16) | 0) % MOTIFS.length]) this.violin(p, when + at * SPB, d * SPB, 0.09)
      if (b % 32 === 0) this.bell(50, when, 0.05)
      if (this.drums === 'full') {
        this.snare(when, b % 2 ? 0.12 : 0.2)
        this.snare(when + SPB * 0.75, 0.08)
        if (b % 2 === 0) this.kick(when, 0.35)
      } else if (this.drums === 'single' && b % 2 === 0) this.snare(when, 0.14)
      this.accompany(b, when)
    }
  }
  /** Night wind plus the 100 BPM score that the rooftop beats follow. */
  startNight() {
    this.stop()
    const ac = this.ctx!
    const s = ac.createBufferSource()
    s.buffer = this.noiseBuf
    s.loop = true
    const f = ac.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 500
    const g = ac.createGain()
    g.gain.value = 0.035
    const lfo = ac.createOscillator(),
      lg = ac.createGain()
    lfo.frequency.value = 0.07
    lg.gain.value = 0.025
    lfo.connect(lg)
    lg.connect(g.gain)
    lfo.start()
    this.windLfo = lfo
    s.connect(f)
    f.connect(g)
    g.connect(this.backing)
    s.start()
    this.wind = s
    this.dialog = false
    this.layers = []
    this.music(0, 21, 0.74)
    this.drums = null
    this.t0 = ac.currentTime + 0.3
    this.next = 0
    this.timer = window.setInterval(() => this.schedule(), 30)
  }
  setDrums(r: Rhythm) {
    this.drums = r
  }
  stopScore() {
    this.stopBand()
    clearInterval(this.timer)
    this.timer = 0
    for (const o of this.sources) o.stop()
    this.sources.clear()
    this.wind?.stop()
    this.wind = null
    this.windLfo?.stop()
    this.windLfo = undefined
  }
  stop() {
    this.stopScore()
    this.t0 = 0
  }
  private stopBand() {
    this.cue++
    this.bandSource?.stop()
    this.bandSource = undefined
  }
  music(offset = 0, duration = 80, volume = 0.9) {
    const ac = this.ctx
    if (!ac) return
    this.stopBand()
    const id = this.cue
    this.band ??= fetch(recording)
      .then((res) => res.arrayBuffer())
      .then((b) => ac.decodeAudioData(b))
    void this.band
      .then((buffer) => {
        if (this.cue !== id) return
        const s = (this.bandSource = ac.createBufferSource()),
          g = ac.createGain(),
          now = ac.currentTime
        const len = Math.min(buffer.duration - offset, duration)
        s.buffer = buffer
        g.gain.setValueAtTime(0, now)
        g.gain.linearRampToValueAtTime(volume, now + 0.14)
        g.gain.setValueAtTime(volume, now + len - (duration + offset < buffer.duration ? 1.15 : 0.28))
        g.gain.linearRampToValueAtTime(0, now + len)
        s.connect(g)
        g.connect(this.backing)
        s.onended = () => {
          if (this.bandSource === s) this.bandSource = undefined
        }
        s.start(now, offset, len)
      })
      .catch((err) => {
        if (this.cue !== id) return
        console.warn('Band recording unavailable', err)
        this.band = undefined
        for (const [m, at, d] of MOTIFS[1]) this.violin(m, this.now() + at * SPB, d * SPB)
      })
  }
  opening() {
    this.stopScore()
    this.music(38)
    return 41.3
  }
  conversation(on: boolean) {
    this.dialog = on
    if (on) this.stopBand()
    this.silence()
  }
  private struck(midi: number, when: number) {
    const ac = this.ctx!
    ;[1, 2.001, 3.006, 4.01, 6.035].forEach((ratio, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain()
      o.frequency.value = hz(midi) * ratio
      const length = 1.25 / (1 + i * 0.62)
      g.gain.setValueAtTime(0.0001, when)
      g.gain.exponentialRampToValueAtTime(0.21 / (i + 1), when + 0.008)
      g.gain.exponentialRampToValueAtTime(0.001, when + length)
      o.connect(g)
      this.out(g)
      this.track(o)
      o.start(when)
      o.stop(when + length + 0.02)
    })
  }
  note(q: number, k: number, t = this.now()) {
    if (!this.ctx) return
    if (q === 0) {
      if (k === 0) {
        this.kick(t, 0.54)
        this.noise(t, 0.22, 0.38, 330, 'bandpass', 1.6)
      } else this.snare(t, 0.38)
    } else if (q === 2) {
      this.struck(pitch[k], t)
    } else if (q === 4) this.bell([50, 55, 62][k], t, 0.26)
    else this.chime()
  }
  demo(lesson: Lesson) {
    this.silence()
    if (lesson.q === 0) {
      for (let j = -3; j <= 9; j++) {
        const t = lesson.start + lesson.spacing * j
        this.bell(j < 0 ? 79 : j % 4 === 0 ? 74 : 67, t, j < 0 ? 0.115 : 0.045)
        this.noise(t, 0.095, 0.1, 1450, 'bandpass')
      }
    } else {
      const times = lesson.times
      lesson.pattern.forEach((key, i) => this.note(lesson.q, key, lesson.start + times[i]))
    }
  }
  cannon(t = this.now()) {
    const ac = this.ctx!
    const o = ac.createOscillator(),
      g = ac.createGain()
    o.frequency.setValueAtTime(146, t)
    o.frequency.exponentialRampToValueAtTime(39, t + 0.67)
    g.gain.setValueAtTime(0.34, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.9)
    o.connect(g)
    this.out(g)
    this.track(o)
    o.start(t)
    o.stop(t + 2)
    this.noise(t, 0.38, 0.32, 1200, 'lowpass')
    for (const d of [0, 0.17, 0.42, 0.76]) this.noise(t + d, 1.47, 0.94 / (1 + d * 5), 245 - d * 94, 'lowpass', 2)
  }
  volley(t = this.now()) {
    for (const d of [0, 0.21, 0.56]) {
      this.noise(t + d, 0.089, 0.32, 1300)
      this.noise(t + d, 0.34, 0.44, 790, 'lowpass')
      this.noise(t + d + 0.18, 0.32, 0.14, 1200, 'bandpass')
      this.noise(t + d + 0.41, 0.43, 0.06, 610, 'lowpass')
    }
  }
  bark(t = this.now(), level = 1) {
    const ac = this.ctx!
    for (const d of [0, 0.34]) {
      const start = t + d,
        o = ac.createOscillator(),
        f = ac.createBiquadFilter(),
        g = ac.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(143, start)
      o.frequency.exponentialRampToValueAtTime(d ? 335 : 297, start + 0.046)
      o.frequency.exponentialRampToValueAtTime(99, start + 0.21)
      f.type = 'bandpass'
      f.Q.value = 1.3
      f.frequency.setValueAtTime(1080, start)
      f.frequency.exponentialRampToValueAtTime(425, start + 0.22)
      g.gain.setValueAtTime(0, start)
      g.gain.linearRampToValueAtTime(0.48 * level, start + 0.035)
      g.gain.setValueAtTime(0.33 * level, start + 0.105)
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.23)
      o.connect(f)
      f.connect(g)
      this.out(g)
      this.track(o)
      o.start(start)
      o.stop(start + 0.25)
      this.noise(start, 0.22, 0.25 * level, 710, 'bandpass')
    }
  }
  meow() {
    if (!this.ctx) return
    const ac = this.ctx,
      t = ac.currentTime,
      o = ac.createOscillator(),
      f = ac.createBiquadFilter(),
      g = ac.createGain()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(620, t)
    o.frequency.linearRampToValueAtTime(950, t + 0.15)
    o.frequency.linearRampToValueAtTime(560, t + 0.45)
    f.type = 'bandpass'
    f.frequency.setValueAtTime(900, t)
    f.frequency.linearRampToValueAtTime(1500, t + 0.2)
    f.Q.value = 4
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.12, t + 0.05)
    g.gain.linearRampToValueAtTime(0, t + 0.5)
    o.connect(f)
    f.connect(g)
    this.out(g)
    o.start(t)
    o.stop(t + 0.55)
  }
  hop() {
    if (this.ctx) this.noise(this.ctx.currentTime, 0.06, 0.05, 2500)
  }
  land() {
    if (this.ctx) this.noise(this.ctx.currentTime, 0.08, 0.07, 300, 'lowpass')
  }
  scrabble() {
    if (this.ctx)
      for (let i = 0; i < 4; i++) this.noise(this.ctx.currentTime + i * 0.07, 0.05, 0.05, 1500, 'bandpass', 3)
  }
  chime() {
    if (this.ctx) {
      this.bell(86, this.ctx.currentTime, 0.05)
      this.bell(91, this.ctx.currentTime + 0.08, 0.04)
    }
  }
}
