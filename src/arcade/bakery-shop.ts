import * as T from 'three'
import { releaseMotion } from '../physics.mjs'
import { clamp, group, vec, type Parts } from './common'
import { customers } from './bakery-customers'
import { displayCase, register } from './bakery-display'
import { looseCupcakes } from './bakery-drops'
import { eating, servingTime } from './bakery-eating'
import { cupcakePrice } from './town.mjs'
import type { Item } from './city-house-decor'
import type { residents } from './city-house-life'

export type Till = { slot: number; buy: () => boolean; sell: () => number; crunch: () => void }
type Person = ReturnType<typeof residents>['family'][number]

export function cupcakeShop(
  room: T.Group,
  staff: ReturnType<typeof residents>,
  till: Till,
  sound: Parts['sound'],
  say: (s: string) => void,
  floor: (p: T.Vector3) => number,
  bounce: (item: Item, dt: number) => void,
) {
  const people = staff.family
  const stall = group(room)
  stall.name = 'Cupcake stall'
  const { stock, display } = displayCase(stall, till.slot)
  const drawer = register(stall, staff, sound)
  const loose = looseCupcakes(stall, staff, floor, bounce, sound)
  const shoppers = customers(stall, stock, () => {
    drawer.ring()
    const income = till.sell()
    if (income) say('Treat sold! +$' + income)
  })
  const meal = eating(stall, till.crunch)
  const head = vec(),
    facing = vec(),
    center = vec(),
    target = vec(),
    start = vec(),
    pickup = vec(),
    source = vec()
  const mouth = vec(), hand = vec(), plate = vec()
  let tracked = false, armed = false, reach = 0
  // The viewer pose is already in room coordinates. Keep tracking even
  // when the counter is behind us or outside the headset's field of view.
  function viewer(pose?: T.Matrix4) {
    tracked = !!pose
    if (!pose) return
    head.setFromMatrixPosition(pose)
    facing.set(0, 0, -1).transformDirection(pose)
    mouth.set(0, -0.12, -0.16).applyMatrix4(pose)
  }
  let guests: Person[] = []
  let selected: T.Group | undefined,
    recipient: Person | undefined,
    elapsed = -1,
    dragging = false,
    self = false
  let sample = releaseMotion(),
    moved = false
  let pickedUp: Item | undefined
  function finish() {
    if (selected) selected.visible = true
    if (pickedUp && !pickedUp.root.visible) loose.remove(pickedUp)
    pickedUp = undefined
    moved = false
    recipient?.taste(head, 0, -1)
    recipient = selected = undefined
    self = dragging = false
    elapsed = -1
    meal.update(servingTime)
  }
  function targetAt(ray: T.Ray) {
    const dropped = loose.available()
    let best = Infinity
    let item: T.Group | undefined
    for (const cake of [...dropped.map((t) => t.root), ...stock]) {
      center.copy(cake.position)
      center.y += cake.userData.shape >= 0 ? 0.06 : 0.18
      const d = ray.distanceSqToPoint(center)
      if (d < 0.274 ** 2 && d < best) {
        best = d
        item = cake
      }
    }
    return item ?? (ray.intersectsBox(drawer.bounds) ? drawer.bounds : undefined)
  }
  function select(ray: T.Ray) {
    const item = targetAt(ray)
    if (!item) return false
    if (item instanceof T.Box3) {
      drawer.ring()
      say('Ding!')
      return true
    }
    const picked = loose.available().find((t) => t.root === item)
    if (!picked && (loose.full() || !till.buy())) {
      sound(230, 112, 0.22)
      say(loose.full() ? 'Wait for the cleanup!' : 'Need $' + cupcakePrice)
      return true
    }
    guests = people.filter((p) => p.root.visible)
    selected = picked ? (picked.root.children[0] as T.Group) : item
    meal.start(selected)
    // The snack has its own copy of the mesh transforms. Retain the paid
    // cake until it is eaten or thrown, then recycle the empty floor slot.
    if (picked) {
      pickedUp = picked
      staff.cancel(picked)
      picked.root.visible = picked.shade.visible = false
    }
    selected.visible = false
    meal.root.position.copy(item.position)
    meal.root.scale.setScalar(0.245)
    meal.root.rotation.set(0, 0, 0)
    reach = 0
    armed = false
    plate.copy(item.position)
    pickup.copy(ray.direction)
    source.copy(ray.origin)
    sample = releaseMotion()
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
    const distance = ray.origin.distanceTo(mouth)
    moved ||= pickup.angleTo(ray.direction) > 0.055 || source.distanceTo(ray.origin) > 0.07
    self = !tracked && moved && (ray.direction.y < -0.73 || ray.direction.y < facing.y - 0.44)
    recipient = undefined
    let best = Infinity
    for (const worker of people) {
      if (!worker.root.visible) continue
      center.copy(worker.root.position)
      center.y += 0.74
      const dist = ray.distanceToPoint(center)
      const limit = clamp(center.distanceTo(ray.origin) * 0.107, 0.35, 0.54)
      if (moved && dist < limit && dist < best) {
        recipient = worker
        best = dist
        self = false
      }
    }
    if (tracked) {
      ray.at(0.092, hand)
      hand.y -= 0.038
      sample.sample(hand.x, hand.y, hand.z, performance.now() / 1000)
      // Require an approach. A controller already beside the face at
      // pickup, or a downward ray from across the room, is not a bite.
      if (distance > 0.15) armed = true
      if (armed && distance < 0.105 && source.distanceTo(ray.origin) > 0.055) {
        self = true
        recipient = undefined
        release()
      }
      return true
    }
    if (forward > -0.1) {
      const p = meal.root.position
      ray.at(self ? 0.72 : 2.05, p)
      p.x = clamp(p.x, -3.55, 3.55)
      p.z = clamp(p.z, -3.55, 3.55)
      p.y = clamp(p.y - (recipient ? 0.36 : 0.16), floor(p) + 0.07, 2.93)
      sample.sample(p.x, p.y, p.z, performance.now() / 1000)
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
    } else if (elapsed < 0 && (moved || tracked)) {
      const p = tracked ? hand : meal.root.position
      if (tracked) {
        p.x = clamp(p.x, -3.55, 3.55)
        p.z = clamp(p.z, -3.55, 3.55)
        p.y = clamp(p.y - 0.13, floor(p), 2.93)
      }
      loose.drop(selected, p, sample.velocity(performance.now() / 1000))
      finish()
    }
    return true
  }
  function update(dt: number, eye: T.Vector3, face: T.Vector3) {
    if (!tracked) {
      head.copy(eye)
      facing.copy(face)
    }
    drawer.update(dt)
    loose.update(dt)
    if (!selected) {
      shoppers.update(dt)
      return
    }
    guests.forEach((person, i) =>
      person.offer(
        head,
        dt,
        (i - (guests.length - 1) / 2) * 1.03,
        person === recipient && elapsed >= 0,
      ),
    )
    if (elapsed < 0) {
      if (tracked && dragging) {
        reach = Math.min(1, reach + dt / 0.24)
        const t = 1 - (1 - reach) ** 3
        meal.root.position.lerpVectors(plate, hand, t)
        meal.root.scale.setScalar(T.MathUtils.lerp(0.245, 0.052, t))
      } else if (!dragging) {
        target.copy(head).addScaledVector(facing, 1.06)
        target.y -= 0.42
        meal.root.position.lerp(target, 1 - Math.exp(-10 * dt))
      }
      return
    }
    elapsed += dt
    if (elapsed >= servingTime) {
      say(recipient ? 'Thank you!' : 'Yum!')
      finish()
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
    } else if (tracked) {
      target.copy(mouth).addScaledVector(facing, 0.07 - 0.04 * chomp)
      target.y -= 0.045
    } else {
      target.copy(head).addScaledVector(facing, 0.759 - 0.128 * chomp)
      target.y -= 0.237 + chomp * 0.076
    }
    const f = T.MathUtils.smoothstep(elapsed, 0, 0.72)
    meal.root.position.lerpVectors(start, target, f)
    if (!tracked || recipient) meal.root.position.y += 0.2 * Math.sin(f * Math.PI)
    const size = tracked ? 0.052 : 0.235
    meal.root.scale.setScalar(T.MathUtils.lerp(size, recipient ? 0.244 : tracked ? size : 0.168, f))
    meal.root.rotation.x = (recipient ? 0.16 : 0.33) + 0.11 * chomp
  }
  function status() {
    if (!selected) return ''
    if (elapsed >= 0) return 'Munch!'
    if (self) return 'Release to eat!'
    if (recipient) return 'Release to share!'
    if (tracked) return 'Bring your hand to your mouth · Release over a friend to share'
    return 'Drag down to eat · Share with a Sprunki · Flick to throw'
  }
  return {
    display,
    viewer,
    target: targetAt,
    point,
    update,
    release,
    discard: loose.discard,
    reset(pack?: Parts['pack']) {
      shoppers.setCast(pack)
      viewer(undefined)
      finish()
      loose.reset()
      shoppers.reset()
      drawer.reset()
    },
    status,
    get active() {
      return !!selected
    },
  }
}
