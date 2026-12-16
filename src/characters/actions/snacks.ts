import { ball, bake, box, disk, group, vec } from '../../arcade/common'
import { sparkles } from './showtime'
import {
  type Scenes,
  arc,
  blue,
  cream,
  ease,
  gold,
  grips,
  pink,
  pulse,
  ring,
  sin,
  cos,
  tau,
  travel,
} from './story'

const sides = [-1, 1]

function drink(milk: boolean): Scenes[string] {
  return (g) => {
    // Pivot about the lip, with the hand following the tilted container.
    const cup = group(g)
    const rim = '#9ddfff',
      r = milk ? 0.077 : 0.059
    const top = milk ? 0 : -0.071,
      bottom = top - 0.176
    for (const y of [top, bottom]) {
      const edge = ring(cup, rim, r, 0.008)
      edge.rotation.x = Math.PI / 2
      edge.position.y = y
    }
    for (const s of sides) box(cup, rim, s * r, top - 0.088, 0, 0.01, 0.18, 0.012)
    disk(cup, rim, 0, bottom, 0, r, 0.013)
    if (!milk) {
      ball(cup, blue, 0, -0.07, 0, r, 0.04, r)
      disk(cup, rim, 0, -0.025, 0, 0.03, 0.05)
      disk(cup, '#1567bc', 0, -0.151, 0, r + 0.004, 0.077)
      ball(cup, cream, 0, -0.157, r, 0.02, 0.023, 0.009)
      for (const y of [-0.219, -0.202, -0.094]) disk(cup, blue, 0, y, 0, r + 0.002, 0.007)
    }
    bake(cup)
    const fill = disk(cup, milk ? '#fffdf8' : '#1db1ff', 0, 0, 0, r - 0.004, 1)
    const cap = group(g)
    if (milk) {
      for (const s of sides) {
        ball(cap, cream, s * 0.028, 0, 0, 0.035, 0.015, 0.012).rotation.z = -s * 0.21
        ball(cap, cream, s * 0.052, -0.008, 0, 0.014)
      }
    } else {
      disk(cap, '#224fc9', 0, 0, 0, 0.038, 0.039)
      for (let i = 0; i < 10; i++)
        box(
          cap,
          blue,
          0.036 * sin((i * tau) / 10),
          0,
          0.036 * cos((i * tau) / 10),
          0.006,
          0.03,
          0.006,
        )
    }
    bake(cap)
    const hands = grips()
    return (p, e) => {
      const open = ease(p, 0.148, 0.26) - ease(p, 0.75, 0.82)
      const lift = ease(p, 0.25, 0.4) - ease(p, 0.645, 0.775)
      const tilt = ease(p, 0.37, 0.5) - ease(p, 0.62, 0.69)
      const gulp = tilt * sin(p * tau * 12)
      cup.position.set(0.107 * (1 - lift), 0.335 + 0.104 * lift, 0.292 - 0.094 * lift)
      cup.rotation.set(0, -0.54 * lift, 0.3 * lift + 1.62 * tilt + 0.046 * gulp)
      fill.scale.y = 0.155 * (1 - 0.91 * ease(p, 0.42, 0.65))
      fill.position.y = bottom + 0.5 * fill.scale.y
      hands.right
        .set(0.045, top - 0.112, 0.026)
        .applyQuaternion(cup.quaternion)
        .add(cup.position)
      if (milk) {
        cap.position.set(0, 0.437, 0.204)
        cap.scale.setScalar(ease(p, 0.64, 0.73))
        hands.left.set(-0.17 - 0.07 * lift, 0.228 + 0.039 * lift, 0.11)
      } else {
        cap.position.set(0.107 - 0.338 * open, 0.345 + 0.089 * arc(open) - 0.08 * open, 0.292)
        cap.rotation.y = open * tau * 2
        hands.left.copy(cap.position)
        hands.left.x -= 0.061
      }
      return {
        ...hands,
        hx: -0.24 * lift - 0.04 * gulp,
        hz: 0.085 * lift,
        mouth: lift > 0.4 ? 'round' : 'grin',
        eyesClosed: tilt > 0.3,
        mood: 'happy',
      }
    }
  }
}

