import { t } from '../core/language'
import type { Mixer } from '../audio/mixer'

export function showPrologue(audio: Mixer, onDone: () => void) {
  const card = document.querySelector<HTMLButtonElement>('#prologue')!
  const lines = Array.from(card.querySelectorAll<HTMLElement>('.prologue-line'))
  let index = 0
  function finish() {
    if (card.hidden) return
    audio.stopSpeech()
    card.hidden = true
    onDone()
  }
  function next() {
    if (index >= lines.length) return finish()
    void audio.speak('intro-' + (index + 1), 3200, duration => {
      card.style.setProperty('--card-duration', duration + 'ms')
      for (const [i, line] of lines.entries()) line.hidden = i !== index
      card.setAttribute('aria-label', lines[index].textContent + t(' Tap to skip', ' 点击跳过开场'))
      if (index === 0) audio.prepare('intro-2','intro-3','brief-1')
    }, () => { index++; next() })
  }
  card.addEventListener('click', finish, { once: true })
  card.addEventListener('keydown', e => { if (e.key === 'Escape') finish() })
  for (const line of lines) line.hidden = true
  card.hidden = false
  card.focus({ preventScroll: true })
  next()
}
