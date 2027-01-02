import * as T from 'three'
import { box, disk } from './common'
import { beam, gold, ink, lamp, pane, sides, sill, snow, steel, stripe, vault, windowPane, type Body } from './rail-body'
import { sign } from './rail-central'

const nickel = '#bfc9c7'

export function subway(b: Body, frame: T.Group, old: boolean) {
  const { shell: g, glass, lights, paint, lead, last } = b
  const body = old ? '#8e2e39' : '#b5c3cb', trim = old ? '#f6ce86' : '#2f6184'
  sill(b, body, 0.33, 1.08)
  stripe(paint, snow, 1.019, 0.885, 0.11)
  vault(g, old ? steel : nickel, -4.04, 4.04, 1.041, 1.977, 0.47)
  for (const s of sides) {
    for (const d of sides) {
      const z = d * 2.33
      for (let i = 0; i < 5; i++) box(g, old ? trim : steel, s * 1.007, 0.42 + 0.076 * i, z, 0.024, 0.022, 3.32)
      box(g, body, s * 0.986, 1.942, z, 0.11, 0.24, 3.34)
      windowPane(glass, pane, s * 0.989, 1.46, z, 3.29, 0.84).rotation.y = s * Math.PI / 2
      for (let i = 0; i < 4; i++) {
        const p = d * (0.75 + i * 1.045)
        box(g, body, s * 0.986, 1.48, p, 0.11, 0.97, 0.18)
        if (old) for (let j = 0; j < 6; j++) box(g, nickel, s * 1.05, 1.11 + j * 0.135, p, 0.02, 0.026, 0.026)
      }
      box(g, steel, 0, 2.43, z, 1.06, 0.12, 1.98)
      for (let i = -4; i <= 4; i++) box(g, ink, 0, 2.503, z + i * 0.18, 0.88, 0.027, 0.07)
    }
  }
  if (!lead && !last) return
  const d = lead ? -1 : 1
  box(g, body, 0, 0.699, d * 4, 2, 0.81, 0.18)
  box(g, ink, 0, 2, d * 4, 1.91, 0.29, 0.16)
  windowPane(glass, pane, 0, 1.5, d * 4, 1.95, 0.87).rotation.y = lead ? Math.PI : 0
  for (const s of sides) {
    for (const x of [0.37, 0.926]) box(g, trim, s * x, 1.5, d * 4, 0.079, 0.86, 0.2)
    for (const x of [0.61, 0.829]) {
      disk(g, ink, s * x, 0.803, d * 4.12, 0.104, 0.13).rotation.x = Math.PI / 2
      disk(lights, lead ? lamp : '#f33c38', s * x, 0.803, d * 4.2, 0.076, 0.04).rotation.x = Math.PI / 2
    }
    beam(g, nickel, [s * 0.83, 1.08, d * 4.14], [s * 0.57, 1.41, d * 4.14], 0.025)
  }
  disk(g, gold, -0.74, 2.015, d * 4.099, 0.12, 0.042).rotation.x = Math.PI / 2
  return sign(frame, '', 0.075, 2.01, d * 4.11, 1.28, '#101829', lead ? Math.PI : 0, 0.21)
}
