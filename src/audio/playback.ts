import {t} from '../core/language'

// Run in the original Start / Test sound gesture, before the first voice fetch.
// Safari can classify Web Audio alone as ambient audio. Feature-detect Audio Session.
export function mediaPlayback() {
  const session = (navigator as Navigator & {audioSession?: {type:string}}).audioSession
  try {
    if (session && session.type !== 'playback') session.type = 'playback'
  } catch { /* The embedded browser may expose a read-only session. */ }
}

export function resumeAudio(ctx: AudioContext) {
  if (ctx.state !== 'running' && ctx.state !== 'closed') {
    void ctx.resume().catch(() => { /* A second user gesture can be required. */ })
  }
}

// One context per chapter. Interruptions differ from an intentional pause.
// Listen outside the game UI so that a cinematic can recover too.
export function recoverAudio(ctx: AudioContext, paused: () => boolean) {
  const retry = document.createElement('button')
  retry.id = 'resume-audio'
  retry.type = 'button'
  retry.hidden = true
  retry.style.cssText = 'position:fixed;left:50%;top:21%;transform:translateX(-50%);z-index:9999;background:#843e29;color:#fff6df;padding:10px 16px;border:1px solid #ffefd3;border-radius:4px;font:15px system-ui;white-space:nowrap;touch-action:manipulation'
  document.body.append(retry)
  let timer = 0
  const blocked = () => !paused() && !document.hidden && ctx.state !== 'running' && ctx.state !== 'closed'
  function sync() {
    window.clearTimeout(timer)
    if (!blocked()) { retry.hidden = true; return }
    timer = window.setTimeout(() => {
      retry.textContent = t('Tap to resume audio', '点此恢复声音')
      retry.hidden = !blocked()
    }, 550)
  }
  function wake() {
    if (!blocked()) return
    resumeAudio(ctx)
    sync()
  }
  retry.onclick = e => { e.stopPropagation(); wake() }
  ctx.addEventListener('statechange',sync)
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('pageshow', wake)
  window.addEventListener('focus', wake)
  window.addEventListener('click', e => { if (e.target !== retry) wake() }, true)
  window.addEventListener('keydown', wake, true)
  wake()
}
