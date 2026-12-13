import scoreUrl from './ch1-last-five-miles-B.mp3'
import {ChapterScore} from './score'
import {mediaPlayback,recoverAudio,resumeAudio} from './playback'
import {recording} from '../audio/recording'
// Recorded speech over a procedural soundscape: wind, ski hiss, breathing and impact thuds,
// driven by speed, wind strength, whiteout and warmth (docs/gdd.md §9 sound rhythm).
// The AudioContext is created on the first user gesture.

export interface AudioFrame {
  speed: number // m/s
  wind: number // m/s crosswind strength
  whiteout: number // 0..1
  warmth: number // 0..100
  airborne: boolean
  /** 0..1 — the tent interior muffles the storm */
  muffle: number
}

function noiseBuffer(ctx: AudioContext, seconds = 2) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let b0 = 0,
    b1 = 0,
    b2 = 0
  for (let i = 0; i < d.length; i++) {
    // cheap pink-ish noise
    const w = Math.random() * 2 - 1
    b0 = 0.99765 * b0 + w * 0.099046
    b1 = 0.963 * b1 + w * 0.2965164
    b2 = 0.57 * b2 + w * 1.0526913
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18
  }
  return buf
}

const recordings = import.meta.glob<string>('./lines/en/*.mp3', { eager: true, query: '?url', import: 'default' })

export class Mixer {
  score?: ChapterScore
  private ambience!: GainNode
  private voice?: AudioBufferSourceNode
  private cueId = 0
  private fallback = 0

  // Recorded dialogue is English in both UI languages. Decode once while
  // travelling so a short loss of connectivity at the landmark is harmless.
  private clips = new Map<string,Promise<AudioBuffer>>()
  private waiting = new Set<string>()
  private retryCurrent?: () => void
  private reconnect = () => {
    if (!this.ctx || document.hidden || !navigator.onLine) return
    this.prepare(...this.waiting)
    this.retryCurrent?.()
  }
  private clip(key: string) {
    const pending = this.clips.get(key)
    if (pending) return pending
    const url = recordings['./lines/en/' + key + '.mp3']
    if (!url || !this.ctx) return Promise.reject(new Error('Missing speech: ' + key))
    const clip = recording(this.ctx, url).then(buffer => {
      this.waiting.delete(key)
      return buffer
    }, error => {
      this.clips.delete(key)
      this.waiting.add(key)
      throw error
    })
    this.clips.set(key, clip)
    return clip
  }

  prepare(...keys:string[]) {
    for (const key of keys) void this.clip(key).catch(() => { /* retry on cue */ })
  }

  stopSpeech() {
    this.retryCurrent = undefined
    this.cueId++
    this.score?.duck(false)
    clearTimeout(this.fallback)
    if (this.voice) {
      this.voice.onended = null
      this.voice.stop()
      this.voice.disconnect()
      this.voice = undefined
    }
    if (this.ctx) this.ambience.gain.setTargetAtTime(1, this.ctx.currentTime, .22)
  }

  /** One channel for narrative and dialogue. Use the playback clock so
   * pausing during a word freezes its subtitle at the exact same point. */
  async speak(key: string, fallbackMs: number, display: (ms: number, unavailable?: boolean) => void, next: () => void) {
    this.stopSpeech()
    const id = this.cueId
    const ctx = this.ctx
    if (ctx) {
      try {
        if(!this.paused)resumeAudio(ctx)
        const clip = await this.clip(key)
        if (id !== this.cueId) return
        const voice = this.voice = ctx.createBufferSource()
        voice.buffer = clip
        this.score?.duck(true)
        voice.connect(this.master)
        this.ambience.gain.setTargetAtTime(.23, ctx.currentTime, .055)
        voice.onended = () => {
          if (id !== this.cueId) return
          voice.disconnect()
          this.voice = undefined
          this.score?.duck(false)
          this.ambience.gain.setTargetAtTime(1, ctx.currentTime, .28)
          next()
        }
        display(clip.duration * 1000)
        voice.start()
        return
      } catch (error) {
        console.warn('Voice unavailable', key, error)
      }
    }
    if (id !== this.cueId) return
    display(fallbackMs,true)
    // Rejoin the current subtitle only. Restoring the network must never
    // interrupt a later scene with an earlier line.
    this.retryCurrent = () => {
      void this.clip(key).then(() => {
        if (id === this.cueId && this.retryCurrent) void this.speak(key, fallbackMs, display, next)
      }, () => {})
    }
    this.fallback = window.setTimeout(() => {
      this.retryCurrent = undefined
      next()
    }, Math.max(500, fallbackMs))
  }

