import { breadth, banks } from './rail-dimensions.mjs'
import * as T from 'three'
import { clamp, group, vec, type Parts } from './common'
import { reliefDriver } from './rail-driver'
import { passengerFigure } from './rail-passengers'
import { passengerX, spacing } from './rail-walk.mjs'
import { conversations } from './valley.mjs'
import { ticketDesk, ticketPaper } from './rail-tickets'
import { reach, type inspection } from './rail-inspection.mjs'

// Imported services have no platform queues or saved wallet. Use the same
// figures, conversations and driver as regular Rail with a fixed seat plan.
export function onboard(world: T.Group, train: T.Group[], pack: Parts['pack'], duty: ReturnType<typeof inspection>, style: string) {
  const driver = reliefDriver(train[0], pack), chat = conversations()
  const seats = train.slice(1).flatMap((car, coach) =>
    [1.59, 2.94].flatMap(z => [-1, 1].map(side => ({ car, coach, z, side }))))
  const crew = pack.cards.slice(0, pack.bossIndex)
  const driverIndex = Math.max(0, crew.findIndex(c => c.id === 'gray'))
  const paper = ticketPaper()
  const riders = crew.flatMap((_, i) => i === driverIndex ? [] : [i]).slice(0, seats.length).map((index, i) => {
    const { car, coach, z, side } = seats[i]
    const root = group(car, passengerX(style, coach + 1, side, banks[0]), .68, z)
    root.scale.set(1 / breadth, 1, 1 / car.scale.z)
    root.name = 'Passenger · ' + pack.cards[index].name
    root.rotation.y = -side * 2.08
    const gesture = passengerFigure(root, pack, index)
    const offer = paper.clone()
    root.add(offer)
    return { root, gesture, offer, coach, shown: 0, dash: 0, greeting: 0, x: root.position.x, z: z + (coach + 1) * spacing, side, move: '', time: 0, place: 'seat' }
  })
  const head = new T.Sphere(vec(), .44), hit = vec()
  function pick(ray: T.Ray, coach: number, bounds?: T.Box3) {
    let closest = Infinity, key = ''
    riders.forEach((r, i) => {
      if (r.coach + 1 !== coach) return
      head.center.copy(r.root.position).y += .55
      head.radius = r.offer.visible ? .56 : .44
      if (!ray.intersectSphere(head, hit)) return
      const d = hit.distanceToSquared(ray.origin)
      if (d >= closest) return
      closest = d
      key = 'greet' + i
      if (bounds) head.getBoundingBox(bounds)
    })
    return key
  }
  function update(dt: number, time: number, pilot: boolean, inCab: boolean, walker: { x: number; z: number }) {
    driver(pilot ? driverIndex : -1, dt, time, inCab)
    chat(dt, riders)
    for (const [i, r] of riders.entries()) {
      const running = duty.chase === i
      r.dash = clamp(r.dash + (running ? dt / 1.2 : -dt * 2), 0, 1)
      const t = T.MathUtils.smoothstep(r.dash, 0, 1)
      // Keep runners inside their own carriage, in the clear centre aisle.
      r.root.position.set(r.x * (1 - t), .68 - .28 * t, r.z - (r.coach + 1) * spacing - 3 * t)
      if (running) r.root.position.y += .05 * Math.abs(Math.sin(time * 11))
      r.greeting = Math.max(0, r.greeting - dt)
      const near = duty.owner && distance(i, walker) <= reach && !running
      const showing = near && !(duty.checked & (1 << i)) && duty.held < 0 && duty.chase < 0 && duty.kind(i) !== 'missing'
      r.shown = clamp(r.shown + (showing ? 3.5 : -6) * dt, 0, 1)
      r.offer.visible = r.shown > 0 && duty.held !== i
      if (r.offer.visible) {
        r.offer.position.set(r.side * .28, .25 + .33 * r.shown, .39 * r.shown)
        r.offer.rotation.set(-.28, 0, .09 + .06 * Math.sin(time * 3))
        r.offer.scale.setScalar(r.shown)
      }
      const angle = running ? Math.PI : near || r.greeting ? Math.atan2(walker.x - r.x, walker.z - r.z) :
        -r.side * (2.45 + .2 * Math.sin(time * 1.3 + r.z))
      const turn = angle - r.root.rotation.y
      r.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
      if (r.greeting) r.gesture('wave', 1 - r.greeting / 1.8)
      else r.gesture(r.move, clamp(1 - r.time / 1.8, 0, 1))
    }
  }
  const desk = ticketDesk(world, (i, point) => {
    const rider = riders[i]
    if (!rider) return false
    point.copy(rider.root.position)
    point.y += .45
    point.applyMatrix4(train[rider.coach + 1].matrix)
    return true
  })
  function distance(index: number, walker: { x: number; z: number }) {
    const { root, coach } = riders[index]
    return Math.hypot(root.position.x - walker.x, root.position.z + (coach + 1) * spacing - walker.z)
  }
  function nearest(walker: { x: number; z: number }) {
    if (duty.held >= 0) return duty.held
    if (duty.chase >= 0) return duty.chase
    let best = -1, range = Infinity
    riders.forEach((_, i) => {
      if (duty.owner && duty.checked & (1 << i)) return
      const d = distance(i, walker)
      if (d < range) { best = i; range = d }
    })
    return best
  }
  return {
    update, pick, desk, nearest, distance, driverIndex, count: riders.length,
    greet(i: number) {
      const rider = riders[i]
      rider.greeting = 1.8
      return rider.root.name
    },
  }
}
