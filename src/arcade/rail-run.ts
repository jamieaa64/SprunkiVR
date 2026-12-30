import * as T from 'three'
import { clamp, group, vec, type Button, type Game, type Hero, type Parts } from './common'
import { carriage, rollingStock } from './rail-car'
import { avatar } from './rail-crew'
import { runningSound } from './rail-audio'
import { spacing } from './rail-walk.mjs'
import { service } from './valley.mjs'
import { driveRoute, type readRoute } from './rail-route.mjs'
import { place, surroundings } from './rail-route-world'

export function runRoute(route: ReturnType<typeof readRoute>, who: Hero, band: Parts['band']): Game {
  const world = new T.Group(), stock = rollingStock(), trip = driveRoute(route)
  const scenery = surroundings(world, route)
  const steam = route.journey.traction === 'steam'
  const style = steam ? 'steam' : 'electric'
  const train = Array.from({ length: 1 + clamp(route.journey.cars, 1, 2) }, () => group(world))
  const cars = train.map((root, i) => carriage(root, i, stock))
  function prepareCars() {
    for (const car of cars) car(0, true, steam ? '#a63732' : '#12866d', style, false, trip.destination(), cars.length, 1)
  }
  prepareCars()
  const hero = avatar(world, train, who)
  const audioTrip = service(0, style)
  let audio: ReturnType<typeof runningSound> | undefined
  let view = 0, yaw = 0, pitch = 0, time = 0, travel = 0
  const eye = vec(), look = vec()
  function cameraView(next: number) {
    view = next
    yaw = pitch = 0
  }
  function action(key: string) {
    if (key === 'cameras') cameraView((view + 1) % 3)
    if (key === 'ride') cameraView(1)
    if (key === 'drive') cameraView(2)
    trip.action(key)
    if (key === 'reverse') prepareCars()
  }
  const controls = (): Button[] => [
    ['ride', 'Ride', trip.pilot], ['drive', 'Drive', !trip.pilot],
    ['go', 'Power', !trip.pilot && trip.effort > 0],
    ['brake', 'Brake', !trip.pilot && trip.effort < 0],
    ...(!trip.speed ? [['reverse', 'Reverse'] as Button] : []),
    ['cameras', 'Change view'],
  ]
  return {
    world, sky: '#addcf4', title: route.name, help: 'Ride automatically or drive with Power and Brake',
    controls, action,
    status() {
      const remaining = trip.remaining()
      return remaining < .05 ? trip.destination() + ' · Reverse to return' :
        Math.round(trip.speed * 3.6) + ' km/h · ' + Math.ceil(remaining) + ' m to ' + trip.destination()
    },
    pan(dx, dy) {
      yaw -= dx * 3
      pitch = clamp(pitch + dy * 2, -.65, .65)
    },
    update(dt, input) {
      if (input.z < -.5) trip.action('go')
      if (input.z > .5) trip.action('brake')
      yaw += input.x * dt * 1.4
      trip.update(dt)
      scenery(trip.distance)
      time += dt
      travel += trip.speed * dt
      for (let i = 0; i < train.length; i++) {
        place(route, train[i], trip.distance - trip.direction * spacing * i, trip.direction, 3)
      }
      const driving = !trip.pilot
      hero([0, driving ? 0 : spacing, 0, driving ? 'drive' : 'seat0', false], view === 0, false, dt, time)
      if (band.effectsOutput) {
        audio ??= runningSound(band.effectsOutput)
        audio.update(style, audioTrip, .65, false, { speed: trip.speed, effort: trip.effort, travel })
      }
    },
    camera(aspect, xr) {
      const car = train[view === 1 ? 1 : 0]
      if (view === 0) {
        const angle = yaw + .4, radius = aspect < 1 ? 25 : 18
        eye.set(Math.sin(angle) * radius, 6.8 + pitch * 8, Math.cos(angle) * radius)
        look.set(0, 0, 0)
      } else {
        const angle = (view === 1 ? -1.26 : 0) + yaw
        eye.set(view === 1 ? -.61 : steam ? -.12 : 0, view === 1 ? 1.23 : steam ? 1.62 : 1.45, view === 1 ? -1.59 : -2.57)
        look.set(Math.sin(angle), -Math.tan(pitch + .08), -Math.cos(angle)).add(eye)
      }
      eye.applyMatrix4(car.matrix)
      look.applyMatrix4(car.matrix)
      return { eye, look, fov: view ? 88 : 62, ride: view !== 0, train: xr }
    },
    close() { audio?.close(); return [] },
  }
}
