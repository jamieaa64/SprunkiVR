import * as T from 'three'
import { bake, ball, box, disk, group } from '../../arcade/common'
import { star } from './festive'

const { smoothstep: ease, clamp, lerp } = T.MathUtils
const { sin, PI } = Math

// The shoulders and mitts move on the same beat. The final punch goes up.
export function punch(p: number, side: number) {
  const beat = side < 0 ? 0.24 : 0.38
  return ease(p, beat - 0.06, beat) - ease(p, beat + 0.018, beat + 0.11)
}
export const uppercut = (p: number) => ease(p, 0.58, 0.66) - ease(p, 0.68, 0.755)
export const victory = (p: number) => ease(p, 0.734, 0.82)

// A single punch holds at full stretch for the comic-book impact.
export const bigPunch = (p: number) => ease(p, 0.39, 0.46) - ease(p, 0.54, 0.73)

export function punchStars(root: T.Group) {
  const sparks = Array.from({ length: 5 }, (_, i) => star(root, 0, 0, 0, i % 2 ? 0.05 : 0.036))
  return (p: number) => {
    const t = clamp((p - 0.46) / 0.28, 0, 1)
    root.visible = t > 0 && t < 1
    if (!root.visible) return
    const radius = 0.115 + 0.197 * (1 - (1 - t) ** 2)
    sparks.forEach((spark, i) => {
      const angle = (i - 2) * 0.79
      spark.position.set(
        0.456 + radius * Math.cos(angle),
        0.471 + radius * sin(angle) - 0.084 * t * t,
        0.31,
      )
      spark.scale.setScalar((i % 2 ? 0.059 : 0.04) * sin(PI * Math.sqrt(t)))
      spark.rotation.z = angle + t * PI
    })
  }
}

export function stripedBall(shell: T.Group) {
  const stripes = group(shell)
  const colours = ['#ff4b54', '#fffcdf', '#19b5f1', '#fffcdf', '#ffbe26', '#fffcdf']
  const width = (2 * PI) / colours.length
  colours.forEach((color, i) => {
    const panel = new T.SphereGeometry(0.127, 5, 18, i * width, width)
    stripes.add(new T.Mesh(panel, new T.MeshLambertMaterial({ color })))
  })
  for (const side of [-1, 1]) ball(stripes, '#14a8cc', 0, side * 0.125, 0, 0.032, 0.007, 0.032)
  return bake(stripes)
}

// The ball moves independently of the head. Squash the soft shell at contact
// while the coloured panels spin inside it, then let the bounces get smaller.
export function beachBall(root: T.Group) {
  const shell = group(root)
  const stripes = stripedBall(shell)
  return (p: number) => {
    const incoming = clamp(p / 0.46, 0, 1)
    const flight = clamp((p - 0.46) / 0.33, 0, 1)
    const bounce = clamp((p - 0.79) / 0.15, 0, 1)
    const rebound = 4 * bounce * (1 - bounce)
    const contact = ease(p, 0.432, 0.46) - ease(p, 0.46, 0.49)
    const landing = ease(p, 0.775, 0.79) - ease(p, 0.79, 0.812)
    root.position.set(
      0.342 + 0.238 * (1 - incoming) + 0.173 * sin(PI * flight) + 0.018 * bounce,
      0.615 +
        0.23 * (1 - incoming) +
        0.214 * sin(PI * incoming) -
        0.488 * flight -
        0.024 * landing +
        2.62 * flight * (1 - flight) +
        0.151 * rebound,
      0.119 + 0.066 * flight,
    )
    shell.scale.set(1 - 0.22 * contact + 0.14 * landing, 1 + 0.11 * contact - 0.19 * landing, 1)
    stripes.rotation.set(
      0.64,
      3 * incoming - 5 * flight,
      0.73 + 1.9 * incoming - 5 * flight - 1.2 * bounce,
    )
    root.scale.setScalar(ease(p, 0, 0.12) * (1 - ease(p, 0.94, 1)))
  }
}

