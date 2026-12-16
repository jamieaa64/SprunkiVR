import * as T from 'three'
import { ball, bake, box, disk, group } from '../../arcade/common'
import {
  type Scenes,
  arc,
  blue,
  cream,
  ease,
  gold,
  grips,
  ink,
  ring,
  sin,
  tau,
  travel,
} from './story'
import { sparkles } from './showtime'
import { sighAt } from './clips.mjs'

const honey = '#ff990c'
const wood = '#ad5321'
const silver = '#b9d3f2'

function bowl(g: T.Group, noodles: boolean) {
  const dish = group(g)
  const colour = noodles ? '#ef3748' : blue
  // A hollow turned bowl leaves the surface of the food visible from above.
  const profile = [
    [0, -0.108],
    [0.078, -0.108],
    [0.134, -0.07],
    [0.161, -0.026],
    [0.174, 0.032],
    [0.158, 0.032],
    [0.147, -0.025],
    [0.108, -0.069],
    [0, -0.077],
  ]
  dish.add(
    new T.Mesh(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        32,
      ),
      new T.MeshLambertMaterial({ color: colour }),
    ),
  )
  disk(dish, cream, 0, -0.112, 0, 0.08, 0.027)
  const rim = ring(dish, cream, 0.168, 0.009)
  rim.position.y = 0.024
  rim.rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++)
    ball(dish, cream, 0.15 * sin((i * tau) / 12), -0.046, 0.15 * Math.cos((i * tau) / 12), 0.014)
  bake(dish)
  const filling = group(dish)
  disk(filling, noodles ? '#be4811' : '#eed29a', 0, 0.036, 0, 0.155, 0.015)
  for (let i = 0; i < 23; i++) {
    const x = 0.12 * sin(i * 2.4),
      z = 0.079 * sin(i * 3.7)
    ball(filling, noodles ? gold : i % 2 ? cream : '#edd4ac', x, 0.045, z, 0.027, 0.015, 0.022)
  }
  if (noodles) {
    ball(filling, cream, -0.07, 0.077, 0, 0.057, 0.064, 0.026)
    ball(filling, gold, -0.07, 0.076, 0.021, 0.032, 0.033, 0.016)
    for (let i = 0; i < 3; i++)
      box(filling, '#1b7151', 0.068 + i * 0.027, 0.071, -0.052, 0.046, 0.104, 0.012).rotation.z =
        -0.32
  }
  bake(filling)
  return { dish, filling }
}

