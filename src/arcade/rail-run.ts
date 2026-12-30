import * as T from 'three'
import { clamp, group, vec, type Button, type Game, type Hero, type Parts } from './common'
import { carriage, rollingStock } from './rail-car'
import { avatar } from './rail-crew'
import { runningSound } from './rail-audio'
import { cabControls } from './rail-cab'
import { panelArt } from './rail-panel'
import { railInput } from './rail-input'
import { engine } from './rail-fleet.mjs'
import { reliefDriver } from './rail-driver'
import { passengerFigure } from './rail-passengers'
import { spacing } from './rail-walk.mjs'
import { conversations } from './valley.mjs'
import { driveRoute, type readRoute } from './rail-route.mjs'
import { routeMap } from './rail-route-map'
import { place, surroundings } from './rail-route-world'

// Imported services have no platform queues or ticket economy. Use the same
// figures, conversations and driver as regular Rail with a fixed seat plan.
function onboard(train: T.Group[], pack: Parts['pack']) {
  const driver = reliefDriver(train[0], pack), chat = conversations()
  const seats = train.slice(1).flatMap((car, coach) =>
    [1.59, 2.94].flatMap(z => [-1, 1].map(side => ({ car, coach, z, side }))))
  const crew = pack.cards.slice(0, pack.bossIndex)
  const driverIndex = Math.max(0, crew.findIndex(c => c.id === 'gray'))
  const riders = crew.flatMap((_, i) => i === driverIndex ? [] : [i]).slice(0, seats.length).map((index, i) => {
    const { car, coach, z, side } = seats[i]
    const root = group(car, side * .54, .68, z)
    root.name = 'Passenger · ' + pack.cards[index].name
    root.rotation.y = -side * 2.08
    const gesture = passengerFigure(root, pack, index)
    return { root, gesture, coach, greeting: 0, x: root.position.x, z: z + coach * spacing, side, move: '', time: 0, place: 'seat' }
  })
  const head = new T.Sphere(vec(), .44), hit = vec()
  function pick(ray: T.Ray) {
    const i = riders.findIndex(r => {
      head.center.copy(r.root.position).y += .55
      return !r.coach && ray.intersectSphere(head, hit)
    })
    return i === -1 ? '' : 'greet' + i
  }
  function update(dt: number, time: number, pilot: boolean, inCab: boolean) {
    driver(pilot ? driverIndex : -1, dt, time, inCab)
    chat(dt, riders)
    for (const r of riders) {
      r.greeting = Math.max(0, r.greeting - dt)
      const angle = r.greeting ? -Math.PI + .23 : -r.side * (2.45 + .2 * Math.sin(time * 1.3 + r.z))
      const turn = angle - r.root.rotation.y
      r.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
      if (r.greeting) r.gesture('wave', 1 - r.greeting / 1.8)
      else r.gesture(r.move, clamp(1 - r.time / 1.8, 0, 1))
    }
  }
  return { update, pick, greet(i: number) {
    const rider = riders[i]
    rider.greeting = 1.8
    return rider.root.name
  } }
}

