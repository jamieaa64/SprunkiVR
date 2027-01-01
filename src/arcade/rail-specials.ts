import * as T from 'three'
import { ball, box, disk, smallDisk } from './common'
import { beam, gold, hull, ink, lamp, pane, sides, sill, snow, steel, stripe, vault, windowPane, type Body } from './rail-body'
import { sign } from './rail-central'

const iron = '#182326', brass = '#ebb951', nickel = '#bfc9c7'

// All dimensions are in Rail space. The coal tender wraps a through corridor
// so players can still walk from the driving position to the saloons.
export function mainline(b: Body, frame: T.Group) {
  const { shell: g, lights, paint } = b
  const enamel = '#1b5190'
  const number = 'S  318'
  box(g, iron, 0, 0.49, -4.84, 1.42, 0.28, 8.83)
  box(g, '#a72520', 0, 0.39, -9.22, 1.98, 0.34, 0.21)
  hull(g, enamel, [-9.46, 0.82, 0.47, 0.75, 0.11, 0.19], [-8.86, 0.95, 0.46, 1.64, 0.36, 0.54],
    [-7.52, 0.97, 0.46, 1.96, 0.51], [-4, 0.98, 0.46, 1.98, 0.54])
  for (const s of sides) {
    beam(g, nickel, [s * 0.88, 0.63, -9.3], [s * 0.98, 1.29, -7.51], 0.044)
    box(g, nickel, s * 0.979, 1.29, -5.76, 0.04, 0.045, 3.5)
    box(g, enamel, s, 0.75, -6.26, 0.085, 0.54, 4.8)
  }
  const chimney = -8.06
  for (const [y, r, h] of [[1.83, 0.28, 0.11], [2, 0.195, 0.39], [2.19, 0.253, 0.08]])
    disk(g, iron, 0, y, chimney, r, h)
  disk(g, brass, 0, 2.14, chimney, 0.221, 0.027)
  disk(g, brass, 0.38, 1.87, -4.39, 0.055, 0.43)
  vault(g, iron, -4.23, 0.92, 1.1, 2.18, 0.39)
  box(g, steel, 0, 2.56, -1.84, 0.86, 0.051, 1.03)
  for (const s of sides) {
    const x = s * 0.98
    for (const z of [-8.61, -7.81, -2.36]) {
      disk(g, iron, s * 0.755, 0.106, z, 0.326, 0.145).rotation.z = Math.PI / 2
      disk(g, enamel, s * 0.84, 0.106, z, 0.26, 0.052).rotation.z = Math.PI / 2
      disk(g, brass, s * 0.888, 0.106, z, 0.087, 0.052).rotation.z = Math.PI / 2
    }
    box(g, iron, x * 0.88, 0.65, -6.57, 0.45, 0.076, 5.2)
    box(g, brass, s * 1.105, 0.66, -6.57, 0.021, 0.034, 5.14)
    disk(g, iron, s * 0.71, 0.39, -9.5, 0.084, 0.41).rotation.x = Math.PI / 2
    disk(g, steel, s * 0.71, 0.39, -9.705, 0.169, 0.067).rotation.x = Math.PI / 2
    box(g, snow, s * 0.759, 0.76, -9.28, 0.16, 0.265, 0.179)
    disk(lights, lamp, s * 0.759, 0.76, -9.375, 0.071, 0.03).rotation.x = Math.PI / 2
    box(g, enamel, x, 0.77, -2.34, 0.135, 0.89, 3.34)
    for (const z of [-3.94, -2.47, -0.77, 0.77]) box(g, enamel, x, 1.66, z, 0.12, 1.11, 0.145)
    box(g, enamel, x, 2.105, -1.6, 0.13, 0.24, 4.82)
    for (const y of [0.45, 1.13]) box(g, brass, s * 1.056, y, -2.34, 0.018, 0.028, 3.31)
    // Complete the eight-wheel tender around the walk-through gangway.
    for (const z of [0.76, 1.59]) {
      disk(g, iron, s * 0.762, 0.093, z, 0.313, 0.251).rotation.z = Math.PI / 2
      disk(g, brass, s * 0.89, 0.093, z, 0.224, 0.049).rotation.z = Math.PI / 2
      disk(g, iron, s * 0.928, 0.093, z, 0.104, 0.04).rotation.z = Math.PI / 2
    }
    for (let i = 0; i < 15; i++) {
      const height = 1.52 + 0.07 * Math.sin(i * 1.9)
      ball(g, i % 2 ? iron : '#34363b', s * 0.83, height, 0.95 + i * 0.201, 0.2, 0.21, 0.18)
    }
    box(g, enamel, s * 1.069, 0.94, 2.35, 0.062, 1.17, 3.25)
    for (const y of [0.45, 1.45]) box(g, brass, s * 1.108, y, 2.35, 0.021, 0.04, 3.25)
    box(paint, snow, s * 1.108, 0.55, 2.35, 0.02, 0.085, 3.24)
    sign(frame, number, 1.065 * s, 0.83, -2.67, 1, enamel, s * Math.PI / 2, 0.28)
    sign(frame, 'S  P  R', 1.11 * s, 1.01, 2.35, 1.88, enamel, s * Math.PI / 2, 0.43)
    sign(frame, 'BLUE SKIMMER', 1.11 * s, 1.045, -6.14, 2.06, '#80241d', s * Math.PI / 2, 0.22)
  }
  sign(frame, number, 0, 0.4, -9.34, 0.68, '#9e2320', Math.PI, 0.16)
  for (let i = 0; i < 3; i++) {
    const link = new T.Mesh(new T.TorusGeometry(0.08, 0.018, 5, 12), new T.MeshLambertMaterial({ color: nickel }))
    link.position.set(0, 0.29 - i * 0.12, -9.49)
    link.rotation.y = i % 2 ? Math.PI / 2 : 0
    g.add(link)
  }
}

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
