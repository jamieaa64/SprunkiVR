import * as T from 'three'
import { bake, box, disk, group, vec, type Parts } from './common'
import { sign } from './rail-central'
import { spacing } from './rail-walk.mjs'

const menu = ['Tea', 'Sandwich', 'Juice', 'Cake']
function snack(parent: T.Group, id: number, x: number, y: number, z: number) {
  if (id % 2 === 0) {
    disk(parent, id ? '#ffa330' : '#f5f4ee', x, y + 0.067, z, 0.061, 0.134)
    disk(parent, id ? '#ffe08b' : '#914b26', x, y + 0.136, z, 0.055, 0.007)
    if (id) box(parent, '#dd5152', x, y + 0.158, z, 0.012, 0.108, 0.012).rotation.z = 0.21
    else box(parent, '#ffffff', x + 0.066, y + 0.07, z, 0.052, 0.048, 0.025)
  } else {
    const layers = id === 1 ? ['#edb667', '#7cb640', '#ee5943', '#ffdf9b'] : ['#8c4f2a', '#fff6e2', '#9a5035', '#f980a7']
    layers.forEach((colour, i) => box(parent, colour, x, y + i * 0.026 + 0.013, z, 0.141, 0.026, 0.143))
  }
}

// A round belongs to the server carrying this basket. No wallet or tickets
// are involved. Diners use the spare saloons beyond the booked coaches.
export function buffet(train: T.Group[], pack: Parts['pack']) {
  const cafe = group(train[3])
  const counter = group(cafe)
  box(counter, '#0e5851', -0.64, 0.73, 0, 0.57, 0.61, 1.47)
  box(counter, '#ffdc9f', -0.64, 1.04, 0, 0.64, 0.057, 1.56)
  for (const z of [-0.56, 0.56]) {
    disk(counter, '#b2bdc9', -0.78, 1.24, z, 0.093, 0.35)
    disk(counter, '#273a4a', -0.78, 1.43, z, 0.1, 0.044)
    box(counter, '#c08046', -0.68, 1.22, z, 0.135, 0.036, 0.037)
  }
  box(counter, '#12504b', -0.887, 1.48, 0, 0.037, 0.81, 1.54)
  bake(counter)
  sign(cafe, 'BUFFET  •  04', -0.85, 1.65, 0, 1.23, '#105a50', Math.PI / 2, 0.19)
  sign(cafe, 'TEA   •   JUICE   •   CAKE', -0.85, 1.47, 0, 0.94, '#105a50', Math.PI / 2, 0.084)
  const basket = group(cafe)
  box(basket, '#bc6b30', 0, 0, 0, 0.43, 0.04, 0.29)
  for (const d of [-1, 1]) {
    box(basket, '#e6a253', 0, 0.056, d * 0.148, 0.46, 0.113, 0.021)
    box(basket, '#da853d', d * 0.217, 0.056, 0, 0.026, 0.113, 0.3)
    box(basket, '#ab5527', d * 0.217, 0.179, 0, 0.025, 0.23, 0.036)
    for (let i = -5; i <= 5; i++) box(basket, '#c67637', 0.039 * i, 0.059, d * 0.159, 0.012, 0.099, 0.01)
  }
  box(basket, '#c57636', 0, 0.295, 0, 0.46, 0.033, 0.039)
  bake(basket)
  const diners = menu.map((item, i) => {
    const portion = group(basket)
    snack(portion, i, i % 2 ? 0.114 : -0.114, 0.025, i < 2 ? -0.068 : 0.068)
    bake(portion)
    const side = i % 2 ? -1 : 1
    const coach = i + 4
    const seat = group(train[coach], side * 0.615, 0.68, 1.59)
    const figure = pack.figure(i + 2)
    const bounds = new T.Box3().setFromObject(figure)
    const size = bounds.getSize(vec())
    const scale = Math.min(0.88 / size.y, 0.72 / size.x)
    figure.scale.multiplyScalar(scale)
    figure.position.y -= bounds.min.y * scale
    figure.rotation.y = -side * 1.22
    seat.add(figure)
    const order = group(seat)
    sign(order, item, -side * 0.215, 0.984, 0, 0.58, '#973e25', -side * Math.PI / 2, 0.184)
    const plate = group(seat)
    disk(plate, '#f4ecd0', -side * 0.234, 0.235, 0.23, 0.125, 0.031)
    snack(plate, i, -side * 0.234, 0.25, 0.23)
    bake(plate)
    return { seat, order, portion, plate, figure, coach, item, z: coach * spacing + 1.59 }
  })
  let held = false, leg = -1, served = 0
  const next = () => diners.find(d => !d.plate.visible)
  const nearby = (z: number) => diners.find(d => !d.plate.visible && Math.abs(z - d.z) < 1.33)
  const atCounter = (z: number) => Math.abs(z - 3 * spacing) < 1.2
  const target = new T.Box3()
  return {
    hit(ray: T.Ray, z: number, bounds?: T.Box3) {
      if (atCounter(z) && (held || served < 4)) {
        target.min.set(-0.91, 0.91, -0.7)
        target.max.set(-0.3, 1.82, 0.7)
        target.applyMatrix4(train[3].matrix)
      } else {
        const diner = held && nearby(z)
        if (!diner) return false
        const x = diner.seat.position.x
        target.min.set(x - 0.37, 0.68, 1.22)
        target.max.set(x + 0.37, 1.86, 1.96)
        target.applyMatrix4(train[diner.coach].matrix)
      }
      if (!ray.intersectsBox(target)) return false
      bounds?.copy(target)
      return true
    },
    button(z: number) {
      if (atCounter(z)) return held ? 'Return basket' : served < 4 ? 'Pick up basket' : ''
      const diner = held && nearby(z)
      return diner ? 'Serve ' + diner.item.toLowerCase() : ''
    },
    hint(z: number) {
      if (served === 4) return held ? 'All served! Return the basket to coach 04' : 'Round complete · 4 happy passengers'
      if (!held) return 'Buffet · Pick up the basket in coach 04'
      const diner = nearby(z) ?? next()!
      return served + '/4 served · ' + diner.item + ' in coach 0' + (diner.coach + 1)
    },
    use(z: number) {
      if (atCounter(z)) {
        held = !held
        return held ? 'Basket ready · Walk towards coach 05' : 'Basket returned'
      }
      const diner = nearby(z)
      if (!held || !diner) return ''
      diner.plate.visible = true
      diner.order.visible = diner.portion.visible = false
      served++
      return 'Thank you! · ' + served + ' / 4 served'
    },
    update(active: boolean, aboard: boolean, current: number, time: number) {
      cafe.visible = active
      if (!active || current !== leg) {
        served = 0
        leg = current
        for (const d of diners) {
          d.plate.visible = false
          d.order.visible = d.portion.visible = true
        }
      }
      for (const d of diners) {
        d.seat.visible = active
        d.figure.rotation.z = Math.sin(time * 4 + d.coach) * (d.plate.visible ? 0.12 : 0.03)
      }
      if (!active || !aboard) held = false
      if (!held) {
        if (basket.parent !== cafe) cafe.add(basket)
        basket.scale.setScalar(1)
        basket.position.set(-0.51, 1.09, 0)
        basket.rotation.y = Math.PI / 2
      }
      basket.visible = active
    },
    carry(world: T.Group, eye: T.Vector3, look: T.Vector3, head: number, aspect: number, time: number) {
      if (!held) return
      if (basket.parent !== world) world.add(basket)
      // Keep the tray close to the walker so it clears diners and the sides of the gangway.
      const down = Math.atan2(eye.y - look.y, Math.hypot(look.x - eye.x, look.z - eye.z))
      const yaw = Math.atan2(eye.x - look.x, eye.z - look.z) - head
      basket.scale.setScalar(0.32)
      basket.rotation.set(-down, yaw, 0, 'YXZ')
      basket.position.set(Math.min(0.16, aspect * 0.094), -0.21 + Math.sin(time * 6) * 0.003, -0.32)
        .applyQuaternion(basket.quaternion).add(eye)
      basket.rotation.x = 0
    },
  }
}
