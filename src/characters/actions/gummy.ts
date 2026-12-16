import * as T from 'three'
import { ball, bake, box, group } from '../../arcade/common'
import {
  type Scenes,
  arc,
  cream,
  ease,
  gold,
  grips,
  ink,
  mint,
  pink,
  sin,
  tau,
  travel,
  violet,
} from './story'
import { sparkles } from './showtime'

// The sweets, packet illustration and dancer all use the same silhouette.
function bear(parent: T.Group, colour: string) {
  const root = group(parent)
  const torso = group(root)
  ball(torso, colour, 0, 0.254, 0, 0.164, 0.207, 0.116)
  ball(torso, '#ff8697', 0, 0.241, 0.058, 0.117, 0.14, 0.073)
  ball(torso, colour, 0, 0.484, 0, 0.216, 0.19, 0.155)
  for (const s of [-1, 1]) {
    ball(torso, colour, s * 0.156, 0.61, 0, 0.081, 0.09, 0.063)
    ball(torso, '#ff99af', s * 0.155, 0.613, 0.045, 0.047)
    ball(torso, ink, s * 0.076, 0.508, 0.143, 0.023, 0.036, 0.012)
    ball(torso, cream, s * 0.076 - 0.005, 0.519, 0.155, 0.009)
    ball(torso, cream, s * 0.032, 0.435, 0.149, 0.054, 0.042, 0.029)
  }
  ball(torso, ink, 0, 0.454, 0.173, 0.038, 0.026, 0.02)
  ball(torso, cream, -0.069, 0.614, 0.097, 0.055, 0.017, 0.011).rotation.z = 0.38
  ball(torso, cream, -0.168, 0.65, 0.059, 0.022, 0.012, 0.008)
  bake(torso)
  const limbs = [-1, 1].map((s) => {
    const arm = group(root, s * 0.121, 0.335)
    ball(arm, colour, 0, -0.076, 0, 0.067, 0.124, 0.076)
    ball(arm, cream, 0, -0.126, 0.069, 0.026, 0.011, 0.008)
    bake(arm)
    const foot = ball(root, colour, s * 0.098, 0.072, 0.024, 0.098, 0.079, 0.112)
    return { arm, foot, s }
  })
  return { root, limbs }
}

export const sweets: Scenes = {
  'Gummy Bear'(g) {
    const packet = group(g)
    box(packet, violet, 0, 0, 0, 0.244, 0.259, 0.092)
    for (const s of [-1, 1]) {
      box(packet, gold, 0, s * 0.119, 0, 0.26, 0.029, 0.098)
      for (let i = 0; i < 10; i++)
        box(packet, pink, 0.026 * i - 0.117, s * 0.13, 0, 0.011, 0.026, 0.102)
    }
    const badge = bear(packet, pink).root
    badge.position.set(0, -0.09, 0.052)
    badge.scale.setScalar(0.26)
    bake(packet)
    const candies = [mint, gold, pink].map((c) => bake(bear(g, c).root))
    const dancer = bear(g, pink)
    const pop = sparkles(g, 12)
    const hands = grips()
    return (p, e) => {
      const t = travel(p, 0.115, 0.48) * 3
      const change = ease(p, 0.485, 0.547) - ease(p, 0.873, 0.936)
      const beat = travel(p, 0.55, 0.89) * tau * 3,
        sway = sin(beat),
        bounce = Math.abs(sway)
      const shake = sin(t * tau)
      packet.position.set(-0.206, 0.196 + 0.032 * shake, 0.26)
      packet.rotation.z = -0.21 + 0.178 * shake
      packet.scale.setScalar(1 - ease(p, 0.431, 0.493))
      packet.visible = p < 0.493
      hands.left.set(-0.314, packet.position.y, 0.296)
      hands.right.set(0.174, 0.259 + 0.055 * shake, 0.171)
      candies.forEach((sweet, i) => {
        const u = travel(t, i, i + 1)
        sweet.position.set(-0.17 * (1 - u), 0.297 + 0.095 * u + 0.276 * arc(u), 0.263 - 0.058 * u)
        sweet.rotation.z = 0.67 * sin(tau * u)
        sweet.scale.setScalar(0.169 * (1 - ease(u, 0.81, 1)))
        sweet.visible = u > 0 && u < 1
      })
      const { root, limbs } = dancer
      root.visible = change > 0
      root.position.set(0.157 * sway, 0.109 * bounce, 0)
      root.rotation.set(0, 0.49 * sway + tau * ease(p, 0.761, 0.87), -0.21 * sway)
      root.scale.set(1 - 0.085 * bounce, 0.93 + 0.2 * bounce, 1).multiplyScalar(change)
      for (const { s, arm, foot } of limbs) {
        arm.rotation.z = s * (1.55 + 1.13 * sin(beat + 0.4) * s)
        foot.position.y = 0.072 + 0.127 * Math.max(0, s * sway)
        foot.position.z = 0.024 + 0.092 * s * sway
      }
      pop((p - (p < 0.78 ? 0.46 : 0.82)) / 0.18, 0, 0.322, 0.21, 0.49)
      const size = 1 - change
      return {
        ...(p < 0.49 ? hands : {}),
        sx: size,
        sy: size,
        hx: -0.26 * arc(t % 1) * e,
        mouth: t > 0 && t < 3 ? 'round' : 'grin',
      }
    }
  },
}
