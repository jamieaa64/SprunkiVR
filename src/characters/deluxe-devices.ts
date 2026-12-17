import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { groupShapes, shape } from '../shape'

// Raised, overlapping collars around Roiy's tapered body. The hems follow
// the circumference so the torn edges remain visible from the side in VR.
export function roiyBody(figure: T.Group, night: boolean) {
  const body = new T.Group()
  figure.add(body)
  const red = '#b00000'
  function layer(lo: number, hi: number, extra: number, color: string, teeth = 0) {
    const geo = new T.CylinderGeometry(1, 1, 1, 64, 4)
    const p = geo.attributes.position
    const colors = []
    for (let i = 0; i < p.count; i++) {
      const u = p.getY(i) + 0.5
      const x = p.getX(i),
        z = p.getZ(i)
      const angle = Math.atan2(x, z)
      const fold = night
        ? 26 * Math.abs(Math.sin(angle * 8 + teeth)) + 5 * Math.sin(angle * 4)
        : 13 * x * x
      const y = lo + u * (hi - lo) + (teeth ? fold * (1 - u) : 0)
      const radius = (88 - y * 0.108 + extra) * Math.hypot(x, z)
      const cut =
        night && !extra
          ? Math.max(0, 1 - Math.abs(y - 100) / 36) * Math.max(0, 1 - Math.abs(angle - 1.05) / 0.86)
          : 0
      p.setXYZ(i, x * (radius - 32 * cut), y, z * (radius - 32 * cut))
      const c = new T.Color(color)
      if (night) c.multiplyScalar((0.06 + 0.94 * (1 - u) ** 1.6) * (cut > 0.05 ? 0.16 : 1))
      colors.push(c.r, c.g, c.b)
    }
    geo.computeVertexNormals()
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    shape(body, color, 0, 0, 0, 1, 1, 1, geo)
  }
  layer(0, 350, 0, red)
  if (!night) layer(97, 170, 1, '#8f0000', 1)
  for (const [i, lo] of [132, 195].entries()) {
    if (!night) layer(lo - 5, lo + 22, 4 + i * 5, '#200b18', 1)
    layer(lo, 330, 5 + i * 5, '#e37272', i + 1)
  }
  if (night) {
    for (let j = 0; j < 3; j++) {
      const chip = shape(body, '#861729', 56, 82 + j * 17, 35, 16, 7, 11)
      chip.rotation.z = (j - 1) * 0.27
    }
  } else layer(262, 330, 12, '#bc4546', 1)
  groupShapes(body)
}

// Bake illumination into the curved surface. No per-character lights or
// postprocessing passes are needed, even with seven players on stage.
function glow(parent: T.Group, geo: T.BufferGeometry, paint: (x: number, y: number) => T.Color) {
  const p = geo.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const c = paint(p.getX(i), p.getY(i))
    colors.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const panel = new T.Group()
  panel.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true })))
  parent.add(panel)
  return panel
}

