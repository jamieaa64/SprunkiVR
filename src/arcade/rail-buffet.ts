import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'
import { glyph } from './rail-hud'
import { sign } from './rail-central'
import { saloonLength, spacing } from './rail-walk.mjs'

const menu = ['Tea', 'Sandwich', 'Juice', 'Cake']
// Face the aisle from either direction and reuse the same pictogram on
// the action button, the table and the controller strip.
function requestBubble(parent: T.Group, item: string, side: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff9df'
  ctx.strokeStyle = '#152d46'
  ctx.lineWidth = 6
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.roundRect(6, 6, 116, 100, 34)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#152d46'
  ctx.fill(new Path2D('M47 103L64 125L81 103Z'))
  ctx.translate(23, 15)
  ctx.scale(3.4, 3.4)
  ctx.lineWidth = 1.65
  if (item === 'Sandwich') {
    ctx.fillStyle = '#e89a4a'
    ctx.fillRect(3, 14, 18, 6)
    ctx.fillStyle = '#82b847'
    ctx.fillRect(2, 11, 20, 4)
    ctx.fillStyle = '#ffcc73'
    ctx.fill(new Path2D('M2 11 12 3l10 8Z'))
  }
  ctx.stroke(new Path2D(glyph[item.toLowerCase()]))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const bubble = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
  bubble.position.set(-side * 0.245, 0.93, 0)
  bubble.scale.setScalar(0.34)
  parent.add(bubble)
  return bubble
}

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

// Facing seats flank the table at 2.265 m. Move the food and hand
// together in the diner's own space, even when the coach is on a bend.
function diner(parent: T.Group, pack: Parts['pack'], id: number, item: number, side: number, rear = false) {
  const seat = group(parent, side * 0.632, 0.694, rear ? 2.94 : 1.59)
  const facing = group(seat)
  facing.rotation.y = rear ? Math.PI : 0
  const body = group(facing)
  const figure = pack.figure(id)
  const bounds = new T.Box3().setFromObject(figure)
  const size = bounds.getSize(vec())
  const scale = Math.min(0.88 / size.y, 0.59 / size.x, 0.52 / size.z)
  figure.scale.multiplyScalar(scale)
  figure.position.y -= bounds.min.y * scale
  body.add(figure)
  const inward = rear ? side : -side
  const plate = group(facing, inward * 0.076, 0.268, 0.523)
  disk(plate, '#154948', 0, 0, 0, 0.14, 0.012)
  disk(plate, '#fffbdf', 0, 0.009, 0, 0.127, 0.013)
  bake(plate)
  const hand = group(facing)
  const food = group(hand)
  const drink = item % 2 === 0
  const mouth = Math.max(0.36, size.y * scale * 0.49)
  snack(food, item, 0, 0, 0)
  bake(food)
  ball(hand, pack.cards[id].color, inward * 0.092, 0.059, 0, 0.059, 0.062, 0.064)
  return {
    seat, plate,
    animate(time: number, reduced: boolean) {
      // Stagger sips and bites. Hold at the mouth, then lower to the saucer.
      const phase = (time + item * 1.83 + (rear ? 0.6 : 0)) % (drink ? 5.8 : 4.9)
      const lift = !plate.visible || reduced ? 0 :
        T.MathUtils.smoothstep(phase, 0.3, 1.24) * (1 - T.MathUtils.smoothstep(phase, 1.93, 2.85))
      plate.position.z = 0.523 / seat.scale.z
      hand.visible = plate.visible
      hand.position.set(inward * (0.076 - lift * 0.06), 0.29 + lift * (mouth - (drink ? 0.39 : 0.34)), 0.523 / seat.scale.z * (1 - lift) + 0.257 * lift)
      hand.rotation.x = drink ? -0.62 * lift : 0
      body.rotation.x = lift * (drink ? -0.042 : 0.091)
      body.rotation.y = inward * (0.27 - lift * 0.18 + (reduced ? 0 : 0.085 * Math.sin(time * 1.7 + id)))
    },
  }
}

