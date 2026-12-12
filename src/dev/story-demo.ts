// Dev-only harness for story/director/UI without the 3D world. Not part of the production build.
import { createStory } from '../story'

const story = createStory()
const bg = document.getElementById('bg')!
const params = new URLSearchParams(location.search)
let speedScale = Number(params.get('x') ?? 1) // 1 = design pace (~220 s to finish)
let progress = 0
let started = false
let last = performance.now()

;(window as unknown as Record<string, unknown>).STORY = story
;(window as unknown as Record<string, unknown>).DEMO = {
  setProgress: (p: number) => (progress = p),
  start: () => begin(),
  speed: (x: number) => (speedScale = x),
}

function begin() {
  if (started) return
  started = true
  story.start()
}
story.setRetryHandler(() => {
  progress = 0
  started = false
})

addEventListener('keydown', (e) => {
  const s = story.state
  switch (e.key.toLowerCase()) {
    case 'enter':
      begin()
      break
    case 'e':
      story.interact()
      break
    case 'h':
      s.emit('hit', { severity: 'light' })
      break
    case 'j':
      s.emit('hit', { severity: 'heavy' })
      break
    case 'f':
      s.emit('fall', { reason: 'crash' })
      break
    case 'c':
      s.emit('fall', { reason: 'crevasse' })
      break
    case 'g':
      story.director.collect('side.dog')
      break
    case 'p':
      story.director.collect('pickup.photo')
      break
    case 'w':
      story.director.collect('pickup.watch')
      break
    case '+':
      speedScale *= 2
      break
    case '-':
      speedScale /= 2
      break
    case 'r':
      story.reset()
      progress = 0
      started = false
      break
  }
})

function frame(t: number) {
  const dt = Math.min((t - last) / 1000, 0.05)
  last = t
  const phase = story.state.snapshot.phase
  const moving = started && phase === 'playing'
  if (moving) progress = Math.min(0.999, progress + (dt * speedScale) / 220)
  story.update(dt * speedScale, progress, moving ? 15 : 0)
  const sky = story.env.sky
  bg.style.background = `linear-gradient(${sky.zenith}, ${sky.horizon} 70%, #F4F1EC)`
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
