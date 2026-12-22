import { ball, box, cone, disk } from './common'
import { beam, glazing, gold, hull, ink, lamp, pane, sides, sill, snow, stripe, vault, windowPane, type Body } from './rail-body'

const cherry = '#dc2541', ivory = '#ffedbb', wine = '#88223a', brass = '#f7b947'

// The ribbed crown and amber equaliser repeat the Cavern station motif.
const teal = '#106075', amber = '#ffb744'
export function tube(b: Body) {
  const { shell: g, paint, glass, lead, last } = b
  sill(b, snow, 0.34, 1.088)
  stripe(paint, snow, 1.016, 0.587, 0.37)
  stripe(g, amber, 1.016, 0.937, 0.073)
  vault(g, '#b8c6ca', -4.017, 4.017, 1.055, 1.94, 0.714)
  for (const s of sides) {
    const end = s < 0 ? lead : last
    const z = s * 4
    const a = s < 0 ? -4 : 0.66
    const c = s < 0 ? -0.66 : 4
    glazing(glass, pane, [a, 1.003, 1.064, 1.95], [c, 1.003, 1.064, 1.95])
    for (const side of sides) {
      const x = side * 0.974
      box(g, snow, x, 1.38, s * 0.825, 0.094, 1.33, 0.335)
      box(g, end ? teal : snow, x, 1.28, s * 3.802, 0.096, 1.64, 0.405)
      for (const j of [1.78, 2.69])
        box(g, snow, x, 1.521, s * j, 0.095, 1, 0.155)
      box(g, ink, x, 1.91, s * 2.3, 0.069, 0.077, 2.62)
      box(g, '#97a5b0', side * 0.83, 0.285, 2 * s, 0.251, 0.31, 3.92)
      // Curved inner haunches and luminous ceiling strips.
      box(g, snow, side * 0.796, 1.917, 2 * s, 0.494, 0.094, 4).rotation.z = -side * 0.38
      box(g, '#fffbd8', side * 0.593, 1.957, 2 * s, 0.079, 0.082, 3.8)
    }
    if (!end) continue
    vault(g, teal, z - 0.14, z + 0.14, 1.07, 1.93, 0.756)
    hull(g, teal, [z - 0.16, 1.05, 0.19, 1.119, 0.22], [z + 0.16, 1.05, 0.19, 1.119, 0.22])
    box(g, ink, 0, 0.34, z + s * 0.163, 1.45, 0.186, 0.082)
    for (const side of sides) {
      box(g, teal, side * 0.98, 1.51, z, 0.142, 0.95, 0.25)
      beam(g, ink, [side * 0.92, 1.038, z + s * 0.13], [side * 0.713, 1.947, z + s * 0.13], 0.13, 0.093)
      for (const top of [false, true]) {
        const x = side * (top ? 0.793 : 0.614), y = top ? 0.939 : 0.748
        const radius = top ? 0.079 : 0.124
        disk(g, ink, x, y, z + s * 0.161, radius + 0.051, 0.078).rotation.x = Math.PI / 2
        disk(s < 0 ? b.lights : g, s < 0 ? lamp : '#ff5466', x, y, z + s * 0.21, radius, 0.036).rotation.x = Math.PI / 2
      }
      box(g, amber, side * 1.025, 1.48, s * 3.777, 0.038, 1.13, 0.095)
      // Keep the centre pane clear at the driver's eye position.
      box(g, teal, side * 0.345, 1.512, z + s * 0.126, 0.081, 0.947, 0.103)
      beam(g, ink, [side * 0.73, 1.117, z + s * 0.18], [side * 0.468, 1.63, z + s * 0.18], 0.035)
      box(g, ink, side * 0.469, 1.63, z + s * 0.192, 0.032, 0.43, 0.031)
    }
    // Recessed end escape door, folding step and release handle.
    box(g, ink, 0, 0.758, z + s * 0.17, 0.72, 0.791, 0.047)
    box(g, teal, 0, 0.777, z + s * 0.202, 0.625, 0.708, 0.043)
    box(g, amber, 0.151, 0.953, z + s * 0.236, 0.18, 0.042, 0.036)
    box(g, '#c2d2d7', 0, 0.412, z + s * 0.219, 0.706, 0.066, 0.137)
    for (const side of sides)
      beam(g, amber, [0, 0.556, z + s * 0.233], [side * 0.252, 0.747, z + s * 0.233], 0.043)
    windowPane(glass, '#0e2842', 0, 1.526, z + s * 0.068, 1.936, 0.88).rotation.y = s < 0 ? Math.PI : 0
    box(g, ink, 0, 2.149, z + s * 0.14, 1.478, 0.385, 0.062)
    for (const [i, height] of [1, 2, 4, 2, 3, 1, 2, 3, 1].entries())
      box(g, i % 2 ? '#61f2dc' : amber, (i - 4) * 0.144, 2.15, z + s * 0.183, 0.081, 0.076 * height, 0.034)
  }
}

