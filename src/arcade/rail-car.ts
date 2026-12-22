import * as T from 'three'
import { bake, box, disk, group, ball } from './common'
import { instruments } from './city-trains'
import { coaches, spacing } from './rail-walk.mjs'
import { engine, fleet } from './railway.mjs'

const ink = '#203453'
const white = '#fff9eb'
const gold = '#ffb323'
const blue = engine('electric')[3]

// Keep the walkable cabin, doorway and controls in the same place across the
// fleet. Each design has a separate exterior, also used for the 3D preview.
function exterior(root: T.Group, style: string, lead: boolean) {
  const g = group(root)
  const [, , body, accent] = engine(style)
  const steam = style === 'steam' || style === 'wood'
  const tube = style === 'tube' || style === 'heritage'
  const mono = style === 'mono'
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(g, body, side * 0.977, 0.94, end * 2.32, 0.106, 0.19, 3.36)
      box(g, accent, side * 0.977, 0.77, end * 2.32, 0.105, 0.09, 3.36)
      if (style === 'wood')
        for (let i = 0; i < 9; i++)
          box(g, '#733619', side * 1.03, 0.72, end * (0.86 + i * 0.36), 0.024, 0.58, 0.032)
      if (tube)
        box(g, body, side * 0.977, 1.47, end * 2.54, 0.12, 0.96, 0.23)
      if (style === 'metro')
        box(g, '#233957', side * 0.97, 1, end * 2.32, 0.12, 0.11, 3.36)
    }
    if (mono) {
      box(g, '#1e4962', side * 0.72, 0.08, 0, 0.49, 0.32, 7.85)
      box(g, accent, side * 0.96, 0.11, 0, 0.04, 0.08, 7.72)
    } else {
      for (const z of [-3.24, -2.45, 2.45, 3.24]) {
        const r = steam ? 0.35 : 0.245
        disk(g, ink, side * 0.75, r - 0.22, z, r, 0.25).rotation.z = Math.PI / 2
        disk(g, steam ? accent : '#7a8694', side * 0.89, r - 0.22, z, r * 0.69, 0.04).rotation.z = Math.PI / 2
        if (steam) disk(g, ink, side * 0.92, 0.13, z, 0.08, 0.03).rotation.z = Math.PI / 2
      }
      if (steam) for (const end of [-1, 1])
        box(g, '#d4d7df', side * 0.96, 0.15, end * 2.84, 0.05, 0.08, 0.92)
    }
    box(g, body, 0, 2, side * 4.04, 2.025, 0.24, 0.08)
    box(g, ink, 0, 0.34, side * 4.08, 2, 0.12, 0.14)
  }
  if (steam) box(g, style === 'wood' ? '#914827' : ink, 0, 2.29, 0, 2.25, 0.18, 8.26)
  if (steam && lead) {
    disk(g, style === 'wood' ? '#39847b' : ink, 0, 0.6, -4.67, 0.55, 1.36).rotation.x = Math.PI / 2
    for (const z of [-4.17, -4.77, -5.29])
      disk(g, accent, 0, 0.6, z, 0.565, 0.085).rotation.x = Math.PI / 2
    disk(g, body, 0, 0.6, -5.37, 0.36, 0.09).rotation.x = Math.PI / 2
    disk(g, ink, 0, 1.42, -5.03, 0.16, 0.72)
    disk(g, accent, 0, 1.8, -5.03, 0.23, 0.11)
    box(g, '#dd3847', 0, 0.12, -5.35, 1.78, 0.19, 0.36)
  } else if (tube) {
    disk(g, style === 'tube' ? '#dde6ee' : '#ffe2a7', 0, 2.21, 0, 1.04, 8.12, 0.33).rotation.x = Math.PI / 2
    for (const x of [-0.43, 0.43]) box(g, body, x, 1.45, -4.04, 0.07, 0.9, 0.09)
    if (lead) box(g, accent, 0, 0.69, -4.06, 0.73, 0.5, 0.05)
  } else if (mono) {
    if (lead) ball(g, body, 0, 0.62, -4, 1.02, 0.47, 1.31)
    if (lead) box(g, accent, 0, 0.7, -5.24, 0.61, 0.11, 0.11)
    box(g, body, 0, 2.29, 0, 1.56, 0.19, 7.96)
  } else if (style === 'brick') {
    box(g, body, 0, 2.29, 0, 2.02, 0.15, 8.04)
    for (let z = -3.5; z <= 3.5; z++)
      for (const x of [-0.51, 0.51]) disk(g, accent, x, 2.45, z, 0.32, 0.23)
  } else if (style === 'metro') {
    box(g, body, 0, 2.27, 0, 1.98, 0.17, 8)
    for (const end of [-1, 1]) {
      for (let i = 0; i < 7; i++) box(g, ink, 0, 2.42, end * (1.28 + 0.21 * i), 1.36, 0.17, 0.13)
      box(g, '#ffc43d', 0, 2.03, end * 4.09, 1.09, 0.12, 0.04)
    }
  } else if (!steam) {
    for (const z of [-2.26, 2.26]) box(g, '#c5dbe1', 0, 2.38, z, 1.23, 0.15, 1.59)
    for (const x of [-0.44, 0.44]) {
      box(g, ink, x, 2.55, 0, 0.08, 0.08, 1.37).rotation.x = -0.33
      box(g, ink, x, 2.98, 0, 0.08, 0.08, 1.37).rotation.x = 0.33
    }
    box(g, ink, 0, 3.21, -0.65, 1.38, 0.08, 0.09)
  }
  return bake(g)
}

