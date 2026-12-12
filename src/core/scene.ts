import { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

// The single-response entry is deliberately light on GPU memory. No change
// to the normal rendering profile or the player's saved preferences.
export const quick = typeof document !== 'undefined' && document.documentElement.hasAttribute('data-quick')

export function createScene(canvas: HTMLCanvasElement) {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: !quick })
  } catch (error) {
    window.dispatchEvent(new Event('chapter:graphics-error'))
    throw error
  }
  const scene = new Scene()
  scene.background = new Color(0xcddce5)
  const camera = new PerspectiveCamera(68, 1, 0.08, 600)
  scene.add(camera)

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quick ? 1 : 2))
    // A previously wider canvas can inflate window.innerWidth after a tablet rotates.
    const { clientWidth: width, clientHeight: height } = document.documentElement
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  return { scene, camera, renderer }
}