// A timber-bodied saloon. Individual sash windows, a raised lantern roof
// and a brass sunburst distinguish the motor car from its trailers.
export function heritage(b: Body) {
  const { shell: g, paint, glass, lead } = b
  sill(b, wine, 0.32, 1.121)
  stripe(paint, snow, 1.008, 0.664, 0.378)
  for (const y of [0.42, 0.899, 1.09]) stripe(g, brass, 1.022, y, 0.04)
  box(g, '#462937', 0, 2.155, 0, 2.206, 0.16, 8.24)
  box(g, brass, 0, 2.232, 0, 2.213, 0.044, 8.26)
  box(g, wine, 0, 2.4, 0, 1.47, 0.31, 7.28)
  vault(g, '#593049', -3.74, 3.74, 0.889, 2.52, 0.208)
  for (const s of sides) {
    for (let j = -5; j <= 5; j++)
      box(g, ivory, s * 0.741, 2.382, j * 0.61, 0.038, 0.174, 0.48)
    for (const d of sides) {
      const x = s * 0.978
      for (let j = 0; j <= 4; j++) {
        const z = d * (0.729 + j * 0.8)
        box(g, '#733024', x, 1.41, z, 0.119, 1.425, 0.122)
        box(g, brass, s * 1.045, 1.886, z, 0.034, 0.097, 0.2)
      }
      box(g, ivory, x, 2.021, d * 2.33, 0.121, 0.12, 3.33)
      box(g, brass, x, 1.81, d * 2.33, 0.109, 0.045, 3.33)
      windowPane(glass, '#42485b', x, 1.535, d * 2.33, 3.33, 0.862).rotation.y = s * Math.PI / 2
    }
    if (s < 0 ? !lead : !b.last) continue
    hull(g, wine, [s * 4.105 - 0.22, 0.955, 0.28, 1.06, 0.159], [s * 4.105 + 0.22, 0.955, 0.28, 1.06, 0.159])
    for (const side of sides) {
      beam(g, wine, [side * 0.915, 1, s * 4.27], [side * 0.93, 2.16, s * 4.031], 0.123)
      for (let j = 0; j < 3; j++)
        beam(g, brass, [0, 0.72, s * 4.35], [side * 0.78, 0.72 + j * 0.139, s * 4.35], 0.042)
      disk(g, ink, side * 0.635, 0.302, s * 4.424, 0.166, 0.252).rotation.x = Math.PI / 2
    }
    windowPane(glass, pane, 0, 1.58, s * 4.095, 1.85, 1.02).rotation.set(-s * 0.171, s < 0 ? Math.PI : 0, 0)
    for (const y of [0.76, 2.424]) {
      disk(g, brass, 0, y, s * 4.34, 0.233, 0.182).rotation.x = Math.PI / 2
      disk(s < 0 ? b.lights : g, s < 0 ? lamp : cherry, 0, y, s * 4.439, 0.155, 0.051).rotation.x = Math.PI / 2
    }
    box(g, wine, 0, 2.29, 4.176 * s, 0.31, 0.24, 0.39)
  }
}

