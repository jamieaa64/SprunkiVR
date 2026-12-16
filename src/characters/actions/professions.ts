import * as T from 'three'
import { ball, bake, box, disk, group, vec } from '../../arcade/common'
import {
  type Scenes,
  arc,
  blue,
  cream,
  ease,
  gold,
  grips,
  ink,
  pink,
  pulse,
  ring,
  sin,
  cos,
  stroke,
  tau,
  travel,
} from './story'
import { star } from './festive'
import { sparkles } from './showtime'

const white = '#fffefa',
  steel = '#9caff0'
const sides = [-1, 1]
export const hats = {
  Chef(g: T.Group) {
    disk(g, white, 0, 0.231, 0, 0.201, 0.195)
    disk(g, '#df1939', 0, 0.172, 0, 0.207, 0.046)
    for (let i = -2; i <= 2; i++)
      ball(g, white, i * 0.085, 0.362 - 0.012 * i * i, 0, 0.109, 0.136, 0.196)
  },
  Doctor(g: T.Group) {
    disk(g, blue, 0, 0.136, 0, 0.229, 0.055)
    for (const [i, tint] of [ink, steel, white, ink].entries()) {
      disk(
        g,
        tint,
        0.041,
        0.153,
        0.213 + 0.009 * i,
        [0.094, 0.085, 0.065, 0.024][i],
        0.012,
      ).rotation.x = Math.PI / 2
    }
  },
  Astronaut(g: T.Group) {
    ball(g, white, 0, 0, -0.114, 0.325, 0.326, 0.154)
    for (const s of sides) {
      box(g, steel, 0.305 * s, 0, 0, 0.066, 0.191, 0.134)
      box(g, blue, 0.311 * s, 0, 0.077, 0.045, 0.127, 0.014)
    }
    ring(g, ink, 0.276, 0.036).position.z = 0.123
    ring(g, white, 0.309, 0.026).position.z = 0.126
    ring(g, gold, 0.247, 0.009).position.z = 0.137
    ball(g, white, -0.159, 0.134, 0.213, 0.021, 0.071, 0.012).rotation.z = -0.757
  },
}
export const suits = {
  Astronaut(g: T.Group) {
    box(g, steel, 0, 0.245, -0.146, 0.343, 0.288, 0.136)
    ball(g, white, 0, 0.208, 0, 0.165, 0.176, 0.127)
    box(g, ink, 0, 0.188, 0.117, 0.18, 0.074, 0.027)
    for (const i of [-1, 0, 1]) ball(g, [blue, gold, pink][i + 1], i * 0.052, 0.187, 0.137, 0.016)
  },
  Chef(g: T.Group) {
    box(g, white, 0, 0.198, 0.069, 0.173, 0.243, 0.036)
    for (const s of sides)
      for (let j = 0; j < 3; j++) ball(g, ink, s * 0.053, 0.137 + j * 0.054, 0.094, 0.011)
  },
}

