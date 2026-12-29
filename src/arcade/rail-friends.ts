import { passengerDetail } from './rail-detail'
import * as T from 'three'
import { crowdGestures } from '../characters/actions/gestures'
import { group, vec, type Parts } from './common'
import { callingAt, routes, throughService } from './rail-timetable.mjs'
import { passengerLevel, spacing } from './rail-walk.mjs'
import { attention } from './rail-attention.mjs'
import { meeting } from './rail-meeting.mjs'
import type { service } from './valley.mjs'

type Rider = { root: T.Group; index: number }

// Meet between coach doors, away from the boarding queue. Use the same
// friend pairs as the manifest but never take a seat or generate a fare.
export function platformFriends(world: T.Group, pack: Parts['pack'], riders: Rider[], gaze: T.Ray) {
  function make(index: number) {
    const root = group(world)
    const body = group(root)
    const figure = pack.figure(index)
    const bounds = new T.Box3().setFromObject(figure)
    const size = bounds.getSize(vec())
    const scale = Math.min(1.05 / size.y, 0.9 / size.x, 0.75 / size.z)
    figure.scale.multiplyScalar(scale)
    figure.position.y -= bounds.min.y * scale
    body.add(figure)
    const card = pack.cards[index]
    passengerDetail(root, body, pack)
    const gesture = crowdGestures(body, card.color, card.id)
    root.name = 'Platform · ' + card.name
    root.visible = false
    return { root, gesture, index, glance: attention(index) }
  }
  type Friend = ReturnType<typeof make>
  const figures = new Map<number, Friend>()
  const visitors: Friend[] = []
  const hit = vec(), sphere = new T.Sphere(vec(), 0.43)
  const viewer = vec()
  let last = -1, selected = -1, elapsed = 0
  function* choose(key: number) {
    for (const v of visitors) v.root.visible = false
    visitors.length = 0
    selected = -1
    last = key
    const count = riders.length / 2
    for (let i = 0; i < count && visitors.length < 4; i++) {
      const n = 2 * ((key + i) % count)
      if (riders[n].root.visible || riders[n + 1].root.visible) continue
      for (const rider of [riders[n], riders[n + 1]]) {
        const id = rider.index
        if (!figures.has(id)) figures.set(id, make(id))
        visitors.push(figures.get(id)!)
        yield
      }
    }
  }
  function update(platform: ReturnType<typeof service>, time: number, dt: number, sendOff = false) {
    const { z, station } = callingAt(platform)
    const line = platform.line
    const key = routes.indexOf(line) * 7 + station
    if (Math.abs(z) > 192) {
      for (const v of visitors) v.root.visible = false
      last = -1
      return
    }
    const arriving = last !== key
    if (arriving) {
      // A jump can reach a platform without a preparation window.
      const steps = choose(key)
      while (!steps.next().done) continue
    }
    const fast = throughService(line, time)
    elapsed += dt
    if (elapsed > 2.3) selected = -1
    for (const [i, v] of visitors.entries()) {
      const pair = i >> 1, side = i % 2 ? 1 : -1
      const plan = meeting(time, key, pair, side, fast.position)
      const root = v.root
      root.visible = true
      root.position.set(plan.x, 0.4 + plan.rise, z + spacing * (pair + 0.5) + plan.z)
      root.rotation.z = plan.lean
      let { yaw, move, progress } = plan
      if (sendOff && station === 0) {
        // Keep the end of the platform clear for the arrival view.
        root.position.set(2.78 + 0.38 * pair, 0.4, z - 3.4 - i * 0.91)
        yaw = Math.atan2(-root.position.x, -2.57 - root.position.z)
        move = i % 2 ? 'happy' : 'wave'
        progress = (time * 0.45 + i * 0.28) % 1
      }
      const looking = v.glance.watch(dt, gaze, root.position)
      root.rotation.x = v.glance.tilt
      if (selected === i || selected === (i ^ 1)) {
        const self = selected === i
        yaw = Math.atan2(viewer.x - root.position.x, viewer.z - root.position.z)
        move = self ? 'wave' : 'happy'
        progress = T.MathUtils.clamp((elapsed - (self ? 0 : 0.47)) / 1.8, 0, 1)
      } else if (looking && !sendOff) {
        yaw = v.glance.yaw
        move = v.glance.wave ? 'wave' : ''
        progress = v.glance.wave
      }
      const turn = yaw - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (arriving ? 1 : 1 - Math.exp(-dt * 8))
      v.gesture(move, progress)
    }
  }
  function find(ray: T.Ray, bounds?: T.Box3) {
    let nearest = 5, target = -1
    for (const [i, v] of visitors.entries()) {
      if (!v.root.visible) continue
      sphere.center.copy(v.root.position)
      sphere.center.y += 0.55
      if (!ray.intersectSphere(sphere, hit) || ray.origin.distanceTo(hit) >= nearest) continue
      nearest = ray.origin.distanceTo(hit)
      target = i
      if (bounds) sphere.getBoundingBox(bounds)
    }
    return target
  }
  function greet(ray: T.Ray) {
    const target = find(ray)
    if (target < 0) return
    viewer.copy(ray.origin)
    selected = target
    elapsed = 0
    return true
  }
  function music(eye: T.Vector3, levels: number[]) {
    for (const { root, index } of visitors) {
      if (!root.visible) continue
      sphere.center.copy(root.position)
      sphere.center.y += 0.61
      levels[index] = Math.max(levels[index], passengerLevel(eye.distanceTo(sphere.center)))
    }
  }
  return { update, find, greet, music, choose }
}
