import * as T from 'three'
import { base, candy, sweets } from './bakery-art'
import { pastry } from './bakery-icing'
import { crust, topping, type PizzaRecipe } from './pizza-art'
import { bins, cleanup } from './rail-cleanup.mjs'
import { litterBin } from './litter-bin'
import { counterStock } from './rail-hall.mjs'
import { snackHand } from './snack-hand'
import { flight, launch, motion, moving, throwVelocity } from '../physics.mjs'
import { ball, group, vec, type Parts } from './common'
import type { Counter } from './rail-shops'

export function refreshments(parent: T.Group, parts: Parts, pay: (cost: number) => boolean) {
  const stock = counterStock()
  const candies = sweets.map((_, i) => candy(i))
  const cakes: ReturnType<typeof pastry>[] = []
  const plates: T.Group[] = []
  const treats = group(parent)
  const helpers = cleanup()
  const cans = bins.map(({ x, z }) => {
    const node = litterBin(parent, x, z)
    node.rotation.y = -Math.sign(x) * 0.45
    node.scale.setScalar(1.15)
    return node
  })
  const radius = 0.276
  const point = vec(), destination = vec(), direction = vec()
  const sphere = new T.Sphere(vec(), radius)
  const loose = Array.from({ length: 6 }, () => {
    const model = group(treats)
    model.visible = false
    return { model, body: motion(), slot: -1, rest: 0, carried: false,
      bin: undefined as typeof bins[number] | undefined, from: vec(), progress: 0 }
  })
  function discard(item: typeof loose[number], bin: typeof bins[number]) {
    item.bin = bin
    item.from.copy(item.model.position)
    item.rest = item.progress = 0
    item.carried = false
  }
  function binAt(ray: T.Ray) {
    for (let i = 0; i < cans.length; i++)
      if (hit(ray, cans[i], 0.46, 0.48)) return bins[i]
  }
  const available = (item: typeof loose[number]) => item.model.visible && !item.carried && !item.bin
  let held = -1, bite = -1, elapsed = 0, sharing = false
  let recipient: T.Group | undefined
  const mouth = vec()
  const grip = snackHand()
  let tracked = false, moved = false, biteSize = 0
  const size = (slot: number) => slot >= 3 ? 0.124 : 0.108
  function plate(bay: T.Group, pizza: boolean, i: number, x: number) {
    const node = group(bay, x, 0.94, 0.92)
    node.scale.setScalar(pizza ? 0.279 : 0.223)
    plates.push(node)
    if (pizza) {
      const recipe: PizzaRecipe = { sauce: i, cheese: i % 2, slices: 8, angle: 0, toppings: [] }
      const pie = crust(recipe, true)
      for (let j = 0; j < 6; j++) pie.add(topping([i, 0.58 * Math.cos(j * 1.05), 0.58 * Math.sin(j * 1.05)], j))
      node.add(pie)
    } else {
      const cake = base(i === 1 ? 2 : -1)
      if (i !== 1) for (let j = 0; j < 4; j++)
        ball(cake, i ? '#ffdb77' : '#ff88ad', 0, 0.78 + j * 0.13, 0, 0.86 - j * 0.16, 0.21, 0.86 - j * 0.16)
      const cherry = candies[i === 1 ? 3 : 1].clone()
      cherry.position.y = i === 1 ? 0.34 : 1.29
      cake.add(cherry)
      node.add(cake)
    }
    node.rotation.x = pizza || i === 1 ? 0.46 : 0
  }
  function serve(key: Counter, recipe: string | PizzaRecipe) {
    stock.serve(key, recipe)
    const items = stock.recipes[key] as (string | PizzaRecipe)[]
    // Keep the counter models bounded. A newly decorated pastry reuses the
    // oldest icing surface. Loose food is cleared on entering a shift.
    const first = key === 'pizza' ? 3 : 0
    const last = first + items.length - 1
    const old = plates[last].children[0]
    for (let j = last; j > first; j--) {
      plates[j].rotation.x = plates[j - 1].rotation.x
      plates[j].clear().add(plates[j - 1].children[0])
    }
    const node = plates[first]
    node.clear()
    if (typeof recipe === 'string') {
      const cake = cakes.length < 3 ? pastry(new T.Group(), candies, true) : cakes.pop()!
      cakes.unshift(cake)
      cake.restore(recipe)
      node.add(cake.root)
      node.rotation.x = cake.shape < 0 ? 0 : 0.46
    } else {
      const mesh = old.children[0]
      if (mesh instanceof T.Mesh) mesh.geometry.dispose()
      const pie = crust(recipe, true)
      recipe.toppings.forEach((t, i) => pie.add(topping(t, i)))
      node.add(pie)
    }
  }
  function hit(ray: T.Ray, node: T.Group, y: number, r: number) {
    parent.worldToLocal(node.getWorldPosition(sphere.center))
    sphere.center.y += y
    sphere.radius = r
    return sphere.center.distanceTo(ray.origin) < 5 && ray.intersectsSphere(sphere)
  }
  function pick(ray: T.Ray) {
    if (held >= 0 && binAt(ray)) return 'throw'
    if (held >= 0) return hit(ray, loose[held].model, 0.04, 0.135) ? 'eat' : ''
    const i = loose.findIndex(item => available(item) && item !== loose[bite] && hit(ray, item.model, 0.08, 0.24))
    if (i >= 0) return 'liftFood' + i
    const j = plates.findIndex(node => hit(ray, node, 0.085, radius))
    return j >= 0 ? 'snack' + j : ''
  }
  function take(key: string) {
    if (held >= 0 || bite >= 0) return false
    const i = Number(key.at(-1))
    if (key.startsWith('liftFood')) {
      if (!loose[i] || !available(loose[i])) return false
      helpers.cancel(loose[i])
      loose[i].rest = 0
      held = i
    } else {
      const plate = plates[i]
      const free = loose.findIndex(item => !item.model.visible)
      if (!plate || free < 0 || !stock.buy(pay)) return false
      held = free
      const item = loose[held]
      item.slot = i
      item.model.clear().add(plate.children[0].clone())
      parent.worldToLocal(plate.getWorldPosition(item.model.position))
      item.model.visible = true
      item.model.scale.setScalar(size(i))
      parts.sound(620, 1050, 0.13)
    }
    return true
  }
  function use(ray: T.Ray, eat: boolean, people: T.Group[]) {
    if (held < 0) return
    const item = loose[held]
    const aimed = !tracked || moved
    const vr = tracked
    const flick = tracked ? grip.velocity() : undefined
    if (tracked && !eat) {
      item.model.position.copy(grip.hand)
      item.model.scale.setScalar(size(item.slot))
    }
    tracked = false
    const bin = !eat && aimed && binAt(ray)
    if (bin) {
      discard(loose[held], bin)
      held = -1
      return
    }
    recipient = eat || !aimed ? undefined : people.find(node => hit(ray, node, 0.71, 0.55))
    if (eat || recipient) {
      biteSize = item.model.scale.x
      bite = held
      elapsed = 0
      sharing = !!recipient
    } else {
      const d = ray.direction
      launch(item.body, item.model.position.y, vr ? throwVelocity(flick) : { vx: d.x * 5, vy: 2 + d.y * 4, vz: d.z * 5 })
    }
    held = -1
  }
  return {
    plate, serve, take, pick, use,
    target(ray: T.Ray) {
      if (bite >= 0 || held >= 0) return
      const key = pick(ray)
      if (!key) return
      const i = Number(key.at(-1))
      return key.startsWith('snack') ? plates[i] : loose[i].model
    },
    viewer: grip.viewer,
    busy: helpers.busy,
    grab(ray: T.Ray) {
      if (held < 0) return
      tracked = true
      moved = false
      grip.begin(ray, loose[held].model.position)
      grip.track(ray)
    },
    track(ray: T.Ray) {
      if (!tracked) return false
      moved ||= grip.moved(ray)
      return grip.track(ray)
    },
    cancel() {
      if (!tracked) return
      const item = loose[held]
      item.model.scale.setScalar(size(item.slot))
      launch(item.body, item.model.position.y)
      held = -1
      tracked = false
    },
    get full() { return loose.every(item => item.model.visible) },
    get credit() { return stock.credit },
    get held() { return held >= 0 },
    clear() {
      if (recipient) recipient.scale.setScalar(1)
      tracked = false
      held = bite = -1
      recipient = undefined
      helpers.reset()
      for (const item of loose) {
        item.model.visible = item.carried = false
        item.bin = undefined
        item.rest = 0
        item.model.clear()
      }
    },
    update(dt: number, eye: T.Vector3, look: T.Vector3, aspect: number, central: boolean, visitors: T.Group[]) {
      direction.subVectors(look, eye).normalize()
      if (parts.xr?.isPresenting) mouth.copy(grip.mouth)
      else mouth.copy(eye).addScaledVector(direction, 0.12)
      // Keep dropped food clear of the booths and benches so the shortest
      // walk to it is always open, even in the smaller terminus halls.
      const side = central ? 8.52 : 3.96
      const bounds = { left: -side, right: side, front: central ? 11.16 : 7.8, back: 1.55 }
      for (const [i, item] of loose.entries()) {
        const { model, body, slot, bin } = item
        if (!model.visible || item.carried) continue
        if (bin) {
          const t = item.progress = Math.min(1, item.progress + dt / 0.52)
          destination.set(bin.x, 0.69, bin.z)
          model.position.lerpVectors(item.from, destination, t)
          model.position.y += Math.sin(t * Math.PI) * 0.59
          if (t === 1) {
            model.visible = false
            item.bin = undefined
            parts.sound(290, 126, 0.13)
          }
        } else if (i === held && tracked) {
          model.rotation.set(0, 0, 0)
          grip.carry(model, dt, size(slot), slot >= 3 ? 0.078 : 0.052)
        } else if (i === held) {
          point.set(-direction.z, 0, direction.x).normalize()
          destination.copy(eye).addScaledVector(direction, 0.57).addScaledVector(point, Math.min(0.27, aspect * 0.25))
          destination.y -= 0.216
          model.position.lerp(destination, 1 - Math.exp(-dt * 18))
          model.rotation.set(0, 0, 0)
        } else if (i === bite) {
          elapsed += dt
          if (recipient) {
            parent.worldToLocal(recipient.getWorldPosition(destination))
            destination.y += 0.7
            recipient.scale.setScalar(1 + Math.sin(elapsed * Math.PI / 0.56) * 0.12)
          } else destination.copy(mouth)
          model.position.lerp(destination, 1 - Math.exp(-dt * 11))
          model.scale.setScalar(biteSize * T.MathUtils.clamp((0.56 - elapsed) * 4, 0, 1))
          if (elapsed >= 0.56) {
            model.visible = false
            if (recipient) recipient.scale.setScalar(1)
            parts.band.crunch()
            if (sharing) parts.sound(660, 990, 0.23)
            recipient = undefined
            bite = -1
          }
        } else if (moving(body)) {
          const previous = body.height
          if (flight(body, model.position, dt, bounds) > 1) parts.sound(210, 95, 0.06)
          model.position.y = body.height + 0.02
          model.rotation.z = body.height > 0.06 ? model.rotation.z + dt * 6 : 0
          if (body.height <= 0.8) for (const can of bins) {
            const d = Math.hypot(model.position.x - can.x, model.position.z - can.z)
            if (previous >= 0.8 && d < 0.36) discard(item, can)
            else if (d < 0.49) {
              model.position.z = can.z + 0.5
              body.vz = Math.abs(body.vz) * 0.42
            }
          }
        } else item.rest += dt
      }
      helpers.update(dt, visitors, loose, discard)
    },
  }
}
