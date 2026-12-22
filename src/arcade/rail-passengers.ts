import * as T from 'three'
import { crowdGestures } from '../characters/actions/gestures'
import { group, vec, clamp, type Parts } from './common'
import { conversations, manifest, redLine, type service } from './valley.mjs'
import { spacing } from './rail-walk.mjs'

type Rider = {
  x: number
  z: number
  place: string
  move: string
  time: number
  partner?: Rider
}

export function passengers(world: T.Group, train: T.Group[], pack: Parts['pack'], paired = false) {
  const chat = conversations()
  const count = Math.min(train.length * 2, Math.floor(pack.bossIndex / 3))
  // Room players start with the same pack slots and boarding order.
  let seed = 27
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const parties = manifest(pack.cards.slice(0, pack.bossIndex), paired ? random : Math.random, count)
  const riders = parties.flatMap((party, groupId) => party.map((index, seat) => {
    const root = group(world)
    const body = group(root)
    const card = pack.cards[index]
    root.name = 'Passenger · ' + card.name
    body.add(pack.figure(index))
    const size = new T.Box3().setFromObject(body).getSize(vec())
    body.scale.setScalar(Math.min(1.42, 1.08 / size.y, 1.08 / size.x, 0.87 / size.z))
    const gesture = crowdGestures(body, card.color, card.id)
    const actor: Rider = { place: '', move: '', time: 0, x: 0, z: 0 }
    return { root, actor, gesture, seat: seat % 2, coach: Math.floor(seat / 2), groupId, name: card.name }
  }))
  const actors = riders.map(r => r.actor)
  const centre = vec()
  const sphere = new T.Sphere(centre, 0.39)
  const hit = vec()
  function greet(ray: T.Ray) {
    let nearest = Infinity
    let selected
    for (const r of riders) {
      if (!r.actor.place) continue
      centre.copy(r.root.position)
      if (r.root.parent === train[r.coach]) centre.applyMatrix4(train[r.coach].matrix)
      centre.y += 0.5
      if (!ray.intersectSphere(sphere, hit)) continue
      const distance = hit.distanceTo(ray.origin)
      if (distance < nearest) {
        nearest = distance
        selected = r
      }
    }
    if (selected) {
      const a = selected.actor
      a.partner = undefined
      a.move = 'wave'
      a.time = 1.8
      return selected.name
    }
  }

  function update(trip: ReturnType<typeof service>, dt: number, time: number) {
    const { leg, stage, transfer, distance } = trip
    const { span } = trip.line
    const party = (leg + (trip.line === redLine ? 1 : 0)) % 3
    for (const { root, actor, groupId, seat, coach } of riders) {
      const role = (groupId - party + 3) % 3
      const arriving = role === 2 && trip.bonus > 0
      const outside = role === 1
      const leaving = arriving && stage === 'leaving'
      const boarding = role === 0 && stage === 'boarding'
      const riding = role === 0 && ['boarded', 'closing', 'ready', 'reopening', 'running', 'docking'].includes(stage)
      const seated = riding || (arriving && (stage === 'arrived' || stage === 'opening'))
      const gone = role === 2 && !seated && !leaving
      root.visible = outside ? span - distance < 55 : !gone || (arriving && distance < 35)
      if (!root.visible) {
        actor.place = actor.move = ''
        continue
      }
      const parent = riding ? train[coach] : world
      if (root.parent !== parent) parent.add(root)
      const side = seat % 2 ? 1 : -1
      const row = 1.59
      // Stagger the queue. Pairs use their own coach door, then turn
      // down the aisle before sliding into their own reserved seat.
      const progress = clamp((transfer - seat * 1.44 - coach * 0.42) / 2.3, 0, 1)
      const t = seated ? 1 : boarding ? progress : leaving ? 1 - progress : 0
      const queue = clamp(1 - t * 4.4, 0, 1)
      const aisle = T.MathUtils.smoothstep(t, 0.52, 0.86)
      const sit = T.MathUtils.smoothstep(t, 0.84, 1)
      const walk = t > 0 && t < 1
      const stride = walk ? Math.sin(time * 12) : 0
      const x = 2.25 * Math.max(0, 1 - t / 0.56) + queue * (seat * 0.52 + (arriving ? 1 : 0)) + sit * side * 0.54
      const z = queue * (arriving ? -1 : 1) * (0.75 + seat * 0.8) + row * aisle
      const place = walk ? '' : t === 1 ? 'seat' : arriving ? 'exit' : outside ? '' : 'queue'
      if (actor.place !== place) {
        actor.move = ''
        actor.partner = undefined
      }
      actor.place = place
      actor.x = x
      actor.z = z + coach * spacing
      root.position.set(x, 0.4 + sit * 0.28 + 0.055 * Math.abs(stride), riding ? z : actor.z + distance - (outside ? span : 0))
      root.rotation.z = stride * 0.055
    }
    chat(dt, actors)
    for (const { actor: a, root, gesture, seat } of riders) {
      if (!root.visible) continue
      const b = a.partner
      let yaw = a.place === 'seat' ? (seat % 2 ? -2.08 : 2.08) : -1.95
      if (!a.place && stage === 'leaving') yaw = 1.65
      if (a.move && b && b.place === a.place)
        yaw = Math.atan2(b.x - a.x, b.z - a.z)
      else if (a.move && !b) yaw = a.place === 'seat' ? (seat % 2 ? -2.85 : 2.85) : 2.02
      root.rotation.y += Math.atan2(Math.sin(yaw - root.rotation.y), Math.cos(yaw - root.rotation.y)) *
        (1 - Math.exp(-dt * 8))
      gesture(a.move, clamp(1 - a.time / 1.8, 0, 1))
    }
  }
  return { count, greet, update }
}
