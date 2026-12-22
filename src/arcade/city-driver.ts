import { blinkers, trainPerformance } from './train-comfort'
import * as T from 'three'
import { engine, fleet } from './railway.mjs'
import { vec, type Button, type Parts } from './common'
import type { town } from './town.mjs'

type Train = ReturnType<typeof town>['units'][number]
export function fleetButtons(style: string): Button[] {
  return fleet.map(([id, name]) => ['stock-' + id, name, style === id])
}

export function trainDriver(world: T.Group, band: Parts['band'], xr?: T.WebXRManager) {
  const shade = blinkers(world)
  let view = 0,
    panel = 'drive',
    comfort = true,
    showFPS = false
  let bearing = 0,
    lastYaw = 0,
    first = true
  const performance = trainPerformance(xr)
  let stopHorn: (() => void) | undefined
  const views = ['Cab', 'Chase', 'Side']
  const eye = vec(),
    look = vec()
  function reset() {
    performance.reset()
    view = 0
    panel = 'drive'
    first = true
    shade(0, 0)
    stopHorn?.()
    stopHorn = undefined
  }
  function action(v: Train, key: string) {
    if (key === 'forward' || key === 'reverse') {
      if (v.doors) return
      v.stopped = false
      v.backward = key === 'reverse'
    } else if (key === 'brake') v.stopped = true
    else if (key === 'doors') {
      v.stopped = true
      v.doors = !(v.doors || v.dwell > 0.3)
      if (!v.doors) v.dwell = 0
    } else if (key === 'lights') v.lights = !v.lights
    else if (key === 'slow') v.slow = !v.slow
    else if (key === 'comfort') comfort = !comfort
    else if (key === 'fps') {
      showFPS = !showFPS
      performance.restart()
    } else if (key === 'horn') {
      stopHorn?.()
      stopHorn = band.horn(engine(v.style)[4], v.style === 'steam')
    } else if (key === 'view') {
      view = (view + 1) % views.length
      first = true
    } else if (['leftRail', 'rightRail', 'straightRail', 'automatic'].includes(key)) {
      v.signal = key === 'automatic' ? '' : key.replace('Rail', '')
      panel = 'drive'
    } else if (['drive', 'junction', 'cabTools', 'fleet'].includes(key)) panel = key
  }
  function controls(v: Train): Button[] {
    const exit: Button = ['exit', 'Leave ride']
    const back: Button = ['drive', 'Drive']
    if (panel === 'fleet') return [...fleetButtons(v.style), back, exit]
    if (panel === 'junction')
      return [
        ['leftRail', 'Left', v.signal === 'left'],
        ['straightRail', 'Straight', v.signal === 'straight'],
        ['rightRail', 'Right', v.signal === 'right'],
        ['automatic', 'Auto', !v.signal],
        back,
        exit,
      ]
    if (panel === 'cabTools')
      return [
        ['lights', 'Lights', v.lights],
        ['doors', 'Doors', v.doors || v.dwell > 0.3],
        ['fleet', 'Trains'],
        ['slow', 'Slow', v.slow],
        ['comfort', 'Comfort', comfort],
        ['fps', 'FPS', showFPS],
        back,
        exit,
      ]
    return [
      ['reverse', 'Reverse', !v.stopped && v.backward],
      ['brake', 'Stop', v.stopped],
      ['forward', 'Forward', !v.stopped && !v.backward],
      ['junction', 'Points', !!v.signal],
      ['horn', 'Horn'],
      ['view', views[(view + 1) % views.length]],
      ['cabTools', 'Controls'],
      exit,
    ]
  }
  function status(v: Train) {
    const state = v.doors
      ? 'Close doors to go'
      : v.dwell > 0.3
        ? 'Boarding'
        : v.stopped
          ? 'Stopped'
          : v.at === v.to
            ? 'Waiting'
            : v.backward
              ? 'Reverse'
              : 'Forward'
    const detail =
      panel === 'junction' ? 'Choose next fork' : v.signal ? state + ' · Next ' + v.signal : state
    const rate = showFPS ? performance.label : ''
    return 'Train ride · ' + engine(v.style)[1] + ' · ' + detail + rate
  }
  function camera(m: T.Group, lookAround: number, vr: boolean, dt: number, train?: Train) {
    performance.check(showFPS, train)
    // In XR the fly-along cameras translate with the train but keep a fixed
    // compass bearing. The player is always free to turn their own head.
    if (first) bearing = m.rotation.y
    const yaw = (view && vr ? bearing : m.rotation.y) + lookAround + (view === 2 ? 1.22 : 0)
    const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw))
    const speed = Math.abs(turn) / Math.max(0.001, dt)
    shade(vr && comfort && !first ? Math.min(0.91, speed * 0.62) : 0, dt)
    first = false
    lastYaw = yaw
    const x = Math.sin(yaw),
      z = Math.cos(yaw)
    eye.copy(m.position)
    eye.y += view ? (vr ? 1.32 : 1.66) : 0.52
    if (view) {
      const distance = view === 1 ? 3.58 : 2.97
      eye.x -= x * distance
      eye.z -= z * distance
      look.copy(m.position)
      look.y += 0.31
    } else look.set(eye.x + x, eye.y - 0.065, eye.z + z)
    return { eye, look, fov: view ? 61 : 78, ride: true, train: true }
  }
  return {
    controls,
    action,
    camera,
    status,
    reset,
    get outside() {
      return view > 0
    },
  }
}