  private ctx: AudioContext | null = null
  private master!: GainNode
  private muffleFilter!: BiquadFilterNode
  private wind!: { gain: GainNode; filter: BiquadFilterNode }
  private hiss!: { gain: GainNode; filter: BiquadFilterNode }
  private breath!: { gain: GainNode; filter: BiquadFilterNode }
  private spray!: { gain: GainNode; filter: BiquadFilterNode }
  private noise!: AudioBuffer
  private carve = 0
  private gustBoost = 0
  private t = 0
  muted = false
  private volume = 0.8
  private paused = false

  start() {
    if (!this.muted && this.volume>0) mediaPlayback()
    if (this.ctx) return resumeAudio(this.ctx)
    const Ctx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = (this.ctx = new Ctx())
    recoverAudio(ctx, () => this.paused)
    window.addEventListener('online', this.reconnect)
    document.addEventListener('visibilitychange', this.reconnect)
    this.master = ctx.createGain()
    this.score = new ChapterScore(ctx, this.master, scoreUrl, .29, 3.4)
    this.score.block(this.paused || this.muted || !this.volume)
    this.master.gain.value = this.muted || this.paused ? 0 : this.volume
    this.muffleFilter = ctx.createBiquadFilter()
    this.muffleFilter.type = 'lowpass'
    this.muffleFilter.frequency.value = 18000
    this.ambience = ctx.createGain()
    this.muffleFilter.connect(this.ambience).connect(this.master).connect(ctx.destination)
    const buf = (this.noise = noiseBuffer(ctx))
    const layer = (type: BiquadFilterType, freq: number, q: number) => {
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      src.playbackRate.value = 0.9 + Math.random() * 0.2
      const filter = ctx.createBiquadFilter()
      filter.type = type
      filter.frequency.value = freq
      filter.Q.value = q
      const gain = ctx.createGain()
      gain.gain.value = 0
      src.connect(filter).connect(gain).connect(this.muffleFilter)
      src.start(0, Math.random() * 2)
      return { gain, filter }
    }
    this.wind = layer('bandpass', 420, 0.7)
    this.hiss = layer('highpass', 2600, 0.5)
    this.breath = layer('bandpass', 900, 1.4)
    this.spray = layer('bandpass', 3800, 0.7)
  }

  /** 0..1 edge bite from carving or braking; drives the snow-spray layer. */
  setCarve(amount: number) {
    this.carve = Math.max(0, Math.min(1, amount))
  }

