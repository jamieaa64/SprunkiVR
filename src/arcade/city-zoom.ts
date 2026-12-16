import * as T from 'three'
import { clamp, floor, vec } from './common'
import { cols, rows } from './town.mjs'
import { stamp } from './city-tools'
import './city-zoom.css'

const stops = [1 / 3, 0.5, 0.75, 1, 1.5, 2, 3, 4]
const maxZoom = stops[stops.length - 1]
const tolerance = 8 // Finger movement in CSS pixels before painting starts.

export function cityZoom(
  tools: HTMLElement,
  camera: T.PerspectiveCamera,
  point: (id: number, ray: T.Ray, down: boolean) => void,
  up: (id: number) => void,
) {
  const panel = document.createElement('div')
  panel.id = 'city-zoom'
  panel.setAttribute('role', 'group')
  panel.setAttribute('aria-label', 'City view')
  panel.hidden = true
  tools.before(panel)
  const center = vec(),
    renderedCenter = vec()
  let zoom = 1,
    yaw = 0,
    tilt = 0,
    minimum = 1
  const axis = vec(0, 1, 0),
    horizontal = vec(1, 0, 0)
  function reset() {
    center.set(0, 0, 0)
    yaw = tilt = 0
    setZoom(1)
  }
  function pan(delta: T.Vector3) {
    center.add(delta)
    setZoom(zoom)
  }
  // Multiple drag events can use the same rendered ray before the next frame.
  function dragTo(delta: T.Vector3) {
    center.copy(renderedCenter).add(delta)
    setZoom(zoom)
  }
  function rotate(angle: number) {
    yaw += angle
  }
  function expand(level: number) {
    minimum = level ? 1 / 3 : 1
    setZoom(zoom)
  }
  window.addEventListener(
    'wheel',
    (e) => {
      if (
        panel.hidden ||
        !(e.target instanceof HTMLCanvasElement) ||
        document.querySelector('dialog[open]')
      )
        return
      e.preventDefault()
      const scale = e.deltaMode ? 16 : 1
      if (e.ctrlKey) setZoom(zoom * Math.exp(-e.deltaY * scale * 0.006))
      else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        rotate((e.deltaX || e.deltaY) * scale * 0.006)
      else tilt = clamp(tilt + clamp(e.deltaY * scale, -200, 200) * 0.002, -0.47, 0.51)
    },
    { passive: false },
  )
  // Keep the camera launcher stationary while the controls open to its left.
  const pad = document.createElement('div')
  pad.id = 'city-camera-pad'
  panel.append(pad)
  function toggleCamera(open: boolean) {
    pad.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    toggle.title = open ? 'Hide camera controls' : 'Show camera controls'
    toggle.setAttribute('aria-label', toggle.title)
  }
  function button(id: string, label: string, text: string, action: () => void) {
    const el = document.createElement('button')
    el.id = 'city-zoom-' + id
    el.title = label
    el.setAttribute('aria-label', label)
    el.textContent = text
    el.onclick = () => {
      if (!touches.size) action()
    }
    pad.append(el)
    return el
  }
  const toggle = button('toggle', 'Camera controls', '', () => toggleCamera(pad.hidden))
  toggle.append(stamp('reset'))
  toggle.setAttribute('aria-controls', pad.id)
  panel.append(toggle)
  toggleCamera(false)
  function nudge(x: number, z: number) {
    pan(vec(x, 0, z).applyAxisAngle(axis, yaw).multiplyScalar(1.3 / zoom))
  }
  button('left', 'Turn left', '↶', () => rotate(-Math.PI / 8))
  button('north', 'Pan up', '↑', () => nudge(0, -1))
  button('right', 'Turn right', '↷', () => rotate(Math.PI / 8))
  const more = button('in', 'Zoom in', '+', () => setZoom(stops.find((v) => v > zoom) ?? maxZoom))
  button('west', 'Pan left', '←', () => nudge(-1, 0))
  const fit = button('fit', 'Reset camera', '', reset)
  button('east', 'Pan right', '→', () => nudge(1, 0))
  button('higher', 'Higher angle', '⇈', () => { tilt = Math.min(0.51, tilt + 0.12) })
  button('south', 'Pan down', '↓', () => nudge(0, 1))
  button('lower', 'Lower angle', '⇊', () => { tilt = Math.max(-0.47, tilt - 0.12) })
  const less = button('out', 'Zoom out', '−', () =>
    setZoom(stops[stops.findIndex((v) => v >= zoom) - 1] ?? 1),
  )
  function setZoom(scale: number) {
    zoom = clamp(scale, minimum, maxZoom)
    const limit = minimum === 1 ? 0.5 : 1.5
    center.x = clamp(center.x, -cols * limit, cols * limit)
    center.z = clamp(center.z, -rows * limit, rows * limit)
    const label = Math.round(zoom * 10) / 10 + '×'
    if (fit.textContent !== label) fit.textContent = label
    less.disabled = zoom <= minimum
    more.disabled = zoom === maxZoom
  }
  setZoom(1)

  const touches = new Map<number, T.Vector2>()
  const startRay = new T.Ray()
  let drag: number | undefined,
    multiple = false
  let hold: number | undefined
  const ray = new T.Raycaster()
  const midpoint = new T.Vector2()
  const origin = vec(),
    anchor = vec()
  let startAngle = 0,
    initialYaw = 0,
    initialTilt = 0,
    startX = 0,
    startY = 0,
    span = 0,
    initialZoom = 1,
    tapUntil = 0,
    orbiting = false

  // Measure every event from the original pair. Only changing finger spacing
  // moves the zoom centre. Parallel swipes orbit the plot already in view.
  function pinch(start: boolean) {
    if (touches.size !== 2) {
      tapUntil = 0
      return
    }
    const [a, b] = touches.values()
    const distance = Math.max(12, a.distanceTo(b))
    const x = (a.x + b.x) / 2,
      y = (a.y + b.y) / 2
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    if (start) {
      initialYaw = yaw
      initialTilt = tilt
      startAngle = angle
      span = distance
      initialZoom = zoom
      startX = x
      startY = y
      orbiting = false
      origin.copy(center)
      midpoint.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
      ray.setFromCamera(midpoint, camera)
      if (!ray.ray.intersectPlane(floor, anchor)) anchor.copy(origin)
      return
    }
    const dx = x - startX,
      dy = y - startY
    const twist = Math.atan2(Math.sin(startAngle - angle), Math.cos(startAngle - angle))
    if (
      !orbiting &&
      Math.max(Math.hypot(dx, dy), Math.abs(distance - span), (Math.abs(twist) * span) / 2) < tolerance
    )
      return
    orbiting = true
    tapUntil = 0
    yaw = initialYaw + twist - (dx * Math.PI) / innerWidth
    tilt = clamp(initialTilt + (dy * 1.6) / innerHeight, -0.47, 0.51)
    const next = clamp((initialZoom * distance) / span, minimum, maxZoom)
    center.copy(origin).lerp(anchor, 1 - initialZoom / next)
    setZoom(next)
  }
  function cancel() {
    clearTimeout(hold)
    if (drag !== undefined) up(drag)
    drag = undefined
    multiple = false
    touches.clear()
  }
  window.addEventListener('resize', cancel)
  function touch(e: PointerEvent, r: T.Ray, grab: boolean) {
    if (panel.hidden || e.pointerType !== 'touch') return false
    const id = e.pointerId
    if (e.type === 'pointerdown') {
      touches.set(id, new T.Vector2(e.clientX, e.clientY))
      if (touches.size === 1) {
        startRay.copy(r)
        // A stationary hold can lift a resident with Grab. Never place or
        // erase on a timer while the second finger might still be arriving.
        if (grab)
          hold = window.setTimeout(() => {
            drag = id
            point(id, startRay, true)
          }, 200)
      } else {
        clearTimeout(hold)
        tapUntil = touches.size === 2 && drag === undefined ? performance.now() + 280 : 0
        if (drag !== undefined) up(drag)
        drag = undefined
        multiple = true
        pinch(true)
      }
      return true
    }
    const pos = touches.get(id)
    if (!pos) return false
    if (e.type === 'pointermove') {
      if (multiple) {
        pos.set(e.clientX, e.clientY)
        pinch(false)
      } else {
        if (drag === undefined) {
          if (Math.hypot(e.clientX - pos.x, e.clientY - pos.y) < tolerance) return true
          clearTimeout(hold)
          drag = id
          point(id, startRay, true)
        }
        point(id, r, false)
      }
    } else {
      clearTimeout(hold)
      if (multiple && touches.size === 2 && e.type === 'pointerup' && performance.now() < tapUntil)
        rotate(Math.PI / 4)
      tapUntil = 0
      touches.delete(id)
      if (!multiple) {
        if (e.type === 'pointerup' && drag === undefined) point(id, startRay, true)
        up(id)
        drag = undefined
      }
      // A pinch stays a camera gesture until the last finger leaves.
      if (!touches.size) multiple = false
      else pinch(true)
    }
    return true
  }

  function show(on: boolean) {
    if (panel.hidden === !on) return
    if (!on) {
      cancel()
      toggleCamera(false)
    }
    panel.hidden = !on
  }
  function frame(eye: T.Vector3, look: T.Vector3) {
    eye.sub(look)
    if (tilt) eye.applyAxisAngle(horizontal, -tilt)
    eye
      .applyAxisAngle(axis, yaw)
      .multiplyScalar(1 / zoom)
      .add(center)
    renderedCenter.copy(center)
    look.copy(center)
  }
  return {
    show,
    frame,
    pan,
    dragTo,
    reset,
    rotate,
    expand,
    overview() {
      center.set(0, 0, 0)
      yaw = tilt = 0
      minimum = 1 / 3
      setZoom(minimum)
    },
    touch,
    cancel,
    stop() {
      show(false)
      minimum = 1
      reset()
    },
  }
}