export const breakfast: Scenes = {
  Ramen(g) {
    const { dish, filling } = bowl(g, true)
    const hands = grips()
    const sticks = [-1, 1].map(() => {
      const stick = group(g)
      box(stick, wood, 0.145, 0, 0, 0.31, 0.012, 0.012)
      box(stick, ink, 0.265, 0, 0, 0.075, 0.015, 0.015)
      box(stick, gold, 0.234, 0, 0, 0.009, 0.016, 0.016)
      return bake(stick)
    })
    // Each strand stretches between the broth and the chopsticks, then
    // retracts into the mouth. Its wavy centreline is built only once.
    const strands = group(g)
    for (let i = -2; i <= 2; i++) {
      const curve = new T.CatmullRomCurve3(
        Array.from(
          { length: 18 },
          (_, j) =>
            new T.Vector3(i * 0.011 + 0.009 * sin(j * 1.3 + i), -j / 17, 0.005 * sin(j * 2 + i)),
        ),
      )
      strands.add(
        new T.Mesh(
          new T.TubeGeometry(curve, 28, 0.006, 6, false),
          new T.MeshLambertMaterial({ color: i % 2 ? gold : '#fff184' }),
        ),
      )
    }
    const steam = [0, 1, 2].map(() => ball(g, cream, 0, 0, 0, 1))
    return (p, e) => {
      const scoop = ease(p, 0.19, 0.36),
        sip = ease(p, 0.4, 0.65)
      const rest = ease(p, 0.62, 0.77),
        sigh = arc(ease(p, sighAt, 0.93))
      const x = 0.059 - 0.058 * scoop + 0.19 * rest
      const y = 0.23 + 0.188 * scoop - 0.16 * rest
      const z = 0.37 - 0.17 * scoop + 0.084 * rest
      dish.position.set(-0.062 - 0.09 * rest, 0.158 - 0.024 * rest, 0.334)
      dish.rotation.x = 0.21
      filling.scale.setScalar(1 - sip)
      sticks.forEach((stick, i) => {
        stick.position.set(x, y, z)
        stick.rotation.set(0, -0.35, 0.33 + (i - 0.5) * (0.1 + 0.29 * (1 - scoop)) - 0.55 * rest)
      })
      hands.right.set(x + 0.178, y + 0.064 - 0.105 * rest, z + 0.069)
      hands.left.copy(dish.position)
      hands.left.x -= 0.146
      strands.position.set(x, y, z)
      strands.rotation.x = -0.56 * scoop
      strands.scale.set(1, (0.02 + 0.237 * scoop) * (1 - sip), 1)
      strands.visible = sip < 1
      steam.forEach((s, i) => {
        const t = (p * 3 + i / 3) % 1
        s.position.set(-0.16 + 0.03 * sin(t * tau + i), 0.259 + 0.24 * t, 0.27)
        s.scale.setScalar(0.021 * arc(t) * (1 - rest))
      })
      return {
        ...hands,
        hx: 0.29 * (1 - scoop) * e - 0.37 * sigh,
        sy: 1 + 0.046 * sigh,
        eyesClosed: sip > 0 && p < 0.84,
        mouth: p > 0.33 && p < 0.83 ? 'round' : 'grin',
        mood: 'happy',
      }
    }
  },
  Porridge(g) {
    const { dish, filling } = bowl(g, false)
    dish.rotation.x = 0.25
    const hands = grips()
    const jar = group(g)
    disk(jar, honey, 0, -0.105, 0, 0.077, 0.144)
    ball(jar, honey, 0, -0.052, 0, 0.077, 0.047, 0.077)
    disk(jar, cream, 0, -0.113, 0, 0.079, 0.062)
    disk(jar, gold, 0, -0.013, 0, 0.047, 0.028)
    for (let i = -1; i <= 1; i++)
      ball(jar, i ? gold : ink, 0.017 * i, -0.113, 0.078, 0.013, 0.018, 0.009)
    bake(jar)
    const stream = disk(g, honey, 0, 0, 0, 0.014, 1)
    const swirl = ring(dish, honey, 0.079, 0.012)
    swirl.position.y = 0.067
    swirl.rotation.x = Math.PI / 2
    const spoon = group(g)
    ball(spoon, silver, 0, 0, 0, 0.056, 0.022, 0.04)
    box(spoon, silver, 0.105, 0.027, 0, 0.211, 0.015, 0.022).rotation.z = 0.26
    bake(spoon)
    const oats = ball(spoon, '#ffe2aa', 0, 0.022, 0, 1)
    const sparkle = sparkles(g, 6)
    return (p, e) => {
      const pour = ease(p, 0.08, 0.18) - ease(p, 0.29, 0.36)
      const swap = ease(p, 0.32, 0.4)
      const t = travel(p, 0.4, 0.71) * 2
      const lift = ease(t % 1, 0.06, 0.49) - ease(t % 1, 0.7, 1)
      const rub = ease(p, 0.695, 0.75),
        angle = tau * p * 12
      dish.position.set(-0.092 - 0.19 * rub, 0.158, 0.312 - 0.16 * rub)
      dish.scale.setScalar(1 - rub)
      filling.scale.setScalar(1 - 0.43 * Math.floor(t + 0.39))
      hands.left.copy(dish.position)
      hands.left.x -= 0.139 * (1 - rub)
      jar.position.set(0.231 - 0.172 * pour, 0.385, 0.356)
      jar.rotation.z = 2.55 * pour
      jar.scale.setScalar(1 - swap)
      const length = 0.179 * (ease(p, 0.15, 0.2) - ease(p, 0.27, 0.31))
      stream.visible = length > 0
      stream.position.set(jar.position.x - 0.022, jar.position.y - length / 2, 0.35)
      stream.rotation.z = -0.24
      stream.scale.y = length
      swirl.scale.setScalar(ease(p, 0.19, 0.29) * (1 - ease(t, 0, 0.52)))
      spoon.position.set(-0.054 * (1 - lift), 0.219 + 0.168 * lift, 0.36 - 0.14 * lift)
      spoon.scale.setScalar(swap * (1 - rub))
      oats.scale.set(0.045, 0.024, 0.033).multiplyScalar(1 - ease(t % 1, 0.48, 0.63))
      hands.right.set(jar.position.x + 0.119, 0.297 + 0.157 * pour, 0.401)
      hands.right.lerp(spoon.position, swap)
      hands.right.x += swap * 0.177
      hands.right.y += swap * 0.048
      hands.right.x += rub * (0.065 * sin(angle) - hands.right.x)
      hands.right.y += rub * (0.205 + 0.05 * Math.cos(angle) - hands.right.y)
      hands.right.z += rub * (0.144 - hands.right.z)
      sparkle((p - 0.7) / 0.3, 0, 0.58, 0.12, 0.46)
      return {
        ...hands,
        hx: 0.22 * e * (1 - rub) - 0.17 * lift - 0.21 * rub * e,
        hz: 0.125 * rub * e,
        mouth: lift > 0.64 ? 'round' : 'grin',
        eyesClosed: rub > 0.4,
        mood: 'happy',
      }
    }
  },
}
