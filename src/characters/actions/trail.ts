import { ball, bake, box, disk, group } from '../../arcade/common'
import { stripedBall } from './antics'
import { star } from './festive'
import { smilingStar, sparkles } from './showtime'
import {
  type Scenes,
  arc,
  blue,
  cloud,
  cos,
  ease,
  gold,
  grips,
  ink,
  mint,
  pink,
  pulse,
  rainbow,
  ring,
  sin,
  tau,
  travel,
  violet,
} from './story'

export const trail: Scenes = {
  hop(g) {
    const pad = group(g)
    disk(pad, '#19ae74', 0, 0.016, 0, 0.31, 0.032, 0.22)
    for (const s of [-1, 1]) ball(pad, '#75df56', s * 0.16, 0.024, 0.03, 0.115, 0.017, 0.142)
    bake(pad)
    const lily = group(g, 0.24, 0.04, 0.1)
    for (let i = 0; i < 8; i++) {
      const petal = group(lily)
      petal.rotation.y = (tau * i) / 8
      ball(petal, i % 2 ? pink : '#ff9cdb', 0.045, 0.037, 0, 0.073, 0.027, 0.032).rotation.z = 0.55
    }
    ball(lily, gold, 0, 0.052, 0, 0.039)
    bake(lily)
    const splash = sparkles(g, 7)
    return (p, e) => {
      const t = travel(p, 0.29, 0.68),
        up = arc(t),
        bend = pulse(p, 0.08, 0.29) + pulse(p, 0.68, 0.85)
      const balance = ease(p, 0, 0.22) - ease(p, 0.75, 0.96)
      pad.scale.y = 1 - 0.5 * bend
      lily.scale.setScalar(ease(p, 0.68, 0.84) + 0.24 * pulse(p, 0.7, 0.84))
      splash((p - 0.68) / 0.31, 0.24, 0.06, 0.09, 0.25)
      return {
        x: 0.063 * balance,
        y: 0.033 * e + 0.38 * up - 0.016 * bend,
        step: balance,
        stride: 0.124,
        sy: 1 - 0.22 * bend + 0.04 * up,
        rz: -0.12 * balance,
        lift: 0.12 * balance + 0.2 * up,
        spread: 0.12 * e,
        hx: 0.39 * e * ease(p, 0.68, 0.82),
        hy: 0.34 * e * t,
        mouth: 'grin',
      }
    }
  },
  climb(g) {
    const ladder = group(g)
    for (const s of [-1, 1]) box(ladder, violet, s * 0.255, 0.44, 0.054, 0.035, 0.88, 0.036)
    rainbow.forEach((color, i) =>
      box(ladder, color, 0, 0.08 + i * 0.138, -0.033, 0.53, 0.038, 0.045),
    )
    bake(ladder)
    const puff = cloud(g).g,
      hands = grips()
    return (p, e) => {
      const climb = travel(p, 0.12, 0.62) * 4,
        beat = sin(Math.PI * climb)
      const descend = ease(p, 0.66, 0.94)
      const y = 0.138 * (Math.floor(climb) + ease(climb % 1, 0, 1)) * (1 - descend)
      const hold = ease(p, 0.5, 0.64) - ease(p, 0.84, 1)
      ladder.scale.y = 1 - ease(p, 0.61, 0.8)
      puff.position.set(
        0.44 * (1 - ease(p, 0.47, 0.66)),
        0.69 * (1 - hold) + (0.272 + y) * hold,
        0.28,
      )
      puff.scale.setScalar(ease(p, 0.32, 0.55))
      for (const side of [-1, 1]) {
        const hand = side < 0 ? hands.left : hands.right
        const reach = Math.max(0, beat * side)
        hand.set(
          side * (0.185 - 0.045 * hold),
          y + 0.355 + 0.138 * reach - 0.09 * hold,
          0.098 + 0.192 * hold,
        )
      }
      return {
        ...hands,
        y,
        step: -beat,
        stride: 0.13,
        hy: 0.25 * e,
        hx: -0.29 * e + 0.57 * hold,
        hz: beat * 0.1,
        mouth: hold > 0.5 ? 'grin' : 'round',
      }
    }
  },
  kick(g) {
    const ball = stripedBall(g)
    const tail = Array.from({ length: 7 }, () => star(g, 0, 0, 0, 1))
    function path(p: number, part: typeof ball | (typeof tail)[number]) {
      const t = travel(p, 0.32, 0.9)
      part.position.set(0.08 + 0.49 * sin(t * tau), 0.095 + 1.05 * arc(t), 0.29 - 0.59 * t)
      part.rotation.set(0.35, 12 * t, 9 * t)
      return t
    }
    return (p, e) => {
      const wind = pulse(p, 0.06, 0.305),
        kick = pulse(p, 0.265, 0.465)
      const t = path(p, ball)
      ball.scale.setScalar(0.73 * (1 - ease(p, 0.84, 0.925)))
      tail.forEach((part, i) => {
        const f = path(p - (i + 1) * 0.012, part)
        part.scale.setScalar((0.042 - i * 0.004) * pulse(f, 0, 1))
      })
      return {
        step: kick - 0.5 * wind,
        stride: 0.184,
        rz: 0.18 * kick - 0.11 * wind,
        hx: 0.38 * (wind + kick) - 0.63 * arc(t),
        hy: e * 0.66 * sin(t * tau),
        lift: 0.13 * e,
        spread: 0.1 * e,
        mouth: t > 0.1 && t < 0.83 ? 'round' : 'grin',
      }
    }
  },
  ride(g) {
    const carpet = group(g)
    box(carpet, violet, 0, 0, 0, 0.7, 0.044, 0.39)
    box(carpet, gold, 0, 0.021, 0, 0.63, 0.009, 0.34)
    box(carpet, pink, 0, 0.026, 0, 0.57, 0.009, 0.291)
    for (const s of [-1, 1]) {
      for (let i = -3; i <= 3; i++)
        box(carpet, gold, 0.375 * s, -0.017, 0.051 * i, 0.081, 0.019, 0.025).rotation.z = -s * 0.52
      star(carpet, s * 0.205, 0.034, 0, 0.063).rotation.x = -Math.PI / 2
    }
    bake(carpet)
    return (p, e) => {
      const t = ease(p, 0.16, 0.86),
        flight = sin(t * Math.PI),
        tilt = 0.26 * sin(t * tau * 2)
      const x = 0.32 * sin(t * tau),
        y = 0.034 * e + flight * (0.31 + 0.134 * cos(2 * tau * t))
      carpet.position.set(x, y, 0)
      carpet.rotation.z = tilt
      return {
        x: x - 0.44 * sin(tilt),
        y: y + 0.035 * e + 0.13 * pulse(p, 0.015, 0.21) + 0.1 * pulse(p, 0.82, 0.985),
        rz: tilt,
        hz: -0.56 * tilt,
        hy: 0.58 * e * cos(t * tau),
        lift: 0.16 * e,
        roll: 2 * tilt,
        spread: 0.127 * e,
        mouth: 'grin',
      }
    }
  },
  catch(g) {
    const prize = smilingStar(g),
      hands = grips(),
      flash = sparkles(g, 8)
    return (p, e) => {
      const fall = travel(p, 0.12, 0.54),
        dip = pulse(p, 0.54, 0.69),
        lift = ease(p, 0.65, 0.79)
      const x = 0.55 * (1 - fall),
        y = 1.24 - 0.99 * fall * fall - 0.074 * dip + 0.081 * lift
      prize.position.set(x, y, 0.328)
      prize.scale.setScalar(0.69 + 0.09 * lift)
      prize.rotation.z = (1 - fall) * tau
      const width = 0.127 + 0.115 * (1 - fall)
      hands.left.set(-width, y - 0.05 - 0.93 * (1 - fall * fall), 0.333)
      hands.right.set(width, hands.left.y, 0.333)
      flash((p - 0.54) / 0.4, 0, 0.25, 0.33, 0.34)
      return {
        ...hands,
        hy: 0.64 * e * (1 - fall),
        hx: e * (0.25 - 0.92 * (1 - fall * fall)),
        sy: 1 - 0.18 * dip + 0.06 * lift * e,
        mouth: p < 0.55 ? 'round' : 'grin',
        eyesClosed: dip > 0.66,
      }
    }
  },
  start(g) {
    const button = group(g, -0.338, 0.165, 0.19)
    disk(g, ink, -0.338, 0.067, 0.19, 0.109, 0.13)
    disk(button, mint, 0, 0, 0, 0.084, 0.076)
    const car = group(g)
    box(car, pink, 0, 0.082, 0, 0.27, 0.084, 0.132)
    ball(car, blue, 0, 0.123, 0, 0.082, 0.07, 0.061)
    for (const s of [-1, 1]) {
      disk(car, ink, 0.084 * s, 0.05, 0.067, 0.05, 0.034).rotation.x = Math.PI / 2
      disk(car, gold, 0.084 * s, 0.05, 0.087, 0.023, 0.01).rotation.x = Math.PI / 2
    }
    bake(car)
    const key = group(car, 0, 0.22, 0)
    box(key, gold, 0, -0.024, 0, 0.012, 0.1, 0.011)
    for (const s of [-1, 1]) ring(key, gold, 0.033, 0.009).position.x = 0.033 * s
    bake(key)
    const { left } = grips()
    return (p, e) => {
      const press = pulse(p, 0.17, 0.37),
        t = ease(p, 0.32, 0.835),
        up = arc(travel(p, 0.427, 0.723))
      button.position.y = 0.165 - 0.056 * press
      left.set(-0.338 + 0.14 * up, button.position.y + 0.082 + 0.43 * up, 0.19)
      car.position.set(1.24 * t - 0.62, 0, -0.064)
      key.rotation.y = 5 * tau * t
      return {
        left,
        y: 0.408 * up,
        sy: 1 - 0.151 * (press + pulse(p, 0.72, 0.82)),
        hx: 0.25 * e,
        hy: (t - 0.5) * 1.23 * e,
        lift: 0.27 * up,
        mouth: up > 0.1 ? 'round' : 'grin',
      }
    }
  },
}
