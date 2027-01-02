import type { Group, Vector3 } from 'three'
import { clamp, vec, type Button } from './common'
import { saloonZ, spacing } from './rail-walk.mjs'

export const orbit = 3, fly = 7

// The engine leads the moving room. Find the actual closest coach on bends
// to keep the right interior and diners visible during flight.
const point = vec()
export function nearestCar(position: Vector3, train: Group[], count: number) {
  point.copy(position).applyMatrix4(train[0].matrix)
  let nearest = 0
  for (let i = 1; i < count; i++)
    if (point.distanceToSquared(train[i].position) < point.distanceToSquared(train[nearest].position)) nearest = i
  return nearest
}

// Flight is local to the engine. The train supplies translation and heading,
// but looking around never swings the eye around a target.
export function explorer() {
  const panel = document.createElement('div')
  panel.id = 'rail-explore'
  panel.hidden = true
  const position = vec()
  const state = { radius: 16, height: 1.03, along: 0, position }
  const flight: Button[] = [
    ['ahead', 'Fly forward'], ['leftward', 'Fly left'], ['rightward', 'Fly right'],
    ['astern', 'Fly backwards'], ['raise', 'Fly up'], ['lower', 'Fly down'],
  ]
  const zoom: Button[] = [['nearer', 'Zoom in'], ['farther', 'Zoom out']]
  const held = new Map<number, string>()
  let view = 0, pinch = 0, dolly = 0, end = 0
  function adjust(key: string, amount = 1) {
    if (key === 'nearer' || key === 'farther') {
      const delta = (key === 'nearer' ? 1 : -1) * amount
      if (view === fly) dolly += delta * 0.65
      else state.radius = clamp(state.radius * Math.exp(-0.23 * delta), 0.28, 99)
    } else if (view === fly && flight.some(([id]) => id === key)) {
      taps.add(key)
    } else return false
    return true
  }
  // Short taps nudge, holding moves continuously. Use separate pointer IDs
  // so a second finger can turn the camera or change altitude.
  const taps = new Set<string>()
  for (const [i, [key, name]] of flight.entries()) {
    const button = document.createElement('button')
    button.setAttribute('aria-label', name)
    button.title = name
    button.dataset.move = key
    button.textContent = ['▲', '◀', '▶', '▼', '⇧', '⇩'][i]
    button.onpointerdown = e => {
      if (e.button) return
      button.setPointerCapture(e.pointerId)
      held.set(e.pointerId, key)
      taps.add(key)
    }
    button.onlostpointercapture = e => held.delete(e.pointerId)
    button.onpointercancel = e => { held.delete(e.pointerId); taps.delete(key) }
    button.onclick = e => { if (!e.detail) adjust(key) }
    panel.append(button)
  }
  document.getElementById('rail-hud')!.append(panel)
  function cancel() {
    held.clear()
    taps.clear()
    pinch = dolly = 0
  }
  const events = new AbortController()
  const options = { signal: events.signal, passive: false }
  window.addEventListener('blur', cancel, options)
  document.addEventListener('wheel', e => {
    if (!view || e.defaultPrevented || !(e.target instanceof HTMLCanvasElement)) return
    e.preventDefault()
    adjust(e.deltaY > 0 ? 'farther' : 'nearer', Math.min(2, Math.abs(e.deltaY) / (e.deltaMode ? 3 : 100)))
  }, options)
  function separation(e: TouchEvent) {
    const [a, b] = e.touches
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  document.addEventListener('touchstart', e => {
    if (view && e.touches.length === 2 && Array.from(e.touches).every(t => t.target instanceof HTMLCanvasElement))
      pinch = separation(e)
  }, options)
  document.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return
    e.preventDefault()
    const gap = separation(e)
    if (gap > 5) {
      adjust('nearer', Math.log(gap / pinch) / 0.23)
      pinch = gap
    }
  }, options)
  const endPinch = () => { pinch = 0 }
  document.addEventListener('touchend', endPinch, options)
  document.addEventListener('touchcancel', endPinch, options)
  function step(key: string, dt: number) {
    for (const value of held.values()) if (value === key) return Math.max(dt, taps.has(key) ? 0.033 : 0)
    return taps.has(key) ? 0.033 : 0
  }
  return {
    state, flight, zoom, adjust, cancel,
    reset(count: number, detailed: boolean) {
      cancel()
      state.radius = 16
      state.along = detailed ? -2.88 : count === 1 ? 0 : spacing - 5
      state.height = 1.03
      position.set(-5, 2.65, detailed ? -13 : -8)
      end = (count - 1) * spacing
      end = (detailed && count > 3 ? saloonZ(end) : end) + 35
    },
    move(x: number, z: number, lift: number, yaw: number, pitch: number, dt: number, minHeight: number) {
      // Slow down near the train for a closer look at the motion and cab.
      const speed = clamp(Math.max(Math.abs(position.x), Math.abs(position.y)) * 1.8, 2.4, 19)
      const side = (x * dt + step('rightward', dt) - step('leftward', dt)) * speed
      const forward = (-z * dt + step('ahead', dt) - step('astern', dt)) * speed + dolly
      const up = (lift * dt + step('raise', dt) - step('lower', dt)) * Math.min(7, speed)
      const run = forward * Math.cos(pitch)
      position.x = clamp(position.x + side * Math.cos(yaw) + run * Math.sin(yaw), -80, 80)
      position.z = clamp(position.z + side * Math.sin(yaw) - run * Math.cos(yaw), -60, end)
      position.y = clamp(position.y + up - forward * Math.sin(pitch), minHeight, 65)
      dolly = 0
      taps.clear()
    },
    get pinching() { return pinch > 0 },
    show(next: number, vr: boolean) {
      if (next !== view) cancel()
      view = next
      const hide = vr || view !== fly
      if (panel.hidden !== hide) panel.hidden = hide
    },
    close: () => events.abort(),
  }
}
