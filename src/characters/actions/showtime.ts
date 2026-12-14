import * as T from 'three'
import { group, ball, bake } from '../../arcade/common'
import { stripedBall } from './antics'
import { star, wrappedGift } from './festive'

const { sin, cos, PI } = Math
const { smoothstep: ease, clamp } = T.MathUtils

// Follow the same path as the mittens until release and after the catch.
// Keep horizontal velocity constant in the air, with gravity on the y axis.
const release = 0.32,
  caught = 0.72
function ballPath(out: T.Vector3, p: number) {
  const t = clamp((p - release) / (caught - release), 0, 1)
  const up = ease(p, 0.21, release) - ease(p, caught, 0.807)
  const wind = sin(PI * ease(p, 0.07, 0.23))
  const dip = sin(PI * ease(p, caught, 0.87))
  const arc = 4 * t * (1 - t)
  out.set(
    0.31 * (1 - 2 * t) + 0.057 * wind,
    0.32 + 0.236 * up - 0.1 * wind - 0.075 * dip + 0.635 * arc,
    0.16 - 0.22 * wind + 0.18 * arc,
  )
  return t
}

export function throwHand(out: T.Vector3, p: number, side: number) {
  ballPath(out, side > 0 ? Math.min(p, release) : Math.max(p, caught))
  out.y -= 0.12
  return side > 0 ? ease(p, 0, 0.1) - ease(p, release, 0.5) : ease(p, 0.51, 0.69) - ease(p, 0.9, 1)
}

export function tossBall(g: T.Group) {
  const stripes = stripedBall(g)
  return (p: number, e: number) => {
    const flight = ballPath(g.position, p)
    const squish = sin(PI * ease(p, caught, 0.79))
    g.scale.set(0.72 * e, (0.72 - 0.12 * squish) * e, 0.72 * e)
    stripes.rotation.set(0.48, 4 * flight, 0.46 + 3 * PI * flight)
  }
}

// Staggered sprays of stars from a single point. Reuse the same meshes on replay.
export function sparkles(g: T.Group, count: number) {
  const sparks = Array.from({ length: count }, () => star(g, 0, 0, 0, 1))
  return (p: number, x: number, y: number, z: number, radius: number) => {
    sparks.forEach((spark, i) => {
      const t = clamp((p - (i % 3) * 0.115) / 0.77, 0, 1)
      spark.visible = t > 0 && t < 1
      if (!spark.visible) return
      const a = 2.4 * i
      const r = radius * (1 - (1 - t) ** 2)
      spark.position.set(
        x + r * cos(a),
        y + r * (0.69 + 0.63 * sin(a)) - 0.31 * radius * t * t,
        z + 0.062 * t,
      )
      spark.scale.setScalar((0.032 + 0.011 * (i % 3)) * sin(PI * t))
      spark.rotation.z = a - 3 * t
    })
  }
}

function giftPosition(out: T.Vector3, p: number) {
  const reveal = ease(p, 0.1, 0.315)
  const centre = ease(p, 0.285, 0.46)
  const offer = ease(p, 0.49, 0.68)
  out.set(
    (0.29 + 0.068 * sin(PI * reveal)) * (1 - centre),
    0.15 + 0.049 * reveal + 0.079 * sin(PI * reveal) - 0.027 * sin(PI * offer),
    -0.115 + 0.37 * reveal + 0.265 * offer + 0.11 * ease(p, 0.77, 0.93),
  )
  return ease(p, 0.015, 0.145) * (1 + 0.12 * offer) * (1 - ease(p, 0.794, 0.927))
}

export function giftHand(out: T.Vector3, p: number, side: number) {
  const size = giftPosition(out, p)
  out.x += side * (0.13 * size + 0.026)
  out.y -= 0.024
  return (side > 0 ? ease(p, 0, 0.135) : ease(p, 0.295, 0.46)) - ease(p, 0.76, 0.936)
}

export function givePresent(g: T.Group) {
  const gift = group(g)
  wrappedGift(gift)
  const sparkle = sparkles(g, 9)
  return (p: number) => {
    g.scale.setScalar(1)
    gift.scale.setScalar(giftPosition(gift.position, p))
    gift.rotation.y = 0.55 * (ease(p, 0.13, 0.33) - ease(p, 0.33, 0.55))
    sparkle((p - 0.77) / 0.23, 0, 0.22, 0.67, 0.35)
  }
}

// The rider and the trail sample one continuous curve. The star crosses the
// horizon as a distant glint, then sweeps back down the other side.
export function flight(out: T.Vector3, p: number) {
  const away = ease(p, 0.32, 0.535) - ease(p, 0.598, 0.835)
  const dock = ease(p, 0.125, 0.28) - ease(p, 0.84, 0.99)
  const sweep = ease(p, 0.285, 0.85)
  const dip = sin(PI * ease(p, 0.263, 0.334)) + sin(PI * ease(p, 0.811, 0.88))
  out.set(
    (0.4 - 0.298 * dock) * (2 * sweep - 1) + 0.583 * sin(2 * PI * sweep),
    0.163 - 0.034 * dip + 1.065 * away,
    -0.57 * away,
  )
  return 1 - 0.995 * away
}

export function starTilt(p: number) {
  return 0.17 * sin(4 * PI * p)
}

export function smilingStar(g: T.Group) {
  const ride = group(g)
  star(ride, 0, 0, 0, 0.176)
  const face = group(ride)
  for (const s of [-1, 1]) {
    ball(face, '#392050', 0.036 * s, 0.011, 0.045, 0.012, 0.021, 0.008)
    ball(face, '#fffbea', 0.036 * s - 0.003, 0.018, 0.052, 0.005)
    ball(face, '#ff724f', 0.062 * s, -0.012, 0.045, 0.016, 0.009, 0.005)
  }
  for (let i = -3; i <= 3; i++) ball(face, '#652141', 0.006 * i, -0.031 + 0.0014 * i * i, 0.045, 0.005)
  bake(face)
  return ride
}

export function rideStar(g: T.Group) {
  const ride = smilingStar(g)
  const trail = Array.from({ length: 9 }, () => star(g, 0, 0, 0, 1))
  return (p: number, e: number) => {
    g.scale.setScalar(1)
    const size = flight(ride.position, p)
    ride.scale.setScalar(e * Math.max(size, 0.16))
    ride.rotation.z = starTilt(p) + 2 * PI * ease(p, 0.5, 0.625)
    const glow = ease(p, 0.31, 0.405) - ease(p, 0.755, 0.855)
    trail.forEach((spark, i) => {
      const t = p - 0.012 * (i + 1)
      spark.visible = glow > 0 && t > 0.315
      if (!spark.visible) return
      flight(spark.position, t)
      spark.position.y += 0.044 * sin(PI * i * 0.7 + t * 23)
      spark.scale.setScalar(glow * (0.034 - 0.003 * i))
      spark.rotation.z = p * 13 + i
    })
  }
}
