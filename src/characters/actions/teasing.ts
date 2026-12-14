import * as T from 'three'
import { bake, ball, disk, group } from '../../arcade/common'
import { tongueDuration } from './clips.mjs'
import { star } from './festive'
import { nurrs } from './greeting'

const { PI, sin } = Math
const ease = T.MathUtils.smoothstep
const cream = '#fff5db'

// Turn on the first hop and turn back on the second. Keep the patch facing
// the audience through the six alternating beats.
export const turnBack = (p: number) => ease(p, 0.08, 0.27) - ease(p, 0.75, 0.94)
export const wiggle = (p: number) =>
  (ease(p, 0.25, 0.304) - ease(p, 0.72, 0.785)) * sin((p - 0.26) * 12 * PI)

export function shorts(g: T.Group) {
  const blue = '#2967e6'
  ball(g, blue, 0, 0, 0, 0.174, 0.108, 0.139)
  for (const s of [-1, 1]) {
    const leg = group(g, s * 0.077, -0.047, 0)
    leg.rotation.z = s * 0.087
    disk(leg, blue, 0, 0, 0, 0.082, 0.064, 0.099)
    disk(leg, cream, 0, -0.029, 0, 0.084, 0.018, 0.101)
    for (const z of [-1, 1]) {
      ball(g, cream, s * 0.128, 0.014, z * 0.089, 0.015)
      ball(g, cream, s * 0.101, -0.032, z * 0.101, 0.012)
    }
  }
  disk(g, '#193aa0', 0, 0.069, 0, 0.133, 0.037, 0.109)
  disk(g, cream, 0, 0.071, 0, 0.136, 0.018, 0.111)
  ball(g, '#ffbb29', 0, 0.07, 0.113, 0.021)
  ball(g, '#193aa0', 0, -0.003, -0.132, 0.075, 0.075, 0.015)
  star(g, 0, -0.002, -0.146, 0.063).rotation.y = PI
  bake(g)
  return (p: number, e: number) => {
    const sway = wiggle(p)
    g.position.set(0.046 * sway, 0.158 + 0.012 * Math.abs(sway), -0.047 * turnBack(p))
    g.rotation.z = -0.16 * sway
    const size = e * (1 + 0.12 * sin(PI * ease(p, 0.12, 0.24)))
    g.scale.setScalar(size)
  }
}

export function tongueBeat(p: number) {
  const time = p * tongueDuration
  for (const { at, length } of nurrs) {
    const t = time - at
    if (t >= 0 && t <= length) return ease(t, 0.05, 0.17) - ease(t, length - 0.13, length)
  }
  return 0
}

export function tongue(g: T.Group) {
  const mouth = group(g, 0, -0.116, 0.169)
  ball(mouth, '#241628', 0, 0, 0, 0.071, 0.035, 0.018)
  const tip = group(mouth, 0, 0.002, 0.016)
  const shape = new T.Mesh(
    new T.CapsuleGeometry(0.046, 0.065, 6, 20),
    new T.MeshLambertMaterial({ color: '#ff3564' }),
  )
  shape.scale.z = 0.48
  shape.position.y = -0.056
  tip.add(shape)
  ball(tip, '#b01d4c', 0, -0.038, 0.021, 0.004, 0.034, 0.003)
  ball(tip, '#ffafbd', 0.024, -0.098, 0.017, 0.011, 0.008, 0.004)
  bake(tip)
  return (p: number) => {
    const beat = tongueBeat(p)
    g.visible = beat > 0
    if (!g.visible) return
    mouth.scale.setScalar(beat)
    const flutter = sin(56 * p)
    tip.scale.y = 0.76 + 0.37 * ease(p, 0.49, 0.59) + 0.055 * flutter
    tip.rotation.set(-0.48 + 0.13 * flutter, 0, 0.19 * sin(24 * p))
  }
}
