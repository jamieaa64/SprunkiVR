import { box, disk } from './common'
import { windowPane, beam, glazing, windscreen, gold, hull, ice, ink, lampPair, pane, sides, sill, snow, steel, stripe, vault, type Body } from './rail-body'

// Long tapered driving car. The stripe drops with the bonnet, and the
// high-voltage equipment is confined to the powered end of the set.
export function express(b: Body) {
  const { shell: g, lead, paint, glass } = b
  const front = lead ? -3.81 : -4
  sill(b, snow, 0.33, 1.08, 1, front)
  stripe(paint, snow, 1.008, 0.63, 0.34, front)
  stripe(g, gold, 1.011, 0.867, 0.044, front)
  hull(g, snow, [front, 1.01, 1.96, 2.35, 0.17], [3.95, 1.01, 1.96, 2.35, 0.17])
  for (const side of sides) {
    for (const end of sides) {
      for (const z of [0.73, 1.92, 2.96, 3.91]) {
        if (lead && end < 0 && z > 2) continue
        box(g, ink, side * 0.956, 1.515, end * z, 0.088, 0.94, 0.1)
      }
      box(g, '#d3e4e9', side * 0.83, 0.235, end * 2.18, 0.3, 0.24, 3.56)
    }
    box(g, '#fffaca', side * 0.47, 1.956, 0, 0.065, 0.036, 7.49)
    if (lead) {
      beam(g, ink, [side * 0.952, 1.03, -4.23], [side * 0.952, 2.03, -3.51], 0.12)
      beam(g, snow, [side * 0.968, 1.04, -2.7], [side * 0.968, 2.03, -2.31], 0.12, 0.19)
    }
  }
  glazing(glass, pane, [0.66, 0.998, 1.065, 2], [4, 0.998, 1.065, 2])
  if (!lead) {
    glazing(glass, pane, [-4, 0.998, 1.065, 2], [-0.66, 0.998, 1.065, 2])
    for (const z of [-2.15, 2.15]) vault(g, '#afd3e5', z - 0.93, z + 0.93, 0.62, 2.32, 0.125)
    return
  }
  hull(g, snow, [-7.02, 0.35, 0.39, 0.68, 0.14, 0.12], [-6.57, 0.8, 0.24, 0.83, 0.21, 0.23],
    [-5.37, 0.986, 0.16, 1.09, 0.2, 0.27], [-3.79, 1, 0.16, 1.09, 0.12])
  hull(paint, snow, [-7.035, 0.38, 0.39, 0.595, 0.09], [-6.58, 0.814, 0.29, 0.578, 0.08],
    [-5.37, 1.003, 0.36, 0.68], [-3.78, 1.024, 0.46, 0.8])
  windscreen(glass, '#123253', [-5.28, 0.61, 1.053, 1.98, 0.075, 1.44],
    [-4.59, 0.98, 1.06, 2, 0.05, 0.95], [-2.61, 0.998, 1.06, 2], [-0.66, 0.998, 1.06, 2])
  hull(g, snow, [-3.98, 0.65, 1.945, 2.18, 0.08, 0.45], [-3.1, 1.008, 1.957, 2.35, 0.17])
  for (const s of sides) {
    beam(g, ink, [0.61 * s, 1.058, -5.28], [0.61 * s, 2.013, -3.84], 0.072)
    beam(paint, snow, [0.866 * s, 0.61, -6.25], [0.98 * s, 1.035, -4.42], 0.094)
    const x = s * 0.44
    beam(g, ink, [x, 2.35, 0.86], [x, 2.79, -0.48], 0.068)
    beam(g, '#d54f30', [x, 2.79, -0.48], [x, 3.18, 0.8], 0.068)
    disk(g, steel, x, 2.42, 0.86, 0.125, 0.15)
    box(g, steel, 0, 2.39, s * 2.41, 1.09, 0.1, 0.67)
  }
  box(g, ink, 0, 3.17, 0.8, 1.45, 0.08, 0.095)
  lampPair(b, 0.45, 0.722, -6.51, 0.414, 0.086, 0.13)
}

