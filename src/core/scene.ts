import { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  const scene = new Scene()
  scene.background = new Color(0xcddce5)
  const camera = new PerspectiveCamera(68, 1, 0.08, 600)
  scene.add(camera)

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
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