export function turntable(parent: T.Group) {
  const stand = group(parent)
  disk(stand, ink, 0, -0.58, -0.45, 5.46, 0.28)
  disk(stand, '#28cba8', 0, -0.415, -0.45, 5.44, 0.09)
  disk(stand, '#e7f3f2', 0, -0.34, -0.45, 5.4, 0.09)
  for (const x of [-0.75, 0.75]) box(stand, '#556577', x, -0.26, -0.45, 0.16, 0.08, 10)
  return bake(stand)
}

export function carriage(root: T.Group, index: number) {
  const lead = index === 0, last = index === coaches.length - 1
  const designs = fleet.map(([id]) => exterior(root, id, lead))
  const connection = group(root)
  if (!last) {
    // Overlap both floors and side frames so the joint stays enclosed on curves.
    const length = spacing - 8 + 0.24
    box(connection, '#326091', 0, 0.37, spacing / 2, 1.1, 0.08, length)
    box(connection, ink, 0, 2.04, spacing / 2, 1.25, 0.17, length)
    for (const side of [-1, 1]) {
      box(connection, '#384361', side * 0.55, 1.2, spacing / 2, 0.12, 1.68, length)
      for (let i = -2; i <= 2; i++)
        box(connection, '#637088', side * 0.55, 1.2, spacing / 2 + i * 0.12, 0.18, 1.66, 0.05)
    }
    bake(connection)
  }
  const cap = lead ? box(root, ink, 0, 0.71, 4, 1, 0.66, 0.13) : undefined
  const shell = group(root)
  const trim = group(root)
  box(shell, ink, 0, 0.24, 0, 2, 0.26, 8)
  box(shell, '#86babe', 0, 0.38, 0, 1.97, 0.04, 7.96)
  box(shell, ['#326091', '#15786f', '#694fa5'][index], 0, 0.405, 0, 0.86, 0.012, 7.96)
  box(shell, white, 0, 2.18, 0, 2.05, 0.12, 8.06)
  box(shell, '#435777', 0, 2.29, 0, 1.76, 0.11, 7.86)
  for (const s of [-1, 1]) {
    for (const h of [-1, 1]) {
      const x = 0.969 * s, z = 2.32 * h
      box(shell, white, x, 0.67, z, 0.08, 0.67, 3.36)
      box(trim, blue, x, 0.556, z, 0.11, 0.338, 3.36)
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
    if (s < 0 ? lead : last) {
      box(trim, blue, 0, 0.65, 3.98 * s, 2.02, 0.72, 0.14)
      box(shell, ink, 0, 1.01, 3.98 * s, 2, 0.12, 0.16)
    } else {
      for (const x of [-0.73, 0.73])
        box(shell, ink, x, 1.15, 3.98 * s, 0.55, 1.53, 0.15)
    }
    if (!lead) {
      box(shell, index === 1 ? '#bc7546' : '#6346a1', 0.69 * s, 0.71, -3, 0.47, 0.1, 0.9)
      box(shell, ink, 0.69 * s, 0.53, -3, 0.11, 0.38, 0.1)
      if (index === 1) {
        disk(shell, gold, 0.74 * s, 0.95, -3, 0.029, 0.39)
        disk(shell, '#ffe39c', 0.74 * s, 1.15, -3, 0.14, 0.17)
      }
    }
    box(shell, ink, 0, 2.01, 3.98 * s, 2, 0.23, 0.16)
    for (const x of [-0.91, 0.91])
      box(shell, ink, x, 1.48, 3.98 * s, 0.18, 0.95, 0.15)
    if (lead) box(shell, ink, s * 0.68, 0.68, -4.06, 0.43, 0.23, 0.06)
    if (last) box(shell, '#e94152', s * 0.68, 0.68, 4.06, 0.35, 0.13, 0.06)
  }
  box(trim, blue, -0.97, 1.2, 0, 0.1, 1.75, 1.29)
  if (lead) box(shell, ink, 0, 0.64, -3.71, 1.87, 0.14, 0.5)
  bake(shell)
  const paint = new T.MeshStandardMaterial({ color: blue })
  for (const mesh of trim.children) (mesh as T.Mesh).material = paint
  const lamps = group(root)
  const doors = [-1, 1].map(s => {
    if (lead) ball(lamps, '#fffb9c', 0.68 * s, 0.68, -4.105, 0.15, 0.077, 0.043)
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
  const gauge = lead ? instruments(cab) : undefined
  return (dt: number, speed: number, door: number, lights: boolean, colour: string, style: string, preview: boolean) => {
    connection.visible = !preview
    if (cap) cap.visible = preview
    for (let i = 0; i < designs.length; i++) designs[i].visible = fleet[i][0] === style
    paint.color.set(colour)
    gauge?.(style, speed / 15, lights, door > 0, dt)
    lamps.visible = lights
    doors[1].position.z = 0.326 + door * 0.67
    doors[0].position.z = -doors[1].position.z
  }
}
