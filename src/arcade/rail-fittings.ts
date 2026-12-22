import * as T from 'three'
import { ball, box, disk } from './common'
import { engine } from './railway.mjs'
import { steamPowered } from './rail-engines.mjs'

const iron = '#192637', brass = '#ffbe46', ivory = '#fff1c7'

// The engine has a service corridor between the coal bunkers, with controls
// and pipework in place of both banks of seats. Keep the aisle clear.
function engineRoom(g: T.Group, wood: boolean) {
  const casing = wood ? '#87402b' : '#293949'
  for (const side of [-1, 1]) {
    const x = side * 0.69
    box(g, casing, x, 0.83, 2.36, 0.61, 0.88, 3.18)
    box(g, brass, x, 1.28, 2.36, 0.64, 0.06, 3.2)
    for (let i = 0; i < 11; i++) {
      const z = 1 + i * 0.27
      if (wood) {
        for (const y of [1.34, 1.55])
          disk(g, y > 1.4 ? '#a85628' : '#e69c4d', x, y, z, 0.119, 0.56).rotation.z = Math.PI / 2
      } else ball(g, i % 2 ? '#1b2331' : '#344053', x, 1.25, z, 0.31, 0.17 + (i % 3) * 0.087, 0.23)
    }
    box(g, casing, x, 0.84, -1.6, 0.49, 0.85, 1.22)
    for (const z of [-1.24, -1.86]) {
      disk(g, '#d87c38', x, 0.9, z, 0.072, 0.76)
      disk(g, brass, x, 1.28, z, 0.12, 0.05)
      disk(g, brass, x - side * 0.18, 1.12, z, 0.154, 0.18).rotation.z = Math.PI / 2
      disk(g, ivory, x - side * 0.28, 1.12, z, 0.126, 0.034).rotation.z = Math.PI / 2
      box(g, '#d5412a', x - side * 0.302, 1.15, z, 0.018, 0.145, 0.02).rotation.x = side * 0.8
    }
    box(g, casing, side * 1.015, 1.13, 2.34, 0.075, 0.81, 3.3)
    for (const y of [0.8, 1.48]) box(g, brass, side * 1.061, y, 2.34, 0.026, 0.046, 3.3)
  }
  box(g, casing, 0, 2.33, -1.51, 2.23, 0.18, 5.22)
  box(g, wood ? '#ab492f' : '#9a272c', 0, 2.5, -1.53, 1.4, 0.21, 4.84)
  for (let i = 0; i < 10; i++) box(g, brass, 0, 2.5, -3.62 + 0.45 * i, 1.42, 0.056, 0.08)
}

export function fittings(g: T.Group, style: string, lead: boolean) {
  const [, , body, accent] = engine(style)
  const steam = steamPowered(style)
  const tube = style === 'tube', heritage = style === 'heritage'
  const brick = style === 'brick', mono = style === 'mono', metro = style === 'metro'
  const classic = heritage || steam
  const wall = classic ? '#874328' : mono ? '#cdfff5' : brick ? '#2452ad' : '#e4edf2'
  const seat = heritage ? '#882444' : steam ? '#07604b' : mono ? '#147f93' :
    brick ? '#eb4338' : metro ? '#7540b3' : tube ? '#284283' : '#097da2'
  const pole = classic ? brass : tube ? '#ee383d' : metro ? '#ce92ff' : accent
  box(g, classic ? '#b97543' : mono ? '#193657' : brick ? '#3682d5' : '#546578', 0, 0.413, 0, 1.94, 0.018, 7.94)
  if (steam && lead) return engineRoom(g, style === 'wood')
  for (const side of [-1, 1]) {
    const x = side * 0.68
    box(g, pole, side * 0.31, 0.424, 0, 0.038, 0.006, 7.93)
    box(g, wall, side * 0.86, 2.01, 0, 0.18, 0.18, 7.81)
    if (tube || metro) {
      disk(g, pole, side * 0.5, 1.96, 0, 0.027, 7.71).rotation.x = Math.PI / 2
      for (const z of [-2.03, -0.86, 0.87, 1.94, 3.28]) {
        disk(g, pole, x, 1.97, z, 0.023, 0.4).rotation.z = Math.PI / 2
        if (metro) {
          box(g, ivory, x, 1.84, z, 0.04, 0.24, 0.04)
          box(g, pole, x, 1.725, z, 0.045, 0.044, 0.2)
        } else if (Math.abs(z) < 1) disk(g, pole, side * 0.51, 1.2, z, 0.027, 1.57)
      }
    } else if (classic) {
      box(g, wall, x, 1.91, 0, 0.4, 0.06, 7.88)
      for (const z of [-1.91, -0.81, 0.82, 2.52, 3.76])
        box(g, wall, side * 0.91, 1.5, z, 0.095, 0.9, 0.114)
    } else if (mono) {
      box(g, '#4bffe2', side * 0.8, 1.95, 0, 0.09, 0.045, 7.77)
    }
    for (const z of [-1.59, 1.59, 2.94]) {
      const cushion = z < 0 ? '#ffb42e' : seat
      if (mono) ball(g, ivory, x, 0.54, z, 0.32, 0.14, 0.57)
      else box(g, classic ? wall : iron, x, 0.528, z, 0.46, 0.22, 1.03)
      box(g, cushion, x, 0.635, z, 0.6, 0.144, 1.11)
      box(g, cushion, side * 0.866, 0.93, z, 0.114, 0.6, 1.11).rotation.z = -side * 0.09
      if (tube || heritage || brick) {
        for (let i = -3; i <= 3; i++) {
          if (brick) disk(g, brass, side * 0.79, 1.08, z + i * 0.15, 0.057, 0.045).rotation.z = Math.PI / 2
          else box(g, i % 2 ? pole : ivory, side * 0.797, 0.93, z + i * 0.15, 0.018, 0.34, 0.048)
        }
      } else if (metro) {
        for (const dz of [-0.27, 0.27])
          box(g, '#dbc4ff', x, 0.71, z + dz, 0.56, 0.02, 0.023)
      } else {
        box(g, classic ? ivory : body, side * 0.85, 1.21, z, 0.145, 0.135, 0.83)
        for (const dz of [-0.51, 0.51])
          box(g, classic ? wall : accent, x, 0.765, z + dz, 0.53, 0.117, 0.067)
      }
    }
    if (classic) {
      for (let j = 0; j < 7; j++)
        box(g, wall, side * 1.036, 1.49, 0.91 + j * 0.46, 0.059, 0.95, 0.055)
    }
  }
}
