import * as T from 'three'
import type { Walker } from './day'
import { eyes } from './eyes'
import { shape } from '../shape'
import { costume } from './choreography.mjs'

const ink = '#181523'
const eyeWhite = '#fffefa'
const line = new T.CapsuleGeometry(0.0038, 0.095, 4, 12)
const smile = new T.TubeGeometry(
  new T.QuadraticBezierCurve3(
    new T.Vector3(-0.04, 0.008, 0),
    new T.Vector3(0, -0.018, 0.006),
    new T.Vector3(0.04, 0.008, 0),
  ),
  12,
  0.0038,
  6,
  false,
)
const arch = new T.TubeGeometry(
  new T.QuadraticBezierCurve3(
    new T.Vector3(-0.036, 0, 0),
    new T.Vector3(0, 0.022, 0.01),
    new T.Vector3(0.036, 0, 0),
  ),
  12,
  0.003,
  6,
  false,
)
const grin = new T.Shape()
grin.moveTo(-0.044, 0.03)
grin.quadraticCurveTo(0, 0.014, 0.044, 0.03)
grin.quadraticCurveTo(0.015, -0.03, 0, -0.03)
grin.quadraticCurveTo(-0.015, -0.03, -0.044, 0.03)
const wedge = new T.ExtrudeGeometry(grin, {
  depth: 0.005,
  bevelSize: 0.002,
  bevelThickness: 0.002,
  bevelSegments: 2,
})

function eyebrow(head: T.Group, side: number, n: number) {
  const brow = shape(head, ink, side * 0.079, 0.099, 0.152, 1, 1, 1, arch)
  brow.rotation.order = 'YXZ'
  brow.rotation.set(-0.55, side * 0.45, side * 0.07)
  if (n === 2) {
    brow.rotation.z = side * 0.28
    brow.scale.x = 1.33
  }
  if (n === 9) brow.visible = false
  let previous: Walker['mood']
  return (browHeight: number, mood?: Walker['mood']) => {
    if (previous !== mood) {
      previous = mood
      const slope = mood === 'angry' ? 0.69 : mood === 'sad' ? -0.55 : mood === 'scared' ? -0.31 : 0.07
      brow.rotation.z = side * slope
      brow.scale.set(mood ? 1.46 : 1, mood === 'angry' ? 2.86 : mood ? 1.76 : 1, 1)
    }
    brow.position.y = 0.099 + browHeight
    brow.position.z = mood ? 0.186 - browHeight * 0.6 : 0.152 - browHeight * 0.7
  }
}

function mouth(head: T.Group, n: number) {
  const pivot = new T.Group()
  head.add(pivot)
  pivot.position.set(0, -0.122, 0.154)
  pivot.rotation.x = 0.59
  const oval = shape(pivot, ink, 0, 0, 0, 0.023, 0.03, 0.009)
  const flat = shape(pivot, ink, 0, 0, 0, 1, 1, 1, line)
  flat.rotation.z = Math.PI / 2 + (n === 9 ? 0.1 : 0)
  const closed = shape(pivot, ink, 0, 0, 0, 1, 1, 1, smile)
  const open = shape(pivot, ink, 0, 0, 0, 1, 1, 1, wedge)
  let frowning = false
  return (pose: NonNullable<Walker['mouth']>, width = 1, height = 1) => {
    oval.visible = pose === 'round'
    flat.visible = pose === 'line'
    closed.visible = pose === 'smile' || pose === 'frown'
    if (frowning !== (pose === 'frown')) {
      frowning = pose === 'frown'
      closed.rotation.z = frowning ? Math.PI : 0
      closed.scale.y = frowning ? 2.15 : 1
    }
    open.visible = pose === 'grin'
    pivot.scale.set(width, height, 1)
  }
}

