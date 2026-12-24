import * as T from 'three'
import { bake, ball, cone, disk, group, vec } from '../../arcade/common'
import { clips, unicornVisit as visit } from './clips.mjs'
import { star } from './festive'
import { cartoonHeart } from './love'
import {
  type Scenes,
  arc,
  cos,
  ease,
  gold,
  grips,
  ink,
  pink,
  PI,
  pulse,
  rainbow,
  sin,
  tau,
  travel,
  violet,
} from './story'

const white = '#fffaff',
  blush = '#ffadcc'
const sides = [-1, 1]

function pony(parent: T.Group) {
  const body = group(parent)
  const coat = group(body)
  ball(coat, white, 0, 0.237, 0, 0.231, 0.132, 0.13)
  ball(coat, white, -0.133, 0.337, 0, 0.095, 0.177, 0.1).rotation.z = 0.37
  for (const s of sides) star(coat, 0.136, 0.235, s * 0.109, 0.032)
  bake(coat)

  const head = group(body, -0.193, 0.462, 0)
  const face = group(head)
  ball(face, white, 0, 0, 0, 0.147, 0.133, 0.139)
  ball(face, blush, -0.118, -0.056, 0, 0.086, 0.068, 0.098)
  for (const s of sides) {
    ball(face, '#952f61', -0.19, -0.049, s * 0.043, 0.009, 0.011, 0.008)
    ball(face, blush, -0.01, -0.047, s * 0.131, 0.027, 0.014, 0.006)
    const ear = group(face, 0.058, 0.11, s * 0.073)
    ear.rotation.z = -0.29
    ear.rotation.x = s * 0.36
    cone(ear, white, 0, 0.022, 0, 0.043, 0.124)
    ball(ear, blush, -0.014, 0.016, s * 0.017, 0.015, 0.036, 0.011)
  }
  const horn = group(face, -0.084, 0.104, 0)
  horn.rotation.z = 0.38
  cone(horn, gold, 0, 0.092, 0, 0.039, 0.197)
  for (let i = 0; i < 4; i++)
    disk(horn, '#fff396', 0, 0.021 + i * 0.038, 0, 0.037 - i * 0.007, 0.011).rotation.z = 0.24
  for (let i = 0; i < rainbow.length; i++) {
    ball(face, rainbow[i], 0.094 + i * 0.013, 0.099 - i * 0.048, 0, 0.073, 0.065, 0.111)
  }
  for (let i = 0; i < 3; i++)
    ball(
      face,
      [pink, '#ff78bd', violet][i],
      -0.008 + i * 0.036,
      0.117 - i * 0.013,
      0,
      0.065,
      0.039,
      0.102,
    ).rotation.z = 0.26
  bake(face)
  const eyes = group(head, -0.058, 0.018, 0)
  for (const s of sides) {
    ball(eyes, ink, 0, 0, s * 0.124, 0.033, 0.046, 0.017)
    ball(eyes, '#9d5bef', 0, -0.018, s * 0.138, 0.019, 0.017, 0.005)
    ball(eyes, white, -0.009, 0.015, s * 0.14, 0.012)
    ball(eyes, ink, 0.029, 0.026, s * 0.13, 0.019, 0.005, 0.005).rotation.z = 0.56
  }
  bake(eyes)

  const tail = group(body, 0.178, 0.263, 0)
  for (let i = 0; i < rainbow.length; i++) {
    const strand = group(tail, 0, -i * 0.012, 0)
    ball(strand, rainbow[i], 0.084, 0.023, 0, 0.103, 0.039, 0.049).rotation.z = 0.28
    ball(strand, rainbow[i], 0.162 - i * 0.014, -0.043, 0, 0.049, 0.112, 0.044).rotation.z = 0.33
  }
  bake(tail)
  const legs = sides.flatMap((s) =>
    sides.map((z) => {
      const leg = group(body, s * 0.135, 0.192, z * 0.067)
      ball(leg, white, 0, -0.081, 0, 0.042, 0.108, 0.04)
      disk(leg, gold, 0, -0.147, 0, 0.042, 0.018)
      disk(leg, violet, 0, -0.17, 0, 0.045, 0.044)
      return { leg: bake(leg), s, z }
    }),
  )
  const wings = sides.map((s) => {
    const wing = group(body, 0.012, 0.292, s * 0.088)
    for (let i = 0; i < 4; i++) {
      const feather = group(wing, 0.046 - i * 0.02, 0, 0)
      feather.rotation.y = s * (0.72 - i * 0.23)
      ball(
        feather,
        i % 2 ? '#c0eaff' : '#eee6ff',
        0,
        0,
        s * (0.116 - i * 0.012),
        0.045,
        0.027,
        0.14 - i * 0.012,
      )
    }
    return { wing: bake(wing), s }
  })
  return { body, head, eyes, legs, wings, tail }
}

