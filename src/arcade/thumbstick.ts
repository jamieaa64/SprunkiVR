import './thumbstick.css'

// Return axes in the same coordinates as the left XR stick. Capture only this
// finger so a second one can still aim on the canvas.
export function thumbstick(tools: HTMLElement, unlock: () => void) {
  const touch = matchMedia('(any-pointer: coarse)')
  const base = document.createElement('div')
  base.id = 'move-stick'
  base.hidden = true
  base.setAttribute('aria-hidden', 'true')
  base.innerHTML = '<i></i><i></i><i></i><i></i><span></span>'
  const knob = base.querySelector('span')!
  tools.before(base)
  const axes = { x: 0, z: 0 }
  let finger: number | undefined,
    originX = 0,
    originY = 0,
    radius = 1
  let active: 'x' | 'xz' | undefined

  function reset() {
    const captured = finger
    finger = undefined
    axes.x = axes.z = 0
    if (captured === undefined) return
    if (base.hasPointerCapture(captured)) base.releasePointerCapture(captured)
    knob.style.transform = ''
    base.classList.remove('held')
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== finger) return
    const dx = (e.clientX - originX) / radius
    const dz = active === 'xz' ? (e.clientY - originY) / radius : 0
    const distance = Math.hypot(dx, dz)
    const length = Math.max(1, distance)
    const x = dx / length,
      z = dz / length
    knob.style.transform = 'translate(' + x * radius + 'px,' + z * radius + 'px)'
    const force = Math.max(0, (Math.min(1, distance) - 0.16) / 0.84)
    axes.x = distance ? (force * dx) / distance : 0
    axes.z = distance ? (force * dz) / distance : 0
  }
  base.onpointerdown = (e) => {
    if (e.button !== 0 || finger !== undefined || !active) return
    e.preventDefault()
    unlock()
    const rect = base.getBoundingClientRect()
    originX = rect.left + rect.width / 2
    originY = rect.top + rect.height / 2
    radius = rect.width * 0.305
    finger = e.pointerId
    base.setPointerCapture(finger)
    base.classList.add('held')
    move(e)
  }
  base.onpointermove = move
  base.onpointerup =
    base.onpointercancel =
    base.onlostpointercapture =
      (e) => {
        if (e.pointerId === finger) reset()
      }
  base.oncontextmenu = (e) => e.preventDefault()
  window.addEventListener('resize', reset)
  document.addEventListener('visibilitychange', reset)
  function show(axis?: 'x' | 'xz', force = false) {
    const next = force || touch.matches ? axis : undefined
    if (active === next) return
    reset()
    active = next
    base.hidden = !next
    if (next) {
      base.dataset.axis = next
      tools.dataset.stick = next
    } else delete tools.dataset.stick
  }
  return { axes, reset, show }
}
