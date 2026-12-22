import * as T from 'three'
import { bake, box, disk, group, ball } from './common'
import { instruments } from './city-trains'
import { engine } from './railway.mjs'

const ink = '#203453'
const white = '#fff9eb'
const gold = '#ffb323'
const blue = engine('electric')[3]

export function carriage(root: T.Group) {
  const shell = group(root)
  const trim = group(root)
  box(shell, ink, 0, 0.24, 0, 2, 0.26, 8)
  box(shell, '#86babe', 0, 0.38, 0, 1.97, 0.04, 7.96)
  box(shell, '#326091', 0, 0.405, 0, 0.86, 0.012, 7.96)
  box(shell, white, 0, 2.18, 0, 2.05, 0.12, 8.06)
  box(shell, '#435777', 0, 2.29, 0, 1.76, 0.11, 7.86)
  for (const z of [-2, 2]) box(shell, '#d1e8ea', 0, 2.41, z, 1.2, 0.15, 1.65)
  for (const s of [-1, 1]) {
    for (const z of [-3.24, -2.45, 2.45, 3.24]) {
      disk(shell, ink, s * 0.54, 0.025, z, 0.245, 0.18).rotation.z = Math.PI / 2
      disk(shell, '#7a8694', s * 0.645, 0.025, z, 0.13, 0.05).rotation.z = Math.PI / 2
    }
    for (const h of [-1, 1]) {
      const x = 0.969 * s, z = 2.32 * h
      box(shell, white, x, 0.67, z, 0.08, 0.67, 3.36)
      box(trim, blue, x, 0.56, z, 0.094, 0.28, 3.36)
      box(shell, '#19cac4', x, 0.78, z, 0.095, 0.09, 3.36)
      box(shell, ink, x, 1.01, z, 0.1, 0.08, 3.36)
      box(shell, ink, x, 1.97, z, 0.1, 0.13, 3.36)
      for (const edge of [0.68, 2.55, 3.93])
        box(shell, ink, x, 1.48, h * edge, 0.105, 0.95, 0.13)
    }
    for (const z of [-1.59, 1.59, 2.94]) {
      const available = z < 0
      box(shell, ink, s * 0.69, 0.51, z, 0.46, 0.22, 1.03)
      box(shell, available ? '#ffab32' : '#0773a6', s * 0.66, 0.6, z, 0.61, 0.16, 1.12)
      box(shell, available ? '#ffca48' : '#15bfbb', s * 0.87, 0.91, z, 0.11, 0.61, 1.13)
      box(shell, white, s * 0.87, 1.23, z, 0.13, 0.085, 1.14)
    }
    box(trim, blue, s * 0.97, 2.08, 0, 0.1, 0.16, 8)
    box(shell, gold, 0.82 * s, 1.23, -0.7, 0.045, 1.72, 0.045)
    box(shell, white, 0.43 * s, 2.111, 0, 0.105, 0.05, 7.7)
    box(shell, gold, 0, 0.65, 3.98 * s, 2.02, 0.72, 0.14)
    box(shell, ink, 0, 1.01, 3.98 * s, 2, 0.12, 0.16)
    box(shell, ink, 0, 2.01, 3.98 * s, 2, 0.23, 0.16)
    for (const x of [-0.91, 0.91])
      box(shell, ink, x, 1.48, 3.98 * s, 0.18, 0.95, 0.15)
    box(shell, ink, s * 0.68, 0.68, -4.06, 0.43, 0.23, 0.06)
    box(shell, '#e94152', s * 0.68, 0.68, 4.06, 0.35, 0.13, 0.06)
  }
  box(trim, blue, -0.97, 1.2, 0, 0.1, 1.75, 1.29)
  box(shell, ink, 0, 0.64, -3.71, 1.87, 0.14, 0.5)
  bake(shell)
  const paint = new T.MeshStandardMaterial({ color: blue })
  for (const mesh of trim.children) (mesh as T.Mesh).material = paint
  const lamps = group(root)
  const doors = [-1, 1].map(s => {
    ball(lamps, '#fffb9c', 0.68 * s, 0.68, -4.105, 0.15, 0.077, 0.043)
    const panel = group(root, 1.05)
    box(panel, '#f84e56', 0, 0.69, 0, 0.07, 0.65, 0.65)
    box(panel, '#f84e56', 0, 1.95, 0, 0.07, 0.2, 0.65)
    for (const edge of [-1, 1]) box(panel, '#f84e56', 0, 1.43, edge * 0.29, 0.07, 0.89, 0.07)
    box(panel, ink, 0, 1.21, -s * 0.315, 0.08, 1.69, 0.023)
    return bake(panel)
  })
  const cab = group(root, 0, 1.385, -2.94)
  cab.rotation.y = Math.PI
  cab.scale.setScalar(1.73)
  const gauge = instruments(cab)
  return (dt: number, speed: number, door: number, lights: boolean, colour = blue) => {
    paint.color.set(colour)
    gauge('electric', speed / 15, lights, door > 0, dt)
    lamps.visible = lights
    doors[1].position.z = 0.326 + door * 0.67
    doors[0].position.z = -doors[1].position.z
  }
}
