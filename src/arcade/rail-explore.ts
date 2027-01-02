import type { Group, Vector3 } from 'three'
import { clamp, vec, type Button } from './common'
import { perMph } from './rail-engines.mjs'
import { saloonZ, spacing } from './rail-walk.mjs'

export const chase = 2, orbit = 3, aerial = 4, cinematic = 5, fly = 7, inside = 8

export const startingElevation = (view: number) => view === aerial ? 1.18 : .38

// Clamp the input itself so a reversed drag responds even at the horizon.
export function viewPitch(view: number, pitch: number) {
  if (view === aerial || view === chase) {
    const start = startingElevation(view)
    return clamp(pitch, .02 - start, 1.52 - start)
  }
  return view === orbit || view === fly ? clamp(pitch, -1.55, 1.52) : clamp(pitch, -.95, 1.1)
}

// Read the continuous speed. Using the rounded speedometer makes the
// camera jump by a few pixels at every change of the displayed mph.
export function cinematicSpeed(speed: number) {
  const t = clamp((speed / perMph - 5) / 90, 0, 1)
  return t * t * (3 - 2 * t)
}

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
  const position = vec()
  const state = { radius: 16, height: 1.03, along: 0, position }
  const flight: Button[] = [
    ['ahead', 'Fly forward'], ['leftward', 'Fly left'], ['rightward', 'Fly right'],
    ['astern', 'Fly backwards'], ['raise', 'Fly up'], ['lower', 'Fly down'],
  ]
  const zoom: Button[] = [['nearer', 'Zoom in'], ['farther', 'Zoom out']]
  let view = 0, pinch = 0, dolly = 0, end = 0
  function adjust(key: string, amount = 1) {
    if (key === 'nearer' || key === 'farther') {
      const delta = (key === 'nearer' ? 1 : -1) * amount
      if (view === fly) dolly += delta * 0.65
      else if (view === aerial || view === chase) state.radius = clamp(state.radius * Math.exp(-.23 * delta), view === chase ? 8 : 7, 85)
      else state.radius = clamp(state.radius * Math.exp(-0.23 * delta), 0.28, 99)
    } else if (view === fly && flight.some(([id]) => id === key)) {
      taps.add(key)
    } else return false
    return true
  }
  // Tracked controls nudge. The platform stick moves continuously.
  const taps = new Set<string>()
  function cancel() {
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
  const step = (key: string) => taps.has(key) ? .033 : 0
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
      const side = (x * dt + step('rightward') - step('leftward')) * speed
      const forward = (-z * dt + step('ahead') - step('astern')) * speed + dolly
      const up = (lift * dt + step('raise') - step('lower')) * Math.min(7, speed)
      const run = forward * Math.cos(pitch)
      position.x = clamp(position.x + side * Math.cos(yaw) + run * Math.sin(yaw), -80, 80)
      position.z = clamp(position.z + side * Math.sin(yaw) - run * Math.cos(yaw), -60, end)
      position.y = clamp(position.y + up - forward * Math.sin(pitch), minHeight, 65)
      dolly = 0
      taps.clear()
    },
    get pinching() { return pinch > 0 },
    show(next: number) {
      if (next !== view) cancel()
      view = next
    },
    close: () => events.abort(),
  }
}
