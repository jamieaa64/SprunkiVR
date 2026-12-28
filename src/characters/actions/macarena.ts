import * as T from 'three'
import { ball, bake, disk, group, vec } from '../../arcade/common'
import { clips, party } from './clips.mjs'
import { star } from './festive'
import {
  type Scenes,
  arc,
  cream,
  ease,
  grips,
  ink,
  pink,
  PI,
  sin,
  cos,
  tau,
  travel,
} from './story'

export function partyBeat(t: number) {
  return (t - party.start) / party.beat
}

// Counts 1–12 alternate sides. The next three are hip rocks and the
// sixteenth is a quarter-turn hop. Mittens flip to show the palms.
const poses = [
  [0.19, 0.23, 0.06],
  [0.142, 0.285, 0.285],
  [0.147, 0.317, 0.285],
  [-0.117, 0.346, 0.152],
  [0.223, 0.52, -0.025],
  [-0.091, 0.183, 0.13],
  [0.136, 0.161, -0.065],
]

export function danceHand(target: T.Vector3, side: number, b: number) {
  const offset = side < 0 ? 0 : 1
  const beat = Math.max(0, b - offset)
  const i = Math.min(poses.length - 1, Math.floor(beat / 2))
  const from = poses[i],
    to = poses[Math.min(i + 1, poses.length - 1)]
  const mix = ease(beat - 2 * i, 0, 0.78)
  target.set(
    side * (from[0] + (to[0] - from[0]) * mix),
    from[1] + (to[1] - from[1]) * mix + 0.031 * arc(mix),
    from[2] + (to[2] - from[2]) * mix + 0.09 * arc(mix),
  )
  const finish = ease(b, 14.77, 15.78)
  target.x += finish * (side * 0.321 - target.x)
  target.y += finish * (0.646 + 0.09 * sin(b * PI) - target.y)
  target.z += finish * (0.115 - target.z)
  return PI * (ease(beat, 2, 2.76) - ease(beat, 4, 4.76))
}
export function danceTurn(b: number) {
  return (PI / 2) * (ease(b, 15, 15.89) - ease(b, 16.34, 17.33))
}