export const professions: Scenes = {
  Chef(g) {
    const pan = group(g)
    disk(pan, ink, 0, 0, 0, 0.175, 0.049)
    disk(pan, '#697191', 0, 0.023, 0, 0.156, 0.012)
    box(pan, ink, -0.225, 0.034, 0, 0.225, 0.036, 0.054).rotation.z = -0.197
    bake(pan)
    const cake = group(g)
    disk(cake, '#ffcb68', 0, 0, 0, 0.139, 0.033)
    disk(cake, '#c66924', 0, 0.016, 0, 0.128, 0.006)
    for (let i = 0; i < 6; i++)
      disk(cake, gold, 0.079 * sin(i * 2.4), 0.021, 0.071 * cos(i * 2.4), 0.025, 0.004)
    bake(cake)
    const left = vec()
    const sparkle = sparkles(g, 7)
    return (p, e) => {
      const t = travel(p, 0.269, 0.678),
        hop = arc(t)
      const flick = pulse(p, 0.195, 0.347),
        dip = pulse(p, 0.638, 0.735)
      pan.position.set(0.133, 0.216 + 0.082 * flick - 0.079 * dip, 0.363)
      pan.rotation.z = 0.291 * flick - 0.112 * dip
      pan.rotation.x = 0.246
      cake.position.copy(pan.position)
      cake.position.y += 0.051 + 0.746 * hop
      cake.position.x += 0.208 * hop
      cake.rotation.set(0.246 + tau * t, 0, pan.rotation.z)
      left.set(-0.284, 0.053, 0).applyQuaternion(pan.quaternion).add(pan.position)
      sparkle((p - 0.681) / 0.302, 0.154, 0.331, 0.322, 0.432)
      return {
        x: -0.098 * e,
        left,
        hx: e * 0.215 - hop * 0.872,
        hy: 0.371 * e,
        sy: 1 - 0.119 * dip,
        mouth: hop > 0.32 ? 'round' : 'grin',
        lift: 0.201 * hop,
      }
    }
  },
  Astronaut(g) {
    const moon = group(g)
    ball(moon, '#aaaed4', 0, -0.013, 0, 0.531, 0.154, 0.343)
    for (let i = 0; i < 8; i++) {
      const crater = ring(moon, '#7f84af', 0.036 + 0.011 * (i % 3), 0.009)
      crater.position.set(
        0.441 * cos(i * 2.45),
        0.062 + 0.041 * sin(2 * i),
        0.183 + 0.067 * sin(i * 2.45),
      )
      crater.rotation.x = 0.92
    }
    bake(moon)
    const pole = group(g)
    disk(pole, ink, 0, 0.391, 0, 0.013, 0.782)
    ball(pole, gold, 0, 0.794, 0, 0.028)
    box(pole, blue, 0.129, 0.669, 0, 0.261, 0.197, 0.021)
    star(pole, 0.133, 0.668, 0.022, 0.081)
    bake(pole)
    const hands = grips()
    return (p, e) => {
      const hop = arc(travel(p, 0.088, 0.525))
      const plant = ease(p, 0.39, 0.57),
        salute = pulse(p, 0.57, 0.899)
      const x = -0.095 * e
      pole.position.set(0.274 + 0.092 * plant, 0.051 + 0.319 * (1 - plant), 0.171)
      pole.rotation.z = -0.162 * (1 - plant)
      hands.right.set(pole.position.x - 0.019 + 0.046 * (1 - plant), pole.position.y + 0.293, 0.177)
      hands.left.set(x - 0.288, 0.324 + 0.429 * hop + 0.443 * salute, 0.146 + 0.066 * salute)
      return {
        ...hands,
        x,
        y: e * 0.13 + 0.297 * hop,
        rz: 0.158 * hop,
        step: 0.935 * hop,
        stride: 0.139,
        hy: 0.231 * (1 - plant) * e,
        hx: 0.32 * pulse(p, 0.422, 0.62),
        mouth: 'grin',
      }
    }
  },
}

export function checkup(bear: (g: T.Group) => void): Scenes[string] {
  return (g) => {
    const teddy = group(g, 0.259, 0.207, 0.121)
    bear(teddy)
    bake(teddy)
    teddy.scale.setScalar(1.653)
    const heart = group(g, 0.261, 0.738, 0.169)
    for (const s of sides)
      ball(heart, pink, 0.039 * s, 0, 0, 0.064, 0.099, 0.052).rotation.z = -s * 0.698
    bake(heart)
    const bell = group(g)
    disk(bell, ink, 0, 0, 0, 0.048, 0.033).rotation.x = Math.PI / 2
    disk(bell, steel, 0, 0, 0.017, 0.037, 0.018).rotation.x = Math.PI / 2
    bake(bell)
    const tubes = [
      stroke(g, blue, 0.017),
      stroke(g, blue, 0.017),
      stroke(g, ink, 0.018),
      stroke(g, ink, 0.018),
    ]
    const right = vec()
    return (p, e) => {
      const listen = ease(p, 0.18, 0.352) - ease(p, 0.71, 0.824)
      const beat = Math.max(
        ...[0.38, 0.453, 0.572, 0.645].map((start) => pulse(p, start, start + 0.071)),
      )
      const x = -0.218 * e
      const bx = -0.024 + 0.266 * listen,
        by = 0.316 - 0.089 * listen
      bell.position.set(bx, by, 0.287)
      right.set(bx - 0.042, by - 0.033, 0.326)
      tubes[0](x - 0.211, 0.457, x, 0.206, 0.183)
      tubes[1](x + 0.211, 0.457, x, 0.206, 0.183)
      tubes[2](x, 0.206, -0.056, 0.114, 0.183)
      tubes[3](-0.056, 0.114, bx, by, 0.183)
      heart.scale.setScalar(ease(p, 0.312, 0.38) * (0.82 + beat * 0.48))
      teddy.position.y = 0.207 + 0.021 * beat
      teddy.rotation.z = 0.108 * sin(p * tau * 3) * e
      return {
        x,
        right,
        hx: 0.157 * listen,
        hy: 0.318 * e,
        hz: -0.178 * listen,
        mouth: 'smile',
        eyesClosed: listen > 0.98,
      }
    }
  }
}