export function microwave(head: T.Group, figure: T.Group, night: boolean, joints: Record<string, T.Object3D>) {
  const shell = '#b99ebd',
    trim = '#62226a',
    cream = '#ffe7dd'
  const cube = new RoundedBoxGeometry(2, 2, 2, 2, 0.1)
  const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    shape(head, c, x, y, z, w, h, d, cube)
  // The bezel is a real opening. Only the back and side walls extend
  // behind the teeth, leaving space to look into the oven at an angle.
  const frame = new T.Shape()
  frame.moveTo(-246, -143)
  for (const [x, y] of [
    [-246, 143],
    [246, 143],
    [246, -143],
  ])
    frame.lineTo(x, y)
  frame.closePath()
  const hole = new T.Path()
  hole.moveTo(-222, -105)
  hole.lineTo(94, -105)
  hole.lineTo(94, 98)
  hole.lineTo(-222, 98)
  hole.closePath()
  frame.holes.push(hole)
  shape(
    head,
    shell,
    0,
    0,
    -94,
    1,
    1,
    1,
    new T.ExtrudeGeometry(frame, { depth: 210, bevelThickness: 4, bevelSize: 4, bevelSegments: 3 }),
  )
  box(shell, 0, 0, -106, 245, 142, 16)
  box('#913697', 0, -148, 0, 53, 11, 38)
  for (const x of [-235, 235]) for (const y of [-133, 133]) ball(trim, x, y, 120, 4, 4, 3)
  box(night ? '#250d2b' : trim, 166, 79, 120, 55, 21, 4)
  box(night ? '#ab92af' : trim, 165, -101, 120, 43, 19, 4)
  function ball(c: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    return shape(head, c, x, y, z, w, h, d)
  }
  if (night) {
    const wall = new T.PlaneGeometry(316, 204, 28, 10)
    const p = wall.attributes.position
    for (let j = 0; j < p.count; j++) p.setZ(j, 173 * (Math.abs(p.getX(j)) / 158) ** 3)
    const oven = glow(head, wall, (x, y) => {
      const c = new T.Color('#341111').lerp(new T.Color('#d82123'), Math.abs(x) / 158)
      return c.lerp(
        new T.Color('#ff0700'),
        Math.min(1, (Math.abs(x) / 145) ** 4 + 0.14 * (y / 102) ** 2),
      )
    })
    oven.position.set(-64, -3, -64)
    joints.oven = oven
    glow(head, new T.PlaneGeometry(82, 110, 12, 16), (x, y) =>
      new T.Color('#ffeaff').lerp(new T.Color('#935598'), Math.min(1, Math.hypot(x, y) / 54)),
    ).position.set(165, -10, 122)
    ball('#aba39c', 166, 79, 124, 20, 11, 5)
    const timer = new T.Group()
    head.add(timer)
    timer.position.set(165, 81, 129)
    shape(timer, '#080409', 0, 0, 0, 11, 10, 4)
    shape(timer, '#fcf5ec', 6, 4, 3, 2, 2, 2)
    groupShapes(timer)
    joints.timer = timer
    // Each tooth has a separate root, lean and length in the source.
    const upper = [
      [-205, 13, 38, 5],
      [-177, 21, 33, -6],
      [-155, 24, 35, 8],
      [-139, 20, 29, -1],
      [-111, 17, 23, -6],
      [-87, 25, 38, 17],
      [-34, 16, 31, -4],
      [-6, 26, 25, 2],
      [13, 22, 30, 6],
      [46, 30, 23, -10],
      [77, 22, 39, 10],
    ]
    const lower = [
      [-204, 20, 39, 9],
      [-188, 20, 34, 11],
      [-156, 33, 31, -12],
      [-129, 14, 28, 0],
      [-102, 24, 28, -1],
      [-78, 22, 17, 0],
      [-48, 27, 27, -9],
      [-20, 19, 26, 6],
      [15, 34, 34, 1],
      [59, 23, 34, 1],
      [74, 19, 28, 0],
    ]
    for (const row of [1, -1]) {
      const teeth = row === 1 ? upper : lower
      const gum = new T.Shape()
      gum.moveTo(-222, row * 106)
      for (const [i, [x, w, h, lean]] of teeth.entries()) {
        const y = row * (row === 1 ? 98 : 103)
        const shift = Math.sin(i * 4 + row) * 7
        gum.lineTo(x, y - row * (11 + shift))
        const tooth = new T.Shape([
          new T.Vector2(x - w / 2, y),
          new T.Vector2(x + lean, y - row * (h + 9 + shift)),
          new T.Vector2(x + w / 2, y),
        ])
        shape(
          head,
          i % 5 === 4 ? '#e4cfc7' : cream,
          0,
          0,
          92 + (i % 3),
          1,
          1,
          1,
          new T.ExtrudeGeometry(tooth, { depth: 16, bevelEnabled: false }),
        )
      }
      gum.lineTo(94, row * 100)
      gum.closePath()
      shape(
        head,
        '#a44848',
        0,
        0,
        110,
        1,
        1,
        1,
        new T.ExtrudeGeometry(gum, { depth: 7, bevelEnabled: false }),
      )
    }
    for (const [x, y] of [
      [-234, 134],
      [44, 141],
      [180, -136],
      [210, -142],
    ]) {
      ball('#ffbaae', x, y, 118, 18, 8, 7).rotation.z = 0.65
    }
    for (const x of [-159, -91, 13, 59]) ball('#b32c41', x, -107, 118, 31, 6, 5)
    const lowerBody = new T.Group()
    figure.add(lowerBody)
    shape(lowerBody, '#ffe6be', 0, 57, 0, 8, 48, 9, cube)
    shape(lowerBody, '#f3a49b', -18, 64, 5, 13, 32, 13)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        shape(lowerBody, '#b7afbf', s * (40 - j * 4), 64 - 17 * j + s * -8, 0, 14, 16, 14)
      for (let j = 0; j < 4; j++)
        shape(lowerBody, '#110919', s * (9 + j * 16), 98, 18, 14, 27 + j * 6, 36)
    }
    groupShapes(lowerBody)
  } else {
    box(trim, 165, -10, 120, 44, 58, 4)
    for (let i = 0; i < 8; i++)
      box('#ffebff', 145 + (i % 2) * 40, 31 - Math.floor(i / 2) * 27, 125, 17, 11, 3)
    box(shell, 165, -101, 124, 37, 14, 3)
    box('#dd83e5', -64, -4, 75, 161, 106, 11)
    for (const x of [-130, 1]) {
      ball('#34273d', x, 15, 89, 59, 58, 12)
      ball('#fffbfb', x, 15, 92, 54, 53, 14)
      const pupil = new T.Group()
      head.add(pupil)
      pupil.position.set(x, 15, 107)
      shape(pupil, '#383339', 0, 0, 0, 28, 28, 6)
      joints[x < 0 ? 'left' : 'right'] = pupil
    }
    const mouth = new T.Group()
    head.add(mouth)
    mouth.position.set(-64, -75, 94)
    shape(mouth, '#362238', 0, 0, 0, 28, 31, 8, cube)
    joints.mouth = mouth
    const glass = new T.Group()
    head.add(glass)
    for (const x of [-134, -3]) {
      const stripe = new T.Mesh(
        new T.PlaneGeometry(29, 220),
        new T.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.47,
          depthWrite: false,
        }),
      )
      stripe.position.set(x, -4, 116)
      stripe.rotation.z = 0.54
      glass.add(stripe)
    }
  }
  for (const s of [-1, 1]) {
    ball('#9636a1', s * 91, -157, -26, 37, 71, 47).rotation.z = -s * 0.21
    ball('#9636a1', s * 62, -172, -22, 20, 80, 39)
  }
}