  setMuted(m: boolean) {
    this.muted = m
    this.applyGain()
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value))
    this.applyGain()
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return
    this.paused = paused
    if (paused) void this.ctx?.suspend()
    else if (this.ctx) resumeAudio(this.ctx)
    this.applyGain()
  }

  private applyGain() {
    this.score?.block(this.paused || this.muted || !this.volume)
    if (this.ctx) this.master.gain.setTargetAtTime(
      this.muted || this.paused ? 0 : this.volume, this.ctx.currentTime, 0.05,
    )
  }

  update(dt: number, f: AudioFrame) {
    const ctx = this.ctx
    if (!ctx) return
    this.t += dt
    const now = ctx.currentTime
    const ramp = (p: AudioParam, v: number, tc = 0.15) => p.setTargetAtTime(v, now, tc)
    // wind: always present, gusting; louder and lower with wind strength and whiteout
    const gust = 0.75 + 0.25 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.23 + 1.3)
    // occasional strong gusts swell over the base wind, more often in a strong crosswind
    if (Math.random() < dt * (0.04 + f.wind / 45 + f.whiteout * 0.08)) this.gustBoost = 0.6 + Math.random() * 0.4
    this.gustBoost *= Math.exp(-dt / 1.6)
    if (this.windHold > 0) this.windHold = Math.max(0, this.windHold - dt)
    const base = Math.min(1, 0.12 + f.wind / 9 + f.whiteout * 0.5) * gust
    const windAmt = this.windHold > 0 ? 0 : Math.min(1.25, base * (1 + 0.7 * this.gustBoost))
    ramp(this.wind.gain.gain, windAmt * 0.9, this.windHold > 0 ? 0.08 : 0.45)
    ramp(this.wind.filter.frequency, 300 + 500 * gust + 250 * f.whiteout + 450 * this.gustBoost, 0.3)
    // snow spray: edges biting in a carve or a brake, scaled by speed
    const sprayAmt = f.airborne ? 0 : this.carve * Math.min(1, f.speed / 12)
    ramp(this.spray.gain.gain, sprayAmt * 0.32, 0.05)
    ramp(this.spray.filter.frequency, 2600 + 2200 * this.carve, 0.08)
    // ski hiss: proportional to speed, silent in the air
    const hissAmt = f.airborne ? 0 : Math.min(1, f.speed / 20)
    ramp(this.hiss.gain.gain, hissAmt * 0.35, 0.05)
    ramp(this.hiss.filter.frequency, 1800 + f.speed * 90, 0.1)
    // breathing: ~0.4 Hz when calm, faster and louder when cold or in the whiteout
    const effort = Math.min(1, f.whiteout * 0.8 + (100 - f.warmth) / 120 + f.speed / 60)
    const rate = 0.35 + effort * 0.35
    const phase = Math.max(0, Math.sin(this.t * Math.PI * 2 * rate)) ** 3
    ramp(this.breath.gain.gain, phase * (0.05 + effort * 0.22), 0.06)
    // tent interior: storm drops away
    ramp(this.muffleFilter.frequency, 18000 - 17300 * f.muffle, 0.4)
  }

  /** Run is over: skis stop, breathing fades; inside the tent the storm is muffled. */
  settle(inTent: boolean) {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime
    this.hiss.gain.gain.setTargetAtTime(0, now, 0.3)
    this.spray.gain.gain.setTargetAtTime(0, now, 0.2)
    this.breath.gain.gain.setTargetAtTime(0, now, 1.2)
    if (inTent) {
      this.muffleFilter.frequency.setTargetAtTime(700, now, 0.5)
      this.wind.gain.gain.setTargetAtTime(0.25, now, 1.5)
    }
  }

  /** Short low thud for collisions; heavier = lower and louder. */
  thud(heavy: boolean) {
    const ctx = this.ctx
    if (!ctx) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(heavy ? 110 : 170, ctx.currentTime)
    o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.25)
    g.gain.setValueAtTime(heavy ? 0.6 : 0.3, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
    o.connect(g).connect(this.master)
    o.start()
    o.stop(ctx.currentTime + 0.4)
  }

  private windHold = 0

  /** One-shot filtered noise burst. */
  private burst(type: BiquadFilterType, from: number, to: number, peak: number, dur: number, at = 0, q = 0.8) {
    const ctx = this.ctx
    if (!ctx) return
    const t0 = ctx.currentTime + at
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, t0)
    filter.frequency.exponentialRampToValueAtTime(to, t0 + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.04, dur * 0.3))
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(filter).connect(g).connect(this.muffleFilter)
    src.start(t0, Math.random())
    src.stop(t0 + dur + 0.05)
  }

  /** One-shot pitched voice with a frequency glide. */
  private tone(type: OscillatorType, from: number, to: number, peak: number, dur: number, at = 0, lowpass = 0) {
    const ctx = this.ctx
    if (!ctx) return
    const t0 = ctx.currentTime + at
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, t0)
    o.frequency.exponentialRampToValueAtTime(to, t0 + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, dur * 0.2))
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    let out: AudioNode = o
    if (lowpass) {
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = lowpass
      out = o.connect(f)
    }
    out.connect(g).connect(this.muffleFilter)
    o.start(t0)
    o.stop(t0 + dur + 0.05)
  }

  /** Leaving a lip: rising air whoosh. */
  takeoff(ramp: boolean) {
    this.burst('bandpass', 500, ramp ? 2200 : 1500, ramp ? 0.5 : 0.3, ramp ? 0.45 : 0.3)
  }

  /** Touchdown: packed-snow crunch plus a soft body thump, harder at speed. */
  land(speed: number, ramp: boolean) {
    const k = Math.min(1, speed / 18) * (ramp ? 1 : 0.6)
    this.burst('lowpass', 2400, 300, 0.25 + 0.45 * k, 0.32, 0, 0.5)
    this.tone('sine', 120, 45, 0.2 + 0.3 * k, 0.22)
  }

  /** Close pass: a bright two-note chime. */
  nearMiss() {
    this.tone('sine', 1318, 1318, 0.16, 0.18)
    this.tone('sine', 1976, 1976, 0.14, 0.3, 0.09)
    this.burst('highpass', 3000, 6000, 0.12, 0.25, 0, 0.4)
  }

  /** Item picked up: warm rising arpeggio. */
  pickup() {
    ;[523, 659, 784].forEach((hz, i) => this.tone('triangle', hz, hz, 0.14, 0.4, i * 0.08))
  }

  /** The freed dog barks twice. */
  bark() {
    for (const at of [0.05, 0.32]) {
      this.tone('sawtooth', 520, 300, 0.18, 0.14, at, 1600)
      this.burst('bandpass', 900, 600, 0.12, 0.12, at, 2)
    }
  }

  /** Startled wildlife calls. */
  wildlife(species: 'penguin' | 'skua' | 'seal') {
    if (species === 'penguin') {
      // a few overlapping honking brays
      for (let i = 0; i < 4; i++) {
        const base = 420 + Math.random() * 160
        this.tone('sawtooth', base, base * 1.5, 0.07, 0.16, i * 0.11 + Math.random() * 0.05, 1800)
      }
    } else if (species === 'skua') {
      // sharp descending cries overhead
      this.tone('sawtooth', 1900, 1150, 0.08, 0.32, 0, 3200)
      this.tone('sawtooth', 2000, 1200, 0.07, 0.28, 0.4, 3200)
    } else {
      // low grumbling grunt and a slide over ice
      this.tone('sawtooth', 150, 85, 0.2, 0.45, 0, 420)
      this.burst('bandpass', 1400, 700, 0.12, 0.8, 0.2, 1.2)
    }
  }

  /** Pocket watch: wind drops out for a few seconds while distant hoofbeats pass. */
  timeStop(seconds = 3) {
    const ctx = this.ctx
    if (!ctx) return
    this.windHold = seconds
    const t0 = ctx.currentTime + 0.4
    for (let i = 0; i < 10; i++) {
      // gallop pattern: da-da-dum, getting quieter
      const t = t0 + Math.floor(i / 3) * 0.55 + (i % 3) * 0.12
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(95, t)
      o.frequency.exponentialRampToValueAtTime(45, t + 0.09)
      g.gain.setValueAtTime(0.18 * (1 - i / 12), t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
      o.connect(g).connect(this.muffleFilter)
      o.start(t)
      o.stop(t + 0.14)
    }
  }

  /** Ice-crack cue (act 4 warning): a few filtered clicks. */
  crack() {
    const ctx = this.ctx
    if (!ctx) return
    for (let i = 0; i < 4; i++) {
      const t0 = ctx.currentTime + i * (0.05 + Math.random() * 0.08)
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'square'
      o.frequency.setValueAtTime(1400 + Math.random() * 900, t0)
      g.gain.setValueAtTime(0.12, t0)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06)
      o.connect(g).connect(this.master)
      o.start(t0)
      o.stop(t0 + 0.08)
    }
  }
}
