import * as T from 'three'
import { ball, group, bake } from '../../arcade/common'
import { energeticDuration, lapTimes } from './clips.mjs'
import { star } from './festive'

const { sin, cos, PI, floor } = Math
const { smoothstep: ease, clamp } = T.MathUtils
const tau = 2 * PI
const radius = 0.264
const lastLap = lapTimes.length - 1

// Run tangent to each lap. Eight alternating footfalls per lap also drive
// the puffs and sound cues, so they speed up with the performer.
function laps(t: number) {
  let turns = 0
  for (let i = 0; i < lastLap; i++)
    turns += clamp((t - lapTimes[i]) / (lapTimes[i + 1] - lapTimes[i]), 0, 1)
  return turns
}

const racing = (t: number) => ease(t, 0.27, 0.64) - ease(t, 3.97, 4.31)
const dizzy = (t: number) => ease(t, 4.09, 4.42) - ease(t, 6.91, 7.24)
const topple = (t: number) => ease(t, 5.72, 6.17) - ease(t, 6.95, 7.45)

export function racePose(t: number) {
  const angle = tau * laps(t)
  const pace = racing(t)
  const r = radius * (ease(t, 0.04, 0.46) - ease(t, 3.92, 4.26))
  const step = sin(angle * 4) * pace
  const wobble = sin((t - lapTimes[lastLap]) * 7.6) * dizzy(t) * (1 - ease(t, 5.65, 6.09))
  const down = topple(t)
  const rebound = sin(PI * ease(t, 6.17, 6.42))
  const hop = sin(PI * ease(t, 6.95, 7.52))
  const start = sin(PI * ease(t, 0.06, lapTimes[0]))
  // The hips arc over the planted shoe before the shoulder lands.
  const tip = 0.015 * Math.abs(wobble) + 0.07 * sin(PI * down) - 0.194 * down
  return {
    angle,
    pace,
    step,
    wobble,
    down,
    x: -r * cos(angle) - 0.076 * wobble - 0.068 * down,
    y: 0.068 * start + 0.043 * Math.abs(step) + tip + 0.054 * rebound + 0.106 * hop,
    z: r * sin(angle),
    tilt: -0.152 * pace + 0.35 * wobble + 1.42 * down - 0.114 * rebound,
  }
}

// Turn the spirals in opposite directions on two solid white eyepieces.
export function spiralEyes(root: T.Group) {
  const points = Array.from({ length: 55 }, (_, i) => {
    const angle = (i / 54) * tau * 1.81
    const r = 0.004 + i * 0.001
    return new T.Vector3(r * cos(angle), r * sin(angle), 0)
  })
  const curl = new T.TubeGeometry(new T.CatmullRomCurve3(points), 60, 0.008, 6)
  const ink = new T.MeshLambertMaterial({ color: '#301e55' })
  const eyes = [-1, 1].map((side) => {
    const socket = group(root, side * 0.085, 0.003, 0.16)
    socket.rotation.y = side * 0.385
    const eye = group(socket, 0, 0, 0.042)
    ball(eye, '#301e55', 0, 0, -0.009, 0.086, 0.086, 0.024)
    ball(eye, '#fffbe6', 0, 0, 0.001, 0.077, 0.077, 0.02)
    const spiral = new T.Mesh(curl, ink)
    spiral.position.z = 0.024
    eye.add(spiral)
    return { side, eye: bake(eye) }
  })
  return (p: number) => {
    const t = p * energeticDuration
    root.visible = dizzy(t) > 0.1
    root.scale.setScalar(1)
    for (const { side, eye } of eyes) eye.rotation.z = side * t * 8
  }
}

export function raceEffects(root: T.Group) {
  const dust = Array.from({ length: 5 }, () => ball(root, '#fff3d6', 0, 0, 0, 1))
  const trail = group(root)
  for (const side of [-1, 1]) {
    const arc = new T.Mesh(
      new T.TorusGeometry(radius + 0.047 * side, 0.009, 6, 24, side > 0 ? 1.66 : 1.22),
      new T.MeshLambertMaterial({ color: side > 0 ? '#ffcf34' : '#fffbe6' }),
    )
    arc.rotation.set(-PI / 2, 0, PI - 0.53 - arc.geometry.parameters.arc)
    arc.position.y = 0.104 + side * 0.041
    trail.add(arc)
  }
  bake(trail)
  const ring = group(root)
  const stars = Array.from({ length: 5 }, () => star(ring, 0, 0, 0, 0.054))
  return (p: number) => {
    const t = p * energeticDuration
    const turns = laps(t)
    root.scale.setScalar(1)
    trail.visible = racing(t) > 0.3
    trail.rotation.y = turns * tau
    const steps = turns * 8 + Math.max(0, t - lapTimes[lastLap]) * 8
    dust.forEach((puff, i) => {
      const index = floor((steps - i) / dust.length) * dust.length + i
      const f = (steps - index) / dust.length
      puff.visible = index >= 0 && index < 8 * lastLap
      if (!puff.visible) return
      const angle = (index * tau) / 8
      const r = radius + 0.055 * (index % 2 ? 1 : -1)
      puff.position.set(-r * cos(angle), 0.018 + 0.068 * f, r * sin(angle))
      puff.scale.setScalar(0.046 * sin(PI * Math.sqrt(f)))
    })
    const down = topple(t)
    ring.visible = dizzy(t) > 0
    ring.position.set(-0.192 * down, 0.955 - 0.393 * down, 0)
    ring.scale.setScalar(dizzy(t))
    stars.forEach((spark, i) => {
      const a = (i / stars.length) * tau + t * 5.7
      spark.position.set(0.258 * cos(a), 0.053 * sin(a + t), 0.25 * sin(a))
      spark.rotation.z = 2 * a
    })
  }
}
