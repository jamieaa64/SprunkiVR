import * as T from 'three'
import { flight, launch, moving, releaseMotion, throwVelocity } from '../physics.mjs'
import { group, clamp, dragLook, vec, type Input, type Parts } from './common'
import { floor, furnish, type Item, type Switch, type RoomKind } from './city-house-decor'
import { houseEffects } from './city-house-effects'
import { residents } from './city-house-life'
import { furnishWork, workFloor } from './city-work-decor'
import { cupcakeShop, type Till } from './bakery-shop'
import { decorate } from './city-keepsakes'
import { floorPlan, homeStyle, type HomeStyle } from './city-house-plan'
import { furnishPizza, pizzaFloor, pizzaTable } from './pizzeria'
import type { PizzaRecipe } from './pizza'
type InteriorKind = RoomKind | 'pizza'
function interior(
  sound: Parts['sound'],
  kind: InteriorKind,
  style: HomeStyle,
  leave: () => void,
  reward: () => number,
  bake: () => void,
  till?: Till,
) {
  const room = new T.Group()
  room.name = kind
  const plan = floorPlan(style)
  const { limits } = plan
  const workplace = kind === 'pizza' ? 'shop' : kind
  const layout =
    kind === 'home'
      ? furnish(room, plan)
      : {
          ...(kind === 'pizza' ? furnishPizza(room) : furnishWork(room, kind)),
          third: undefined,
          extraPillow: undefined,
        }
  const { items, shaker, switches } = layout
  const personalise = decorate(room, workplace)
  if (plan.rear) room.getObjectByName('Family portrait')!.position.z -= plan.rear
  let upgraded = false
  const effects = houseEffects(room, shaker)
  const eye = vec(),
    target = vec(),
    center = vec()
  const ground = (x: number, z: number, margin = 0) =>
    kind === 'home'
      ? floor(x, z, upgraded, margin, plan)
      : kind === 'pizza'
        ? pizzaFloor(x, z, margin)
        : workFloor(x, z, kind, margin)
  const base = (p: T.Vector3) => ground(p.x, p.z)
  const people = residents(room, ground, effects.thanks, kind, plan)
  const counter =
    kind === 'shop' && till ? cupcakeShop(room, people, till, sound, say, base, bounce) : undefined
  const pizzeria =
    kind === 'pizza' ? pizzaTable(room, people, sound, till?.crunch ?? (() => {}), say) : undefined
  const shop = counter ?? pizzeria
  let held: Item | undefined, pressed: Switch | undefined
  let sample = releaseMotion()
  const pickup = vec()
  let reach = 0, handScale = 1
  let yaw = 0,
    pitch = -0.25,
    aspect = 1,
    xr = false,
    joy = 0,
    prize = 0,
    dragDistance = 0,
    aiming = false,
    snapped = false
  let rattleDelay = 0,
    impactDelay = 0
  let turns = 0,
    shaken = false,
    lastTurn = 0,
    message = '',
    left = 0
  const shakeAt = vec(),
    stroke = vec(),
    previous = vec(),
    firstDirection = vec()
  const pointer = new T.Ray(),
    localRay = new T.Ray()
  const forward = vec(),
    right = vec(),
    up = vec(),
    offset = vec()
  function start(figures: T.Group[], beds: number, pack?: Parts['pack']) {
    rattleDelay = impactDelay = 0
    counter?.reset(pack)
    pizzeria?.open(figures[0]?.userData.address ?? 0)
    upgraded = beds > 2
    if (layout.third) layout.third.visible = layout.extraPillow.root.visible = upgraded
    if (layout.third) layout.setToys(figures)
    personalise(figures)
    eye.set(0, 1.48, 3.15)
    yaw = joy = left = 0
    pitch = -0.25
    held = pressed = undefined
    aiming = snapped = effects.ghost.visible = false
    people.start(figures)
    for (const t of items) putBack(t)
    for (const s of switches) {
      s.left = 0
      s.effect.visible = false
    }
    effects.previewShake(false)
    effects.update(0, 0, false)
  }
  function putBack(t: Item) {
    if (counter?.discard(t)) return
    t.root.scale.setScalar(1)
    t.root.position.copy(t.origin)
    t.root.rotation.set(0, 0, 0)
    t.shade.visible = false
    t.delay = 0
    t.tidy = true
    launch(t.body, 0)
  }
  function heldMessage() {
    if (!held) return ''
    if (snapped) return 'Release to tidy!'
    if (held === shaker) return shaken ? 'What a mess! Match the outlines' : 'Shake back and forth!'
    if (effects.ghost.visible) return held.root.name + ' · Match the outline'
    return 'Release to throw · Match the outline'
  }
  function say(text: string) {
    message = text
    left = 1.7
  }
  function toggle(sw: Switch) {
    sw.left = sw.left > 0 ? 0 : sw.seconds
    sw.effect.visible = sw.left > 0
    say(sw.name + (sw.left ? ' on' : ' off'))
    if (
      sw.name === 'Toilet' ||
      sw.name === 'Shower' ||
      sw.name.includes('tap') ||
      sw.name === 'Basin'
    )
      sound(520, 132, 0.46)
    else sound(sw.left ? 445 : 680, sw.left ? 865 : 375, 0.12)
  }
  function scatter() {
    shaken = true
    people.cancel()
    sound(195, 982, 0.37)
    let i = 0
    for (const t of items) {
      if (t === held || !t.root.visible) continue
      const p = t.root.position
      p.x = clamp(p.x, limits.left, limits.right)
      p.z = clamp(p.z, limits.back, limits.front)
      // Aim toward different parts of the rug from every shelf and counter.
      const a = i * 2.39996,
        r = 0.64 + (1.69 * (i % 7)) / 6
      const vx = r * Math.sin(a) - p.x,
        vz = r * Math.cos(a) - p.z
      const height = Math.max(p.y, base(p))
      const speed = 2.15 + Math.max(0, 1 - height) * 1.85
      const seconds = (speed + Math.sqrt(speed * speed + 19.62 * height)) / 9.81
      launch(t.body, height - base(p), { vx: vx / seconds, vy: speed, vz: vz / seconds })
      t.delay = 10 + i * 0.16
      t.tidy = false
      i++
    }
  }
  function shake(now: number) {
    // Count actual direction reversals, never just a fast throw or hand jitter.
    stroke.subVectors(target, shakeAt)
    if (stroke.length() < (xr ? 0.079 : 0.17)) return
    if (now - lastTurn > 0.48) turns = 0
    if (stroke.dot(previous) < 0) {
      turns++
      if (rattleDelay <= 0) {
        sound(830 + 115 * turns, 305, 0.064)
        sound(1520 + 135 * turns, 998, 0.046)
        rattleDelay = 0.08
      }
    }
    lastTurn = now
    previous.copy(stroke)
    shakeAt.copy(target)
    if (turns >= 3) scatter()
  }
  function hit(ray: T.Ray) {
    let nearest = plan.range(ray)
    let choice: Item | Switch | undefined
    for (const obj of items) {
      if (!obj.root.visible) continue
      localRay.copy(ray)
      localRay.origin.sub(obj.root.position)
      const a = -obj.root.rotation.y
      localRay.origin.applyAxisAngle(T.Object3D.DEFAULT_UP, a)
      localRay.direction.applyAxisAngle(T.Object3D.DEFAULT_UP, a)
      if (!localRay.intersectBox(obj.bounds, center)) continue
      const d = center.distanceTo(localRay.origin)
      if (d < nearest) {
        nearest = d
        choice = obj
      }
    }
    if (!choice) {
      for (const sw of switches) {
        if (!ray.intersectBox(sw.bounds, center)) continue
        const d = center.distanceTo(ray.origin)
        if (d < nearest) {
          nearest = d
          choice = sw
        }
      }
    }
    return choice
  }
  function grab(ray: T.Ray) {
    const choice = hit(ray)
    if (!choice || !('root' in choice)) {
      pressed = choice
      dragDistance = 0
      aiming = true
      return
    }
    held = choice
    pressed = undefined
    people.cancel(held)
    pickup.copy(held.root.position)
    reach = xr ? 0 : 1
    handScale = xr ? Math.min(1, 0.125 / held.bounds.getSize(center).length()) : 1
    held.root.rotation.y = 0
    sample = releaseMotion()
    previous.set(0, 0, 0)
    turns = 0
    snapped = aiming = shaken = false
    if (!held.tidy) effects.show(held)
  }
  function aim(first = false, manual = false) {
    if (!held) return
    const ray = pointer
    const barrier = plan.range(ray)
    const distance = Math.max(0, Math.min(xr ? 0.105 : 2.05, barrier - 0.31))
    ray.at(distance, target).addScaledVector(held.center, -handScale)
    target.x = clamp(target.x, limits.left, limits.right)
    target.z = clamp(target.z, limits.back, limits.front)
    if (!xr) target.y = clamp(target.y, Math.max(0.12, base(target) + 0.08), 3.38 - held.bounds.max.y)
    const now = performance.now() / 1000
    if (first) shakeAt.copy(target)
    if (manual && held === shaker && !shaken) shake(now)
    center.copy(held.origin).add(held.center)
    if (held.tidy && (firstDirection.angleTo(ray.direction) > 0.11 ||
        (xr && !first && ray.distanceToPoint(center) > 0.45))) {
      held.tidy = false
      effects.show(held)
    }
    // Catch the whole blueprint, including the ends of wide items. A wider
    // release margin keeps a little controller wobble from losing the snap.
    localRay.copy(ray).origin.sub(held.origin)
    const radius = clamp(ray.origin.distanceTo(center) * 0.06, 0.2, 0.42) * (snapped ? 1.55 : 1)
    snapped =
      !held.tidy &&
      ray.origin.distanceTo(center) < barrier &&
      (localRay.intersectsBox(held.bounds) ||
        ray.distanceToPoint(center) < radius ||
        held.origin.distanceTo(target) < 0.26)
    carry()
    if (manual) sample.sample(target.x, target.y, target.z, now)
  }
  function carry() {
    if (!held) return
    const t = 1 - (1 - reach) ** 3
    held.root.scale.setScalar(snapped ? 1 : T.MathUtils.lerp(1, handScale, t))
    if (snapped) held.root.position.copy(held.origin)
    else held.root.position.lerpVectors(pickup, target, t)
  }
  function point(ray: T.Ray, down: boolean) {
    // Mouse moves and the Quest controller's idle ray both arrive here.
    localRay.copy(ray).origin.sub(shaker.root.position)
    effects.previewShake(
      !down && !held && !aiming && shaker.tidy && localRay.intersectsBox(shaker.bounds),
    )
    if (shop?.point(ray, down)) return
    if (down) {
      firstDirection.copy(ray.direction)
      grab(ray)
    } else if (pressed && firstDirection.angleTo(ray.direction) > 0.055) pressed = undefined
    if (held) {
      pointer.copy(ray)
      aim(down, true)
    }
  }
  function release() {
    aiming = false
    if (shop?.release()) return
    const tapped = pressed
    pressed = undefined
    if (tapped?.name === 'Door') return leave()
    if (tapped?.name === 'Help wanted') return bake()
    if (tapped) toggle(tapped)
    if (!held) return
    if (snapped) {
      putBack(held)
      joy = 1
      prize = reward()
      effects.celebrate(held.origin, prize)
      sound(740, 1480, 0.28)
      if (prize === 3) sound(370, 740, 0.34)
    } else {
      const v = sample.velocity(performance.now() / 1000)
      held.root.scale.setScalar(1)
      const p = held.root.position
      if (xr) {
        p.copy(target).addScaledVector(held.center, handScale - 1)
        p.y = clamp(p.y, base(p), 3.38 - held.bounds.max.y)
      }
      launch(held.body, p.y - base(p), throwVelocity(v))
      held.tidy = false
      held.delay = shaken ? 9 : 2.3
    }
    held = undefined
    effects.ghost.visible = snapped = false
  }
  function bounce(t: Item, dt: number) {
    // Test partitions between flight steps if a fast throw could skip the
    // full wall thickness plus the object's radius on a slower device.
    const distance = Math.max(Math.abs(t.body.vx), Math.abs(t.body.vz)) * dt
    const steps = plan.extension ? Math.max(1, Math.ceil(distance / 0.29)) : 1
    for (let i = 0; i < steps; i++) stepItem(t, dt / steps)
  }
  function stepItem(t: Item, dt: number) {
    const p = t.root.position,
      m = t.body
    const old = base(p),
      x = p.x,
      z = p.z
    const vx = m.vx,
      vz = m.vz
    let impact = flight(m, p, dt, limits)
    if (plan.solid(p.x, z, 0.134)) {
      p.x = x
      m.vx *= -0.52
    }
    if (plan.solid(p.x, p.z, 0.134)) {
      p.z = z
      m.vz *= -0.52
    }
    // A low throw bounces off furniture. A high one can land on it.
    const height = old + m.height
    if (ground(p.x, z) > height + 0.14) {
      p.x = x
      m.vx *= -0.58
    }
    if (base(p) > height + 0.14) {
      p.z = z
      m.vz *= -0.58
    }
    const floorY = base(p),
      ceiling = 3.39 - t.bounds.max.y
    p.y = clamp(height, floorY, ceiling)
    m.height = p.y - floorY
    if (p.y >= ceiling) m.vy = -Math.abs(m.vy) * 0.5
    t.root.rotation.y += dt * m.vx
    if (vx * m.vx < 0) impact = Math.max(impact, Math.abs(vx))
    if (vz * m.vz < 0) impact = Math.max(impact, Math.abs(vz))
    clatter(t, impact)
  }
  function clatter(t: Item, impact: number) {
    // One clatter per short window even when dozens of objects land at once.
    if (impact > 0.94 && impactDelay <= 0) {
      const soft = /Pillow|Cushion|Teddy/.test(t.root.name)
      const hard = /Plate|Cup|Pan|Jar|Bowl|Pot/i.test(t.root.name)
      const pitch = (soft ? 107 : hard ? 834 : 222) * (0.78 + Math.random() * 0.45)
      sound(pitch, pitch * (hard ? 0.84 : 0.46), Math.min(0.105, 0.04 + impact * 0.008))
      if (hard && impact > 2) sound(pitch * 1.56, pitch * 1.35, 0.068)
      impactDelay = 0.042
    }
  }
  const airborne: Item[] = []
  function collide(a: Item, b: Item) {
    // A small sphere at each flying toy's centre is enough for glancing
    // impacts. Leave neatly stacked books and objects in hands undisturbed.
    const p = a.root.position,
      q = b.root.position
    const x = p.x - q.x,
      z = p.z - q.z,
      y = p.y + a.center.y - q.y - b.center.y
    const d2 = x * x + y * y + z * z
    if (d2 > 0.28 ** 2 || d2 < 0.0001) return
    const u = a.body,
      v = b.body
    const speed = -((u.vx - v.vx) * x + (u.vy - v.vy) * y + (u.vz - v.vz) * z)
    if (speed <= 0) return
    const push = (0.66 * speed) / d2
    u.vx += x * push
    u.vy += y * push
    u.vz += z * push
    v.vx -= x * push
    v.vy -= y * push
    v.vz -= z * push
    clatter(a, speed / Math.sqrt(d2))
  }
  function face() {
    return forward.set(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    )
  }
  function fieldOfView() {
    return shop && !xr ? clamp(T.MathUtils.radToDeg(2 * Math.atan(0.754 / aspect)), 76, 119) : 76
  }
  function moveHeld(dt: number) {
    if (xr || !held) return
    // Scroll the view near the edges on a touchscreen or with a mouse.
    // Never steer the headset. Keep the held object under a stationary cursor.
    right.set(Math.cos(yaw), 0, Math.sin(yaw))
    up.crossVectors(right, face())
    const d = pointer.direction
    const tan = Math.tan(T.MathUtils.degToRad(fieldOfView() / 2))
    const h = Math.max(0.01, d.dot(forward)) * tan
    const x = d.dot(right) / (h * aspect),
      y = d.dot(up) / h
    const edge = (n: number) => Math.sign(n) * clamp((Math.abs(n) - 0.78) / 0.18, 0, 1)
    yaw += edge(x) * dt * 1.68
    pitch = clamp(pitch + edge(y) * dt, -1.24, 0.89)
    right.set(Math.cos(yaw), 0, Math.sin(yaw))
    up.crossVectors(right, face())
    offset
      .copy(forward)
      .multiplyScalar(1 / tan)
      .addScaledVector(right, x * aspect)
      .addScaledVector(up, y)
    pointer.set(eye, offset.normalize())
    aim()
  }
  function update(dt: number, input: Input, time: number) {
    impactDelay -= dt
    rattleDelay -= dt
    const oldJoy = joy
    joy = Math.max(0, joy - dt * 0.87)
    left -= dt
    if (oldJoy > 0.82 && joy <= 0.82) sound(1175, 1760, 0.18)
    if (prize === 3) {
      if (oldJoy > 0.69 && joy <= 0.69) sound(1480, 1976, 0.23)
      if (oldJoy > 0.55 && joy <= 0.55) sound(1760, 2349, 0.42)
    }
    const step = (dt * 2.6) / Math.max(1, Math.hypot(input.x, input.z))
    const x = eye.x + step * (input.x * Math.cos(yaw) - input.z * Math.sin(yaw))
    const z = eye.z + step * (input.z * Math.cos(yaw) + input.x * Math.sin(yaw))
    if (!plan.solid(x, eye.z, 0.19) && ground(x, eye.z, 0.19) < 0.1)
      eye.x = clamp(x, limits.left + 0.16, limits.right - 0.26)
    if (!plan.solid(eye.x, z, 0.19) && ground(eye.x, z, 0.19) < 0.1)
      eye.z = clamp(z, limits.back + 0.16, limits.front - 0.16)
    if (held && xr) {
      reach = Math.min(1, reach + dt / 0.24)
      carry()
    }
    moveHeld(dt)
    for (const sw of switches)
      if (sw.left > 0) {
        sw.left = Math.max(0, sw.left - dt)
        sw.effect.visible = !!sw.left
        if (sw.name === 'Toilet') sw.effect.rotation.y = time * 8
      }
    airborne.length = 0
    for (const t of items) {
      if (t !== held && t.tidy) continue
      if (t !== held && people.task() !== t) {
        if (moving(t.body)) {
          bounce(t, dt)
          if (t.body.height > 0.02) {
            for (const other of airborne) collide(t, other)
            airborne.push(t)
          }
        } else if ((t.delay -= dt) <= 0 && !held && !people.task() && !joy) people.collect(t)
      }
      const p = t.root.position
      t.shade.position.set(p.x, base(p) + 0.009, p.z)
      t.shade.visible = p.y < 1.64
    }
    if (!shop?.active) people.update(dt, time, eye, joy, putBack, switches)
    shop?.update(dt, eye, face())
    effects.update(time, joy, snapped)
  }
  return {
    room,
    start,
    viewer: (pose?: T.Matrix4) => shop?.viewer(pose),
    target(ray: T.Ray) {
      if (held || shop?.active) return
      const snack = shop?.target(ray)
      if (snack) return snack
      const choice = hit(ray)
      return choice && ('root' in choice ? choice.root : choice.bounds)
    },
    point,
    release,
    update,
    pan(dx: number, dy = 0, x = 0.5, y = 0.5) {
      if (!aiming) return
      dragDistance += Math.hypot(dx, dy)
      if (dragDistance > 0.008) pressed = undefined
      const drag = dragLook(dx, dy, x, y, aspect, fieldOfView())
      yaw += drag.yaw
      pitch = clamp(pitch + drag.pitch, -1.24, 0.89)
    },
    turn(angle = Math.PI / 4, tilt = 0) {
      pressed = undefined
      yaw += angle
      pitch = clamp(pitch + tilt, -1.24, 0.89)
    },
    stock: counter?.display,
    serve: pizzeria?.serve,
    status: () =>
      shop?.status() ||
      (held
        ? heldMessage()
        : joy
          ? prize
            ? '+$' + prize + (prize === 3 ? ' ★★★' : ' ★') + ' Thank you!'
            : 'Thank you! ★'
          : left > 0
            ? message
            : people.task()
              ? 'Tidying up!'
              : plan.extension
                ? plan.zone(eye.x, eye.z) + ' · Walk through the archways'
                : 'Walk with arrows or stick · Drag to look or throw'),
    camera(ratio: number, headset: boolean) {
      aspect = ratio
      xr = headset
      return { eye: eye.clone(), look: eye.clone().add(face()), ride: true, fov: fieldOfView() }
    },
  }
}

