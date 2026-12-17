import type { Group } from 'three'
import { bake, ball, box, cone, group } from './common'

// A themed halo sits behind the existing Phase 2 rig. Never recolour
// shared character materials, since the same rig can patrol a later act.
export function crest(parent: Group, biome: number) {
  const ring = group(parent, 0, 0.35, -0.14)
  const color = ['#ff4f3a', '#de78ff', '#73e98a', '#51e5ff', '#ffd548', '#ff39cc', '#ff8224'][biome]
  for (let i = 0; i < 8; i++) {
    const ray = group(ring)
    ray.rotation.z = (i * Math.PI) / 4
    if (biome === 5) {
      box(ray, i % 2 ? color : '#34ffff', 0, 0.36, 0, 0.26, 0.035, 0.035)
    } else if (biome === 6) {
      box(ray, '#384560', 0, 0.32, 0, 0.28, 0.095, 0.07)
      box(ray, color, 0, 0.392, 0, 0.12, 0.1, 0.078)
    } else if (biome === 3) {
      cone(ray, color, 0, 0.39, 0, 0.084, 0.24)
      cone(ray, '#9065fa', 0, 0.22, 0, 0.084, 0.1).rotation.z = Math.PI
    } else if (biome === 0) {
      ball(ray, '#ffd840', 0, 0.34, 0, 0.06, 0.11, 0.038)
    } else cone(ray, color, 0, 0.34, 0, 0.07, 0.18)
    ball(ray, '#fff3c8', 0, 0.428, 0, 0.021)
  }
  return bake(ring)
}
