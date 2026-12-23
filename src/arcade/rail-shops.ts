import { passengerDetail } from './rail-detail'
import * as T from 'three'
import { bake, ball, box, disk, group, smallDisk, vec, type Parts } from './common'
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

function treats(g: T.Group, pizza: boolean) {
  if (pizza) {
    disk(g, '#c2622a', 0, 0, 0, 0.33, 0.08)
    disk(g, '#ffcd57', 0, 0.045, 0, 0.28, 0.026)
    for (let i = 0; i < 6; i++)
      smallDisk(g, '#c72f2a', Math.cos(i * 1.05) * 0.18, 0.066, Math.sin(i * 1.05) * 0.18, 0.052, 0.018)
  } else {
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.275
      smallDisk(g, i ? '#ee688e' : '#55c1c2', x, 0.034, 0, 0.097, 0.131)
      ball(g, i ? cream : '#ff94b4', x, 0.122, 0, 0.116, 0.092, 0.116)
      ball(g, '#c22449', x, 0.218, 0, 0.045)
    }
  }
}

// A single pair of kiosks follows the nearest station. Both the counter
// and its sign accept the same tap, hand ray or controller action.
export function shops(parent: T.Group, pack: Parts['pack']) {
  const stalls = group(parent)
  const hit = vec()
  const bays = counters.map((key, i) => {
    const pizza = key === 'pizza'
    const colour = pizza ? '#b72c2e' : '#bd4277'
    const trim = pizza ? '#126458' : '#724584'
    const z = spacing + (i ? 1.64 : -1.64)
    const bay = group(stalls, 6.18, 0.4, z)
    bay.rotation.y = -Math.PI / 2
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
    for (const x of [-0.91, 0.07]) {
      const plate = group(shell, x, 0.956, 0.77)
      plate.rotation.x = pizza ? 0.24 : 0
      disk(plate, cream, 0, -0.046, 0, 0.39, 0.052)
      treats(plate, pizza)
    }
    box(shell, gold, 0.98, 1.22, 0.91, 0.99, 0.71, 0.09)
    box(shell, trim, 0, 2.045, 1.09, 2.75, 0.48, 0.16)
    bake(shell)
    sign(bay, pizza ? 'Platform Pizza' : 'Star Bakery', 0, 2.045, 1.18, 2.66, trim, 0, 0.43)
    sign(bay, 'Help\nwanted', 0.98, 1.22, 0.966, 0.92, chocolate, 0, 0.64)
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
    passengerDetail(chef, body)
    const target = new T.Box3(vec(5, 0.41, z - 1.58), vec(6.2, 3.02, z + 1.58))
    return { key, chef, chefBase, hand, target }
  })
  // A customer comes up to the counter, collects a parcel and heads back
  // down the platform. A completed shift brings the next collection forward.
  const customer = group(stalls)
  const id = pack.cards.findIndex((_, i) => i !== cook(pack, 'bakery') && i !== cook(pack, 'pizza'))
  const shopper = pack.figure(id)
  const bounds = new T.Box3().setFromObject(shopper)
  const scale = 1.08 / bounds.getSize(vec()).y
  shopper.scale.multiplyScalar(scale)
  shopper.position.y -= bounds.min.y * scale
  const body = group(customer)
  body.add(shopper)
  passengerDetail(customer, body)
  const parcel = group(body, 0, 0.49, 0.37)
  box(parcel, cream, 0, 0, 0, 0.42, 0.21, 0.31)
  box(parcel, '#ef6158', 0, 0, 0, 0.063, 0.22, 0.32)
  box(parcel, '#ef6158', 0, 0, 0, 0.43, 0.22, 0.046)
  bake(parcel)
  let pickup = -100, shop = 0
  return {
    collect(key: string, time: number) {
      pickup = time
      shop = Number(key === 'pizza')
    },
    pick(ray: T.Ray, bounds?: T.Box3) {
      if (stalls.visible) for (const { key, target } of bays)
        if (ray.intersectBox(target, hit) && hit.distanceTo(ray.origin) < 6.5) {
          bounds?.copy(target)
          return key
        }
    },
    update(trip: ReturnType<typeof service>, time: number) {
      const { station, z } = callingAt(trip)
      stalls.visible = hasShops(trip.line, station) && Math.abs(z) < 192
      if (!stalls.visible) return
      stalls.position.z = z
      const served = time - pickup < 6
      const phase = served ? time - pickup + 4 : time % 16
      const side = (served ? shop : Math.floor(time / 16) % 2) ? 1 : -1
      customer.visible = phase < 10
      if (customer.visible) {
        const away = T.MathUtils.smoothstep(phase, 4.5, 10) + 1 - T.MathUtils.smoothstep(phase, 0, 3.5)
        const walk = Math.sin(time * 11) * Math.min(1, away * 5)
        customer.position.set(4.21 - away * 0.89, 0.4 + Math.abs(walk) * 0.05, spacing + side * (2.34 + 4.95 * away))
        customer.rotation.y = Math.PI / 2 + side * (phase < 4 ? 1 : -1) * T.MathUtils.smoothstep(away, 0, 0.2) * 1.6
        customer.rotation.z = walk * 0.053
        customer.scale.setScalar(1 - T.MathUtils.smoothstep(away, 0.91, 1))
        parcel.visible = phase >= 4
      }
      for (const [i, { chef, chefBase, hand }] of bays.entries()) {
        const t = time + i * 4
        const wave = t % 8 < 2
        chef.rotation.y = 0.34 * Math.sin(t * 1.45)
        chef.rotation.z = 0.05 * Math.sin(t * 4.1)
        chef.position.y = chefBase + 0.023 * Math.sin(t * 5)
        hand.position.x = 0.4 + (wave ? 0.098 * Math.sin(t * 13) : 0)
        hand.position.y = (wave ? 1.41 : 1.07 + 0.06 * Math.sin(t * 4)) - chefBase
      }
    },
  }
}