export function house(
  world: T.Group,
  sound: Parts['sound'],
  leave: () => void,
  reward: () => number,
  bake: () => void,
  till?: Till,
) {
  const room = group(world)
  room.visible = false
  // Lazily build each room type once. Only the active interior is attached,
  // so hidden worlds never take part in interaction or rendering.
  const layouts = new Map<string, ReturnType<typeof interior>>()
  let scene: ReturnType<typeof interior> | undefined
  return {
    room,
    rooms: () => Array.from(layouts.values(), (layout) => layout.room),
    start(figures: T.Group[], beds = 2, kind: InteriorKind = 'home', variant?: number, pack?: Parts['pack']) {
      const style =
        kind === 'home' && variant !== undefined ? homeStyle(variant, beds > 2) : 'studio'
      const key = kind === 'home' ? style : kind
      scene = layouts.get(key)
      if (!scene) {
        scene = interior(sound, kind, style, leave, reward, bake, till)
        layouts.set(key, scene)
      }
      room.clear()
      room.add(scene.room)
      room.visible = true
      scene.start(figures, beds, pack)
    },
    serve: (recipe: PizzaRecipe) => scene?.serve?.(recipe),
    stock: (recipe: string) => scene?.stock?.(recipe),
    point: (ray: T.Ray, down: boolean) => scene?.point(ray, down),
    release: () => scene?.release(),
    update: (dt: number, input: Input, time: number) => scene?.update(dt, input, time),
    pan: (dx: number, dy = 0, x = 0.5, y = 0.5) => scene?.pan(dx, dy, x, y),
    turn: (angle?: number, tilt?: number) => scene?.turn(angle, tilt),
    viewer: (pose?: T.Matrix4) => scene?.viewer(pose),
    target: (ray: T.Ray) => scene?.target(ray),
    status: () => scene!.status(),
    camera: (aspect = 1, xr = false) => scene!.camera(aspect, xr),
  }
}