// The coal tender is open. The wooden engine has a saddle tank, a
// short cowcatcher and a flared spark arrestor under a gabled cab.
function locomotive(b: Body, wood: boolean) {
  const { shell: g, paint, lights } = b
  const trim = wood ? '#964327' : '#b42132'
  const iron = '#223145'
  const nose = wood ? -5.57 : -6.77
  const length = -nose - 3.88, mid = nose + length / 2
  disk(g, wood ? '#217265' : iron, 0, 0.63, mid, 0.62, length).rotation.x = Math.PI / 2
  for (const z of [nose + 0.055, mid, -4.096])
    disk(g, brass, 0, 0.63, z, 0.644, 0.075).rotation.x = Math.PI / 2
  disk(g, trim, 0, 0.63, nose, 0.507, 0.101).rotation.x = Math.PI / 2
  disk(g, ink, 0, 0.63, nose - 0.053, 0.415, 0.083).rotation.x = Math.PI / 2
  disk(g, brass, 0, 0.63, nose - 0.113, 0.164, 0.054).rotation.x = Math.PI / 2
  for (let j = 0; j < 10; j++) {
    const a = j * Math.PI / 5
    ball(g, brass, Math.sin(a) * 0.352, 0.63 + Math.cos(a) * 0.352, nose - 0.106, 0.027)
  }
  box(g, trim, 0, 0.172, nose + 0.026, 1.946, 0.219, 0.298)
  for (const s of sides) {
    box(g, ink, s * 0.701, 0.237, mid, 0.409, 0.139, length)
    disk(g, brass, s * 0.606, 0.885, mid, 0.04, length).rotation.x = Math.PI / 2
    box(paint, snow, s * 0.964, 0.757, -2.348, 0.126, 0.834, 3.344)
    box(g, brass, s * 1.029, 1.145, -2.348, 0.039, 0.059, 3.344)
    for (const z of [-3.92, -2.387, -0.745, 0.77]) {
      box(g, trim, s * 0.94, 1.55, z, 0.137, 1.483, 0.155)
      box(g, brass, s * 0.94, 2.05, z, 0.186, 0.177, 0.245)
    }
    box(g, trim, 0.94 * s, 1.99, -1.59, 0.146, 0.184, 4.82)
    for (const z of wood ? [-5] : [-5.345, -6.124]) {
      disk(g, ink, s * 0.73, 0.07, z, 0.266, 0.216).rotation.z = Math.PI / 2
      disk(g, trim, s * 0.85, 0.07, z, 0.173, 0.042).rotation.z = Math.PI / 2
    }
    disk(g, gold, s * 0.796, 0.493, nose, 0.146, 0.182).rotation.x = Math.PI / 2
    disk(lights, lamp, s * 0.796, 0.493, nose - 0.104, 0.114, 0.025).rotation.x = Math.PI / 2
    if (wood) {
      box(g, '#28887c', s * 0.733, 0.702, mid, 0.344, 0.736, length - 0.372)
      for (let i = 0; i < 5; i++) {
        const x = s * (0.074 + i * 0.186)
        beam(g, '#ab3a2d', [x, 0.276, nose - 0.12], [x, -0.149, nose - 0.68 + i * 0.093], 0.088)
      }
    } else {
      box(g, trim, s * 0.916, 0.363, mid, 0.094, 0.066, length)
      for (let j = 0; j < 5; j++) box(g, gold, s * 1.061, 1.025, 1.055 + j * 0.652, 0.032, 0.092, 0.092)
    }
  }
  if (wood) {
    for (const s of sides) {
      box(g, '#883827', s * 0.558, 2.63, -1.56, 1.27, 0.134, 5.542).rotation.z = -s * 0.486
      for (let i = 0; i < 9; i++)
        box(g, '#e16136', s * 0.571, 2.722, -4.056 + i * 0.623, 1.296, 0.102, 0.56).rotation.z = -s * 0.486
      box(g, '#ffd672', s * 1.122, 2.339, -1.56, 0.098, 0.127, 5.55)
      for (let i = 0; i < 5; i++) box(g, '#5e2d25', s * 1.038, 0.84, -3.83 + 0.716 * i, 0.066, 0.55, 0.079)
    }
    box(g, '#722a1e', 0, 2.994, -1.56, 0.194, 0.161, 5.62)
    disk(g, gold, 0, 2.444, -4.232, 0.197, 0.59)
    ball(g, brass, 0, 2.655, -4.232, 0.206, 0.15, 0.206)
    disk(g, iron, 0, 1.49, -5.103, 0.153, 0.612)
    cone(g, iron, 0, 1.831, -5.103, 0.386, 0.474).rotation.z = Math.PI
    disk(g, brass, 0, 2.059, -5.103, 0.393, 0.091)
    cone(g, iron, 0, 2.228, -5.103, 0.386, 0.31)
    disk(g, iron, 0, 2.406, -5.103, 0.178, 0.21)
  } else {
    vault(g, iron, -4.17, 1.004, 1.139, 2.112, 0.434)
    box(g, trim, 0, 2.52, -1.41, 1.128, 0.135, 3.327)
    disk(g, iron, 0, 1.55, -6.29, 0.199, 0.69)
    disk(g, brass, 0, 1.852, -6.29, 0.297, 0.134)
    disk(g, ink, 0, 1.956, -6.29, 0.231, 0.09)
    for (const z of [-5.42, -4.61]) {
      disk(g, trim, 0, 1.228, z, 0.19, 0.21)
      ball(g, gold, 0, 1.341, z, 0.19, 0.138, 0.19)
    }
  }
  disk(g, brass, 0.383, 1.214, -4.39, 0.044, 0.553)
  disk(g, brass, 0.383, 1.5, -4.39, 0.085, 0.096)
}

