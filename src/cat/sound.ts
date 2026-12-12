// WebAudio score for the rooftops: night wind, Rouget's hesitant violin and the drum layer the cat brings back.
// The melody of La Marseillaise (Rouget de Lisle, 1792) is in the public domain.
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
// "Allons enfants de la Patrie, le jour de gloire est arrivé" in eighth-note units, key of G.
const OPENING: [number, number][] = [
  [N.D4, 0.5],
  [N.D4, 1.5],
  [N.D4, 0.5],
  [N.G4, 2],
  [N.G4, 2],
  [N.A4, 2],
  [N.A4, 2],
  [N.D5, 3],
  [N.B4, 1],
  [N.G4, 1.5],
  [N.G4, 0.5],
  [N.B4, 1.5],
  [N.G4, 0.5],
  [N.E4, 2],
  [N.C5, 4],
  [N.A4, 1.5],
  [N.Fs4, 0.5],
  [N.G4, 6],
]

export class Sound {
  ctx: AudioContext | null = null
  private master!: GainNode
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
  speak(line: string) {
    if (this.muted || !('speechSynthesis' in window)) return
    speechSynthesis.cancel()
    const text = new SpeechSynthesisUtterance(line)
    const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('en') && v.localService)
    if (voice) text.voice = voice
    text.lang = voice?.lang || 'en-GB'
    text.rate = 0.97
    text.volume = 0.86
    speechSynthesis.speak(text)
  }
  silence() {
    if ('speechSynthesis' in window) speechSynthesis.cancel()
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
    this.master.gain.value = this.muted ? 0 : 0.85
    this.master.connect(ac.destination)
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
    wet.connect(this.master)
    this.noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const d = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  mute(on: boolean) {
    this.muted = on
    if (on) this.silence()
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 0.85, this.ctx.currentTime, 0.05)
  }
  suspend(on: boolean) {
    this.paused = on
    if (on) this.silence()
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
    n.connect(this.master)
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
      if (b % 16 === 4)
        for (const [p, at, d] of MOTIFS[((b / 16) | 0) % MOTIFS.length]) this.violin(p, when + at * SPB, d * SPB, 0.09)
      if (b % 32 === 0) this.bell(50, when, 0.05)
      if (this.drums === 'full') {
        this.snare(when, b % 2 ? 0.12 : 0.2)
        this.snare(when + SPB * 0.75, 0.08)
        if (b % 2 === 0) this.kick(when, 0.35)
      } else if (this.drums === 'single' && b % 2 === 0) this.snare(when, 0.14)
      this.accompany(b, when)
      this.next++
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
    g.connect(this.master)
    s.start()
    this.wind = s
    this.layers = []
    this.drums = null
    this.t0 = ac.currentTime + 0.3
    this.next = 0
    this.timer = window.setInterval(() => this.schedule(), 30)
  }
  setDrums(r: Rhythm) {
    this.drums = r
  }
  stopScore() {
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
  /** Rouget's first line, with whatever beat the cat brought. Returns its length in seconds. */
  opening(r: Rhythm) {
    if (!this.ctx) return 0
    this.stopScore()
    const e = SPB / 2,
      start = this.ctx.currentTime + 0.6
    let acc = 0
    for (const [m, d] of OPENING) {
      this.violin(m, start + acc * e, d * e, 0.2)
      acc += d
    }
    for (let b = 0; b < Math.ceil(acc / 2); b++) {
      const w = start + (b * 2 + 2.5) * e // bar lines start after the 2.5-eighth pickup
      this.accompany(b, w)
      if (r === 'full') {
        this.snare(w, 0.16)
        this.snare(w + e * 1.5, 0.07)
        if (b % 2 === 0) this.kick(w, 0.3)
      } else if (r === 'single' && b % 2 === 0) this.snare(w, 0.12)
    }
    return 0.6 + acc * e + 0.5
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
