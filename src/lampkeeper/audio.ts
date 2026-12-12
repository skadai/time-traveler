// Synthesised soundscape for the demo (no audio files): night wind, distant Ottoman mehter drums and zurna drone,
// brazier crackle, fuse hiss, the bombard's boom, falling stone, oil pouring, flame catching, footsteps.
export class Sound {
  ctx: AudioContext | null = null
  master!: GainNode
  private noise!: AudioBuffer
  private crackle!: GainNode
  private drumTimer = 0
  private stepTimer = 0

  start() {
    if (this.ctx) { this.ctx.resume(); return }
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    this.ctx = ctx
    this.master = ctx.createGain(); this.master.gain.value = .9
    const comp = ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(ctx.destination)
    const len = ctx.sampleRate * 2; this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    // wind: band-passed noise with a slow swell
    const wind = this.loopNoise(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .6
    const wg = ctx.createGain(); wg.gain.value = .09; wind.connect(bp); bp.connect(wg); wg.connect(this.master)
    const lfo = ctx.createOscillator(); lfo.frequency.value = .07; const lg = ctx.createGain(); lg.gain.value = .05; lfo.connect(lg); lg.connect(wg.gain); lfo.start()
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = .11; const lg2 = ctx.createGain(); lg2.gain.value = 180; lfo2.connect(lg2); lg2.connect(bp.frequency); lfo2.start()
    // zurna-like distant drone from the camp (two detuned saws, heavily filtered)
    const dg = ctx.createGain(); dg.gain.value = .018; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700
    for (const f of [293.7, 295.1, 440.6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start() }
    lp.connect(dg); dg.connect(this.master)
    const vib = ctx.createOscillator(); vib.frequency.value = .23; const vg = ctx.createGain(); vg.gain.value = .012; vib.connect(vg); vg.connect(dg.gain); vib.start()
    // crackle bus (gain follows distance to the nearest fire)
    this.crackle = ctx.createGain(); this.crackle.gain.value = 0; this.crackle.connect(this.master)
  }
  private loopNoise() { const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(); return s }
  private burst(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass', at = 0, dest?: AudioNode) {
    const ctx = this.ctx!; const t = ctx.currentTime + at
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = .5 + Math.random()
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    s.connect(f); f.connect(g); g.connect(dest || this.master); s.start(t, Math.random()); s.stop(t + dur + .05)
    return { f, g, t }
  }
  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', at = 0, slideTo?: number) {
    const ctx = this.ctx!; const t = ctx.currentTime + at
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .05)
  }
  /** called every frame */
  update(dt: number, fireDist: number, moving: number, running: boolean) {
    if (!this.ctx) return
    // mehter: davul pattern  DUM . dum DUM . . dum .  with an occasional zil crash, far away
    this.drumTimer -= dt
    if (this.drumTimer <= 0) {
      const pat = [1, 0, .5, 1, 0, 0, .5, 0]; const step = (performance.now() / 420 | 0) % 8
      if (pat[step]) { this.tone(62, .5, .16 * pat[step], 'sine', 0, 44); this.burst(.12, 180, 1, .05 * pat[step], 'lowpass') }
      if (step === 0 && Math.random() < .3) this.burst(1.2, 6000, .7, .02, 'highpass')
      this.drumTimer = .42
    }
    // brazier crackle
    this.crackle.gain.setTargetAtTime(Math.max(0, 1 - fireDist / 9) * .9, this.ctx.currentTime, .2)
    if (fireDist < 9 && Math.random() < dt * 14) this.burst(.03 + Math.random() * .04, 2500 + Math.random() * 3000, 2, .12 * Math.random(), 'bandpass', 0, this.crackle)
    // footsteps on stone
    if (moving > .1) {
      this.stepTimer -= dt * (running ? 1.7 : 1)
      if (this.stepTimer <= 0) { this.burst(.07, 900, 1.2, .07, 'bandpass'); this.stepTimer = .5 }
    }
  }
  fuse() { if (!this.ctx) return; const b = this.burst(2.2, 5200, .8, .05, 'highpass'); b.g.gain.setValueAtTime(.015, b.t); b.g.gain.linearRampToValueAtTime(.06, b.t + 2) }
  boom(dist: number) {
    if (!this.ctx) return
    const k = Math.max(.35, 1 - dist / 120)
    this.tone(48, 2.6, .9 * k, 'sine', 0, 26); this.tone(90, .8, .4 * k, 'triangle', 0, 40)
    this.burst(2.8, 220, .5, .8 * k, 'lowpass'); this.burst(.5, 1400, .6, .35 * k, 'bandpass')
    for (let i = 0; i < 14; i++) this.burst(.12, 600 + Math.random() * 1500, 2, .2 * k * Math.random(), 'bandpass', .35 + Math.random() * 1.6)   // falling stones
  }
  pour() { if (!this.ctx) return; const b = this.burst(1.0, 900, 3, .08, 'bandpass'); b.f.frequency.linearRampToValueAtTime(1800, b.t + 1) }
  ignite() { if (!this.ctx) return; const b = this.burst(.6, 400, .7, .25, 'lowpass'); b.f.frequency.linearRampToValueAtTime(2400, b.t + .25); this.tone(660, .5, .05, 'sine') }
  thud() { if (!this.ctx) return; this.tone(80, .35, .4, 'sine', 0, 50); this.burst(.25, 500, 1, .3, 'lowpass') }
  chime() { if (!this.ctx) return; for (const [f, a] of [[523.3, 0], [659.3, .12], [784, .24]]) this.tone(f, 1.4, .08, 'triangle', a) }
}