export function runRoute(route: ReturnType<typeof readRoute>, who: Hero, { band, pack, sound, xr }: Parts): Game {
  const world = new T.Group(), stock = rollingStock(), trip = driveRoute(route)
  const scenery = surroundings(world, route)
  const steam = route.journey.traction === 'steam'
  const style = steam ? 'steam' : 'electric'
  const train = Array.from({ length: 1 + clamp(route.journey.cars, 1, 2) }, () => group(world))
  const cars = train.map((root, i) => carriage(root, i, stock))
  const cab = cabControls(train[0], 0, panelArt())
  const passengers = onboard(train, pack)
  const hero = avatar(world, train, who)
  const chart = routeMap(route, train)
  let audio: ReturnType<typeof runningSound> | undefined
  let stopHorn: (() => void) | undefined, hornUntil = 0
  let view = 0, yaw = 0, pitch = 0, time = 0
  let lights = true, lever = false, held = false, pending = '', movement = 0, turn = 0
  let message = '', until = 0
  const eye = vec(), look = vec()
  const ray = new T.Ray(), inverse = new T.Matrix4()
  const mapBounds = new T.Box3(vec(-.95, 1.14, -.57), vec(-.9, 1.8, .57))
  const pad = railInput(controls, action)
  function cameraView(next: number) {
    view = next
    chart.inside(view !== 0)
    yaw = pitch = 0
    lever = false
    pending = ''
  }
  function note(text: string) {
    message = text
    until = time + 1.25
  }
  function select(value: number | undefined) {
    if (value === undefined) return
    const old = trip.notch
    trip.select(value)
    if (trip.notch !== old) sound(250 + trip.notch * 35, 140, .045)
  }
  function action(key: string) {
    if (key.startsWith('greet')) return note(passengers.greet(Number(key.slice(5))))
    if (key === 'line' || key === 'monitor') return chart.toggle()
    if (key === 'back') return chart.toggle(false)
    if (key === 'cameras' || key === 'view') return cameraView((view + 1) % 3)
    if (key === 'lights') {
      lights = !lights
      return note(lights ? 'Lights on' : 'Lights off')
    }
    if (key === 'horn') {
      stopHorn?.()
      stopHorn = audio?.horn() ?? band.horn(engine(style)[4], steam)
      hornUntil = time + .9
      return
    }
    if (key === 'doors' && trip.speed) return note('Stop before opening the doors')
    if (key === 'pilot' || key === 'handover') key = trip.pilot ? 'drive' : 'ride'
    if (key === 'ride') cameraView(1)
    if (key === 'drive') cameraView(2)
    trip.action(key)
  }
  function controls(): Button[] {
    return [
      ['ride', 'Ride', trip.pilot], ['drive', 'Drive', !trip.pilot],
      ['go', 'Power', !trip.pilot && trip.effort > 0],
      ['brake', 'Brake', !trip.pilot && trip.effort < 0],
      ...(!trip.speed ? [['reverse', 'Reverse'] as Button] : []),
      ['cameras', 'Change view'],
    ]
  }
  return {
    world, sky: '#addcf4', title: route.name, help: 'Ride with friends or drive with the gold lever. Tap the map to enlarge it.',
    controls, action,
    status() {
      if (time < until) return message
      if (trip.opening || trip.dial.door) return trip.opening ? 'Doors open · Tap doors to close' : 'Closing doors'
      const remaining = trip.remaining()
      return remaining < .05 ? trip.destination() + ' · Reverse to return' :
        Math.round(trip.speed * 3.6) + ' km/h · ' + Math.ceil(remaining) + ' m to ' + trip.destination()
    },
    railInput: {
      walking: false, swipe() {}, target() { return undefined }, focus() {},
      get drag() { return lever },
      key: pad.key,
      headset(_viewer, axis) { turn = axis },
      cancel() { pending = ''; lever = held = false; turn = 0; pad.cancel() },
    },
    point(r, down) {
      if (view === 1 && down) {
        ray.copy(r).applyMatrix4(inverse.copy(train[1].matrix).invert())
        movement = 0
        pending = ray.intersectsBox(mapBounds) ? 'line' : passengers.pick(ray)
        return
      }
      if (view !== 2 || (!down && !lever)) return
      ray.copy(r).applyMatrix4(inverse.copy(train[0].matrix).invert())
      if (down) {
        pending = cab.pick(ray, true, false)
        movement = 0
        lever = pending === 'lever'
      }
      if (lever) select(cab.notch(ray))
    },
    release() {
      if (!lever && pending && movement < .018) action(pending)
      pending = ''
      lever = false
    },
    pan(dx, dy) {
      if (lever) return
      movement += Math.abs(dx) + Math.abs(dy)
      yaw -= dx * 3
      pitch = clamp(pitch + dy * 2, -.8, .8)
    },
    update(dt, input) {
      const buttons = pad.read(!!xr?.isPresenting)
      const z = input.z + buttons.z
      if (Math.abs(z) < .17) held = false
      if (!lever && !held && Math.abs(z) > .5) {
        select(trip.notch - Math.sign(z))
        held = true
      }
      yaw += (input.x + buttons.x + buttons.turn + (xr?.isPresenting ? turn : 0)) * dt * 1.4
      pitch = clamp(pitch + buttons.pitch * dt, -.8, .8)
      trip.update(dt)
      scenery(trip.distance)
      chart.paint(trip)
      time += dt
      for (let i = 0; i < train.length; i++) {
        place(route, train[i], trip.distance - trip.direction * spacing * i, trip.direction, 3)
        cars[i](trip.dial.door, lights, steam ? '#a63732' : '#12866d', style, false, trip.destination(), cars.length, 1)
      }
      cab.update!(style, trip.dial, lights, view === 2, trip.notch, 0, false, false, 0)
      passengers.update(dt, time, trip.pilot, view === 2)
      const driving = !trip.pilot
      hero([0, driving ? 0 : spacing, 0, driving ? 'drive' : 'seat0', false], view === 0, false, dt, time)
      if (stopHorn && time >= hornUntil) { stopHorn(); stopHorn = undefined }
      if (band.effectsOutput) {
        audio ??= runningSound(band.effectsOutput)
        audio.update(style, trip.dial, .65, false)
      }
    },
    camera(aspect, xr) {
      const car = train[view === 1 ? 1 : 0]
      let fov = 62
      if (view === 0) {
        const angle = yaw + .4, radius = aspect < 1 ? 25 : 18
        eye.set(Math.sin(angle) * radius, 6.8 + pitch * 8, Math.cos(angle) * radius)
        look.set(0, 0, 0)
      } else {
        const riding = view === 1
        const angle = (riding ? 2.86 : 0) + yaw
        eye.set(riding ? -.51 : steam ? -.12 : 0, riding ? 1.4 : steam ? 1.62 : 1.45, riding ? -.94 : -2.57)
        const down = riding ? .055 : steam ? .37 : .25
        look.set(Math.sin(angle), -Math.tan(pitch + down), -Math.cos(angle)).add(eye)
        fov = clamp(2 * Math.atan(.83 / aspect) * 180 / Math.PI, riding ? 84 : 75, 121)
      }
      eye.applyMatrix4(car.matrix)
      look.applyMatrix4(car.matrix)
      return { eye, look, fov, ride: view !== 0, train: xr }
    },
    close() { stopHorn?.(); audio?.close(); chart.close(); return [] },
  }
}
