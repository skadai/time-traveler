// Dev-only fixed camera poses that match the approved concept frames in art/concepts/.
// Open http://localhost:5179/?shot=sastrugi (etc.) to get a frozen, HUD-free frame at the
// same spot every time, then compare it side by side with the concept (docs/art-direction.md).
import { ACTS } from '../story/acts'
import { LENGTH, features } from '../world/course'

export interface ShotPose {
  distance: number
  x: number
  yaw?: number
  pitch?: number
}

const at = (id: string) => (ACTS.flatMap(a => a.triggers).find(t => t.id === id)?.at ?? 0) * LENGTH
const firstCrevasse = features.find(f => f.kind === 'crevasse')

export const SHOTS: Record<string, ShotPose> = {
  depot: { distance: 22, x: 0 }, // 01-depot.jpg
  sastrugi: { distance: 260, x: 0 }, // 02-sastrugi.jpg
  sledge: { distance: at('side.dog') - 4.5, x: 5.3, yaw: .03, pitch: -.08 }, // 03-sledge.jpg
  crevasse: { distance: (firstCrevasse?.distance ?? 720) - 3.5, x: (firstCrevasse?.x ?? 0) - Math.sign(firstCrevasse?.x ?? 1)*2.7, yaw: -Math.sign(firstCrevasse?.x ?? 1)*1.04, pitch: -.29 }, // 04-crevasse.jpg
  stranger: { distance: at('echo.oates.appear') + 6, x: 0 }, // 05-stranger.jpg
  last500: { distance: LENGTH - 80, x: 0 }, // 06-last500.jpg
}

/** Pose for ?shot=<name>, or undefined. Hides every DOM layer except the 3D canvas. */
export function requestedShot(): ShotPose | undefined {
  const pose = SHOTS[new URLSearchParams(location.search).get('shot') ?? '']
  if (!pose) return undefined
  const style = document.createElement('style')
  style.textContent = 'body > :not(#world) { display: none !important }'
  document.head.append(style)
  return pose
}
