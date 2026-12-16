import * as T from 'three'
import { bake, ball, box, clamp, disk, group, vec, type Parts } from './common'
import { base, candy, sweets } from './bakery-art'
import { pastry } from './bakery-icing'
import { eating, servingTime } from './bakery-eating'
import { cupcakePrice } from './town.mjs'
import { plaque } from './bakery-board'
import type { residents } from './city-house-life'

export type Till = { slot: number; buy: () => boolean; crunch: () => void }
type Person = ReturnType<typeof residents>['family'][number]

export function cupcakeShop(
  room: T.Group,
  people: Person[],
  till: Till,
  sound: Parts['sound'],
  say: (s: string) => void,
) {
  const stall = group(room)
  stall.name = 'Cupcake stall'
  const wood = group(stall)
  box(wood, '#a9553e', 0, 0.33, 0.85, 2.33, 0.56, 0.57)
  for (let i = -7; i <= 7; i++) {
    box(wood, i % 2 ? '#f44868' : '#fff3d8', i * 0.153, 0.427, 1.15, 0.153, 0.374, 0.041)
    ball(wood, i % 2 ? '#f44868' : '#fff3d8', i * 0.153, 0.244, 1.15, 0.077, 0.069, 0.024)
  }
  box(wood, '#6f3642', 0, 0.591, 0.85, 2.49, 0.084, 0.707)
  box(wood, '#ffcf86', 0, 0.651, 0.85, 2.53, 0.075, 0.719)
  const stock: T.Group[] = []
  const candies = sweets.map((_, i) => candy(i))
  const special = pastry(stall, candies)
  const key = 'sprunkivr.bakery.1.' + till.slot
  special.root.visible = false
  try {
    const data = localStorage.getItem(key)
    if (data) special.root.visible = special.restore(data)
  } catch {}
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.595
    disk(wood, i === 3 ? '#ffc116' : '#25bdaa', x, 0.708, 0.85, 0.282, 0.048)
    disk(wood, '#fff8e2', x, 0.731, 0.85, 0.241, 0.016)
    const item = i === 3 ? special.root : group(stall)
    if (i !== 3) {
      item.add(base(-1))
      const swirls = group(item)
      for (let j = 0; j < 4; j++)
        ball(
          swirls,
          ['#ff69a4', '#9b5038', '#95eac8'][i],
          0,
          0.78 + j * 0.129,
          0,
          0.872 - j * 0.165,
          0.219,
          0.872 - j * 0.165,
        )
      bake(swirls)
      const fruit = candies[[1, 2, 4][i]].clone()
      fruit.position.y = 1.29
      fruit.scale.setScalar(1.74)
      item.add(fruit)
    }
    item.name = i === 3 ? 'My cupcake' : 'Shop cupcake ' + i
    item.position.set(x, 0.714, 0.85)
    item.scale.setScalar(0.245)
    stock.push(item)
    const tag = plaque(0.398, 0.197, i === 3 ? '#ffe255' : '#fff5c9', '$' + cupcakePrice).mesh
    tag.position.set(x, 0.481, 1.191)
    tag.visible = item.visible
    if (i === 3) tag.name = 'Special price'
    stall.add(tag)
  }
  bake(wood)
  const placeholder = plaque(0.46, 0.208, '#ffda61', 'Cupcake', true).mesh
  placeholder.position.set(0.8925, 0.847, 0.85)
  placeholder.visible = !special.root.visible
  stall.add(placeholder)
  function display(data: string) {
    if (!special.restore(data)) return
    placeholder.visible = false
    special.root.visible = true
    stall.getObjectByName('Special price')!.visible = true
    try {
      localStorage.setItem(key, data)
    } catch {
      /* This browser still has the display for this visit. */
    }
  }
  const meal = eating(stall, till.crunch)
  const head = vec(),
    facing = vec(),
    center = vec(),
    target = vec(),
    start = vec(),
    pickup = vec(),
    source = vec()
  const lastPose = new T.Matrix4()
  let tracked = false
  // Get the actual headset position in room coordinates for physical pull-to-mouth.
  wood.children[0].onBeforeRender = (renderer) => {
    tracked = renderer.xr.isPresenting
    if (tracked) {
      lastPose.copy(room.matrixWorld).invert().multiply(renderer.xr.getCamera().matrixWorld)
      head.setFromMatrixPosition(lastPose)
      facing.set(0, 0, -1).transformDirection(lastPose)
    }
  }
  let guests: Person[] = []
  let selected: T.Group | undefined,
    recipient: Person | undefined,
    elapsed = -1,
    dragging = false,
    self = false
  function reset() {
    if (selected) selected.visible = true
    recipient?.taste(head, 0, -1)
    recipient = selected = undefined
    self = dragging = false
    elapsed = -1
    meal.update(servingTime)
  }
  function select(ray: T.Ray) {
    let best = Infinity
    let item: T.Group | undefined
    for (const cake of stock) {
      if (!cake.visible) continue
      center.copy(cake.position)
      center.y += 0.18
      const d = ray.distanceSqToPoint(center)
      if (d < 0.276 ** 2 && d < best) {
        best = d
        item = cake
      }
    }
    if (!item) return false
    if (!till.buy()) {
      sound(230, 112, 0.22)
      say('Need $' + cupcakePrice)
      return true
    }
    guests = people.filter((p) => p.root.visible)
    selected = item
    meal.start(item)
    item.visible = false
    meal.root.position.copy(item.position)
    meal.root.scale.setScalar(0.245)
    meal.root.rotation.set(0, 0, 0)
    pickup.copy(ray.direction)
    source.copy(ray.origin)
    sound(660, 1070, 0.15)
    return true
  }
  function point(ray: T.Ray, down: boolean) {
    if (elapsed >= 0) return true
    if (!selected) {
      if (!down || !select(ray)) return false
      if (!selected) return true
    }
    if (down) dragging = true
    if (!dragging) return true
    const forward = ray.direction.dot(facing)
    const fromHand = source.distanceTo(head) - ray.origin.distanceTo(head)
    const moved = pickup.angleTo(ray.direction) > 0.077 || fromHand > 0.09
    self = moved && (ray.direction.y < -0.73 || ray.direction.y < facing.y - 0.44 || fromHand > 0.145)
    recipient = undefined
    let best = Infinity
    for (const worker of people) {
      if (!worker.root.visible) continue
      center.copy(worker.root.position)
      center.y += 0.74
      const dist = ray.distanceToPoint(center)
      const limit = clamp(center.distanceTo(ray.origin) * 0.107, 0.35, 0.54)
      if (moved && fromHand <= 0.145 && dist < limit && dist < best) {
        recipient = worker
        best = dist
        self = false
      }
    }
    if (forward > -0.1 || tracked) {
      ray.at(self ? 0.72 : 1.29, meal.root.position)
      meal.root.position.y -= recipient ? 0.36 : 0.16
    }
    meal.root.scale.setScalar(self ? 0.163 : 0.235)
    return true
  }
  function release() {
    if (!selected) return false
    dragging = false
    if (elapsed < 0 && (self || recipient)) {
      elapsed = 0
      start.copy(meal.root.position)
    }
    return true
  }
  function update(dt: number, eye: T.Vector3, face: T.Vector3) {
    if (!tracked) {
      head.copy(eye)
      facing.copy(face)
    }
    if (!selected) return
    guests.forEach((person, i) =>
      person.offer(head, dt, (i - (guests.length - 1) / 2) * 1.03, person === recipient && elapsed >= 0),
    )
    if (elapsed < 0) {
      if (!dragging) {
        target.copy(head).addScaledVector(facing, 1.06)
        target.y -= 0.42
        meal.root.position.lerp(target, 1 - Math.exp(-10 * dt))
      }
      return
    }
    elapsed += dt
    if (elapsed >= servingTime) {
      say(recipient ? 'Thank you!' : 'Yum!')
      reset()
      return
    }
    const chomp = meal.update(elapsed)
    if (recipient) {
      recipient.taste(head, elapsed, chomp)
      const p = recipient.root.position,
        a = recipient.root.rotation.y
      const d = 0.63 - chomp * 0.126
      target.set(p.x + d * Math.sin(a), p.y + 0.405 + chomp * 0.091, p.z + d * Math.cos(a))
      meal.root.rotation.y = a
    } else {
      target.copy(head).addScaledVector(facing, 0.759 - 0.128 * chomp)
      target.y -= 0.237 + chomp * 0.076
    }
    const f = T.MathUtils.smoothstep(elapsed, 0, 0.72)
    meal.root.position.lerpVectors(start, target, f)
    meal.root.position.y += 0.2 * Math.sin(f * Math.PI)
    meal.root.scale.setScalar(T.MathUtils.lerp(0.235, recipient ? 0.244 : 0.168, f))
    meal.root.rotation.x = (recipient ? 0.16 : 0.33) + 0.11 * chomp
  }
  function status() {
    if (!selected) return ''
    if (elapsed >= 0) return 'Munch!'
    if (self) return 'Release to eat!'
    if (recipient) return 'Release to share!'
    return 'Drag down to eat or over a Sprunki to share'
  }
  return {
    display,
    point,
    update,
    release,
    reset,
    status,
    get active() {
      return !!selected
    },
  }
}
