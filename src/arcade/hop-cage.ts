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
  // Keep the impact separate from the lock. It can finish bursting while
  // the friends switch banks and begin dancing, including on late guest frames.
  const burst = group(world, cageX, 1.62, -0.2)
  burst.name = 'Cage burst'
  const pieces = Array.from({ length: 12 }, (_, i) => {
    const side = i % 2 ? 1 : -1
    const part = group(burst)
    const plank = i < 4
    const bar = i >= 4 && i < 10
    if (plank) {
      box(part, '#512776', 0, 0, 0, 0.83, 0.14, 0.69)
      box(part, '#ffa137', 0, 0, 0.36, 0.82, 0.045, 0.04)
      ball(part, '#ffe978', side * 0.34, 0, 0.39, 0.06)
    } else if (bar) {
      box(part, i < 6 ? '#423050' : '#876fa7', 0, 0, 0, 0.065, 1.06, 0.06)
    } else box(part, '#baa3dc', 0, 0, 0, 0.74, 1.04, 0.04)
    bake(part)
    const x = plank || !bar ? 0.4 : 0.76 - Math.floor((i - 4) / 2) * 0.26
    return { part, side, x, y: plank ? (i < 2 ? 1.17 : 0.06) : 0.61, z: plank ? 0 : bar ? 0.29 : -0.3 }
  })
  const flash = group(burst, 0, 1.12, 0.45)
  for (let i = 0; i < 12; i++) {
    const ray = group(flash)
    ray.rotation.z = i * Math.PI / 6
    ball(ray, i % 2 ? '#ffcf28' : '#ffffdb', 0, 1, 0, 0.048, 0.26, 0.05)
  }
  bake(flash)
  const down = group(cage, 0, 1.53, 0.32)
  for (const s of [-1, 1])
    box(down, '#ffdf44', 0.11 * s, 0, 0, 0.103, 0.36, 0.08).rotation.z = -s * 0.78
  bake(down)
  return (time: number, age: number, unlocked: boolean, shake: number, opened: number) => {
    const elapsed = time - opened
    burst.visible = opened >= 0 && elapsed >= 0 && elapsed < 0.82
    if (burst.visible) {
      const squash = Math.sin(Math.PI * Math.min(1, elapsed / 0.105))
      burst.scale.set(1 + squash * 0.16, 1 - squash * 0.36, 1)
      const t = Math.max(0, elapsed - 0.075)
      flash.scale.setScalar(1.43 * Math.sqrt(Math.min(1, elapsed / 0.32)))
      flash.visible = elapsed < 0.32
      flash.rotation.z = elapsed * 1.8
      pieces.forEach(({ part, side, x, y, z }, i) => {
        const lift = 2.1 + ((i * 7) % 5) * 0.64
        part.position.set(side * (x + (1.6 + i % 3) * t),
          y + t * (lift - 9 * t), z - t * (i % 3))
        part.rotation.set(t * (i % 5), 0, -side * t * (4 + i % 6))
        part.scale.setScalar(1 - T.MathUtils.smoothstep(t, 0.22, 0.72))
      })
    }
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
