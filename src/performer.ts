import * as T from 'three'
import { nightFigure } from './phase'
import { shadow, shape, finishes } from './meadow'
import { makeTile } from './tile'
import { expression } from './face'

import { black, cast, synthCast } from './cast.mjs'
import { costumeParts } from './models'
const ink = '#222036'

type PerformanceFrame = { dt: number; seconds: number; xr: boolean; original: boolean; night: boolean }

export function performer(scene: T.Scene, index: number, local: boolean) {
  const { number: n, name, part, color: tileColor } = (local ? cast : synthCast)[index] ?? black
  const color = n === 5 ? '#4dff5b' : tileColor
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
  if (![11, 13, 16].includes(n)) shape(body, color, 0, 0, 0, 1, 1, 1, base)
  if (![13, 16].includes(n)) shape(head, color, 0, 0, 0, 0.204, 0.196, 0.192)
  const ears: T.Group[] = []
  const features = new T.Group()
  head.add(features)
  for (const side of [-1, 1]) {
    if (n === 1) {
      shape(features, ink, side * 0.194, 0, 0, 0.048, 0.103, 0.092)
      shape(features, '#53506a', side * 0.218, 0.004, 0, 0.039, 0.083, 0.076)
      shape(features, '#ffa334', side * 0.245, 0.004, 0, 0.017, 0.051, 0.053)
    }
    if (n === 6) {
      const ear = new T.Group()
      features.add(ear)
      ear.position.set(side * 0.128, 0.104, 0)
      ears.push(ear)
      const tip = new T.ConeGeometry(0.085, 0.212, 24)
      shape(ear, '#686678', 0, 0.047, 0, 1, 1, 1, tip)
      shape(ear, '#4d495f', 0, 0.047, 0.035, 0.57, 0.63, 0.58, tip)
    }
    if (local && (n === 1 || n === 14)) {
      const spread = n === 1 ? 0.66 : 0.09
      const x = n === 1 ? 0.162 : 0.158
      const y = n === 1 ? 0.205 : 0.227
      shape(features, color, side * x, y, 0, 0.012, 0.089, 0.012).rotation.z = -side * spread
      shape(
        features,
        color,
        side * (x + 0.085 * Math.sin(spread)),
        y + 0.085 * Math.cos(spread),
        0,
        0.049,
      )
      if (n === 14) {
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
    if (!local && n === 14) {
      shape(features, '#ffb230', side * 0.191, 0, 0.003, 0.049, 0.086, 0.069)
      shape(features, '#ff9e4a', side * 0.108, -0.065, 0.152, 0.026, 0.014, 0.009)
    }
  }
  if (n === 1) shape(head, ink, 0, 0.003, 0, 1, 1, 1, new T.TorusGeometry(0.204, 0.017, 10, 36, Math.PI))
  if (local && (n === 1 || n === 14)) {
    for (const x of [-0.03, 0.02]) {
      const tuft = shape(
        head,
        color,
        x,
        n === 1 ? 0.159 : 0.177,
        0.101,
        1,
        1,
        1,
        new T.ConeGeometry(0.031, 0.087, 12),
      )
      tuft.rotation.z = n === 1 ? -2.35 : -0.86
    }
  }
  const pose = [4, 8, 11, 13, 16, 20].includes(n) ? null : expression(head, n, color, ears)
  const accessories = costumeParts(body, head, n, color)
  if (!local && n === 14) {
    for (let i = -1; i <= 1; i++)
      shape(features, '#77ba42', i * 0.04, 0.207, 0, 0.036, 0.085, 0.036).rotation.z = -i * 0.79
  }
  const bench = new T.Group()
  scene.add(bench)
  const { paint, setNight } = finishes()
  paint(
    shape(bench, '#438d5a', 0, -0.16, 0, 0.276, 0.28, 0.276, new T.CylinderGeometry(1, 1, 1, 48)),
    '#2f1b35',
  )
  paint(
    shape(bench, '#fff7d7', 0, -0.016, 0, 0.304, 0.048, 0.304, new T.CylinderGeometry(1, 1, 1, 48)),
    '#c04261',
    '#720f1b',
  )
  const pad = shape(bench, tileColor, 0, 0.004, 0, 0.28, 0.024, 0.28)
  const tile = makeTile(root, bench, index, local, tileColor)
  const contact = shadow(bench, 0, 0.031, 0, 0.49, 0.41)
  shadow(bench, 0, -0.071, 0, 0.9, 0.76)
  const label = document.createElement('button')
  label.className = 'name'
  label.textContent = name
  label.style.setProperty('--color', tileColor)
  label.title = name + ' · ' + part
  document.querySelector('#names')!.append(label)

  let other: ReturnType<typeof nightFigure> | undefined
  let onStage = false
  let sinceChange = Infinity
  function animate(
    frame: PerformanceFrame,
    active: boolean,
    focus: boolean,
    held: boolean,
    waiting: boolean,
    energy: number,
    walker?: { talking: boolean; kiss: number },
  ) {
    if (active !== onStage) {
      onStage = active
      sinceChange = 0
    }
    const progress = Math.min(1, sinceChange / 0.32)
    sinceChange += frame.dt
    pad.visible = !active
    contact.visible = !held
    if (label.classList.contains('waiting') !== waiting) label.classList.toggle('waiting', waiting)
    tile(active, held, focus, progress, waiting)
    if (other) other.root.visible = false
    body.visible = active
    if (!active) return

    // Lift from the pad with a brief overshoot. A move between two slots
    // leaves the voice running and never replays this entrance.
    const u = Math.max(0, (progress - 0.12) / 0.88) - 1
    const grow = 1 + 2.7 * u * u * u + 1.7 * u * u
    body.scale.setScalar(Math.max(0.001, grow))
    body.position.y = Math.sin(progress * Math.PI) * 0.055 + (focus && !held ? 0.014 : 0)
    const time = waiting || walker ? -1 : frame.seconds
    const amplitude = waiting || walker ? 0 : energy
    if (frame.night) {
      if (!other) {
        other = nightFigure(index)
        root.add(other.root)
      }
      other.animate(time, amplitude, frame.xr ? -0.22 : -0.34, walker?.talking)
      body.visible = false
      other.root.visible = true
      other.root.position.y = body.position.y
      other.root.scale.copy(body.scale)
      return
    }
    head.rotation.x = frame.xr ? 0.06 : -0.248
    pose?.(time, frame.original, frame.xr, amplitude, walker)
    accessories(time, amplitude)
    if (!walker) head.rotation.x -= 0.14
    if (walker?.talking) head.rotation.z = 0.095 * Math.sin(performance.now() * 0.014)
    else if (walker && [1, 6, 14].includes(n)) head.rotation.z = walker.kiss * 0.13
    if (!walker && [1, 6, 14].includes(n)) head.rotation.z = 0
  }
  function portrait(seconds: number, roaming = false) {
    pose?.(seconds, local, true, 0.7, roaming ? { talking: false, kiss: 0 } : undefined)
    accessories(seconds, 0.7)
    head.rotation.x = 0
    const copy = body.clone()
    copy.visible = true
    return copy
  }
  return { root, bench, label, animate, name, portrait, setNight }
}