// Both the visitor and the trailing ribbon sample the same flight, including
// when the gallery jumps backwards or a multiplayer frame arrives late.
function flight(t: number) {
  const arrive = ease(t, 0.04, 1.04)
  const spin = ease(t, visit.spin, visit.land)
  const turn = ease(t, visit.turn, visit.fly)
  const away = travel(t, visit.fly, visit.gone)
  const soar = arc(spin)
  const yaw = 0.28 + tau * spin + (PI - 0.56) * turn
  const size = ease(t, 0, 0.22) * (0.17 + 0.83 * arrive) * (1 - ease(away, 0.16, 1))
  return {
    x: 0.25 + 0.39 * (1 - arrive) + 0.065 * sin(tau * spin) + 0.43 * away * away,
    y: 0.63 * (1 - arrive) + 0.43 * soar + 0.094 * arc(turn) + 1.28 * away,
    z: 0.03 - 0.43 * (1 - arrive) - 0.12 * soar - 0.48 * away,
    yaw,
    size,
  }
}

function magic(parent: T.Group) {
  // Six coloured strips share one dynamic mesh. Give the trail a fixed
  // stage bound so it never needs a per-frame geometry rebuild.
  const segments = 32
  const geometry = new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array((segments + 1) * rainbow.length * 6), 3)
  points.setUsage(T.DynamicDrawUsage)
  const colors: number[] = [],
    indices: number[] = []
  for (const colour of rainbow) {
    const tint = new T.Color(colour)
    for (let i = 0; i <= segments; i++) {
      const a = colors.length / 3
      colors.push(...tint.toArray(), ...tint.toArray())
      if (i < segments) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', points)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.boundingSphere = new T.Sphere(vec(0, 0.72, 0), 1.5)
  const ribbon = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
  parent.add(ribbon)
  const sparks = Array.from({ length: 12 }, () => star(parent, 0, 0, 0, 1))
  return (t: number) => {
    const spin = pulse(t, visit.spin - 0.16, visit.land + 0.35)
    const leaving = pulse(t, visit.fly, 7.95)
    const glow = spin + leaving
    ribbon.visible = glow > 0.001
    if (ribbon.visible) {
      // Start a fresh trail after the turn so the two directions don't cross.
      const history = leaving ? Math.min(1.04, Math.max(0, t - visit.fly)) : 1.04
      for (let i = 0; i <= segments; i++) {
        const u = i / segments
        const past = flight(t - u * history)
        const r = (0.309 + u * 0.138) * past.size
        const w = 0.147 * glow * (1 - u * u)
        const x = past.x + r * cos(past.yaw)
        const y = past.y + past.size * 0.245 + u * 0.075
        // Let the ribbon curl behind the pony instead of covering its face.
        const depth = past.z - r * sin(past.yaw)
        const z = depth - ease(u, 0.12, 0.54) * Math.max(0, depth + 0.28)
        for (let c = 0; c < rainbow.length; c++) {
          const idx = 2 * (c * (segments + 1) + i)
          const h = w * (0.5 - c / rainbow.length)
          points.setXYZ(idx, x - h * leaving, y + h, z)
          points.setXYZ(
            idx + 1,
            x - (h - w / rainbow.length) * leaving,
            y + h - w / rainbow.length,
            z,
          )
        }
      }
      points.needsUpdate = true
      geometry.computeBoundingBox()
    }
    sparks.forEach((spark, i) => {
      spark.visible = ribbon.visible
      if (!spark.visible) return
      const u = (t * 1.35 + i / sparks.length) % 1
      const trail = flight(t - u * 0.94)
      const a = i * 2.4 + trail.yaw
      const r = 0.21 * trail.size + 0.19 * u
      spark.position.set(
        trail.x + r * cos(a),
        trail.y + 0.27 * trail.size + 0.33 * u,
        trail.z + r * sin(a),
      )
      spark.rotation.z = t * 3 + i
      spark.scale.setScalar(0.061 * glow * arc(u))
    })
  }
}

export const unicorn: Scenes[string] = (root) => {
  const { body, head, eyes, legs, wings, tail } = pony(root)
  const sparkle = magic(root)
  const heart = cartoonHeart(root)
  const hands = grips()
  const duration = clips.get('unicorn')!.duration
  const rest = vec()
  return (p, e) => {
    const t = p * duration
    root.scale.setScalar(1)
    const route = flight(t)
    const pat = visit.pats.reduce((n, at) => n + pulse(t, at - 0.33, at + 0.36), 0)
    heart.visible = pat > 0
    heart.scale.setScalar(0.085 * pat)
    heart.position.set(-0.061, 0.897 + 0.088 * pat, 0.12)
    const pet = ease(t, visit.land, 3.63) - ease(t, 5.04, 5.39)
    const wave = ease(t, 5.48, 5.99) - ease(t, 7.36, 7.91)
    const air = 1 - ease(t, 2.87, visit.land) + ease(t, visit.turn, visit.fly)
    body.visible = t < visit.gone
    body.position.set(route.x, route.y, route.z)
    body.rotation.set(0, route.yaw, -0.13 * air + 0.024 * sin(t * 6))
    body.scale.setScalar(route.size)
    head.rotation.z = 0.04 * sin(t * 5) + 0.22 * pet + 0.11 * pat
    eyes.scale.y = 1 - 0.93 * pat
    tail.rotation.z = 0.14 * sin(t * 6) + air * 0.36
    for (const { leg, s, z } of legs) leg.rotation.z = air * (s * 0.51 + 0.31 * sin(11 * t + s * z))
    for (const { wing, s } of wings)
      wing.rotation.x = -s * (0.64 + air * (0.65 * sin(t * 13) - 0.14))
    sparkle(t)

    const x = -0.29 * (ease(t, 0, 1) - ease(t, 6.76, 8))
    hands.left.set(x - 0.185, 0.26 + 0.069 * pat, 0.12)
    rest.set(
      x + 0.202 + wave * (0.14 + 0.071 * sin(14 * t)),
      0.265 + wave * (0.393 + 0.046 * cos(14 * t)),
      0.148,
    )
    // Touch the near cheek with the same transforms that tilt the head.
    hands.right
      .set(-0.172 + 0.052 * pat, 0.077 - 0.111 * pat, 0.103)
      .applyQuaternion(head.quaternion)
      .add(head.position)
      .multiplyScalar(route.size)
      .applyQuaternion(body.quaternion)
      .add(body.position)
      .lerp(rest, 1 - pet)
    return {
      ...hands,
      x,
      ry: 0.39 * e,
      hy: 0.34 * e,
      hx: 0.24 * pet - 0.38 * Math.min(1, route.y) * e,
      hz: 0.078 * pat + wave * 0.055 * sin(8 * t),
      mouth: t < visit.land ? 'round' : 'grin',
      eyesClosed: pat > 0.75,
      mood: t > visit.land ? 'happy' : undefined,
    }
  }
}
