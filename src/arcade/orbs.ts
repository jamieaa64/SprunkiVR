import * as T from 'three'
import { ball, bake, disk, group } from './common'
import { orbSlots, rollOrb } from './blaster-xp.mjs'

// Each cleared opponent drops one XP orb with a gold coin. One slot per
// possible opponent on the largest wave. Sweep in distant drops for children
// playing from a stationary spot or with just one controller.
export function pickups(world: T.Group) {
  const designs = ['#3191ff', '#30e999', '#b471ff'].map((colour, i) => {
    const g = new T.Group()
    const r = 0.142 + 0.02 * i
    ball(g, colour, 0, 0, 0, r)
    ball(g, '#fffaff', -0.04, 0.105, 0.075, 0.039)
    for (let k = 0; k < 2; k++) {
      const ring = disk(
        g,
        k ? '#ffe888' : '#d68824',
        0.16,
        0.015,
        0.075 + k * 0.025,
        k ? 0.084 : 0.105,
        0.036,
      )
      ring.rotation.x = 0.92
    }
    return bake(g)
  })
  const pool = Array.from({ length: orbSlots }, () => {
    const root = group(world)
    root.visible = false
    return { root, type: 0, age: 0 }
  })
  type Drop = (typeof pool)[number]
  function show(p: Drop, type: number) {
    if (type === p.type) return
    p.type = type
    p.root.visible = !!type
    p.root.clear()
    if (type) p.root.add(designs[type - 1].clone())
  }
  return {
    size: orbSlots * 4,
    reset() {
      for (const p of pool) show(p, 0)
    },
    drop(at: T.Vector3, night: boolean, roll?: number) {
      const p = pool.find((p) => !p.type)
      if (!p) return
      show(p, rollOrb(night, roll))
      p.age = 0
      p.root.position.copy(at).y = 0.24
    },
    get pending() {
      return pool.some((p) => p.type)
    },
    update(dt: number, players: { origin: T.Vector3 }[], collect: (type: number) => boolean) {
      for (const p of pool) {
        if (!p.type) continue
        p.age += dt
        const pos = p.root.position
        const near = players.reduce((a, b) =>
          a.origin.distanceToSquared(pos) < b.origin.distanceToSquared(pos) ? a : b,
        ).origin
        if (p.age < 0.48) {
          pos.y = 0.24 + 0.62 * Math.sin((Math.PI * p.age) / 0.48)
        } else {
          const d = Math.hypot(near.x - pos.x, near.z - pos.z)
          const pull = d < 1.9 || p.age > 0.98
          if (pull) pos.lerp(near, Math.min(1, (dt * 10) / Math.max(0.01, d)))
          pos.y = 0.3 + 0.062 * Math.sin(p.age * 9)
          if (d < 0.32) {
            const type = p.type
            show(p, 0)
            if (collect(type)) return
          }
        }
      }
    },
    pack: () => pool.flatMap((p) => [p.type, ...p.root.position.toArray()]),
    apply(data: number[], offset: number) {
      for (const p of pool) {
        show(p, data[offset++])
        p.root.position.fromArray(data, offset)
        offset += 3
      }
    },
  }
}