// A continuous canopy above a deep beam skirt, with a rounded cockpit,
// annular lamps and stabiliser fins. There are no visible wheel bogies.
export function skyPod(b: Body) {
  const { shell: g, paint, lead, glass, last } = b
  const start = lead ? -5.11 : -3.99
  const end = last ? 4.76 : 3.99
  if (lead || last) {
    hull(g, '#113249', [start, 0.4, 0.08, 0.48], [-3.35, 0.96, -0.165, 0.57, 0.2],
      [3.35, 0.96, -0.165, 0.57, 0.2], [end, 0.44, 0.11, 0.48])
  } else {
    // The lounge has two rows of skylights either side of the guide beam.
    box(g, ink, 0, 0.114, 0, 0.24, 0.607, 7.99)
    for (const side of sides) {
      box(g, ink, side * 0.914, 0.19, 0, 0.113, 0.457, 7.99)
      windowPane(glass, '#80e7ef', side * 0.495, 0.411, 0, 0.753, 7.98).rotation.x = -Math.PI / 2
    }
    for (let i = -4; i <= 4; i++) {
      box(g, '#193657', 0, 0.308, i * 0.98, 1.84, 0.22, 0.115)
      box(g, ice, 0, 0.419, i * 0.98, 1.83, 0.012, 0.032)
    }
  }
  for (const s of sides) {
    box(g, ice, s * 0.964, 0.184, 0, 0.045, 0.069, 6.81)
    box(paint, snow, s * 0.988, 0.29, 0, 0.046, 0.128, 6.76)
    for (const z of [-3.79, -2.25, -0.728, 0.728, 2.25, 3.79]) {
      const yaw = Math.sign(z) * (Math.abs(z) < 1 ? 0 : -0.16)
      box(g, snow, s * 0.99, 1.49, z, 0.113, 1.44, 0.116).rotation.x = yaw
      beam(g, '#1e8c9e', [s * 0.99, 2.16, z + yaw * 0.65], [s * 0.55, 2.62, z + yaw], 0.096)
    }
    box(g, ice, s * 0.873, 2.18, 0, 0.065, 0.046, 7.83)
    if (lead || last) {
      const fin = lead ? 1 : -1
      beam(paint, snow, [s * 0.51, 2.38, fin * 2.02], [s * 0.51, 3.13, fin * 3.61], 0.099, 0.45)
      beam(g, ice, [s * 0.51, 2.6, fin * 2.91], [s * 0.51, 3.13, fin * 3.76], 0.113, 0.116)
    }
  }
  sill(b, snow, 0.37, 0.91)
  stripe(paint, snow, 1.008, 0.642, 0.26)
  stripe(g, '#20e6cf', 1.025, 0.853, 0.072)
  vault(glass, '#2886aa', -3.99, 3.99, 1.026, 2.088, 0.647, true)
  box(g, snow, 0, 2.69, 0, 0.62, 0.105, 7.85)
  for (const s of sides) {
    const pod = s < 0 ? lead : last
    glazing(glass, '#14506a', [s < 0 ? -4 : 0.66, 1.013, 0.9, 2.134, 0.035],
      [s < 0 ? -0.66 : 4, 1.013, 0.9, 2.134, 0.035])
    if (!pod) continue
    // Only the outward half of the bubble extends beyond the end wall.
    // Closing it behind the pilot would put a tinted pane over the controls.
    const dome = glazing(glass, '#165376', [3.98, 1.015, 0.91, 2.717, 0.47],
      [4.46, 0.94, 0.914, 2.6, 0.49], [4.9, 0.705, 0.958, 2.343, 0.48],
      [5.14, 0.354, 1.04, 1.927, 0.23], [5.21, 0.004, 1.47, 1.49, 0.002])
    if (s < 0) dome.rotation.y = Math.PI
    const lip = hull(g, snow, [3.84, 1.018, 0.366, 0.936, 0.135],
      [4.48, 0.988, 0.386, 0.953, 0.173], [4.971, 0.766, 0.411, 1.033, 0.21],
      [5.329, 0.397, 0.469, 1.026, 0.24])
    if (s < 0) lip.rotation.y = Math.PI
    disk(paint, snow, 0, 0.76, s * 5.26, 0.444, 0.16, 0.32).rotation.x = Math.PI / 2
    disk(g, ink, 0, 0.76, s * 5.37, 0.368, 0.109, 0.25).rotation.x = Math.PI / 2
    disk(s < 0 ? b.lights : g, s < 0 ? ice : '#ff517a', 0, 0.76, s * 5.43, 0.322, 0.033, 0.207).rotation.x = Math.PI / 2
    disk(g, ink, 0, 0.76, s * 5.46, 0.214, 0.031, 0.127).rotation.x = Math.PI / 2
  }
}