function drop(parent: T.Group) {
  const dancer = group(parent)
  const body = group(dancer)
  // The same surface rounds off from a blue water droplet to toasted coconut.
  function surface(profile: number[][]) {
    return new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      32,
    )
  }
  const geometry = surface([
    [0, 0],
    [0.103, 0.016],
    [0.164, 0.06],
    [0.199, 0.136],
    [0.198, 0.211],
    [0.17, 0.292],
    [0.117, 0.37],
    [0.05, 0.449],
    [0, 0.564],
  ])
  const cookie = surface([
    [0, 0],
    [0.151, 0.004],
    [0.197, 0.032],
    [0.218, 0.076],
    [0.215, 0.141],
    [0.184, 0.215],
    [0.138, 0.269],
    [0.084, 0.302],
    [0, 0.317],
  ])
  geometry.morphAttributes.position = [cookie.attributes.position]
  geometry.morphAttributes.normal = [cookie.attributes.normal]
  const blue = new T.Color('#008bd3'),
    toast = new T.Color('#f3ac51')
  const material = new T.MeshStandardMaterial({ color: blue, roughness: 0.42 })
  const shape = new T.Mesh(geometry, material)
  body.add(shape)
  const icing = group(body)
  disk(icing, '#602441', 0, 0.045, 0, 0.219, 0.081)
  for (let i = 0; i < 74; i++) {
    const a = i * 2.4,
      r = 0.204 * Math.sqrt((i + 1) / 75)
    const h = 0.079 + 0.229 * Math.sqrt(1 - (r / 0.213) ** 2)
    ball(icing, i % 3 ? '#ffe0a0' : cream, r * cos(a), h, r * sin(a), 0.031, 0.028, 0.025)
  }
  bake(icing)
  const face = group(body)
  for (const s of [-1, 1]) {
    ball(face, cream, s * 0.07, 0.02, 0, 0.057, 0.073, 0.035)
    ball(face, ink, s * 0.067, 0.014, 0.03, 0.033, 0.047, 0.019)
    ball(face, cream, s * 0.065 - 0.01, 0.029, 0.048, 0.012)
    ball(face, pink, s * 0.119, -0.038, 0.006, 0.032, 0.015, 0.012)
  }
  ball(face, ink, 0, -0.059, 0.034, 0.048, 0.033, 0.015)
  ball(face, pink, 0, -0.072, 0.046, 0.028, 0.013, 0.008)
  bake(face)
  const hands = [-1, 1].map((s) => ({ s, hand: ball(dancer, cream, 0, 0, 0, 0.047) }))
  const sparkles = Array.from({ length: 8 }, () => star(parent, 0, 0, 0, 1))
  return (t: number, b: number) => {
    const change = ease(t, party.transform, party.treat)
    const bounce = arc(travel(b, 15, 16))
    const pop = arc(change)
    dancer.position.set(
      0.346 - 0.101 * change,
      0.035 + 0.077 * Math.abs(sin(b * PI)) + 0.16 * bounce + 0.205 * pop,
      0.052 + 0.139 * change,
    )
    dancer.scale.setScalar(ease(t, 0.38, 1.13) * (1 + 0.28 * change + 0.2 * pop))
    body.rotation.set(0, danceTurn(b) + tau * change, 0.165 * sin(b * PI))
    shape.morphTargetInfluences![0] = change
    material.color.copy(blue).lerp(toast, change)
    icing.visible = change > 0.01
    icing.scale.setScalar(change)
    face.position.set(0, 0.206 - 0.016 * change, 0.169 + 0.052 * change)
    for (const { s, hand } of hands) {
      danceHand(hand.position, s, b)
      hand.position.x *= 1.18 - 0.22 * ease(b, 14.5, 15.8)
      hand.position.y *= 0.56 + 0.16 * ease(b, 5, 6)
      hand.position.z += 0.054
      hand.position.applyQuaternion(body.quaternion)
    }
    const shimmer = travel(t, 6.45, 7.62)
    sparkles.forEach((piece, i) => {
      const a = (i * tau) / 8
      piece.position.set(0.302 + sin(a) * 0.414, 0.444 + cos(a) * 0.362, 0.31)
      piece.scale.setScalar(0.052 * arc(shimmer))
      piece.rotation.z = shimmer * 4
    })
  }
}

export const macarena: Scenes[string] = (root) => {
  const partner = drop(root),
    hands = grips()
  const duration = clips.get('Macarena')!.duration
  const axis = vec(0, 1, 0)
  return (p, e) => {
    const t = p * duration,
      b = partyBeat(t)
    const active = ease(t, 0, 0.38) * (1 - ease(t, 7.45, duration))
    root.scale.setScalar(active)
    partner(t, b)
    const sway = sin(PI * b) * active
    const hips = ease(b, 11.8, 12.2) - ease(b, 14.88, 15)
    const x = (-0.232 + 0.019 * sway + 0.054 * hips * sway) * active
    const y = 0.018 * Math.abs(sway) + 0.18 * arc(travel(b, 15, 16))
    const ry = danceTurn(b) + 0.21 * sway
    const leftPalm = danceHand(hands.left, -1, b)
    const rightPalm = danceHand(hands.right, 1, b)
    for (const hand of [hands.left, hands.right]) {
      hand.applyAxisAngle(axis, ry)
      hand.x += x
      hand.y += y
    }
    return {
      ...hands,
      leftPalm,
      rightPalm,
      x,
      y,
      ry,
      rz: 0.083 * sway,
      hz: -0.13 * sway,
      stance: 0.032 * e,
      mouth: 'grin',
      mood: 'happy',
    }
  }
}
