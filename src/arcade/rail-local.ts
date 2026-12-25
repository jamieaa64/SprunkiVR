import * as T from 'three'
import { box, clamp, group, type Button, type Parts } from './common'
import { cityAttraction } from './city-attractions'
import { attraction, cottage, site } from './buildings'
import { carBody, routeTiles, tile } from './city-tiles'
import { trainCab, trainCar, moveVehicle } from './city-trains'
import { trainDriver } from './city-driver'
import { col, row, cols, rows } from './town.mjs'
import { districts, workplace } from './districts.mjs'
import { excursion } from './rail-excursion.mjs'

// Load the track, trains and streets without the City editor or its save loop.
export function localRailway(parent: T.Group, { book, band, pack, xr }: Parts, style: string) {
  const visit = excursion(book.city().load(), pack.custom ? pack.cards.map(c => c.id) : pack.key,
    style === 'express' || style === 'local' ? 'electric' : style)
  if (!visit) return
  const { model, trains } = visit
  const root = group(parent)
  const driver = trainDriver(root, band, xr)
  const { cab, gauge } = trainCab(root)
  const route = routeTiles(root, model.cells)
  const cx = (cols - 1) / 2, cz = (rows - 1) / 2
  box(root, '#57cceb', 0, -0.65, 0, 110, 0.4, 110)
  for (const [x, z] of districts.slice(0, model.land + 1))
    box(root, '#9cd564', x * cols, -0.25, z * rows, cols, 0.5, rows)
  const spinners: T.Object3D[] = []
  for (const [i, { type, progress }] of model.cells.entries()) {
    if (!type) continue
    if (type === 'track' || type === 'road') { route(i); continue }
    const shop = type === 'shop' ? workplace(i, type) : type
    const plot = progress < 1 ? site(type, 2) :
      type === 'home' ? cottage((i + Math.floor(i / cols)) % 6, model.stats.upgrades.has(i)) :
      type === 'wheel' || type === 'fountain' ? attraction(type) :
      ['pond', 'carousel', 'observatory'].includes(type) ? cityAttraction(type) :
      type === 'station' ? tile(type, model.platformSide(i)) :
      tile(shop === 'bakery' ? 'shop' : shop, 0)
    plot.position.set(col(i) - cx, 0, row(i) - cz)
    root.add(plot)
    const spin = plot.getObjectByName('spin') ?? plot.getObjectByName('wheel')
    if (spin) spinners.push(spin)
  }
  const vehicles = model.units.map(unit => {
    const cars = unit.kind === 'track' ? [true, false, false].map(lead => trainCar(unit.style, lead)) : []
    const body = cars[0]?.body ?? carBody()
    root.add(body)
    for (const car of cars.slice(1)) root.add(car.body)
    const { dx, dz } = model.travel(unit)
    body.rotation.y = Math.atan2(dx, dz)
    return { unit, body, cars, coaches: cars.slice(1).map(car => car.body) }
  })
  const byUnit = new Map(vehicles.map(v => [v.unit, v]))
  const people: T.Group[] = []
  let selected = 0, time = 0, frame = 0, yaw = 0
  const current = () => trains[selected]
  const engine = () => byUnit.get(current())!.body
  function enter() {
    yaw = 0
    driver.reset()
    root.visible = true
  }
  return {
    enter,
    leave() { driver.reset(); root.visible = false },
    get status() { return driver.status(current()) },
    controls(): Button[] {
      const list = driver.controls(current()).filter(([key]) => key !== 'fleet' && key !== 'exit')
      if (trains.length > 1) list.push(['swap', 'Train ' + (selected + 1) + '/' + trains.length])
      return [...list, ['exit', 'Back to Rail']]
    },
    action(key: string) {
      if (key === 'swap') {
        selected = (selected + 1) % trains.length
        enter()
      } else {
        if (key === 'view') yaw = 0
        driver.action(current(), key)
      }
    },
    look(dx: number) { yaw = clamp(yaw + dx, -2.5, 2.5) },
    camera(vr: boolean) { return driver.camera(engine(), yaw, vr, frame, current()) },
    update(dt: number) {
      frame = dt
      time += dt
      model.step(dt)
      for (const spin of spinners) {
        if (spin.name === 'wheel') spin.rotation.z = -time * 0.68
        else spin.rotation.y = time * 0.8
      }
      for (const { unit, body, cars, coaches } of vehicles) {
        moveVehicle(model, unit, body, coaches, dt, unit === current() && xr?.isPresenting)
        body.visible = unit !== current() || driver.outside
        for (const car of cars) car.update(unit.doors || unit.dwell > 0.3, unit.lights, dt, time)
      }
      for (let i = 0; i < model.people; i++) {
        const w = model.workers[i]
        if (!people[i]) {
          const actor = group(root)
          actor.add(pack.figure(i))
          people.push(actor)
        }
        const person = people[i]
        person.visible = !w.ride || w.ride !== current() || driver.outside || w.seat > 0
        const car = w.ride ? byUnit.get(w.ride) : undefined
        const mount = car && (car.cars[w.seat]?.body ?? car.body)
        const y = mount ? mount.position.y + 0.2 : 0.091 + (w.walking ? 0.05 * Math.abs(Math.sin(i + time * 9)) : 0)
        person.position.set(w.x - cx, y, w.z - cz)
        person.scale.setScalar(mount ? 0.34 : 0.79)
        person.rotation.y = mount ? mount.rotation.y - Math.PI / 2 : 0.55 * Math.sin(time + i)
      }
      const v = current()
      cab.visible = !driver.outside
      cab.position.copy(engine().position).y += 0.52
      cab.rotation.y = engine().rotation.y
      gauge(v.style, v.stopped || v.doors || v.dwell || v.at === v.to ? 0 : v.slow ? 0.47 : 1,
        v.lights, v.doors || v.dwell > 0.3, dt)
    },
  }
}
