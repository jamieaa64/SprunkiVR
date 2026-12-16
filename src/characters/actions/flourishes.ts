import type { Group } from 'three'
import { ball, bake, box, disk, group, note } from '../../arcade/common'
import { star } from './festive'
import {
  arc,
  blue,
  cos,
  cream,
  ease,
  gold,
  ink,
  mint,
  pink,
  rainbow,
  sin,
  tau,
  travel,
  violet,
} from './story'

export function flower(parent: Group, tint: string) {
  const plant = group(parent)
  box(plant, '#269956', 0, 0.108, 0, 0.022, 0.216, 0.02)
  for (const s of [-1, 1])
    ball(plant, mint, s * 0.043, 0.09, 0, 0.06, 0.021, 0.022).rotation.z = s * 0.57
  for (let i = 0; i < 6; i++)
    ball(plant, tint, 0.064 * cos((tau * i) / 6), 0.216 + 0.064 * sin((tau * i) / 6), 0, 0.046)
  ball(plant, gold, 0, 0.216, 0.039, 0.049)
  return bake(plant)
}

// Layer small stage effects over the existing body choreography.
export const flourishes = {
  walk(g: Group) {
    const flowers = rainbow.map((color, i) => {
      const plant = flower(g, color)
      plant.position.set((i % 2 ? 1 : -1) * (0.247 + 0.145 * Math.floor(i / 2)), 0, -0.064)
      return plant
    })
    return (p: number) =>
      flowers.forEach((plant, i) => {
        plant.scale.setScalar(0.62 * ease(p, 0.066 + 0.127 * i, 0.19 + 0.127 * i))
        plant.rotation.z = 0.179 * sin(3 * tau * p - i)
      })
  },
  cry(g: Group) {
    const flowers = [flower(g, pink), flower(g, blue)]
    return (p: number) =>
      flowers.forEach((plant, i) => {
        const t = ease(p, 0.152 + i * 0.147, 0.59 + i * 0.154)
        plant.position.set((i ? 1 : -1) * (0.158 + 0.117 * t), 0, 0.237)
        plant.scale.setScalar(t)
        plant.rotation.z = (1 - 2 * i) * 0.312 * t
      })
  },
  grow(g: Group) {
    const flowers = [flower(g, violet), flower(g, pink)]
    return (p: number) =>
      flowers.forEach((plant, i) => {
        const t = ease(p, 0.242 + i * 0.101, 0.594 + i * 0.082)
        plant.position.x = i ? 0.447 : -0.447
        plant.scale.set(1.56 * t, 2.33 * t, 1.46 * t)
        plant.rotation.z = 0.091 * sin(tau * p * 2)
      })
  },
  run(g: Group) {
    const clouds = Array.from({ length: 8 }, () => {
      const puff = group(g)
      for (const s of [-1, 0, 1]) ball(puff, cream, 0.047 * s, s ? 0 : 0.028, 0, 0.052)
      star(puff, 0, 0.082, 0.038, 0.043)
      return bake(puff)
    })
    return (p: number) =>
      clouds.forEach((puff, i) => {
        const t = travel(p, i * 0.103, 0.22 + i * 0.103)
        const a = tau * i * 0.103
        puff.position.set(
          0.23 * sin(a) - 0.397 * t * cos(a),
          0.06 + 0.133 * arc(t),
          -0.08 - 0.16 * t,
        )
        puff.scale.setScalar(0.85 * sin(Math.PI * t))
      })
  },
  skip(g: Group) {
    const notes = rainbow.map((color) => note(g, color, 0, 0, 0, 0.22))
    return (p: number) =>
      notes.forEach((n, i) => {
        const t = travel(p, i / 6, i / 6 + 0.27)
        n.position.set(
          0.16 * sin((i * tau) / 6) + (i % 2 ? 1 : -1) * (0.07 + t * 0.302),
          0.063 + 0.344 * t,
          0.111,
        )
        n.scale.setScalar(0.315 * sin(Math.PI * t))
        n.rotation.z = 0.48 * cos(t * tau)
      })
  },
  swim(g: Group) {
    const fish = [pink, gold, mint].map((color) => {
      const f = group(g)
      ball(f, color, 0, 0, 0, 0.086, 0.061, 0.041)
      for (const s of [-1, 1])
        ball(f, color, 0.087, 0.021 * s, 0, 0.047, 0.024, 0.017).rotation.z = s * 0.641
      ball(f, ink, -0.046, 0.012, 0.037, 0.012)
      return bake(f)
    })
    return (p: number) =>
      fish.forEach((f, i) => {
        const t = travel(p, 0.145 * i, 0.682 + 0.145 * i)
        f.position.set(0.627 - 1.254 * t, 0.182 + 0.066 * sin(t * tau + i) + 0.106 * i, 0.337)
        f.scale.setScalar(sin(Math.PI * t))
        f.rotation.y = 0.49 * sin(tau * t * 5)
      })
  },
  fly(g: Group) {
    const wings = [-1, 1].map((s) => {
      const wing = group(g, 0.062 * s, 0.282, -0.118)
      for (let i = 0; i < 4; i++)
        ball(
          wing,
          i % 2 ? '#b7edff' : cream,
          s * (0.207 - i * 0.027),
          0.105 - i * 0.056,
          0,
          0.217 - 0.024 * i,
          0.063,
          0.056,
        ).rotation.z = s * (0.62 - i * 0.151)
      return bake(wing)
    })
    return (p: number) =>
      wings.forEach((wing, i) => {
        wing.rotation.z = (i ? 1 : -1) * (0.53 * sin(tau * 4 * p) - 0.17)
      })
  },
  stop(g: Group) {
    disk(g, cream, 0, 0, 0, 0.136, 0.043).rotation.x = Math.PI / 2
    disk(g, '#fa2449', 0, 0, 0.022, 0.119, 0.019).rotation.x = Math.PI / 2
    box(g, cream, 0, 0, 0.037, 0.158, 0.041, 0.014)
    g.position.set(0.279, 0.391, 0.257)
    bake(g)
    return (p: number, e: number) => {
      g.scale.setScalar(e * (1 + 0.21 * sin(Math.PI * ease(p, 0.045, 0.427))))
    }
  },
}
