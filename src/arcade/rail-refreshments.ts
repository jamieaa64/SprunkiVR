import * as T from 'three'
import { base, candy, sweets } from './bakery-art'
import { pastry } from './bakery-icing'
import { crust, topping, type PizzaRecipe } from './pizza-art'
import { counterStock } from './rail-hall.mjs'
import { flight, launch, motion, moving } from '../physics.mjs'
import { ball, group, vec, type Parts } from './common'
import type { Counter } from './rail-shops'

export function refreshments(parent: T.Group, parts: Parts, pay: (cost: number) => boolean) {
  const stock = counterStock()
  const candies = sweets.map((_, i) => candy(i))
  const cakes: ReturnType<typeof pastry>[] = []
  const plates: T.Group[] = []
  const treats = group(parent)
  const radius = 0.276
  const point = vec(), destination = vec(), direction = vec()
  const sphere = new T.Sphere(vec(), radius)
  const loose = Array.from({ length: 6 }, () => {
    const model = group(treats)
    model.visible = false
    return { model, body: motion(), slot: -1 }
  })
  let held = -1, next = 0, bite = -1, elapsed = 0, sharing = false
  let recipient: T.Group | undefined
  const mouth = vec()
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
    if (held >= 0) return hit(ray, loose[held].model, 0.04, 0.135) ? 'eat' : ''
    const i = loose.findIndex(item => item.model.visible && item !== loose[bite] && hit(ray, item.model, 0.08, 0.24))
    if (i >= 0) return 'liftFood' + i
    const j = plates.findIndex(node => hit(ray, node, 0.085, radius))
    return j >= 0 ? 'snack' + j : ''
  }
  function take(key: string) {
    if (held >= 0 || bite >= 0) return false
    const i = Number(key.at(-1))
    if (key.startsWith('liftFood')) {
      if (!loose[i]?.model.visible) return false
      held = i
    } else {
      const plate = plates[i]
      if (!plate || !stock.buy(pay)) return false
      held = next++ % loose.length
      const item = loose[held]
      item.slot = i
      item.model.clear().add(plate.children[0].clone())
      parent.worldToLocal(plate.getWorldPosition(item.model.position))
      item.model.visible = true
      item.model.scale.setScalar(i >= 3 ? 0.124 : 0.108)
      parts.sound(620, 1050, 0.13)
    }
    return true
  }
  function use(ray: T.Ray, eat: boolean, people: T.Group[]) {
    if (held < 0) return
    recipient = eat ? undefined : people.find(node => hit(ray, node, 0.71, 0.55))
    const item = loose[held]
    if (eat || recipient) {
      bite = held
      elapsed = 0
      sharing = !!recipient
    } else {
      const d = ray.direction
      launch(item.body, item.model.position.y, { vx: d.x * 5, vy: 2 + d.y * 4, vz: d.z * 5 })
    }
    held = -1
  }
  return {
    plate, serve, take, pick, use,
    get credit() { return stock.credit },
    get held() { return held >= 0 },
    clear() {
      if (recipient) recipient.scale.setScalar(1)
      held = bite = -1
      recipient = undefined
      for (const item of loose) { item.model.visible = false; item.model.clear() }
    },
    update(dt: number, eye: T.Vector3, look: T.Vector3, aspect: number, central: boolean) {
      direction.subVectors(look, eye).normalize()
      mouth.copy(eye).addScaledVector(direction, 0.12)
      const side = central ? 9 : 4.4
      const bounds = { left: -side, right: side, front: central ? 11.8 : 7.8, back: 1.55 }
      for (const [i, { model, body, slot }] of loose.entries()) {
        if (!model.visible) continue
        if (i === held) {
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
          model.scale.setScalar((slot >= 3 ? 0.124 : 0.108) * Math.min(1, (0.56 - elapsed) * 4))
          if (elapsed >= 0.56) {
            model.visible = false
            if (recipient) recipient.scale.setScalar(1)
            parts.band.crunch()
            if (sharing) parts.sound(660, 990, 0.23)
            recipient = undefined
            bite = -1
          }
        } else if (moving(body)) {
          if (flight(body, model.position, dt, bounds) > 1) parts.sound(210, 95, 0.06)
          model.position.y = body.height + 0.02
          model.rotation.z = body.height > 0.06 ? model.rotation.z + dt * 6 : 0
        }
      }
    },
  }
}