export function expression(head: T.Group, n: number, color: string, ears: T.Group[]) {
  const pair = eyes(head, n, color)
  const brows = [eyebrow(head, -1, n), eyebrow(head, 1, n)]
  const lips = mouth(head, n)
  function lids(angle: number, brow = 0, squint = false, mood?: Walker['mood']) {
    pair.pose(angle, squint, mood === 'scared')
    for (const setBrow of brows) setBrow(brow, mood)
  }
  // Each function translates one performer's Phase 1 costume into a pose.
  function kick(frame: number) {
    const down = [0, -0.36, -0.58, 1, 0.63, 0.32, 0.1][frame]
    head.position.y = 0.426 - 0.045 * down
    head.rotation.x += 0.17 * down
    lids(0.01 + down * 0.15, 0.024 * down)
    if (frame === 0) lips('smile')
    else if (frame < 3) lips('line')
    else lips('round', [1, 1, 1.12, 1.56][frame - 3], [1.11, 0.92, 0.66, 0.36][frame - 3])
  }
  function bass(frame: number) {
    const low = frame >= 6 && frame <= 9
    const closed = frame === 6 || frame === 7
    const squint = frame >= 10
    const shake = frame === 0 ? 0 : frame % 2 ? -1 : 1
    head.position.x = shake * (closed ? 0.009 : low || squint ? 0.006 : 0.003)
    head.position.y = 0.426 - (closed ? 0.047 : low ? 0.025 : squint ? 0.013 : 0)
    head.rotation.x += closed ? 0.12 : low ? 0.06 : 0
    for (const ear of ears) ear.rotation.z = -Math.sign(ear.position.x) * (low ? 0.33 : 0.69)
    lids(closed ? Math.PI / 2 : low ? 0.19 : 0, low ? -0.006 : 0, squint)
    lips('line', frame === 0 ? 0.76 : closed ? 1.46 : low ? 1.3 : 1)
  }
  function melody(frame: number) {
    const rise = [0, -0.55, 0.1, 1, -0.18, -1][frame]
    head.position.y = 0.426 + rise * 0.035
    head.rotation.x -= rise * 0.12
    lids([-0.57, 0, -0.75, -Math.PI / 2, -0.62, Math.PI / 2][frame], rise * 0.014)
    if (frame === 0) lips('smile')
    else if (frame === 1) lips('round', 0.9, 0.95)
    else if (frame === 5) lips('round', 0.69, 0.74)
    else lips('grin', frame === 4 ? 1.14 : 1, frame === 3 ? 1.13 : frame === 4 ? 0.74 : 1)
  }
  const index = [1, 6, 14].indexOf(n)
  const pose = [kick, bass, melody][index]
  // Keep the same neutral expression on stage and on silent walkers.
  const resting = [7, 9].includes(n) ? -1.56 : [3, 14, 17, 18].includes(n) ? -0.57 : n === 15 ? -0.32 : 0
  const neutral = () => {
    if (n === 17) lips('smile', 1.84, 1.44)
    else if ([1, 5, 14, 18].includes(n)) lips('smile', n === 5 ? 1.24 : 1)
    else lips('line', n === 9 ? 1.74 : 0.79)
  }
  const teeth = n === 9 ? shape(head, eyeWhite, 0, -0.105, 0.17, 0.097, 0.042, 0.014) : null
  return (seconds: number, original: boolean, xr: boolean, energy: number, walker?: Walker) => {
    head.rotation.x = xr ? 0.06 : -0.248
    if (walker) {
      head.position.set(0, 0.426, 0)
      head.rotation.set(-0.18, 0, 0)
      if (teeth) teeth.visible = false
      for (const ear of ears) ear.rotation.z = -Math.sign(ear.position.x) * 0.69
      const mood = walker.mood
      const open =
        mood === 'angry'
          ? -0.34
          : mood === 'sad'
            ? -0.6
            : mood === 'scared'
              ? -1.45
              : walker.talking || walker.mouth || mood
                ? -0.94
                : resting
      const rise = mood === 'angry' ? -0.049 : mood === 'scared' ? 0.016 : mood === 'sad' ? -0.018 : 0
      lids(walker.eyesClosed || walker.kiss > 0.4 ? 1.57 : open, rise, false, mood)
      if (walker.mouth) lips(walker.mouth, mood === 'happy' ? 1.28 : 1)
      else if (walker.kiss > 0.4) lips('round', 0.69, 0.64)
      else if (walker.talking) lips('grin', 1, 0.72 + 0.27 * Math.sin(performance.now() * 0.021))
      else neutral()
      return
    }
    if (pose) {
      pose(seconds < 0 ? 0 : costume(index, seconds, original))
      return
    }
    const a = energy
    head.position.y = 0.426
    if (seconds < 0 || a <= 0.05) {
      if (teeth) teeth.visible = false
      lids(resting)
      neutral()
      return
    }
    const wide = [3, 7, 9, 17, 18].includes(n) || (n === 10 && a > 0.55) || (n === 19 && a > 0.44)
    lids(wide ? -1.28 : n === 12 && a > 0.64 ? 1.56 : Math.min(resting, 0.04 - a * 0.31), a * 0.009)
    if (teeth) {
      const clench = seconds >= 0 && seconds % 9.6 < 0.24
      teeth.visible = clench
      lips(
        clench ? 'round' : a > 0.24 ? 'grin' : 'line',
        clench ? 4.65 : 1.13,
        clench ? 1.73 : 0.63 + a * 0.3,
      )
    } else if ([5, 10, 17, 18].includes(n)) lips(a > 0.2 ? 'grin' : 'smile', 0.95, 0.4 + a * 0.85)
    else if (n === 2 || n === 3) lips(a > 0.24 ? 'round' : 'line', 1.32, 0.35 + a * 0.46)
    else lips(a > 0.09 ? 'round' : 'line', n === 15 ? 0.54 : 0.87, 0.45 + a * 0.82)
  }
}
