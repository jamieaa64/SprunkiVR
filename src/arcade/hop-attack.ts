import * as T from 'three'
import { dayFigure } from '../characters/day'
import { ball, bake, group, vec, type Parts } from './common'

export const chargeTime = 3.45
const change = 2.14
// Let every rescued friend take a turn. A player who missed every patrol
// still gets help and can finish, without being credited with extra rescues.
export function bossAttack(world: T.Group, pack: Parts['pack']) {
  const black = dayFigure('black')
  const stars = group(world)
  const visitors = [0, 13, 17].map((i) => {
    const helper = pack.figure(i)
    world.add(helper)
    return helper
  })
  for (let i = 0; i < 12; i++) {
    const ray = group(stars)
    ray.rotation.z = (i * Math.PI) / 6
    ball(ray, i % 2 ? '#fff4a0' : '#ffa233', 0, 0.9, 0, 0.059, 0.28, 0.055)
  }
  bake(stars)
  const from = vec(37, 1.62, 0.35)
  function dive(root: T.Group, start: T.Vector3, age: number, i: number, count: number, x: number) {
    const delay = (i / Math.max(1, count - 1)) * 0.94
    const u = T.MathUtils.smoothstep(age - delay, 0, 1)
    const out = T.MathUtils.smoothstep(age - delay, 1, 2.12)
    const travel = u - out
    root.position.copy(start)
    root.position.x += (x - start.x) * travel
    root.position.y += (2.48 - start.y) * travel + Math.sin(Math.PI * travel) * 1.55
    root.position.z += ((i % 2 ? 0.36 : 0.61) - start.z) * travel
    root.rotation.set(0, 0.33, travel * 2 * Math.PI)
  }
  return {
    black: black.root,
    dive,
    pose(age: number, count: number, x: number) {
      const active = age >= 0 && age < chargeTime
      const opening = age < change
      black.root.visible = opening
      stars.visible = age > 1 && age < 2.71
      visitors.forEach((helper, i) => {
        helper.visible = active && !count
        if (!helper.visible) return
        helper.scale.setScalar(
          0.72 * T.MathUtils.smoothstep(age, 0, 0.23) * (1 - T.MathUtils.smoothstep(age, 2.85, 3.25)),
        )
        dive(helper, from, age, i, visitors.length, x)
      })
      if (!active) {
        black.head.rotation.set(0, 0, 0)
        return
      }
      const burst = Math.sin(Math.PI * T.MathUtils.smoothstep(age, 1.86, 2.71))
      stars.position.set(x, 2.53, 0.22)
      stars.scale.setScalar(0.85 + 0.21 * Math.sin(age * 22) + burst * 0.9)
      stars.rotation.z = age * 2
      black.head.rotation.x = -0.12
      black.head.rotation.z = age < 1 ? 0 : Math.sin(age * 23) * 0.23
    },
    scale(age: number) {
      if (age < 0 || age >= chargeTime) return 1
      if (age < change) return 1 - 0.82 * T.MathUtils.smoothstep(age, 1.78, change)
      return (
        0.18 +
        0.82 * T.MathUtils.smoothstep(age, change, 2.63) +
        0.31 * Math.sin(Math.PI * T.MathUtils.smoothstep(age, change, 2.93))
      )
    },
  }
}
