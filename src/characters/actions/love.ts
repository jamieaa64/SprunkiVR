import * as T from 'three'
import { ball, bake, group } from '../../arcade/common'
import { heartbeats, loveDuration } from './clips.mjs'

const { sin, cos, PI } = Math
const ease = T.MathUtils.smoothstep

// A small thump followed by a much bigger one. Hold the last beat out
// for a moment before the heart springs back into the performer's arms.
export function heartbeat(t: number) {
  let pulse = 0
  for (let i = 0; i < heartbeats.length; i++) {
    const age = t - heartbeats[i]
    const first = ease(age, 0, 0.109) - ease(age, 0.109, 0.262)
    const last = i === heartbeats.length - 1
    const second = ease(age, 0.265, 0.437) - (last ? ease(age, 0.856, 1.238) : ease(age, 0.491, 0.839))
    pulse += (0.46 + 0.18 * i) * (first * 0.49 + second)
  }
  return pulse
}

export function cartoonHeart(g: T.Group) {
  const heart = group(g)
  const shape = new T.Shape()
  shape.moveTo(0, 0.46)
  shape.bezierCurveTo(-0.42, 1.24, -1.37, 0.58, -0.79, -0.16)
  shape.quadraticCurveTo(-0.61, -0.42, 0, -0.93)
  shape.quadraticCurveTo(0.61, -0.42, 0.79, -0.16)
  shape.bezierCurveTo(1.37, 0.58, 0.42, 1.24, 0, 0.46)
  const form = new T.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelThickness: 0.15,
    bevelSize: 0.09,
    bevelSegments: 4,
    curveSegments: 16,
  })
  for (const front of [false, true]) {
    const shell = new T.Mesh(form, new T.MeshLambertMaterial({ color: front ? '#ff204e' : '#9c1048' }))
    shell.position.z = front ? -0.017 : -0.175
    shell.scale.setScalar(front ? 0.936 : 1.03)
    heart.add(shell)
  }
  ball(heart, '#fff6f6', -0.51, 0.434, 0.297, 0.203, 0.095, 0.032).rotation.z = 0.61
  ball(heart, '#ffb5c8', -0.665, 0.198, 0.295, 0.065)
  return bake(heart)
}

export function lovestruck(root: T.Group) {
  const pupil = cartoonHeart(root)
  const other = pupil.clone()
  root.add(other)
  for (const [i, eye] of [pupil, other].entries()) {
    const side = i ? 1 : -1
    eye.position.set(side * 0.095, 0.003, 0.207)
    eye.rotation.y = side * 0.38
    ball(root, '#ff6282', side * 0.128, -0.071, 0.148, 0.037, 0.015, 0.015).rotation.y = side * 0.64
  }
  return (p: number, e: number) => {
    root.visible = e > 0.44
    root.scale.setScalar(1)
    const size = (0.034 + 0.022 * heartbeat(p * loveDuration)) * e
    pupil.scale.setScalar(size)
    other.scale.setScalar(size)
  }
}

export function heartSpring(root: T.Group) {
  const heart = cartoonHeart(root)
  const coil = group(root, 0, 0.238, 0.057)
  const points = Array.from({ length: 81 }, (_, i) => {
    const u = i / 80
    const angle = 8 * PI * u
    return new T.Vector3(0.039 * cos(angle), 0.039 * sin(angle), 0.36 * u)
  })
  const spring = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(points), 96, 0.009, 7),
    new T.MeshLambertMaterial({ color: '#d62055' }),
  )
  coil.add(spring)
  const rays = group(root)
  for (const s of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      const angle = j * 0.52
      ball(
        rays,
        '#ffbf1a',
        s * 1.36 * cos(angle),
        1.36 * sin(angle),
        0,
        0.207,
        0.055,
        0.055,
      ).rotation.z = s * angle
    }
  }
  bake(rays)
  return (p: number, e: number) => {
    const t = p * loveDuration
    const pulse = heartbeat(t)
    const lift = 0.174 * pulse
    root.scale.setScalar(1)
    const length = 0.049 + 0.381 * pulse
    coil.rotation.x = -lift
    coil.visible = pulse > 0.012
    spring.scale.z = length / 0.36
    heart.position.set(0, coil.position.y + sin(lift) * length, coil.position.z + cos(lift) * length)
    heart.rotation.set(-0.142, -0.688 * e, -0.09 * pulse)
    heart.scale.setScalar(e * (0.048 + 0.122 * pulse))
    rays.position.copy(heart.position)
    rays.rotation.copy(heart.rotation)
    rays.visible = pulse > 0.33
    rays.scale.setScalar(heart.scale.x * ease(pulse, 0.33, 0.52))
  }
}
