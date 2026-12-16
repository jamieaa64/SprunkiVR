import { ball, bake, box, disk, group, vec } from '../../arcade/common'
import { smilingStar, sparkles } from './showtime'
import { stripedBall } from './antics'
import { star } from './festive'
import {
  type Scenes,
  arc,
  blue,
  bush,
  cos,
  cream,
  ease,
  gold,
  ink,
  pink,
  pulse,
  ring,
  sin,
  tau,
  travel,
  violet,
} from './story'

export const detectives: Scenes = {
  see(g) {
    const butterfly = group(g)
    ball(butterfly, ink, 0, 0, 0, 0.017, 0.072, 0.018)
    const wings = [-1, 1].map((s) => {
      const wing = group(butterfly)
      ball(wing, violet, s * 0.078, 0.041, 0, 0.081, 0.073, 0.024)
      ball(wing, pink, s * 0.059, -0.044, 0, 0.056, 0.047, 0.022)
      ball(wing, gold, s * 0.086, 0.042, 0.02, 0.038, 0.04, 0.012)
      ball(wing, cream, s * 0.072, 0.051, 0.032, 0.014)
      return bake(wing)
    })
    const right = vec()
    return (p, e) => {
      const unfold = ease(p, 0.26, 0.47),
        takeoff = ease(p, 0.486, 0.89)
      const a = tau * takeoff,
        x = 0.34 + 0.18 * sin(a) - 0.25 * takeoff
      butterfly.position.set(x, 0.365 + 0.611 * takeoff, 0.224)
      butterfly.scale.setScalar(0.12 + 0.91 * unfold)
      butterfly.rotation.z = 0.27 * sin(2 * a)
      wings.forEach(
        (wing, i) =>
          (wing.rotation.y = (i ? 1 : -1) * (0.92 + 0.51 * sin(9 * tau * p) - 0.38 * unfold)),
      )
      right.set(0.341, 0.267, 0.22)
      return {
        right,
        hy: 1.39 * x * e,
        hx: (0.29 - 0.813 * takeoff) * e,
        rz: -0.204 * pulse(p, 0.039, 0.39),
        sy: 1 - 0.224 * pulse(p, 0.083, 0.445),
        mouth: unfold > 0.31 ? 'round' : 'line',
      }
    }
  },
  watch(g) {
    const ball = stripedBall(g)
    const drums = [-1, 1].map((s) => {
      const drum = group(g, 0.503 * s, 0, 0.154)
      disk(drum, s < 0 ? pink : blue, 0, 0.082, 0, 0.145, 0.154)
      for (const y of [0.014, 0.152]) disk(drum, gold, 0, y, 0, 0.156, 0.025)
      disk(drum, cream, 0, 0.17, 0, 0.137, 0.016)
      return bake(drum)
    })
    return (p, e) => {
      const time = travel(p, 0.105, 0.879) * 4,
        t = time % 1,
        up = arc(t),
        dir = Math.floor(time) % 2 ? 1 : -1
      const x = 0.503 * dir * (1 - 2 * t),
        squash = Math.max(0, 1 - up * 3)
      drums.forEach((drum, i) => (drum.scale.y = 1 - (i === Number(x > 0) ? 0.199 * squash : 0)))
      ball.position.set(x, 0.265 + 0.616 * up - 0.046 * squash, 0.22)
      ball.scale.set(0.69 + 0.11 * squash, 0.69 - 0.14 * squash, 0.69)
      ball.rotation.z = -time * tau
      return {
        hx: (0.352 - 0.86 * up) * e,
        hy: x * 1.51 * e,
        hz: -0.22 * x * e,
        ry: x * 0.36 * e,
        lift: 0.075 * e,
        roll: x * 0.31 * e,
        mouth: 'round',
      }
    }
  },
  find(g) {
    const hats = [-1, 1].map((s) => {
      const hat = group(g, s * 0.353, 0, 0.208)
      disk(hat, violet, 0, 0.123, 0, 0.142, 0.236)
      disk(hat, ink, 0, 0.027, 0, 0.192, 0.04)
      disk(hat, pink, 0, 0.067, 0, 0.145, 0.053)
      star(hat, 0, 0.084, 0.148, 0.046)
      return bake(hat)
    })
    const prize = smilingStar(g),
      flash = sparkles(g, 7),
      left = vec(),
      right = vec()
    return (p, e) => {
      const first = pulse(p, 0.124, 0.432),
        second = ease(p, 0.456, 0.604) - ease(p, 0.816, 0.978)
      hats.forEach((hat, i) => {
        const lift = i ? second : first
        hat.position.y = 0.452 * lift
        hat.rotation.z = (i ? -1 : 1) * 0.35 * lift
        const hand = i ? right : left
        hand.set(hat.position.x + (i ? -1 : 1) * 0.132, 0.144 + hat.position.y, 0.281)
      })
      prize.scale.setScalar(0.62 + 0.2 * pulse(p, 0.585, 0.815))
      prize.position.set(0.353, 0.113 + 0.121 * pulse(p, 0.581, 0.818), 0.208)
      flash((p - 0.55) / 0.39, 0.353, 0.185, 0.27, 0.29)
      return {
        left,
        right,
        hy: 0.621 * e * (2 * ease(p, 0.32, 0.492) - 1),
        hx: 0.344 * e,
        sy: 1 - 0.135 * (first + second),
        mouth: second > 0.21 ? 'grin' : 'line',
      }
    }
  },
  hide(g) {
    const leaves = bush(g, 0, 0, 0.337)
    return (p) => {
      const hide = ease(p, 0.124, 0.297) - ease(p, 0.715, 0.86),
        peek = pulse(p, 0.419, 0.687)
      const jump = pulse(p, 0.786, 0.969)
      leaves.scale.set(1.38, 1.61 + 0.119 * sin(8 * tau * p) * hide, 1)
      return {
        x: 0.442 * peek,
        y: 0.152 * jump,
        sx: 1 - 0.51 * hide,
        sy: 1 - 0.553 * hide,
        rz: -0.31 * peek,
        hy: -0.32 * peek,
        lift: 0.238 * jump,
        spread: 0.09 * jump,
        mouth: peek > 0.2 ? 'round' : 'grin',
      }
    }
  },
  seek(g) {
    for (const s of [-1, 1]) bush(g, 0.433 * s, 0, 0.13).scale.setScalar(0.807)
    const glass = group(g),
      right = vec(),
      prize = smilingStar(g)
    ring(glass, ink, 0.111, 0.021)
    ring(glass, blue, 0.089, 0.008)
    box(glass, violet, 0, -0.176, 0, 0.045, 0.139, 0.039)
    ball(glass, cream, -0.044, 0.049, 0.006, 0.012, 0.031, 0.009).rotation.z = -0.65
    bake(glass)
    return (p, e) => {
      const scan = -cos(tau * ease(p, 0.074, 0.926))
      glass.position.set(0.322 * scan, 0.359 + 0.17 * (1 - scan * scan), 0.309)
      right.set(glass.position.x, glass.position.y - 0.179, 0.299)
      prize.position.set(-0.474 * scan, 0.317 + 0.12 * sin(4 * tau * p), -0.022)
      prize.scale.setScalar(0.65)
      prize.rotation.z = 0.467 * sin(3 * tau * p)
      return {
        right,
        x: 0.082 * scan * e,
        hy: 0.68 * scan * e,
        hx: 0.35 * scan * scan * e,
        hz: -0.16 * scan * e,
        sy: 1 - 0.095 * e,
        mouth: 'round',
      }
    }
  },
}
