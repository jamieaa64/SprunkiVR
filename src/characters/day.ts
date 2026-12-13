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
export function dayFigure(id: string, local = true) {
  const { number: n, color: tileColor } = musician(id)
  const color = n === 5 ? '#4dff5b' : tileColor
  const body = new T.Group()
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
  if (n === 1) {
    const gear = new Sculpt()
    orenHeadgear(gear, color, false, local)
    gear.finish(head, porcelain).scale.setScalar(0.001)
  }
  for (const side of [-1, 1]) {
    if (n === 6) {
      const ear = new T.Group()
      features.add(ear)
      ear.position.set(side * 0.128, 0.104, 0)
      ears.push(ear)
      const tip = new T.ConeGeometry(0.085, 0.212, 24)
      shape(ear, '#686678', 0, 0.047, 0, 1, 1, 1, tip)
      shape(ear, '#4d495f', 0, 0.047, 0.035, 0.57, 0.63, 0.58, tip)
    }
    if (local && n === 14) {
      const spread = 0.09
      shape(features, color, side * 0.158, 0.227, 0, 0.012, 0.089, 0.012).rotation.z = -side * spread
      shape(
        features,
        color,
        side * (0.158 + 0.085 * Math.sin(spread)),
        0.227 + 0.085 * Math.cos(spread),
        0,
        0.049,
      )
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
    if (!local && n === 14) {
      shape(features, '#ffb230', side * 0.191, 0, 0.003, 0.049, 0.086, 0.069)
      shape(features, '#ff9e4a', side * 0.108, -0.065, 0.152, 0.026, 0.014, 0.009)
    }
  }
  if (local && (n === 1 || n === 14)) {
    for (const x of [-0.03, 0.02]) {
      const tuft = shape(
        features,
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

  return { root: body, head, animate }
}
