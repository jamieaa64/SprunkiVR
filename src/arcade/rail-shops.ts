import { hallFinish, coachFinish, coat } from './rail-surfaces'
import type { HallLink, Request } from './rail-hall-link'
import { attention } from './rail-attention.mjs'
import { ticketHall } from './rail-ticket-hall'
import { hallStep, shiftsEnabled } from './rail-hall.mjs'
import { refreshments } from './rail-refreshments'
import { passengerDetail } from './rail-detail'
import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'
import { sign } from './rail-central'
import { callingAt } from './rail-timetable.mjs'
import { hasShops, spacing } from './rail-walk.mjs'
import type { service } from './valley.mjs'

const cream = '#fff1cc', chocolate = '#593340', gold = '#ffbd43'
const counters = ['bakery', 'pizza'] as const
export type Counter = typeof counters[number]
export function cook(pack: Parts['pack'], key: Counter) {
  const find = (id: string) => pack.cards.findIndex((c, i) => i < pack.bossIndex && c.id === id)
  const pizza = Math.max(0, find('oren'))
  const bakery = find('pinki')
  return key === 'pizza' ? pizza : bakery >= 0 ? bakery : (pizza + 1) % pack.bossIndex
}

// Keep only the entrance in the platform scene. Build the indoor hall on first visit.
export function shops(parent: T.Group, room: T.Group, parts: Parts, gaze: T.Ray, pay: (cost: number) => boolean, link?: HallLink) {
  const shifts = shiftsEnabled(__GAME__ === 'rail', parts.room.live)
  const door = group(parent, 5.92, 0.4, spacing)
  door.rotation.y = -Math.PI / 2
  const trim = group(door)
  box(trim, '#10455a', 0, 1.45, 0, 3.4, 3, 0.16)
  for (const side of [-1, 1]) {
    box(trim, '#43849b', side * 0.7, 1.18, 0.11, 1.33, 2.34, 0.08)
    box(trim, gold, side * 1.48, 1.3, 0.22, 0.1, 2.6, 0.24)
    box(trim, cream, side * 0.68, 1.21, 0.18, 1.32, 0.09, 0.08)
    for (let i = 0; i < 3; i++)
      box(trim, gold, side * 0.2, 0.029, 0.82 + i * 0.57, 0.1, 0.016, 0.49).rotation.y = side * 0.86
  }
  coat(coachFinish('door'), bake(trim))
  sign(door, 'Ticket hall  •  Shops', 0, 2.7, 0.24, 3.28, '#10455a', 0, 0.54)
  const target = new T.Box3(vec(5.5, 0.4, spacing - 1.65), vec(6.1, 3.43, spacing + 1.65))
  const hit = vec()
  let inside: ReturnType<typeof interior> | undefined
  const open = (name: string, central: boolean) => {
    inside ??= interior(room, parts, shifts, gaze, pay, link)
    inside.enter(name, central)
    return inside
  }
  return {
    shifts, open,
    pick(ray: T.Ray, bounds?: T.Box3) {
      if (door.visible && ray.intersectBox(target, hit) && hit.distanceTo(ray.origin) < 6) {
        bounds?.copy(target)
        return 'market'
      }
    },
    update(trip: ReturnType<typeof service>) {
      const { station, z } = callingAt(trip)
      door.visible = hasShops(trip.line, station) && Math.abs(z) < 192
      door.position.z = spacing + z
    },
  }
}

