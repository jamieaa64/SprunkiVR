import * as T from 'three'
import { bake, ball, box, group } from './common'

export const cageX = 42.06
export const portalX = 43.64
export const cageTop = 2.86
export const captureBeat = 2.14
export const runaway = 1.18

export function prison(world: T.Group) {
  const cage = group(world, cageX, 1.62, -0.2)
  cage.name = 'Phase 2 cage'
  const bars = group(cage)
  box(bars, '#baa3dc', 0, 0.61, -0.3, 1.5, 1.04, 0.04)
  for (const side of [-1, 1]) {
    box(bars, '#423050', side * 0.76, 0.61, 0, 0.09, 1.2, 0.58)
  }
  for (const y of [0.06, 1.17]) {
    box(bars, '#512776', 0, y, 0, 1.68, 0.14, 0.69)
    box(bars, '#ffa137', 0, y, 0.36, 1.64, 0.045, 0.04)
    for (const x of [-0.76, 0.76]) ball(bars, '#ffe978', x, y, 0.39, 0.06)
  }
  for (let i = -2; i <= 2; i++)
    box(bars, '#876fa7', i * 0.25, 0.61, 0.29, 0.034, 1.15, 0.047)
  bake(bars)
  const down = group(cage, 0, 1.53, 0.32)
  for (const s of [-1, 1])
    box(down, '#ffdf44', 0.11 * s, 0, 0, 0.103, 0.36, 0.08).rotation.z = -s * 0.78
  bake(down)
  return (time: number, age: number, unlocked: boolean, shake: number) => {
    cage.visible = age >= captureBeat
    if (!cage.visible) return
    cage.scale.setScalar(T.MathUtils.smoothstep(age, captureBeat, captureBeat + 0.42))
    cage.position.x = cageX + shake
    down.visible = unlocked
    down.position.y = 1.63 + 0.14 * Math.sin(time * 8)
  }
}

export function prisoner(root: T.Group, order: number, count: number, age: number) {
  const t = T.MathUtils.smoothstep(age, captureBeat, captureBeat + 0.94)
  const cols = Math.min(3, count)
  const x = (order % cols - (cols - 1) / 2) * 0.46
  root.position.set(
    T.MathUtils.lerp(40.6, cageX + x, t),
    T.MathUtils.lerp(2.42, 1.76 + Math.floor(order / cols) * 0.46, t) + 1.08 * Math.sin(Math.PI * t),
    -0.22 * t,
  )
  root.rotation.set(0, 0, Math.PI * 2 * (1 - t))
  root.scale.setScalar(0.51 + 0.28 * (1 - t))
}
