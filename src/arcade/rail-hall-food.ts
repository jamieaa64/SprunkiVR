import type * as T from 'three'
import { vec } from './common'
import { motion } from '../physics.mjs'
import { bins } from './rail-cleanup.mjs'
import type { HallSnapshot } from './rail-hall-link'

export function treat(model: T.Group) {
  model.visible = false
  return {
    model, body: motion(), slot: -1, id: 0, shape: 0, rest: 0, carried: false,
    bin: undefined as typeof bins[number] | undefined, from: vec(), progress: 0,
    catchBy: 0, eating: 0, target: vec(), turn: 0, scale: 0, mirrored: false,
  }
}
export type Treat = ReturnType<typeof treat>
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// The host owns settled positions, collision, catches and the cleanup queue.
// A guest follows the two helpers only while they are off their usual walk.
export function hallFood(items: Treat[], busy: (i: number) => boolean) {
  let helpers: number[][] = []
  return {
    frame(visitors: T.Group[], held: number, remote: number, credit: number): HallSnapshot {
      const food = items.map(({ model, id, slot, carried, eating, bin, shape }, i) => {
        if (!model.visible) return []
        const { x, y, z } = model.position
        const state = carried ? 1 : bin ? 2 : eating ? 2 + eating : 0
        return [id, slot, held === i ? 1 : remote === i ? 2 : 0, x, y, z,
          wrap(model.rotation.z), model.scale.x, state, shape]
      })
      const crew = [0, 1].map(i => {
        const { position: p, rotation: r } = visitors[i]
        return busy(i) ? [p.x, p.z, wrap(r.y), p.y, r.x] : []
      })
      return { food, crew, credit }
    },
    follow(state: HallSnapshot, create: (item: Treat, style: number, shape: number) => void) {
      helpers = state.crew
      let held = -1, remote = -1
      state.food.forEach((row, i) => {
        const item = items[i], model = item.model
        if (!row.length) {
          model.visible = false
          item.mirrored = false
          return
        }
        const [id, slot, owner, x, y, z, turn, scale, status, shape] = row
        const fresh = !model.visible || item.id !== id
        if (fresh) create(item, slot, shape)
        item.id = id
        item.slot = slot
        item.shape = shape
        item.target.set(x, y, z)
        item.scale = scale
        item.turn = turn
        item.mirrored = owner !== 2
        item.carried = status !== 0
        item.bin = undefined
        model.visible = true
        if (fresh || model.position.distanceToSquared(item.target) > 4) model.position.copy(item.target)
        if (owner === 2) held = i
        if (owner === 1) remote = i
        if (fresh || owner === 2) model.scale.setScalar(scale)
      })
      return { held, remote }
    },
    busy(i: number) { return !!helpers[i]?.length },
    move(visitors: T.Group[], dt: number) {
      helpers.forEach((row, i) => {
        if (!row.length) return
        const [x, z, yaw, y, tilt] = row
        visitors[i].position.set(x, y, z)
        visitors[i].rotation.set(tilt, yaw, 0)
      })
      const t = 1 - Math.exp(-dt * 28)
      for (const item of items) {
        const { model } = item
        if (!item.mirrored || !model.visible) continue
        model.position.lerp(item.target, t)
        model.rotation.z += wrap(item.turn - model.rotation.z) * t
        model.scale.setScalar(model.scale.x + (item.scale - model.scale.x) * t)
      }
    },
  }
}
