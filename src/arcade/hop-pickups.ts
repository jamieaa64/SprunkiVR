import type { Group } from 'three'
import { bake, ball, box, group } from './common'
import { magnet, shield, type course } from './hop-course.mjs'

export function pickups(world: Group) {
  const horseshoe = group(world)
  const badge = group(world)
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI) / 8
    ball(horseshoe, '#ef2757', 0.18 * Math.cos(a), -0.18 * Math.sin(a), 0, 0.077)
  }
  for (const s of [-1, 1]) {
    box(horseshoe, '#ef2757', s * 0.18, 0.095, 0, 0.15, 0.21, 0.14)
    box(horseshoe, '#ecfcff', s * 0.18, 0.23, 0, 0.15, 0.09, 0.14)
  }
  for (let j = 0; j < 7; j++) {
    const w = 0.5 - 0.009 * j ** 2
    box(badge, '#204394', 0, 0.23 - j * 0.081, 0, w, 0.09, 0.14)
    if (j && j < 6) box(badge, '#49edff', 0, 0.23 - j * 0.081, 0.07, w - 0.11, 0.09, 0.035)
  }
  ball(badge, 'white', 0, 0.049, 0.1, 0.054, 0.123, 0.02)
  ball(badge, 'white', 0, 0.049, 0.1, 0.119, 0.046, 0.02)
  const items = [
    { root: bake(horseshoe), bit: magnet },
    { root: bake(badge), bit: shield },
  ]
  return {
    build({ high, rest, islands, launchX }: ReturnType<typeof course>) {
      const [, , floor] = islands[rest]
      const [left, right, y] = high[high.length - 1]
      horseshoe.position.set(launchX, floor + 0.65, 0.3)
      badge.position.set((left + right) / 2, y + 0.65, 0.3)
    },
    pose(time: number, bits: number) {
      for (const { bit, root } of items) {
        root.visible = !(bit & bits)
        root.rotation.set(0, Math.sin(time * 3) * 0.48, Math.sin(time * 4) * 0.13)
      }
    },
    collect(x: number, y: number, bits: number) {
      for (const {
        bit,
        root: { position: pos },
      } of items)
        if (Math.abs(pos.x - x) < 0.48 && Math.abs(pos.y - y - 0.65) < 0.61) bits |= bit
      return bits
    },
  }
}
