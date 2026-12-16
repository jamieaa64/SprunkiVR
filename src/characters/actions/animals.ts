import type { Group } from 'three'
import { ball, bake, cone, disk, group } from '../../arcade/common'
import { flower } from './flourishes'
import {
  type Scenes,
  arc,
  blue,
  cos,
  cream,
  ease,
  gold,
  ink,
  pink,
  pulse,
  sin,
  stroke,
  tau,
  travel,
  violet,
} from './story'

const sides = [-1, 1]
const ice = '#a6e9ff',
  green = '#5abc3d',
  orange = '#ff7c13'
export const animalMasks = {
  Penguin(g: Group) {
    ball(g, ink, 0, 0.044, -0.014, 0.239, 0.224, 0.207)
    for (const s of sides) ball(g, cream, s * 0.073, -0.01, 0.058, 0.133, 0.175, 0.112)
    cone(g, orange, 0, -0.092, 0.234, 0.063, 0.119).rotation.x = 1.69
  },
  Frog(g: Group) {
    ball(g, green, 0, 0.103, -0.018, 0.252, 0.171, 0.193)
    for (const s of sides) {
      ball(g, green, s * 0.14, 0.186, 0.091, 0.109)
      ball(g, cream, s * 0.14, 0.201, 0.142, 0.076)
      ball(g, ink, s * 0.128, 0.202, 0.201, 0.041)
      ball(g, cream, s * 0.128 - 0.012, 0.22, 0.237, 0.011)
    }
  },
}

export const wings = {
  Penguin(g: Group) {
    ball(g, ink, 0, 0.222, 0, 0.158, 0.198, 0.119)
    ball(g, cream, 0, 0.214, 0.059, 0.127, 0.166, 0.091)
    const flippers = sides.map((s) => {
      ball(g, orange, s * 0.091, 0.042, 0.071, 0.099, 0.043, 0.122)
      const wing = group(g, s * 0.125, 0.309)
      ball(wing, ink, 0, -0.11, 0.104, 0.051, 0.158, 0.069)
      return wing
    })
    return (p: number) =>
      flippers.forEach((wing, i) => {
        wing.rotation.z = sides[i] * (0.57 + 0.258 * sin(p * tau * 6) + 0.72 * pulse(p, 0.45, 0.84))
      })
  },
  Butterfly(g: Group) {
    const wings = sides.map((s) => {
      const wing = group(g, 0, 0.335, -0.134)
      for (const i of [-1, 1]) {
        const x = s * (i > 0 ? 0.309 : 0.245),
          y = i === 1 ? 0.144 : -0.105
        for (const [j, tint] of [ink, i === 1 ? violet : pink, i === 1 ? blue : gold].entries()) {
          const w = (i === 1 ? 0.292 : 0.208) - 0.043 * j
          ball(wing, tint, x, y, j * 0.021, w, w * 0.584, 0.033).rotation.z = i * s * 0.693
        }
        for (const j of [-1, 0, 1])
          ball(wing, cream, x + s * (0.043 - 0.026 * j), y + 0.054 * j, 0.078, 0.023)
      }
      return bake(wing)
    })
    return (p: number) =>
      wings.forEach((wing, i) => {
        wing.rotation.y = sides[i] * (0.69 + 0.593 * cos(tau * 7 * p))
      })
  },
}

export const animals: Scenes = {
  Penguin(g) {
    disk(g, ice, 0, 0.016, 0, 0.524, 0.047, 0.293)
    disk(g, cream, 0, 0.041, 0, 0.499, 0.011, 0.284)
    const fish = group(g)
    ball(fish, blue, 0, 0, 0, 0.119, 0.062, 0.039)
    for (const s of sides)
      ball(fish, blue, 0.111, 0.029 * s, 0, 0.053, 0.027, 0.023).rotation.z = s * 0.537
    ball(fish, ink, -0.068, 0.013, 0.031, 0.015)
    bake(fish)
    return (p, e) => {
      const t = travel(p, 0.456, 0.829),
        step = sin(tau * 5 * p) * e
      const x = e * (-0.22 * ease(p, 0.09, 0.431) + 0.486 * t - 0.064 * step)
      const grab = ease(p, 0.343, 0.482)
      fish.position.set(-0.355 * (1 - grab) + (x - 0.086) * grab, 0.106 + 0.301 * grab, 0.304)
      fish.rotation.z = -0.21 + 0.2 * step
      return {
        x,
        y: 0.047 * e,
        coveredLimbs: e > 0.72,
        rz: 0.185 * step,
        hx: 0.34 * pulse(p, 0.28, 0.449),
        step,
        stride: 0.067,
        spread: 0.037,
        lift: 0.158 * arc(t),
        mouth: 'grin',
      }
    }
  },
  Frog(g) {
    disk(g, blue, 0, 0.008, 0, 0.52, 0.016, 0.289)
    disk(g, green, 0, 0.024, 0, 0.343, 0.019, 0.247)
    for (let i = -2; i <= 2; i++)
      ball(g, pink, -0.309 + 0.031 * i, 0.069, 0.124, 0.026, 0.063, 0.034).rotation.z = -i * 0.51
    const bug = group(g)
    ball(bug, ink, 0, 0, 0, 0.045)
    for (const s of sides)
      ball(bug, ice, s * 0.044, 0.039, 0, 0.029, 0.059, 0.014).rotation.z = -s * 0.91
    bake(bug)
    const tongue = stroke(g, pink, 0.033)
    const tip = ball(g, pink, 0, 0, 0, 0.031)
    return (p, e) => {
      const leap = arc(travel(p, 0.241, 0.477))
      const squash = pulse(p, 0.115, 0.274) + pulse(p, 0.45, 0.561)
      const reach = ease(p, 0.598, 0.66) - ease(p, 0.691, 0.77)
      const x = 0.37 + 0.067 * cos(p * tau * 3),
        y = 0.55 + 0.089 * sin(p * tau * 4)
      const pull = p > 0.69 ? reach : 1
      const mouthY = 0.448
      bug.position.set(x * pull, mouthY + (y - mouthY) * pull, 0.247)
      bug.visible = p < 0.763
      tongue(0.042, mouthY, 0.042 + (x - 0.042) * reach, mouthY + (y - mouthY) * reach, 0.231)
      tip.position.set(x * reach, mouthY + (y - mouthY) * reach, 0.228)
      tip.visible = reach > 0
      return {
        y: 0.035 * e + 0.37 * leap,
        sy: 1 - 0.32 * squash,
        sx: 1 + 0.12 * squash,
        lift: 0.27 * leap,
        spread: 0.084 * leap,
        hy: 0.306 * e,
        mouth: reach > 0 ? 'round' : 'grin',
        eyesClosed: p > 0.77 && p < 0.86,
      }
    }
  },
  Butterfly(g) {
    const flowers = [flower(g, pink), flower(g, violet)]
    return (p, e) => {
      const t = travel(p, 0.09, 0.899)
      flowers.forEach((plant, i) => {
        plant.position.x = sides[i] * 0.421
        plant.rotation.z = 0.16 * sin(3 * p * tau + i)
      })
      return {
        x: 0.19 * sin(tau * t),
        y: e * (0.203 + 0.112 * sin(tau * t * 2)),
        rz: -0.181 * e * cos(tau * t),
        spread: 0.085 * e,
        lift: 0.073 * e,
        hx: 0.25 * e,
        mouth: 'grin',
        mood: 'happy',
      }
    }
  },
}