// Metro cars have angular high shoulders and a raised glass observation
// bay above each bank of seats. The central vestibule keeps a low roof.
export function skyline(b: Body) {
  const { shell: g, glass, lead, paint } = b
  const plum = '#48278b', lilac = '#c7a1ff'
  sill(b, '#e1e6f4', 0.34, 1)
  stripe(paint, snow, 1.002, 0.57, 0.408)
  stripe(g, plum, 1.019, 0.945, 0.139)
  for (const s of sides) {
    const a = s < 0 ? -3.99 : 0.67, z = s < 0 ? -0.67 : 3.99
    glazing(glass, '#392e69', [a, 1, 0.995, 2.15], [z, 1, 0.995, 2.15])
    const from = lead && s < 0 ? -3.14 : a
    glazing(glass, '#425889', [from, 0.98, 2.16, 2.25], [from + 0.52, 0.98, 2.16, 2.85, 0.15],
      [z - 0.52, 0.98, 2.16, 2.85, 0.15], [z, 0.98, 2.16, 2.25])
    box(g, '#d7dff0', 0, 2.84, (from + z) / 2, 1.74, 0.11, z - from - 1)
    for (const side of sides) {
      const x = side * 1.003
      for (const dir of sides) {
        const foot = dir < 0 ? from : z
        beam(g, plum, [x, 2.14, foot], [x, 2.84, foot - dir * 0.53], 0.126)
        beam(g, lilac, [x, 1.025, s * 2.31], [x, 2.105, s * 2.31 + dir * 0.73], 0.09, 0.122)
      }
      box(g, plum, x, 1.54, 0.765 * s, 0.115, 1.13, 0.195)
      box(g, '#22233e', side * 0.982, 0.252, s * 2.15, 0.073, 0.253, 3.66)
    }
    box(g, plum, s * 0.96, 2.129, 0, 0.159, 0.179, 8.05)
    box(g, '#ffbcfa', s * 1.045, 2.136, 0, 0.035, 0.039, 7.99)
  }
  box(g, plum, 0, 2.192, 0, 1.99, 0.163, 1.65)
  if (!lead) return
  hull(g, plum, [-4.63, 0.832, 0.29, 1.088, 0.12, 0.22], [-3.93, 1, 0.24, 1.01])
  windscreen(glass, '#181d42', [-4.414, 0.83, 1.03, 2.17, 0.1, 0.42], [-3.94, 1, 1.04, 2.14])
  hull(g, plum, [-4.37, 0.95, 2.07, 2.4], [-3.14, 1.016, 2.12, 2.385])
  for (const s of sides) {
    beam(g, '#b3bfdf', [s * 0.845, 0.98, -4.408], [s * 0.874, 2.16, -4], 0.144)
    beam(b.lights, ice, [0, 0.515, -4.615], [s * 0.74, 0.89, -4.517], 0.084)
    box(g, ink, s * 0.95, 1.51, -3.87, 0.097, 1.12, 0.224)
  }
  box(g, '#ffc866', 0, 2.22, -4.379, 1.22, 0.079, 0.043)
}