function boxingGlove(hand: T.Group, side: number) {
  const glove = group(hand)
  ball(glove, '#ec2345', 0, 0.018, 0, 0.094, 0.1, 0.087)
  ball(glove, '#b51a41', -side * 0.074, -0.003, 0.022, 0.036, 0.053, 0.041).rotation.z = side * 0.4
  disk(glove, '#292342', 0, -0.07, 0, 0.074, 0.058)
  disk(glove, '#fff5df', 0, -0.07, 0, 0.076, 0.033)
  ball(glove, '#ff8792', -0.037, 0.075, 0.05, 0.021, 0.01, 0.009).rotation.z = 0.57
  star(glove, 0, 0.02, 0.086, 0.042)
  return bake(glove)
}

function tissue(hand: T.Group) {
  const wad = group(hand, 0, 0.055, 0.044)
  for (const side of [-1, 1]) {
    const fold = group(wad, side * 0.033, 0, side * 0.009)
    fold.rotation.z = -side * 0.29
    fold.rotation.y = -side * 0.16
    box(fold, side < 0 ? '#c8e8ff' : '#ffffff', 0, 0, 0, 0.113, 0.118, 0.013)
    box(fold, '#54cdd9', 0, -0.043, 0.007, 0.112, 0.009, 0.004)
  }
  return bake(wad)
}

// Each prop rides its mitten and is built only the first time it is worn.
// The base pose resets the hand position and rotation before each frame.
export function mittenProps(hand: T.Group, side: number) {
  const target = new T.Vector3()
  let glove: T.Group | undefined, finger: T.Group | undefined, cloth: T.Group | undefined
  return (cmd: string, p: number, e: number) => {
    if (glove) glove.visible = false
    if (finger) finger.visible = false
    if (cloth) cloth.visible = false
    if (cmd === 'fight' || (cmd === 'punch' && side > 0)) {
      glove ??= boxingGlove(hand, side)
      glove.visible = e > 0
      if (cmd === 'punch') {
        const wind = ease(p, 0.06, 0.39)
        const circle = 2 * PI * wind
        const hit = bigPunch(p)
        glove.scale.setScalar(e * (1 + 0.36 * wind + 0.28 * hit))
        target.set(
          0.29 + 0.076 * sin(PI * wind) + 0.061 * sin(circle) + 0.104 * hit,
          0.336 + 0.091 * (1 - Math.cos(circle)) + 0.15 * hit,
          0.092 - 0.114 * sin(PI * wind) + 0.205 * hit,
        )
        hand.position.lerp(target, e)
        hand.rotation.z = lerp(hand.rotation.z, -1.31 * hit, e) - circle
        return
      }
      glove.scale.setScalar(e)
      const jab = punch(p, side)
      const up = side < 0 ? uppercut(p) : 0
      const cheer = victory(p)
      target.set(
        side * (0.153 + 0.247 * jab + 0.095 * up + 0.136 * cheer),
        0.326 + 0.127 * jab + 0.325 * up + 0.307 * cheer,
        0.184 + 0.231 * jab + 0.106 * up - 0.107 * cheer,
      )
      hand.position.lerp(target, e)
      hand.rotation.z = lerp(hand.rotation.z, side * (0.27 - 0.74 * jab - 0.69 * cheer), e)
    }
    if (cmd !== 'pick nose' || side < 0) return
    if (!finger) {
      finger = group(hand)
      ball(finger, '#fff9ed', 0, 0.069, -0.013, 0.021, 0.058, 0.022).rotation.x = -0.31
      bake(finger)
    }
    cloth ??= tissue(hand)
    const point = ease(p, 0.14, 0.23) - ease(p, 0.56, 0.62)
    const pick = ease(p, 0.22, 0.34) - ease(p, 0.52, 0.59)
    const wiggle = pick * sin(PI * 32 * (p - 0.34))
    const wipe = ease(p, 0.64, 0.72) - ease(p, 0.85, 0.95)
    const paper = ease(p, 0.59, 0.65) - ease(p, 0.91, 0.98)
    finger.visible = point > 0
    finger.scale.setScalar(point)
    cloth.visible = paper > 0
    cloth.scale.setScalar(paper)
    const raised = ease(p, 0.14, 0.23) - ease(p, 0.9, 0.98)
    hand.position.lerp(target.set(0.226, 0.361, 0.198), raised)
    hand.position.lerp(target.set(0.037, 0.327 + 0.008 * wiggle, 0.207), pick)
    hand.position.lerp(target.set(0.06 * sin(PI * 26 * p), 0.389, 0.203), wipe)
    hand.rotation.z *= 1 - raised
    hand.rotation.z += 0.19 * pick + 0.09 * wiggle
  }
}
