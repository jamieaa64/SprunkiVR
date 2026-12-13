import * as T from 'three'
import { shape } from './meadow'
import { costume } from './choreography.mjs'

const ink = '#181523'
const eyeWhite = '#fffefa'
const cap = (angle: number) => new T.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, angle)
const iris = cap(0.73)
const white = cap(1.21)
const center = cap(0.39)
const lid = cap(Math.PI / 2)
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

// All facial parts sit on the 3D head. The lids rotate around the eyeballs,
// so the closed and half-closed poses also read correctly from the side.
function eye(head: T.Group, index: number, side: number, color: string) {
  const pivot = new T.Group()
  head.add(pivot)
  pivot.position.set(side * 0.085, 0.003, 0.16)
  pivot.rotation.y = side * 0.385
  pivot.scale.set(0.076, 0.076, 0.041)
  shape(pivot, ink, 0, 0, 0, 1)
  function layer(paint: string, radius: number, geometry: T.BufferGeometry) {
    const mesh = shape(pivot, paint, 0, 0, 0, radius, radius, radius, geometry)
    mesh.rotation.x = Math.PI / 2
    return mesh
  }
  layer(eyeWhite, 1.008, white)
  const pupil = layer(ink, 1.016, iris)
  if (index === 17) layer(eyeWhite, 1.024, cap(0.5))
  if (index === 7) pupil.position.x = side * 0.17
  if (index === 9 && side === 1) pupil.geometry = cap(0.44)
  if (index === 6) layer(eyeWhite, 1.024, center)
  const topEdge = layer(ink, 1.035, lid)
  const upper = layer(index === 6 ? ink : color, 1.043, lid)
  const lower = index === 6 ? layer(ink, 1.053, lid) : null
  const brow = shape(head, ink, side * 0.079, 0.099, 0.148, 1, 1, 1, arch)
  brow.rotation.order = 'YXZ'
  brow.rotation.set(-0.55, side * 0.45, side * 0.07)
  return (angle: number, browHeight: number, squint: boolean) => {
    topEdge.rotation.x = angle + 0.055
    upper.rotation.x = angle
    if (lower) {
      lower.visible = squint
      lower.rotation.x = Math.PI - 0.18
    }
    brow.position.y = 0.099 + browHeight
    brow.position.z = 0.148 - browHeight * 0.7
  }
}

function mouth(head: T.Group) {
  const pivot = new T.Group()
  head.add(pivot)
  pivot.position.set(0, -0.108, 0.163)
  pivot.rotation.x = 0.59
  const oval = shape(pivot, ink, 0, 0, 0, 0.023, 0.03, 0.009)
  const flat = shape(pivot, ink, 0, 0, 0, 1, 1, 1, line)
  flat.rotation.z = Math.PI / 2
  const closed = shape(pivot, ink, 0, 0, 0, 1, 1, 1, smile)
  const open = shape(pivot, ink, 0, 0, 0, 1, 1, 1, wedge)
  return (pose: 'round' | 'line' | 'smile' | 'grin', width = 1, height = 1) => {
    oval.visible = pose === 'round'
    flat.visible = pose === 'line'
    closed.visible = pose === 'smile'
    open.visible = pose === 'grin'
    pivot.scale.set(width, height, 1)
  }
}

export function expression(head: T.Group, n: number, color: string, ears: T.Group[]) {
  const eyes = [eye(head, n, -1, color), eye(head, n, 1, color)]
  const lips = mouth(head)
  function lids(angle: number, brow = 0, squint = false) {
    for (const setEye of eyes) setEye(angle, brow, squint)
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
    lids([-0.76, 0, -0.75, -Math.PI / 2, -0.62, Math.PI / 2][frame], rise * 0.014)
    if (frame === 0) lips('smile')
    else if (frame === 1) lips('round', 0.9, 0.95)
    else if (frame === 5) lips('round', 0.69, 0.74)
    else lips('grin', frame === 4 ? 1.14 : 1, frame === 3 ? 1.13 : frame === 4 ? 0.74 : 1)
  }
  const index = [1, 6, 14].indexOf(n)
  const pose = [kick, bass, melody][index]
  const teeth = n === 9 ? shape(head, eyeWhite, 0, -0.105, 0.17, 0.097, 0.042, 0.014) : null
  return (
    seconds: number,
    original: boolean,
    xr: boolean,
    energy: number,
    walker?: { talking: boolean; kiss: number },
  ) => {
    head.rotation.x = xr ? 0.06 : -0.248
    if (walker) {
      head.position.set(0, 0.426, 0)
      head.rotation.set(-0.18, 0, 0)
      if (teeth) teeth.visible = false
      for (const ear of ears) ear.rotation.z = -Math.sign(ear.position.x) * 0.69
      lids(walker.kiss > 0.4 ? 1.57 : -0.94)
      if (walker.kiss > 0.4) lips('round', 0.69, 0.64)
      else if (walker.talking) lips('grin', 1, 0.72 + 0.27 * Math.sin(performance.now() * 0.021))
      else lips('smile')
      return
    }
    if (pose) {
      pose(seconds < 0 ? 0 : costume(index, seconds, original))
      return
    }
    const a = energy
    head.position.y = 0.426
    const wide = [3, 7, 9, 17, 18].includes(n) || (n === 10 && a > 0.55) || (n === 19 && a > 0.44)
    lids(wide ? -1.28 : n === 12 && a > 0.64 ? 1.56 : 0.04 - a * 0.31, a * 0.009)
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