export const snacks: Scenes = {
  Bottle: drink(false),
  Milk: drink(true),
  'Candy floss'(g) {
    const sticks = sides.map((s) => {
      const stick = group(g)
      disk(stick, cream, 0, -0.189, 0, 0.011, 0.29)
      for (let i = 0; i < 5; i++) disk(stick, pink, 0, -0.32 + 0.044 * i, 0, 0.012, 0.012)
      bake(stick)
      const puff = group(stick)
      const colours = s < 0 ? ['#ff5a9f', '#ff94cf', '#ffc1e7'] : ['#339bff', '#5ad8ff', '#adfaff']
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.4
        ball(
          puff,
          colours[Math.floor(i / 4)],
          0.067 * sin(angle),
          i * 0.021 - 0.069,
          0.055 * cos(angle),
          0.102,
          0.091,
          0.098,
        )
      }
      bake(puff)
      return { stick, puff, hand: vec(), s }
    })
    const sparkle = sparkles(g, 7)
    return (p, e) => {
      let lean = 0
      for (const { stick, puff, hand, s } of sticks) {
        const start = s < 0 ? 0.13 : 0.304
        const bite = pulse(p, start, start + 0.17) + pulse(p, start + 0.348, start + 0.518)
        const size =
          1 -
          0.39 * ease(p, start + 0.075, start + 0.12) -
          0.61 * ease(p, start + 0.427, start + 0.46)
        stick.position.set(s * (0.354 - 0.308 * bite), 0.492 - 0.122 * bite, 0.13 + 0.16 * bite)
        stick.rotation.z = s * (-0.18 + 0.81 * bite)
        hand.set(0, -0.267, 0).applyQuaternion(stick.quaternion).add(stick.position)
        puff.scale.setScalar(size)
        puff.visible = size > 0
        lean += s * bite
      }
      sparkle((p - 0.73) / 0.27, 0, 0.56, 0.19, 0.42)
      return {
        left: sticks[0].hand,
        right: sticks[1].hand,
        hz: -0.17 * lean,
        hy: 0.24 * lean,
        mouth: Math.abs(lean) > 0.72 ? 'round' : 'grin',
        eyesClosed: Math.abs(lean) > 0.91,
      }
    }
  },
  Burgers(g) {
    const stack = group(g)
    const layers = Array.from({ length: 6 }, (_, i) => {
      const layer = group(stack)
      if (i === 0 || i === 5) {
        ball(layer, '#df7923', 0, 0, 0, 0.155, i ? 0.075 : 0.038, 0.15)
        if (i)
          for (let j = 0; j < 16; j++) {
            const a = j * 2.4,
              r = 0.045 + 0.03 * (j % 3)
            ball(
              layer,
              cream,
              r * sin(a),
              0.077 - r * r * 1.62,
              r * cos(a),
              0.007,
              0.004,
              0.012,
            ).rotation.y = a
          }
      } else if (i === 1) disk(layer, '#733126', 0, 0, 0, 0.149, 0.054)
      else if (i === 2) box(layer, gold, 0, 0, 0, 0.256, 0.024, 0.255).rotation.y = 0.43
      else if (i === 3) disk(layer, '#f43536', 0, 0, 0, 0.141, 0.032)
      else
        for (let j = 0; j < 11; j++)
          ball(
            layer,
            '#5db926',
            0.112 * sin((j * tau) / 11),
            0.009 * sin(j * 4),
            0.112 * cos((j * tau) / 11),
            0.058,
            0.022,
            0.06,
          )
      return bake(layer)
    })
    const hands = grips()
    return (p, e) => {
      const catchIt = ease(p, 0.424, 0.498)
      const bite = pulse(p, 0.505, 0.649) + pulse(p, 0.655, 0.81)
      const size = 1 - 0.35 * ease(p, 0.576, 0.61) - 0.65 * ease(p, 0.729, 0.771)
      stack.position.set(0, 0.202 + 0.163 * bite, 0.353 - 0.092 * bite)
      stack.scale.set(size, size * (1 - 0.18 * catchIt), size)
      stack.visible = size > 0
      layers.forEach((layer, i) => {
        const t = travel(p, 0.018 + i * 0.058, 0.155 + i * 0.058)
        layer.visible = t > 0
        layer.position.set(
          (i % 2 ? 1 : -1) * 0.32 * (1 - t),
          [-0.103, -0.049, -0.012, 0.017, 0.046, 0.102][i] + 0.73 * (1 - t * t),
          0,
        )
        layer.rotation.z = (i % 2 ? 1 : -1) * 1.47 * (1 - t)
      })
      for (const [j, hand] of [hands.left, hands.right].entries())
        hand.set(
          sides[j] * (0.108 + size * 0.065),
          stack.position.y - 0.074 * (1 - catchIt),
          stack.position.z,
        )
      return {
        ...hands,
        hx: e * (-0.29 * (1 - catchIt) + 0.093 * bite),
        mouth: bite > 0.62 ? 'round' : 'grin',
        eyesClosed: bite > 0.91,
      }
    }
  },
}