function interior(stalls: T.Group, parts: Parts, shifts: boolean, gaze: T.Ray, pay: (cost: number) => boolean, link?: HallLink) {
  const { pack } = parts
  const food = refreshments(stalls, parts, pay, link)
  const hit = vec()
  const bays = counters.map((key, i) => {
    const pizza = key === 'pizza'
    const colour = pizza ? '#b72c2e' : '#bd4277'
    const trim = pizza ? '#126458' : '#724584'
    const centre = i ? 1.64 : -1.64
    const bay = group(stalls, centre, 0, 0)
    const shell = group(bay)
    box(shell, trim, 0, 1.34, 0, 3.26, 2.68, 0.15)
    box(shell, pizza ? '#622928' : '#783c54', 0, 1.37, 0.08, 3, 1.44, 0.12)
    for (const s of [-1, 1]) {
      box(shell, trim, s * 1.56, 1.37, 0.38, 0.15, 2.74, 0.89)
      box(shell, gold, s * 1.56, 1.44, 0.84, 0.045, 2.33, 0.055)
      box(shell, cream, s * 0.97, 1.83, 0.33, 0.035, 0.49, 0.035)
      ball(shell, '#fff1a6', s * 0.97, 1.59, 0.33, 0.108)
    }
    for (let j = -5; j <= 5; j++) {
      const tint = j % 2 ? cream : colour
      box(shell, tint, j * 0.294, 2.52, 0.6, 0.295, 0.12, 1.28).rotation.x = 0.28
      box(shell, tint, j * 0.294, 2.28, 1.2, 0.295, 0.22, 0.09)
      box(shell, j % 2 ? trim : colour, j * 0.283, 0.37, 0.73, 0.284, 0.74, 0.24)
    }
    box(shell, chocolate, 0, 0.77, 0.76, 3.23, 0.16, 0.55)
    box(shell, cream, 0, 0.85, 0.76, 3.24, 0.07, 0.56)
    box(shell, gold, 0, 0.12, 0.88, 3.15, 0.042, 0.05)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.88
      disk(shell, cream, x, 0.903, 0.83, 0.33, 0.035)
      food.plate(bay, pizza, j, x)
      sign(bay, '£2', x, 0.72, 1.08, 0.38, chocolate, 0, 0.21)
    }
    if (shifts) box(shell, gold, 1, 1.59, 0.91, 0.94, 0.56, 0.09)
    box(shell, trim, 0, 2.045, 1.09, 2.75, 0.48, 0.16)
    hallFinish('counter', bake(shell))
    sign(bay, pizza ? 'Platform Pizza' : 'Star Bakery', 0, 2.045, 1.18, 2.66, trim, 0, 0.43)
    if (shifts) sign(bay, 'Help\nwanted', 1, 1.59, 0.966, 0.87, chocolate, 0, 0.49)
    const chef = group(bay, -0.28, 0, 0.425)
    const body = group(chef)
    const id = cook(pack, key)
    const figure = pack.figure(id)
    const bounds = new T.Box3().setFromObject(figure)
    const size = bounds.getSize(vec())
    // Align the chef's hat above the food even on a short, long-tailed character.
    const scale = Math.min(0.84 / size.y, 1.25 / size.x, 1.14 / size.z)
    const chefBase = 1.595 - size.y * scale
    figure.scale.multiplyScalar(scale)
    figure.position.y -= bounds.min.y * scale
    body.add(figure)
    const hat = group(body, 0, size.y * scale - 0.025)
    disk(hat, cream, 0, 0.06, 0, 0.165, 0.16)
    for (let j = -1; j <= 1; j++) ball(hat, '#ffffff', j * 0.105, 0.15, 0, 0.115)
    bake(hat)
    const hand = ball(body, cream, 0.4, 0.52, 0.21, 0.088)
    passengerDetail(chef, body, pack)
    const target = new T.Box3(vec(centre + 0.47, 1.31, 0.87), vec(centre + 1.51, 1.88, 1.02))
    return { key, chef, chefBase, hand, target, glance: attention(i + 7), position: vec(centre - 0.28, chefBase, 0.425) }
  })
  const halls = new Map<boolean, ReturnType<typeof ticketHall>>()
  let hall: ReturnType<typeof ticketHall>, central = false
  const p = { x: 0, z: 0 }, eye = vec(), look = vec()
  let yaw = 0, pitch = 0, aspect = 1, fov = 68
  const people: T.Group[] = []
  const counter = new T.Box3(vec(-3.24, 0, 0), vec(3.24, 2.74, 1.18))
  function approach(key?: Counter) {
    // On a phone, centre the chosen counter so its newest plate is visible.
    const narrow = key && aspect < 0.8
    p.x = narrow ? (key === 'bakery' ? -1.64 : 1.64) : link ? (link.guest ? 0.86 : -0.86) : 0
    yaw = 0
    p.z = 4.25
    pitch = 0.035
    link?.approach(narrow ? (key === 'bakery' ? 3 : 4) : 2, p)
  }
  return {
    food,
    approach,
    enter(title: string, large: boolean) {
      central = large
      if (!halls.has(central)) halls.set(central, ticketHall(stalls, central, pack))
      hall = halls.get(central)!
      for (const other of halls.values()) other.root.visible = other === hall
      hall.title(title)
      people.splice(0, people.length, ...hall.visitors, ...bays.map(b => b.chef))
      approach()
      if (large) {
        p.z = 10.8
        pitch = -0.104
        link?.approach(1, p)
      }
    },
    look(dx: number, dy: number) {
      yaw += dx
      pitch = T.MathUtils.clamp(pitch + dy, -1.03, 1.39)
    },
    pick(ray: T.Ray) {
      const item = food.pick(ray)
      if (item) return item
      if (food.held) return 'throw'
      if (shifts) for (const { key, target } of bays)
        if (ray.intersectBox(target, hit) && hit.distanceTo(ray.origin) < 6) return key
      if (ray.intersectBox(counter, hit) && hit.distanceTo(ray.origin) > 4.3)
        return hit.x < 0 ? 'approachBakery' : 'approachPizza'
      return hall.pick(ray) ?? ''
    },
    use(ray: T.Ray, eat: boolean) { food.use(ray, eat, people) },
    move(x: number, z: number, dt: number, head: number) {
      const a = yaw + head, c = Math.cos(a), s = Math.sin(a)
      const step = 2.45 * dt / Math.max(1, Math.hypot(x, z))
      const line = hallStep(p, step * (x * c - z * s), step * (x * s + z * c), central)
      if (line) return line + '0'
      if (p.z > (central ? 11.84 : 7.84) && Math.abs(p.x) < 1.8) return 'back'
    },
    camera(ratio: number, vr: boolean) {
      aspect = ratio
      eye.set(p.x, 1.55, p.z)
      look.set(Math.sin(yaw), vr ? 0 : -Math.tan(pitch), -Math.cos(yaw)).add(eye)
      if (!vr) gaze.set(eye, hit.subVectors(look, eye).normalize())
      fov = Math.min(108, Math.max(68, T.MathUtils.radToDeg(2 * Math.atan(1.02 / ratio))))
      return { eye, look, fov, ride: true, train: true }
    },
    get distant() { return p.z > 6 },
    get view() { return { eye, look, aspect, fov } },
    request(args: Request, serial: number) { food.request(args, serial, people) },
    update(dt: number, time: number, inside: boolean, working: boolean, head: number) {
      hall.update(time)
      eye.set(p.x, 1.55, p.z)
      food.update(dt, eye, look, aspect, central, hall.visitors, people, inside)
      link?.update(dt, inside, working, p, yaw + head, food.offset, () => food.snapshot(hall.visitors))
      hall.social(dt, gaze, food.busy)
      for (const [i, { chef, chefBase, hand, glance, position }] of bays.entries()) {
        const t = time + i * 4
        const looking = glance.watch(dt, gaze, position, 0.54)
        const wave = looking ? glance.wave > 0 : t % 8 < 2
        const yaw = looking ? glance.yaw : 0.34 * Math.sin(t * 1.45)
        chef.rotation.y += (yaw - chef.rotation.y) * (1 - Math.exp(-dt * 8))
        chef.rotation.x = glance.tilt
        chef.rotation.z = 0.05 * Math.sin(t * 4.1)
        chef.position.y = chefBase + 0.023 * Math.sin(t * 5)
        hand.position.x = 0.4 + (wave ? 0.098 * Math.sin(t * 13) : 0)
        hand.position.y = (wave ? 1.41 : 1.07 + 0.06 * Math.sin(t * 4)) - chefBase
      }
    },
  }
}
