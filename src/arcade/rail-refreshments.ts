import * as T from 'three'
import { base, candy, sweets } from './bakery-art'
import { pastry } from './bakery-icing'
import { crust, topping, type PizzaRecipe } from './pizza-art'
import { bins, cleanup } from './rail-cleanup.mjs'
import { litterBin } from './litter-bin'
import { counterStock, passVelocity } from './rail-hall.mjs'
import { snackHand } from './snack-hand'
import { hallFood, treat, type Treat } from './rail-hall-food'
import type { HallLink, Request } from './rail-hall-link'
import { flight, launch, moving, throwVelocity } from '../physics.mjs'
import { ball, group, vec, type Parts } from './common'
import type { Counter } from './rail-shops'

export function refreshments(parent: T.Group, parts: Parts, pay: (cost: number) => boolean, link?: HallLink) {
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
  const loose = Array.from({ length: 6 }, () => treat(group(treats)))
  const sync = hallFood(loose, helpers.busy)
  const guest = !!link?.guest
  const defaults: T.Object3D[] = []
  const shapes = [0, 3, 0, 0, 0, 0]
  let serial = 0, remote = -1, remoteCredit = 0, present = false
  const local = vec()
  // The first-person food is close to the camera. Place the shared copy at
  // the smaller avatar's palm instead of floating above their badge.
  function palm() {
    const c = Math.cos(link!.heading), s = Math.sin(link!.heading)
    return point.set(link!.other.x + 0.26 * c + 0.14 * s, 0.35, link!.other.z + 0.26 * s - 0.14 * c)
  }
  function create(item: Treat, slot: number, shape: number) {
    // The other machine gets the food type, never a copy of a drawing.
    const dish = shape ? shape === 3 ? defaults[1].clone() : base(shape - 1)
      : defaults[slot === 1 ? 0 : slot].clone()
    item.model.clear().add(dish)
    item.model.rotation.set(0, 0, 0)
    item.model.visible = true
    item.model.scale.setScalar(size(slot))
    item.shape = shape
    item.slot = slot
    item.carried = false
    item.bin = undefined
    item.rest = item.catchBy = item.eating = 0
  }
  function discard(item: typeof loose[number], bin: typeof bins[number]) {
    item.catchBy = 0
    item.bin = bin
    item.from.copy(item.model.position)
    item.rest = item.progress = 0
    item.carried = false
  }
  function binAt(ray: T.Ray) {
    for (let i = 0; i < cans.length; i++)
      if (hit(ray, cans[i], 0.46, 0.48)) return bins[i]
  }
  const available = (item: Treat) => item.model.visible && item !== loose[remote] && item !== loose[held] &&
    !item.carried && !item.bin && !item.eating
  let held = -1
  const mouth = vec()
  const grip = snackHand()
  let tracked = false, moved = false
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
    if (link) defaults.push(node.children[0])
    node.rotation.x = pizza || i === 1 ? 0.46 : 0
  }
  function serve(key: Counter, recipe: string | PizzaRecipe) {
    stock.serve(key, recipe)
    link?.action('serve')
    const items = stock.recipes[key] as (string | PizzaRecipe)[]
    // Keep the counter models bounded. A newly decorated pastry reuses the
    // oldest icing surface. Keep the other player's meal intact during a shift.
    const first = key === 'pizza' ? 3 : 0
    const last = first + items.length - 1
    const old = plates[last].children[0]
    for (let j = last; j > first; j--) {
      shapes[j] = shapes[j - 1]
      plates[j].rotation.x = plates[j - 1].rotation.x
      plates[j].clear().add(plates[j - 1].children[0])
    }
    const node = plates[first]
    node.clear()
    if (typeof recipe === 'string') {
      const cake = cakes.length < 3 ? pastry(new T.Group(), candies, true) : cakes.pop()!
      cakes.unshift(cake)
      cake.restore(recipe)
      shapes[first] = cake.shape + 1
      node.add(cake.root)
      node.rotation.x = cake.shape < 0 ? 0 : 0.46
    } else {
      const mesh = old.children[0]
      if (mesh instanceof T.Mesh && !defaults.includes(old)) mesh.geometry.dispose()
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
    if (held >= 0 && (partnerAt(ray) || binAt(ray))) return 'throw'
    if (held >= 0) return hit(ray, loose[held].model, 0.04, 0.135) ? 'eat' : ''
    const i = loose.findIndex(item => available(item) && hit(ray, item.model, 0.08, 0.24))
    if (i >= 0) return 'liftFood' + i
    const j = plates.findIndex(node => hit(ray, node, 0.085, radius))
    return j >= 0 ? 'snack' + j : ''
  }
  function take(key: string) {
    if (held >= 0) return false
    const i = Number(key.at(-1))
    if (key.startsWith('liftFood')) {
      if (!loose[i] || !available(loose[i])) return false
      helpers.cancel(loose[i])
      loose[i].mirrored = false
      loose[i].rest = loose[i].catchBy = 0
      link?.action('lift', i, loose[i].id)
      held = i
    } else {
      const plate = plates[i]
      const free = loose.findIndex(item => !item.model.visible)
      if (!plate || free < 0 || !stock.buy(pay)) return false
      held = free
      const item = loose[held]
      item.slot = i
      item.id = guest ? link!.serial : ++serial
      item.rest = item.eating = item.catchBy = 0
      item.shape = shapes[i]
      item.mirrored = item.carried = false
      item.bin = undefined
      link?.action('order', free, i, item.shape)
      item.model.clear().add(plate.children[0].clone())
      parent.worldToLocal(plate.getWorldPosition(item.model.position))
      item.model.visible = true
      item.model.scale.setScalar(size(i))
      parts.sound(620, 1050, 0.13)
    }
    return true
  }
  function partnerAt(ray: T.Ray) {
    if (!link?.there || !present || link.other.distanceToSquared(local) > 25) return false
    sphere.center.copy(link.other).y += 0.79
    sphere.radius = 0.58
    return ray.intersectsSphere(sphere)
  }
  function catchFood(i: number, by: number) {
    const item = loose[i]
    if (by === 1 && held < 0 && present) held = i
    else if (by === 2 && remote < 0 && link?.there) remote = i
    else return false
    item.rest = item.catchBy = 0
    item.model.rotation.set(0, 0, 0)
    parts.sound(660, 1050, 0.12)
    return true
  }
  // 0 throw, 1 hand over, 2 eat, 3/4 bin, 5 onward a nearby character.
  function release(i: number, fromGuest: boolean, choice: number, v: number[]) {
    const item = loose[i], p = item.model.position
    const other = fromGuest ? 1 : 2
    item.model.scale.setScalar(size(item.slot))
    item.catchBy = 0
    if (fromGuest && link) p.copy(link.hand)
    if (choice === 1 && link && link.other.distanceToSquared(local) <= 25 && link.there && present) {
      const toss = passVelocity(p, fromGuest ? local : link.other)
      if (toss) {
        launch(item.body, p.y, toss)
        item.catchBy = other
        return
      }
      if (catchFood(i, other)) return
    }
    if (choice === 3 || choice === 4) return discard(item, bins[choice - 3])
    if (choice === 2 || choice >= 5) {
      item.eating = choice === 2 ? 1 : choice - 3
      item.progress = 0
      item.from.copy(fromGuest ? link!.other : mouth)
      if (fromGuest) item.from.y += 1.4
      return
    }
    const [vx, vy, vz] = v
    launch(item.body, p.y, { vx, vy, vz })
    if (Math.hypot(vx, vz) > 0.7) item.catchBy = other
  }
  function use(ray: T.Ray, eat: boolean, people: T.Group[], drop = false) {
    if (held < 0) return
    const item = loose[held], d = ray.direction
    const aimed = !drop && !eat && (!tracked || moved)
    const flick = tracked ? throwVelocity(grip.velocity()) : undefined
    if (tracked && !eat) item.model.position.copy(grip.hand)
    const v = drop ? [0, 0, 0] : tracked ? flick ? [flick.vx, flick.vy, flick.vz] : [0, 0, 0]
      : [d.x * 5, 2 + d.y * 4, d.z * 5]
    tracked = false
    let choice = eat ? 2 : 0
    if (aimed) {
      const bin = binAt(ray)
      if (partnerAt(ray)) {
        if (!flick) choice = 1
      } else if (bin) choice = 3 + bins.indexOf(bin)
      else {
        const friend = people.findIndex(node => hit(ray, node, 0.71, 0.55))
        if (friend >= 0) choice = 5 + friend
      }
    }
    const i = held
    held = -1
    if (guest) link!.action('release', item.id, choice, v)
    else release(i, false, choice, v)
  }
  function request([op, a, b, c]: Request, serial: number, people: T.Group[]) {
    if (!link || guest) return
    if (op === 'serve') {
      remoteCredit = Math.min(1e6, remoteCredit + 1)
      return
    }
    if (op === 'release') {
      if (remote < 0 || loose[remote].id !== a) return
      const i = remote
      remote = -1
      const target = b
      const bin = bins[target - 3], friend = people[target - 5]
      const valid = target < 3 || (bin && Math.hypot(bin.x - link.other.x, bin.z - link.other.z) <= 5) ||
        (friend && parent.worldToLocal(friend.getWorldPosition(point)).distanceTo(link.other) <= 5)
      release(i, true, valid ? target : 0, c)
      return
    }
    if (remote >= 0) return
    const item = loose[a]
    if (op === 'order') {
      // A guest can redeem a shift credit, never call the host payment path.
      if (!remoteCredit || item.model.visible) return
      parent.worldToLocal(plates[b].getWorldPosition(point))
      if (Math.hypot(point.x - link.other.x, point.z - link.other.z) > 5) return
      remoteCredit--
      create(item, b, c)
      item.id = serial
      item.model.position.copy(link.hand)
    } else if (op === 'lift') {
      if (item.id !== b || !available(item) || item.model.position.distanceTo(link.other) > 5.2) return
      helpers.cancel(item)
      item.rest = item.catchBy = 0
    }
    remote = a
  }
  const dropRay = new T.Ray()
  return {
    plate, serve, take, pick, use, request,
    snapshot(visitors: T.Group[]) { return sync.frame(visitors, held, remote, remoteCredit) },
    offset() {
      if (held < 0) return []
      const p = tracked ? grip.hand : loose[held].model.position
      return [p.x - local.x, p.y - 1.55, p.z - local.z].map(v => T.MathUtils.clamp(v, -1.6, 1.6))
    },
    get cleaning() { return this.busy(0) || this.busy(1) },
    get count() {
      let n = 0
      for (const item of loose) if (item.model.visible) n++
      return n
    },
    get remoteFood() { return remote < 0 ? '' : loose[remote].slot >= 3 ? 'Pizza' : loose[remote].shape ? 'Biscuit' : 'Cupcake' },
    target(ray: T.Ray) {
      if (held >= 0) return
      const key = pick(ray)
      if (!key) return
      const i = Number(key.at(-1))
      return key.startsWith('snack') ? plates[i] : loose[i].model
    },
    viewer: grip.viewer,
    busy: guest ? sync.busy : helpers.busy,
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
      if (tracked) use(dropRay, false, [], true)
    },
    drop() { use(dropRay, false, [], true) },
    get full() { return loose.every(item => item.model.visible) },
    get credit() { return stock.credit },
    get held() { return held >= 0 },
    clear() {
      tracked = false
      held = remote = -1
      helpers.reset()
      for (const item of loose) {
        item.model.visible = item.carried = false
        item.bin = undefined
        item.rest = item.eating = item.catchBy = 0
        item.mirrored = false
        item.model.clear()
      }
    },
    update(dt: number, eye: T.Vector3, look: T.Vector3, aspect: number, central: boolean, visitors: T.Group[], people: T.Group[], inside: boolean) {
      local.set(eye.x, 0, eye.z)
      present = inside
      const state = link?.read()
      if (state) {
        const previous = held
        const next = sync.follow(state, create)
        stock.syncCredit(state.credit)
        held = next.held
        remote = next.remote
        if (held !== previous) {
          tracked = false
          if (held >= 0) parts.sound(660, 1050, 0.12)
        }
      }
      if (!inside && held >= 0) use(dropRay, false, [], true)
      if (!guest && remote >= 0 && !link?.there) {
        release(remote, true, 0, [0, 0, 0])
        remote = -1
      }
      direction.subVectors(look, eye).normalize()
      if (parts.xr?.isPresenting) mouth.copy(grip.mouth)
      else mouth.copy(eye).addScaledVector(direction, 0.12)
      // Keep dropped food clear of the booths and benches so the shortest
      // walk to it is always open, even in the smaller terminus halls.
      const side = central ? 8.52 : 3.96
      const bounds = { left: -side, right: side, front: central ? 11.16 : 7.8, back: 1.55 }
      for (const [i, item] of loose.entries()) {
        const { model, body, slot, bin } = item
        if (!model.visible || item.carried || (guest && i !== held)) continue
        if (i === remote && link) {
          model.position.lerp(palm(), 1 - Math.exp(-dt * 22))
          model.rotation.set(0, 0, 0)
        } else if (bin) {
          const t = item.progress = Math.min(1, item.progress + dt / 0.52)
          destination.set(bin.x, 0.69, bin.z)
          model.position.lerpVectors(item.from, destination, t)
          model.position.y += Math.sin(t * Math.PI) * 0.59
          if (t === 1) {
            model.visible = false
            item.bin = undefined
            if (inside) parts.sound(290, 126, 0.13)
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
        } else if (item.eating) {
          const t = item.progress = Math.min(1, item.progress + dt / 0.56)
          const friend = people[item.eating - 2]
          if (friend) {
            parent.worldToLocal(friend.getWorldPosition(destination))
            destination.y += 0.7
            friend.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.12)
          } else destination.copy(item.from)
          model.position.lerp(destination, 1 - Math.exp(-dt * 11))
          model.scale.setScalar(size(slot) * Math.min(1, (1 - t) * 2.24))
          if (t === 1) {
            model.visible = false
            item.eating = 0
            if (inside) parts.band.crunch()
            if (inside && friend) parts.sound(660, 990, 0.23)
          }
        } else if (moving(body)) {
          const previous = body.height
          if (flight(body, model.position, dt, bounds) > 1 && inside) parts.sound(210, 95, 0.06)
          model.position.y = body.height + 0.02
          model.rotation.z = body.height > 0.06 ? model.rotation.z + dt * 6 : 0
          if (item.catchBy && link && body.height > 0.35 && body.height < 1.93) {
            const to = item.catchBy === 1 ? local : link.other
            if (Math.hypot(model.position.x - to.x, model.position.z - to.z) < 0.61 && catchFood(i, item.catchBy)) continue
          }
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
      if (guest) {
        if (remote >= 0) loose[remote].target.copy(palm())
        sync.move(visitors, dt)
      } else helpers.update(dt, visitors, loose, discard)
    },
  }
}
