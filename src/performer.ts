import * as T from 'three'
import { shadow, shape } from './meadow'
import { makeTile } from './tile'
import { expression } from './face'

export const colors = ['#ff821b', '#85849b', '#ffdc18']
const ink = '#222036'

type PerformanceFrame = { dt: number; seconds: number; xr: boolean; original: boolean }

export function performer(scene: T.Scene, index: number, local: boolean) {
  const color = colors[index]
  const root = new T.Group()
  scene.add(root)
  const body = new T.Group()
  root.add(body)
  body.visible = false
  const head = new T.Group()
  head.position.y = 0.426
  body.add(head)
  const base = new T.LatheGeometry(
    [
      new T.Vector2(0, 0),
      new T.Vector2(0.108, 0),
      new T.Vector2(0.116, 0.013),
      new T.Vector2(0.115, 0.035),
      new T.Vector2(0.079, 0.262),
      new T.Vector2(0.083, 0.32),
      new T.Vector2(0, 0.32),
    ],
    36,
  )
  shape(body, color, 0, 0, 0, 1, 1, 1, base)
  shape(head, color, 0, 0, 0, 0.204, 0.196, 0.192)
  const ears: T.Group[] = []
  const features = new T.Group()
  head.add(features)
  for (const side of [-1, 1]) {
    if (index === 0) {
      shape(features, ink, side * 0.194, 0, 0, 0.048, 0.103, 0.092)
      shape(features, '#53506a', side * 0.218, 0.004, 0, 0.039, 0.083, 0.076)
      shape(features, '#ffa334', side * 0.245, 0.004, 0, 0.017, 0.051, 0.053)
    }
    if (index === 1) {
      const ear = new T.Group()
      features.add(ear)
      ear.position.set(side * 0.128, 0.104, 0)
      ears.push(ear)
      const tip = new T.ConeGeometry(0.085, 0.212, 24)
      shape(ear, '#686678', 0, 0.047, 0, 1, 1, 1, tip)
      shape(ear, '#4d495f', 0, 0.047, 0.035, 0.57, 0.63, 0.58, tip)
    }
    if (local && index !== 1) {
      const spread = index === 0 ? 0.66 : 0.09
      const x = index === 0 ? 0.162 : 0.158
      const y = index === 0 ? 0.205 : 0.227
      shape(features, color, side * x, y, 0, 0.012, 0.089, 0.012).rotation.z = -side * spread
      shape(
        features,
        color,
        side * (x + 0.085 * Math.sin(spread)),
        y + 0.085 * Math.cos(spread),
        0,
        0.049,
      )
      if (index === 2) {
        shape(
          features,
          color,
          side * 0.195,
          -0.013,
          0,
          1,
          1,
          1,
          new T.ConeGeometry(0.067, 0.137, 24),
        ).rotation.z = (-side * Math.PI) / 2
      }
    }
    if (!local && index === 2) {
      shape(features, '#ffb230', side * 0.191, 0, 0.003, 0.049, 0.086, 0.069)
      shape(features, '#ff9e4a', side * 0.108, -0.065, 0.152, 0.026, 0.014, 0.009)
    }
  }
  if (index === 0)
    shape(head, ink, 0, 0.003, 0, 1, 1, 1, new T.TorusGeometry(0.204, 0.017, 10, 36, Math.PI))
  if (local && index !== 1) {
    for (const x of [-0.03, 0.02]) {
      const tuft = shape(
        head,
        color,
        x,
        index === 0 ? 0.159 : 0.177,
        0.101,
        1,
        1,
        1,
        new T.ConeGeometry(0.031, 0.087, 12),
      )
      tuft.rotation.z = index === 0 ? -2.35 : -0.86
    }
  }
  const pose = expression(head, index, color, ears)
  if (!local && index === 2) {
    for (let i = -1; i <= 1; i++)
      shape(features, '#77ba42', i * 0.04, 0.207, 0, 0.036, 0.085, 0.036).rotation.z = -i * 0.79
  }
  const bench = new T.Group()
  scene.add(bench)
  shape(bench, '#438d5a', 0, -0.16, 0, 0.276, 0.28, 0.276, new T.CylinderGeometry(1, 1, 1, 48))
  shape(bench, '#fff7d7', 0, -0.016, 0, 0.304, 0.048, 0.304, new T.CylinderGeometry(1, 1, 1, 48))
  const pad = shape(bench, color, 0, 0.004, 0, 0.28, 0.024, 0.28)
  const tile = makeTile(root, bench, index, local, color)
  const contact = shadow(bench, 0, 0.031, 0, 0.49, 0.41)
  shadow(bench, 0, -0.071, 0, 0.9, 0.76)
  const label = document.createElement('button')
  label.className = 'name'
  const name = (local ? ['Oren', 'Gray', 'Simon'] : ['Boom', 'Dusk', 'Pip'])[index]
  label.textContent = name
  label.style.setProperty('--color', color)
  label.title = name + ' · ' + ['Kick', 'Bass', 'Melody'][index]
  document.querySelector('#names')!.append(label)

  let onStage = false
  let sinceChange = Infinity
  function animate(frame: PerformanceFrame, active: boolean, focus: boolean, held: boolean) {
    if (active !== onStage) {
      onStage = active
      sinceChange = 0
    }
    const progress = Math.min(1, sinceChange / 0.32)
    sinceChange += frame.dt
    contact.visible = !held
    pad.visible = !active
    tile(active, held, focus, progress)
    body.visible = active
    if (!active) return

    // Lift from the pad with a brief overshoot. A move between two slots
    // leaves the voice running and never replays this entrance.
    const u = Math.max(0, (progress - 0.12) / 0.88) - 1
    const grow = 1 + 2.7 * u * u * u + 1.7 * u * u
    body.scale.setScalar(Math.max(0.001, grow))
    body.position.y = Math.sin(progress * Math.PI) * 0.055 + (focus && !held ? 0.014 : 0)
    pose(frame.seconds, frame.original, frame.xr)
  }
  return { root, bench, label, animate, name }
}
