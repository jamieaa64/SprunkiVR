import * as T from 'three'
import { clamp, group, vec, type Button, type Game, type Parts } from './common'
import { engine } from './railway.mjs'
import { branchX, fork, metres, service, span, stations } from './valley.mjs'
import { carriage } from './rail-car'
import { passengers } from './rail-passengers'
import { valley } from './rail-valley'
import { blinkers, trainPerformance } from './train-comfort'
import './rail.css'

const views = ['Platform', 'Cab', 'Passenger', 'Window', 'Chase', 'Orbit', 'Aerial', 'Trackside']
export function rail({ pack, band, sound, xr }: Parts): Game {
  const world = new T.Group()
  const train = group(world)
  const model = carriage(train)
  const crowd = passengers(world, train, pack)
  const scenery = valley(world)
  const trip = service()
  const shade = blinkers(world)
  const perf = trainPerformance(xr)
  let view = 0, yaw = 0, pitch = 0, radius = 9, time = 0, frame = 0
  let lights = true, comfort = true, fps = false, menu = false
  let stopHorn: (() => void) | undefined
  let greeting = '', until = 0, trackside = 0
  let previousYaw = 0, cut = true
  const eye = vec(), look = vec(), offset = vec()
  const forward = (s: number) => branchX(s, trip.route)
  function controls(): Button[] {
    if (menu) return [
      ['lights', 'Lights', lights], ['comfort', 'Comfort', comfort], ['fps', 'FPS', fps],
      ['nearer', 'Zoom in'], ['farther', 'Zoom out'], ['options', 'Back'],
    ]
    const list: Button[] = []
    if (trip.stage === 'ready' || trip.stage === 'running') {
      list.push(['go', trip.power === 1 ? 'Coast' : 'Go', trip.power === 1],
        ['brake', 'Brake', trip.power === -1])
      if (trip.distance < fork) list.push(['tunnel', '← Tunnel', trip.route === -1], ['village', 'Village →', trip.route === 1])
      if (trip.dock) list.push(['dock', 'Auto Dock'])
    } else if (trip.stage !== 'docking') {
      const label = trip.stage === 'boarded' ? 'Close doors' : trip.door ? 'Doors' : 'Open doors'
      list.push(['doors', label, !!trip.door])
    }
    list.push(['view', views[view] + ' ›'], ['horn', 'Horn'], ['options', 'Options'])
    return list
  }
  function status() {
    const { leg, stage, distance, bonus, money } = trip
    const here = stations[leg % 2]
    const next = stations[1 - leg % 2]
    const metresLeft = Math.round((span - distance) * metres)
    let info = here + ' · Open doors'
    if (stage === 'opening') info = 'Opening doors'
    if (stage === 'boarding') info = 'Boarding for ' + next
    if (stage === 'leaving') info = here + ' · Getting off'
    if (stage === 'boarded') info = '4 aboard · Close doors'
    if (stage === 'closing') info = 'Closing doors'
    if (stage === 'ready') info = 'Ready for ' + next
    if (stage === 'running')
      info = trip.mph + ' mph · Limit ' + trip.limit + ' · ' + next + ' ' +
        Math.abs(metresLeft) + ' m' + (metresLeft < 0 ? ' past' : '') +
        (trip.dock ? ' · Dock' : distance > span - 85 ? ' · Brake' : '')
    if (stage === 'docking') info = 'Docking at ' + next
    if (time < until && stage !== 'running') info = greeting
    return info + (bonus && stage === 'arrived' ? ' +£' + bonus : '') + ' · £' + money + (fps ? perf.label : '')
  }
  function changeView(index: number) {
    view = index
    yaw = pitch = 0
    cut = true
    trackside = trip.distance + 12
  }
  return {
    world, sky: '#91d9ff', title: 'Sprunki Rail',
    help: 'Open doors to board. Tap Go again to coast. Drag to look around or tap a passenger to wave.',
    controls, status,
    action(key) {
      if (key === 'view') changeView((view + 1) % views.length)
      if (key === 'options') menu = !menu
      if (key === 'lights') lights = !lights
      if (key === 'comfort') comfort = !comfort
      if (key === 'fps') {
        fps = !fps
        perf.restart()
      }
      if (key === 'nearer' || key === 'farther') {
        if (view !== 5) changeView(5)
        radius = clamp(radius + (key === 'nearer' ? -1 : 1), 5, 19)
      }
      if (key === 'horn') {
        stopHorn?.()
        stopHorn = band.horn(engine('electric')[4], false)
      }
      const before = trip.stage
      trip.action(key)
      if (key === 'doors' && before !== trip.stage) sound(690, 950, 0.32)
      if (key === 'go' && !view) changeView(1)
    },
    point(ray, down) {
      if (!down) return
      const name = crowd.greet(ray)
      if (name) {
        greeting = name + ' waves back!'
        until = time + 1.8
      }
    },
    pan(dx, dy) {
      yaw -= dx * 4
      pitch = clamp(pitch + dy * 2, -0.95, 1.1)
    },
    update(dt, input) {
      frame = dt
      time += dt
      perf.check(fps)
      if (trip.stage === 'ready' && input.z < -0.2 && !view) changeView(1)
      if (input.x && trip.distance < fork) trip.action(input.x < 0 ? 'tunnel' : 'village')
      const leg = trip.leg
      trip.update(dt, input.z)
      if (trip.leg !== leg) {
        sound(530, 910, 0.44)
        if (view === 7) trackside -= span
      }
      const d = trip.distance
      train.position.x = forward(d)
      train.rotation.y = -Math.atan2(forward(d + 1) - forward(d - 1), 2)
      model(dt, trip.speed, trip.door, lights)
      scenery(dt, time, d, trip.leg)
      crowd.update(trip, dt, time)
    },
    camera(aspect, vr) {
      const angle = vr ? 0 : yaw
      const tilt = vr ? 0 : pitch
      let fov = 68
      if (view === 1 || view === 2 || view === 3) {
        if (view === 1) eye.set(0, 1.48, -2.79)
        if (view === 2) eye.set(0, 1.29, 3.38)
        if (view === 3) eye.set(0.83, 1.26, -0.49)
        const dir = angle + (view === 3 ? 2.21 : 0)
        look.set(Math.sin(dir), -Math.tan(tilt + (view === 1 ? 0.16 : view === 3 ? 0.22 : 0.06)), -Math.cos(dir)).add(eye)
        fov = view === 2 ? 88 : 77
      } else {
        const portrait = clamp((1.35 - aspect) / 0.9, 0, 1)
        look.set(0, 1.03, 0)
        if (view === 0) {
          look.set(1.65, 0.93, 0.46)
          // Tilt up above the platform on phones. Moving further back
          // would put the camera inside the houses beyond the hedge.
          eye.set(7.1, 3.24 + 3.2 * portrait, -2.91 - portrait)
          fov += 33 * portrait
        } else if (view === 4) eye.set(2.4, 4.5, 10)
        else if (view === 5) eye.set(0.87, 0.42, 0.49).multiplyScalar(radius)
        else if (view === 6) eye.set(8, 18, 10)
        else {
          if (trip.distance - trackside > 14) trackside = trip.distance + 22
          eye.set(forward(trackside) + 4.2 - train.position.x, 1.63, trip.distance - trackside)
        }
        offset.copy(eye).sub(look)
        const bearing = Math.atan2(offset.x, offset.z) + angle
        const elevation = clamp(Math.asin(offset.y / offset.length()) + tilt, 0.02, 1.48)
        eye.setFromSphericalCoords(offset.length(), Math.PI / 2 - elevation, bearing).add(look)
      }
      const rotation = view === 7 || (vr && view >= 4) ? 0 : train.rotation.y
      eye.applyAxisAngle(up, rotation).add(train.position)
      look.applyAxisAngle(up, rotation).add(train.position)
      const bearing = Math.atan2(look.x - eye.x, eye.z - look.z)
      const delta = Math.abs(Math.sin(bearing - previousYaw))
      shade(vr && comfort && !cut ? Math.min(0.91, 0.62 * delta / Math.max(frame, 0.001)) : 0, frame)
      previousYaw = bearing
      cut = false
      return { eye, look, fov, ride: true, train: true }
    },
    close() {
      stopHorn?.()
      perf.reset()
      return []
    },
  }
}
const up = vec(0, 1, 0)
