// Movement gestures belong to the snow surface. Each action button owns a separate pointer,
// so holding the brake or freeing the dog does not consume a steering finger.
export function setupTouch(canvas: HTMLCanvasElement, onJump: () => void) {
  const root = document.documentElement
  root.classList.toggle('touch-input', navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches)
  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') root.classList.add('touch-input')
  }, { capture: true })
  const state = { steer: 0, brake: false, push: false }
  let enabled = false
  let gesture: { id: number; x: number; y: number; jumped: boolean } | null = null
  let swipeBrake = false
  let buttonBrake = false
  canvas.addEventListener('pointerdown', e => {
    if (!enabled || e.pointerType === 'mouse' || gesture) return
    canvas.setPointerCapture(e.pointerId)
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, jumped: false }
  })
  canvas.addEventListener('pointermove', e => {
    if (!gesture || e.pointerId !== gesture.id) return
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y
    state.steer = Math.max(-1, Math.min(1, dx / 64))
    if (dy < -32 && !gesture.jumped) {
      gesture.jumped = true
      onJump()
    }
    swipeBrake = dy > 30
    state.brake = swipeBrake || buttonBrake
  })
  const releaseGesture = (e: PointerEvent) => {
    if (gesture?.id !== e.pointerId) return
    gesture = null
    swipeBrake = false
    state.steer = 0
    state.brake = buttonBrake
  }
  canvas.addEventListener('lostpointercapture', releaseGesture)
  canvas.addEventListener('pointerup', releaseGesture)
  canvas.addEventListener('pointercancel', releaseGesture)

  function holdButton(id: string, change: (held: boolean) => void) {
    const button = document.getElementById(id)!
    let pointer: number | null = null
    button.addEventListener('pointerdown', e => {
      if (!enabled || pointer !== null) return
      pointer = e.pointerId
      button.setPointerCapture(pointer)
      change(true)
    })
    function release(e: PointerEvent) {
      if (e.pointerId !== pointer) return
      pointer = null
      change(false)
    }
    button.addEventListener('pointerup', release)
    button.addEventListener('pointercancel', release)
    button.addEventListener('lostpointercapture', release)
  }
  holdButton('touch-push', held => { state.push = held })
  holdButton('touch-brake', held => {
    buttonBrake = held
    state.brake = held || swipeBrake
  })

  return {
    state,
    enable(active: boolean) {
      enabled = active
      gesture = null
      swipeBrake = buttonBrake = false
      state.steer = 0
      state.brake = state.push = false
    },
  }
}
