import * as T from 'three'
import { shape, groupShapes } from '../shape'
import { expression } from './face'
import { costumeParts } from './models'
import { musician } from './catalog.mjs'
import { Sculpt, porcelain } from '../sculpt'
import { orenHeadgear } from './oren'

export type Walker = {
  talking: boolean
  kiss: number
  eyesClosed?: boolean
  mouth?: 'round' | 'line' | 'smile' | 'grin' | 'frown'
  mood?: 'angry' | 'sad' | 'happy' | 'scared'
}
const stalk = new T.CylinderGeometry(1, 1, 2, 10)
const torso = new T.LatheGeometry(
  [
    [0, 0],
    [0.082, 0],
    [0.085, 0.005],
    [0.055, 0.283],
    [0.048, 0.36],
    [0, 0.36],
  ].map(([r, y]) => new T.Vector2(r, y)),
  32,
)

export function dayFigure(id: string, local = true) {
  const { number: n, color: tileColor } = musician(id)
  const color = n === 5 ? '#4dff5b' : tileColor
  const body = new T.Group()
  const head = new T.Group()
  head.name = id + '-head'
  head.position.y = 0.426
  body.add(head)
  // Scratch's head is 128.5 units wide, with the eyes about 171 units
  // above the ground. Preserve the eye pivot for choreography and props.
  if (![11, 13, 16, 20].includes(n)) {
    head.scale.setScalar(0.8)
    shape(body, color, 0, 0, 0, n === 4 ? 0.91 : 1, 1, n === 4 ? 0.91 : 1, torso)
  } else if (n === 20) shape(body, color, 0, 0, 0, 1.25, 1, 1.25, torso)
  if (n === 3) {
    // The silver dome ends below the cymbal, including at full tilt.
    const dome = new T.SphereGeometry(1, 28, 19)
    const vertices = dome.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i)
      if (y > 0.48) vertices.setY(i, 0.48 + (y - 0.48) * 0.29)
    }
    dome.computeVertexNormals()
    shape(head, color, 0, 0, 0, 0.204, 0.192, 0.192, dome)
  } else if (![13, 16].includes(n)) shape(head, color, 0, 0, 0, 0.204, 0.192, 0.192)
  const ears: T.Group[] = []
  // Costumes can cover the headphones or ears without hiding the face.
  const headwear = new T.Group()
  const features = new T.Group()
  head.add(features)
  if (n === 1) {
    const gear = new Sculpt()
    orenHeadgear(gear, color, false, local)
    gear.finish(headwear, porcelain).scale.setScalar(0.001)
  }
  for (const side of [-1, 1]) {
    if (n === 6) {
      const ear = new T.Group()
      features.add(ear)
      ear.position.set(side * 0.137, 0.074, -0.022)
      ears.push(ear)
      const tip = new T.ConeGeometry(0.103, 0.207, 16)
      shape(ear, '#666666', 0, 0.06, 0, 1, 1, 0.83, tip)
    }
    if (local && n === 14) {
      const spread = 0.015
      shape(features, '#fff480', side * 0.18, 0.163, -0.021, 0.012, 0.11, 0.012, stalk).rotation.z =
        -side * spread
      shape(features, color, side * (0.18 + 0.106 * Math.sin(spread)), 0.257, -0.021, 0.056)
      shape(
        features,
        color,
        side * 0.214,
        -0.009,
        0,
        1,
        1,
        1,
        new T.ConeGeometry(0.057, 0.157, 16),
      ).rotation.z = (-side * Math.PI) / 2
    }
    if (!local && n === 14) {
      shape(features, '#ffb230', side * 0.191, 0, 0.003, 0.049, 0.086, 0.069)
      shape(features, '#ff9e4a', side * 0.108, -0.065, 0.152, 0.026, 0.014, 0.009)
    }
  }
  if (local && (n === 1 || n === 14)) {
    const fringe = new Sculpt()
    if (n === 14) {
      for (const side of [-1, 1])
        fringe.branch(
          '#ffea00',
          [side * 29 - 12, 168, 56],
          [side * 29 + 34, side < 0 ? 222 : 211, 37],
          29,
          1,
        )
    } else {
      // Oren has a zigzag hairline below the band.
      fringe.sweep('#a73700', [
        [-68, 153, 108, 2],
        [-10, 98, 169, 3],
        [-19, 143, 137, 3],
        [56, 106, 156, 3],
        [37, 164, 108, 2],
      ])
    }
    fringe.finish(features, porcelain).scale.setScalar(0.001)
  }
  const pose = [4, 8, 11, 13, 16, 20].includes(n) ? null : expression(head, n, color, ears)
  const accessories = costumeParts(body, head, n, color, headwear)
  if (!local && n === 14) {
    for (let i = -1; i <= 1; i++)
      shape(features, '#77ba42', i * 0.04, 0.207, 0, 0.036, 0.085, 0.036).rotation.z = -i * 0.79
  }

  groupShapes(features)
  for (const ear of ears) groupShapes(ear)

  function animate(time: number, amplitude: number, xr = false, walker?: Walker) {
    head.rotation.x = xr ? 0.06 : -0.248
    pose?.(time, local, xr, amplitude, walker)
    accessories(time, amplitude)
    if (!walker) head.rotation.x -= 0.14
    if (walker?.talking) head.rotation.z = 0.095 * Math.sin(performance.now() * 0.014)
    else if (walker && [1, 6, 14].includes(n)) head.rotation.z = walker.kiss * 0.13
    if (!walker && [1, 6, 14].includes(n)) head.rotation.z = 0
  }

  return { root: body, head, headwear, animate }
}
