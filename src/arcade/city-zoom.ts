import * as T from 'three'
import { clamp, floor, vec } from './common'
import { cols, rows } from './town.mjs'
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
    minimum = 1
  const axis = vec(0, 1, 0)
  function reset() {
    center.set(0, 0, 0)
    yaw = 0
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
      else pan(vec(0, 0, (clamp(e.deltaY * scale, -200, 200) * 0.013) / zoom).applyAxisAngle(axis, yaw))
    },
    { passive: false },
  )
  function button(id: string, label: string, text: string, action: () => void) {
    const el = document.createElement('button')
    el.id = 'city-zoom-' + id
    el.title = label
    el.setAttribute('aria-label', label)
    el.textContent = text
    el.onclick = () => {
      if (!touches.size) action()
    }
    panel.append(el)
    return el
  }
  const more = button('in', 'Zoom in', '+', () => setZoom(stops.find((v) => v > zoom) ?? maxZoom))
  const fit = button('fit', 'Reset camera', '', reset)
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
  const projection = new T.PerspectiveCamera()
  const ray = new T.Raycaster()
  const midpoint = new T.Vector2()
  const anchor = vec(),
    origin = vec(),
    current = vec()
  let startAngle = 0,
    initialYaw = 0,
    span = 0,
    initialZoom = 1

  // Project both midpoints with the camera from the start of the gesture.
  // This keeps the plot under the fingers fixed as their separation changes,
  // even if several pointer events arrive between two rendered frames.
  function pinch(start: boolean) {
    if (touches.size !== 2) return
    const [a, b] = touches.values()
    const distance = Math.max(12, a.distanceTo(b))
    midpoint.set((a.x + b.x) / innerWidth - 1, 1 - (a.y + b.y) / innerHeight)
    if (start) {
      initialYaw = yaw
      startAngle = Math.atan2(b.y - a.y, b.x - a.x)
      span = distance
      initialZoom = zoom
      origin.copy(center)
      projection.copy(camera, false)
    }
    ray.setFromCamera(midpoint, projection)
    if (!ray.ray.intersectPlane(floor, current)) return
    if (start) {
      anchor.copy(current)
      return
    }
    const next = clamp((initialZoom * distance) / span, minimum, maxZoom)
    yaw = initialYaw + startAngle - Math.atan2(b.y - a.y, b.x - a.x)
    center
      .copy(anchor)
      .addScaledVector(current.sub(origin).applyAxisAngle(axis, yaw - initialYaw), -initialZoom / next)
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
    if (!on) cancel()
    panel.hidden = !on
  }
  function frame(eye: T.Vector3, look: T.Vector3) {
    eye
      .sub(look)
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
      yaw = 0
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
