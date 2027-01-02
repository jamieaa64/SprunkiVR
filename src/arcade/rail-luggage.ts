import * as T from 'three'
import { bake, box, clamp, group, vec, type Parts } from './common'
import { tenderEngine } from './rail-engines.mjs'
import { coachAt, saloonZ, spacing } from './rail-walk.mjs'
import { basket, rackSide, rearPair, type Jobs } from './rail-jobs.mjs'
import { blueprint } from './rail-kit'
import type { passengers } from './rail-passengers'
import type { service } from './valley.mjs'

type Slot = {
  car: T.Group; home: T.Vector3; colour: T.Color
  reserved?: boolean; porter?: T.Group; carried: T.Vector3; job?: number
}
type Phase = 'rack' | 'held' | 'flying' | 'floor' | 'fetch' | 'stow' | 'sit'

// All cases share one draw, including the one moving in the player's
// hands. Work in coach coordinates so throws follow bends and gradients.
export function luggage(world: T.Group, train: T.Group[], pack: Parts['pack'],
  crowd: ReturnType<typeof passengers>) {
  const model = new T.Group()
  box(model, '#ffffff', 0, 0, 0, .302, .144, .584)
  for (const end of [-1, 1]) {
    box(model, '#514051', 0, 0, end * .176, .316, .155, .041)
    box(model, '#fff0b9', 0, .017, end * .176, .324, .034, .024)
  }
  box(model, '#483342', 0, .015, 0, .352, .037, .135)
  const sample = bake(model).children[0] as T.Mesh
  const cases = new T.InstancedMesh(sample.geometry, sample.material, train.length * 6)
  cases.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cases.frustumCulled = false
  cases.name = 'Luggage'
  world.add(cases)
  const ghost = blueprint(world, model)
  const slots: Slot[] = []
  const guide = group(world)
  for (const s of [-1, 1])
    box(guide, '#69eaff', s * .059, 0, 0, .052, .216, .048).rotation.z = s * .7
  bake(guide)
  const arrow = guide.children[0] as T.Mesh
  arrow.material = new T.MeshBasicMaterial({ color: '#57eeff' })
  guide.visible = false
  const destination = vec(), facing = vec(), east = vec(), vertical = vec(), up = vec(0, 1, 0)
  let helping = false
  const pose = new T.Object3D(), inverse = new T.Matrix4()
  const point = vec(), velocity = vec(), rest = vec(), seat = vec(), hand = vec()
  const local = new T.Ray(), hit = vec(), size = vec(.37, .21, .62), target = new T.Box3()
  let active: Slot | undefined, phase: Phase = 'rack', age = 0, layout = ''
  let passenger: T.Group | undefined, visitor: T.Group | undefined
  function enter(next: Phase) {
    phase = next
    age = 0
    ghost.visible = next !== 'rack' && next !== 'sit'
    if (next === 'rack') {
      active = passenger = undefined
      helping = false
      guide.visible = false
      if (visitor) visitor.visible = false
    }
  }
  function arrange(style: string, count: number, leg: number) {
    enter('rack')
    slots.length = 0
    train.slice(0, count).forEach((car, i) => {
      if (!i && tenderEngine(style)) return
      // One of each pair travels light. On a mixed layout the shelf is
      // always on the transverse side, even when the other side is a bench.
      const side = rackSide(style, i, leg, car.userData.dining)
      for (const s of [-1, 1]) {
        let first = true
        const add = (x: number, y: number, z: number, tint: string) => {
          slots.push({ car, home: vec(s * x, y, z), colour: new T.Color(tint), carried: vec(),
            job: first && s === side ? 2 * i + Number(s > 0) : undefined })
          first = false
        }
        if (style === 'express' || car.userData.dining) {
          const rear = i === 4 && rearPair(style)
          add(.747, 1.83, rear ? 2.94 : 1.22, s > 0 ? '#ff8047' : '#26b5bc')
          add(.747, 1.83, 2.03, s > 0 ? '#ad89dd' : '#eead47')
          add(.747, 1.83, -1.51, '#74a1cc')
        } else if (style === 'heritage') {
          add(.765, 1.822, 1.59, s > 0 ? '#914932' : '#486765')
          add(.765, 1.822, 2.82, '#b57041')
        } else if (tenderEngine(style)) {
          add(.746, 1.823, 1.59, '#b57041')
          add(.746, 1.823, s * 2.45, '#844029')
        } else if (style === 'local' ||
          (style === 'coast' && s > 0) || (style === 'rivet' && s < 0)) {
          add(.678, 1.899, 1.59, s > 0 ? '#618375' : '#bb6040')
        }
      }
    })
  }
  function pick(ray: T.Ray, car: T.Group, bounds?: T.Box3) {
    // Platform cases are carried in station coordinates. Their empty
    // spaces remain on the rack above the reserved side of the coach.
    if (!active) for (const [i, slot] of slots.entries()) {
      if (!slot.porter || (car !== world && (slot.car !== car || slot.carried.x > 1.08))) continue
      target.setFromCenterAndSize(slot.carried, size)
      if (ray.intersectBox(target, hit) && hit.distanceTo(ray.origin) < 2.9) {
        bounds?.copy(target)
        return 'case-' + i
      }
    }
    if (car === world) return ''
    local.copy(ray).applyMatrix4(inverse.copy(car.matrix).invert())
    let distance = 3.2, key = ''
    function test(at: T.Vector3, action: string) {
      target.setFromCenterAndSize(at, size)
      if (!local.intersectBox(target, hit)) return
      const d = local.origin.distanceTo(hit)
      if (d >= distance) return
      distance = d
      bounds?.copy(target).applyMatrix4(car.matrix)
      key = action
    }
    if (!active) {
      slots.forEach((slot, i) => {
        if (!slot.reserved && !slot.porter && slot.car === car) test(slot.home, 'case-' + i)
      })
    } else if (active.car === car && phase !== 'sit') {
      test(active.home, 'case-back')
      if (helping && !key) {
        destination.copy(active.home)
        destination.y -= .38
        test(destination, 'case-back')
      }
      if (phase === 'floor') test(point, 'case-lift')
      if (!key && phase === 'held' && !helping) return 'case-throw'
    }
    return key
  }
  function hold(slot: Slot, assist: boolean) {
    active = slot
    helping = assist
    slot.car.add(ghost)
    ghost.position.copy(slot.home)
    enter('held')
  }
  function inReach(job: number, stow: boolean, p: { x: number; z: number }) {
    const slot = slots.find(s => s.job === job)
    if (!slot || !slot.car.visible) return false
    if (stow) return coachAt(p.z) === (job >> 1) && Math.abs(p.z - (job >> 1) * spacing - slot.home.z) < 3.5
    const z = slot.car.scale.z > 1 ? saloonZ(p.z) : p.z
    return !!slot.porter && Math.hypot(slot.carried.x - p.x, slot.carried.z - z) < 3.45
  }
  function use(key: string, ray: T.Ray) {
    if (!active) {
      const slot = slots[Number(key.slice(5))]
      if (!slot || slot.reserved) return
      if (slot.porter) return 'carry' + slot.job
      hold(slot, false)
    } else if (key === 'case-back') {
      if (helping) return 'stow' + active.job
      enter('rack')
    } else if (key === 'case-lift' && phase === 'floor') enter('held')
    else if (key === 'case-throw' && phase === 'held') {
      const direction = local.copy(ray).applyMatrix4(inverse.copy(active.car.matrix).invert()).direction
      velocity.copy(direction).multiplyScalar(4.6)
      velocity.y = clamp(velocity.y + 1.65, -.9, 3.2)
      enter('flying')
    }
  }
  function retrieve(slot: Slot) {
    const { car, home } = slot
    passenger = crowd.luggageOwner(car, Math.sign(home.x), slot.job)
    // An empty saloon can still have unaccompanied luggage. Its owner
    // comes through the gangway, using a Sprunki from the current pack.
    if (!passenger) {
      if (!visitor) {
        visitor = new T.Group()
        const figure = pack.figure(0)
        const bounds = new T.Box3().setFromObject(figure)
        const scale = .98 / bounds.getSize(vec()).y
        figure.scale.multiplyScalar(scale)
        figure.position.y -= bounds.min.y * scale
        visitor.add(figure)
      }
      car.add(visitor)
      visitor.visible = true
      visitor.position.set(0, .43, 3.68)
      passenger = visitor
    }
    seat.copy(passenger.position)
    rest.copy(point)
    enter('fetch')
  }
  function step(slot: Slot, dt: number, gaze: T.Ray) {
    const { car, home } = slot
    age += dt
    if (phase === 'held') {
      local.copy(gaze).applyMatrix4(inverse.copy(car.matrix).invert())
      local.at(.65, point)
      point.x += -.17 * local.direction.z
      point.z += .17 * local.direction.x
      point.y -= .31
    } else if (phase === 'flying') {
      velocity.y -= 9.81 * dt
      point.addScaledVector(velocity, dt)
      // The seat backs, ceiling and gangway contain a thrown suitcase.
      if (Math.abs(point.x) > .18 && point.x * velocity.x > 0) velocity.x *= -.38
      if (Math.abs(point.z) > 3.45 && point.z * velocity.z > 0) velocity.z *= -.36
      point.x = clamp(point.x, -.18, .18)
      point.z = clamp(point.z, -3.45, 3.45)
      if (point.y > 1.78) {
        point.y = 1.78
        velocity.y = -Math.abs(velocity.y) * .35
      } else if (point.y <= .514) {
        point.y = .514
        velocity.multiplyScalar(.38)
        velocity.y *= -1
        if (velocity.y < .72) enter('floor')
      }
    } else if (phase === 'floor') {
      if (age > 2.2) retrieve(slot)
    } else if (passenger && passenger.parent === car && passenger.visible) {
      // The normal passenger animation restores the seat pose each tick.
      // Override only the visual pose, leaving their ticket and seat intact.
      const p = passenger
      const from = phase === 'fetch' ? seat : phase === 'stow' ? rest : home
      const to = phase === 'fetch' ? rest : phase === 'stow' ? home : seat
      const duration = .82 + Math.abs(to.z - from.z) * car.scale.z / 1.9
      const t = T.MathUtils.smoothstep(age, 0, duration)
      const walk = T.MathUtils.smoothstep(t, .15, .85)
      p.position.set(0, .425 + .037 * Math.abs(Math.sin(age * 13)), T.MathUtils.lerp(from.z, to.z, walk))
      if (phase === 'fetch') p.position.lerp(seat, 1 - T.MathUtils.smoothstep(t, 0, .2))
      if (phase === 'sit') p.position.lerp(seat, T.MathUtils.smoothstep(t, .8, 1))
      p.rotation.y = Math.atan2(to.x, to.z - p.position.z)
      p.rotation.x = phase === 'fetch' ? .44 * walk : 0
      if (phase === 'stow') {
        hand.copy(p.position)
        hand.y += .53
        point.lerpVectors(rest, hand, T.MathUtils.smoothstep(t, 0, .16))
        point.lerp(home, T.MathUtils.smoothstep(t, .74, 1))
      }
      if (age >= duration) enter(phase === 'fetch' ? 'stow' : phase === 'stow' ? 'sit' : 'rack')
    } else enter('rack')
  }
  function update(style: string, count: number, current: T.Group | undefined, dt: number, gaze: T.Ray, trip: ReturnType<typeof service>,
    jobs: Jobs, player: number) {
    const key = trip.line.name + style + count + train[3].userData.dining + trip.leg
    if (layout !== key) {
      layout = key
      arrange(style, count, trip.leg)
    }
    const held = jobs.hands[player - 1]
    const boarding = !trip.detached && ['waiting', 'opening', 'boarding'].includes(trip.stage)
    if (active && (!current || (helping ? held !== active.job : active.car !== current))) enter('rack')
    if (current && held >= 0 && held < basket && !helping) {
      const slot = slots.find(s => s.job === held)
      if (slot) hold(slot, true)
    }
    if (active) step(active, dt, gaze)
    guide.visible = !!helping
    if (active && helping) {
      // A small chevron turns towards the correct door, then the case
      // outline. It stays within reach on a phone and in tracked views.
      const outside = current === world
      destination.copy(active.home)
      if (outside) destination.set(1.21, 1.32, 0)
      destination.applyMatrix4(active.car.matrix).sub(gaze.origin)
      facing.copy(gaze.direction).normalize()
      east.crossVectors(facing, up).normalize()
      vertical.crossVectors(east, facing)
      const ahead = destination.dot(facing)
      const dx = destination.dot(east), dy = destination.dot(vertical) - ahead * .125 / .49
      guide.position.copy(gaze.origin).addScaledVector(facing, .49).addScaledVector(vertical, .125)
      guide.up.copy(vertical)
      guide.lookAt(gaze.origin)
      guide.rotateZ(ahead < 0 ? -Math.sign(dx || 1) * Math.PI / 2 : Math.atan2(-dx, dy))
      guide.scale.setScalar(.28)
    }
    cases.count = 0
    for (const slot of slots) {
      if (!slot.car.visible) continue
      const moving = slot === active && phase !== 'sit'
      const held = moving && phase === 'held'
      slot.reserved = slot.job !== undefined && jobs.hands.includes(slot.job)
      slot.porter = !moving && !slot.reserved && boarding && slot.job !== undefined && !(jobs.cases & (1 << slot.job))
        ? crowd.carrier(slot.job) : undefined
      if (slot.reserved && !moving) continue
      if (slot.porter) {
        slot.carried.copy(slot.porter.position)
        slot.carried.y += .255
        slot.carried.x -= .19
        slot.carried.z += .31
      }
      pose.position.copy(slot.porter ? slot.carried : moving ? point : slot.home)
      pose.scale.setScalar(held ? .54 : slot.porter ? .79 : 1)
      pose.rotation.y = held ? Math.atan2(-local.direction.x, -local.direction.z) + Math.PI / 2 : slot.porter ? Math.PI / 2 : 0
      pose.updateMatrix()
      cases.setMatrixAt(cases.count, slot.porter ? pose.matrix : pose.matrix.premultiply(slot.car.matrix))
      cases.setColorAt(cases.count++, slot.colour)
    }
    cases.visible = cases.count > 0
    cases.instanceMatrix.needsUpdate = true
    if (cases.instanceColor) cases.instanceColor.needsUpdate = true
  }
  function thank(job: number) {
    const owner = crowd.carrier(job) ?? crowd.luggageOwner(train[Math.floor(job / 2)], 0, job)
    if (owner) crowd.thank(owner)
  }
  return { pick, use, update, cases, inReach, thank, get phase() { return phase } }
}
