import { quick } from '../core/scene'
import { t } from '../core/language'
import type { PerspectiveCamera } from 'three'
import type { QualityLevel, RenderPipeline } from '../render/pipeline'
import type { Mixer } from '../audio/mixer'

const storageKey = 'last-five-miles.preferences.v1'

function inRange(value: unknown, low: number, high: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(high, Math.max(low, value)) : fallback
}

function isQuality(value: unknown): value is QualityLevel {
  return value === 'low' || value === 'medium' || value === 'high'
}

export function setupSettings(camera: PerspectiveCamera, audio: Mixer, pipeline: RenderPipeline) {
  let saved: Record<string, unknown> = {}
  try { saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {} } catch { /* file previews can disable storage */ }
  const values = {
    thirdPerson: saved.thirdPerson !== false,
    quality: quick ? 'low' : isQuality(saved.quality) ? saved.quality : pipeline.getQuality(),
    motion: typeof saved.motion === 'boolean' ? saved.motion : !matchMedia('(prefers-reduced-motion: reduce)').matches,
    fov: inRange(saved.fov, 55, 95, camera.fov),
    volume: inRange(saved.volume, 0, 100, 80),
  }
  const view = document.querySelector<HTMLSelectElement>('#view')!
  const switchView = document.querySelector<HTMLButtonElement>('#switch-view')!
  const world = document.querySelector<HTMLCanvasElement>('#world')!
  const quality = document.querySelector<HTMLSelectElement>('#quality')!
  const motion = document.querySelector<HTMLInputElement>('#motion')!
  const fov = document.querySelector<HTMLInputElement>('#fov')!
  const volume = document.querySelector<HTMLInputElement>('#volume')!
  const fovValue = document.querySelector<HTMLOutputElement>('#fov-value')!
  const volumeValue = document.querySelector<HTMLOutputElement>('#volume-value')!
  view.value = values.thirdPerson ? 'third' : 'first'
  quality.value = values.quality
  motion.checked = values.motion
  fov.value = String(values.fov)
  volume.value = String(values.volume)

  function apply(save: boolean) {
    values.thirdPerson = view.value === 'third'
    const nextView = values.thirdPerson ? t('First person','第一人称') : t('Third person','第三人称')
    switchView.textContent = nextView
    switchView.title = t('Switch to ', '切换至') + nextView + ' (V)'
    switchView.setAttribute('aria-label', t('Switch to ', '切换至') + nextView)
    world.setAttribute('aria-label', view.selectedOptions[0].text + t(' skiing in Antarctica', '南极滑雪场景'))
    if (isQuality(quality.value)) values.quality = quality.value
    if (values.quality !== pipeline.getQuality()) pipeline.setQuality(values.quality)
    values.motion = motion.checked
    values.fov = fov.valueAsNumber
    values.volume = volume.valueAsNumber
    camera.fov = values.fov
    camera.updateProjectionMatrix()
    audio.setVolume(values.volume / 100)
    fovValue.value = values.fov + '°'
    volumeValue.value = values.volume + '%'
    document.getElementById('listen')!.textContent = values.volume ? t('Test sound','试听') : t('Unmute','开启声音')
    if (save) {
      const preferences = quick ? { ...values, quality: saved.quality } : values
      try { localStorage.setItem(storageKey, JSON.stringify(preferences)) } catch { /* session settings still apply */ }
    }
  }
  view.addEventListener('change', () => apply(true))
  switchView.addEventListener('click', () => {
    view.value = values.thirdPerson ? 'first' : 'third'
    apply(true)
  })
  quality.addEventListener('change', () => apply(true))
  motion.addEventListener('change', () => apply(true))
  fov.addEventListener('input', () => apply(true))
  volume.addEventListener('input', () => {
    audio.setMuted(false)
    apply(true)
  })
  apply(false)
  return Object.assign(values, { refresh: () => apply(false) })
}