function table(parent: T.Group, side: number) {
  const g = group(parent, side * 0.644, 0, 2.265)
  disk(g, '#263449', 0, 0.68, 0, 0.044, 0.524)
  box(g, '#80442a', 0, 0.908, 0, 0.63, 0.064, 0.632)
  box(g, '#f5d497', 0, 0.943, 0, 0.62, 0.012, 0.62)
  box(g, '#a73836', 0, 0.951, 0, 0.622, 0.004, 0.126)
  disk(g, '#377677', side * 0.208, 1.013, 0, 0.046, 0.123)
  for (const s of [-1, 1]) {
    disk(g, '#467d48', side * 0.208, 1.116, s * 0.018, 0.006, 0.12)
    ball(g, s > 0 ? '#ffb548' : '#f05551', side * 0.208, 1.182, s * 0.025, 0.042, 0.044, 0.043)
  }
  return bake(g)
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
  // Prefer the upright members of the selected cast for the dining booths.
  // When the player uses a different pack, use that pack's regulars.
  const cast = pack.cards.slice(0, pack.bossIndex).map((_, i) => i)
  const pick = (id: string) => {
    const preferred = cast.findIndex(i => pack.cards[i].id === id)
    const upright = preferred >= 0 ? preferred : cast.findIndex(i => pack.cards[i].pack === 'sprunki')
    return cast.splice(Math.max(0, upright), 1)[0]
  }
  const lunch = ['clukr', 'sky', 'brud', 'raddy'].map((id, i) =>
    diner(cafe, pack, pick(id), i, i < 2 ? -1 : 1, !!(i % 2)))
  const diners = menu.map((item, i) => {
    const portion = group(basket)
    snack(portion, i, i % 2 ? 0.114 : -0.114, 0.025, i < 2 ? -0.068 : 0.068)
    bake(portion)
    const side = i % 2 ? -1 : 1
    const coach = 4 + Math.floor(i / 2)
    const guest = diner(train[coach], pack, pick(['vineria', 'pinki', 'simon', 'garnold'][i]), i, side)
    const order = requestBubble(guest.seat, item, side)
    const furniture = table(train[coach], side)
    return { ...guest, furniture, order, portion, coach, item, key: 'buffet' + i, z: coach * spacing + 1.59 }
  })
  const tables = [-1, 1].map(side => table(cafe, side))
  let held = false, leg = -1, served = 0
  const nearby = (z: number, key = '') => diners.find(d => !d.plate.visible &&
    (!key || key === d.key) && Math.abs(z - d.z) < 1.55)
  const atCounter = (z: number) => Math.abs(z - 3 * spacing) < 1.2
  const target = new T.Box3()
  return {
    get carrying() { return held },
    hit(ray: T.Ray, z: number, bounds?: T.Box3) {
      if (atCounter(z) && (held || served < 4)) {
        target.min.set(-0.91, 0.91, -0.7)
        target.max.set(-0.3, 1.82, 0.7)
        target.applyMatrix4(train[3].matrix)
        if (ray.intersectsBox(target)) {
          bounds?.copy(target)
          return 'buffet'
        }
      } else if (held) {
        for (const diner of diners) {
          if (diner.plate.visible || Math.abs(z - diner.z) >= 1.55) continue
          const x = diner.seat.position.x
          target.min.set(x - 0.37, 0.68, 1.22)
          target.max.set(x + 0.37, 1.91, 1.96)
          target.applyMatrix4(train[diner.coach].matrix)
          if (ray.intersectsBox(target)) {
            bounds?.copy(target)
            return diner.key
          }
        }
      }
      return ''
    },
    button(z: number) {
      if (atCounter(z)) return held ? 'Return basket' : served < 4 ? 'Pick up basket' : ''
      const diner = held && nearby(z)
      return diner ? 'Serve ' + diner.item.toLowerCase() : ''
    },
    hint(z: number) {
      if (!held || nearby(z)) return ''
      return served === 4 ? '✓  4/4   ·   🧺  04' : '🧺  ' + served + '/4   ·   0' + (diners.find(d => !d.plate.visible)!.coach + 1)
    },
    use(z: number, key: string) {
      if (atCounter(z)) {
        held = !held
        return held ? '🧺  →  05' : '🧺  ✓'
      }
      const diner = nearby(z, key === 'context' || key === 'buffet' ? '' : key)
      if (!held || !diner) return ''
      diner.plate.visible = true
      diner.order.visible = diner.portion.visible = false
      served++
      return '✓  ' + served + ' / 4'
    },
    update(active: boolean, aboard: boolean, current: number, time: number, focus: number, teak: boolean, reduced: boolean) {
      cafe.visible = active && Math.abs(focus - 3) <= 2
      for (const t of tables) t.visible = !teak
      for (const guest of lunch) {
        guest.seat.scale.z = teak ? 1 / saloonLength : 1
        if (cafe.visible) guest.animate(time, reduced)
      }
      if (!active || current !== leg) {
        served = 0
        leg = current
        for (const d of diners) {
          d.plate.visible = false
          d.order.visible = d.portion.visible = true
        }
      }
      for (const d of diners) {
        d.seat.visible = active && Math.abs(focus - d.coach) <= 2
        d.furniture.visible = d.seat.visible && !teak
        d.seat.scale.z = teak ? 1 / saloonLength : 1
        if (d.seat.visible) d.animate(time, reduced)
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