export function excursion(b: Body, wood: boolean) {
  const { shell: g, paint } = b
  if (b.lead) return locomotive(b, wood)
  sill(b, wood ? '#a9592f' : '#265254', 0.36, wood ? 0.73 : 1.11)
  stripe(paint, snow, 1.008, 0.56, 0.241)
  for (const s of sides) for (const d of sides) {
    for (let i = 0; i < (wood ? 3 : 5); i++) {
      const z = d * (0.736 + i * (wood ? 1.543 : 0.794))
      box(g, wood ? '#87411f' : '#255253', 0.975 * s, 1.414, z, 0.119, 1.645, 0.135)
      if (wood) {
        for (const end of sides)
          beam(g, '#a95629', [s * 0.962, 1.818, z], [s * 0.962, 2.25, z + end * 0.389], 0.077)
      }
    }
    box(g, brass, s * 1.015, wood ? 1.144 : 1.015, d * 2.327, 0.059, 0.051, 3.329)
    if (!wood) windowPane(b.glass, pane, s * 0.964, 1.563, d * 2.327, 3.329, 0.915).rotation.y = s * Math.PI / 2
  }
  if (wood && b.last) {
    for (const s of sides) {
      box(g, '#713427', 0.968 * s, 2.253, 0, 0.142, 0.133, 8.29)
      for (const z of [-3.82, -0.736, 0.736, 3.82])
        box(g, brass, 0.968 * s, 2.353, z, 0.175, 0.081, 0.195)
    }
    return
  }
  vault(g, wood ? '#dd5336' : '#163f42', -4.133, 4.133, 1.109, 2.174, wood ? 0.478 : 0.284)
  if (wood) {
    for (let i = 0; i < 7; i++) vault(g, ivory, -4.148 + i * 1.18, -3.56 + i * 1.18, 1.12, 2.155, 0.523)
  } else for (const z of [-2.34, 0, 2.34]) disk(g, brass, 0, 2.431, z, 0.155, 0.124)
}
