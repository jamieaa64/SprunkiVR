import * as T from 'three'
import { bake, box, disk, group, ball } from './common'
import { steamPowered } from './rail-engines.mjs'
import { coaches, spacing } from './rail-walk.mjs'
import { fittings } from './rail-fittings'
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
  const steam = steamPowered(style)
  const tube = style === 'tube' || style === 'heritage'
  const mono = style === 'mono'
  fittings(g, style, lead)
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
    if (lead) {
      // Wrap the driving end around the front windscreen. Coaches keep
      // the long sight line along the windows and their own end markers.
      const x = side * 1.017
      box(g, steam ? body : accent, x, 1.47, -2.44, 0.067, 1.31, 0.39)
      if (style === 'metro' || style === 'electric' || mono) {
        box(g, ink, x, 1.48, -3.77, 0.1, 1.27, 0.18).rotation.x = 0.32
        for (let i = 0; i < 3; i++)
          box(g, accent, x + 0.027 * side, 0.69, -3.48 + i * 0.31, 0.05, 0.6, 0.145).rotation.x = -0.42
      }
    } else {
      for (const z of [-3.75, 3.75])
        box(g, accent, side * 1.025, 1.42, z, 0.04, 1.46, 0.16)
    }
    if (mono) {
      box(g, '#1e4962', side * 0.72, 0.08, 0, 0.49, 0.32, 7.85)
      box(g, accent, side * 0.96, 0.11, 0, 0.04, 0.08, 7.72)
    } else {
      for (const z of [-3.24, -2.45, 2.45, 3.24]) {
        if (steam && lead && z < 0) continue
        const r = steam ? 0.35 : 0.245
        disk(g, ink, side * 0.75, r - 0.22, z, r, 0.25).rotation.z = Math.PI / 2
        disk(g, steam ? accent : '#7a8694', side * 0.89, r - 0.22, z, r * 0.69, 0.04).rotation.z = Math.PI / 2
        if (steam) disk(g, ink, side * 0.92, 0.13, z, 0.08, 0.03).rotation.z = Math.PI / 2
      }
    }
    box(g, body, 0, 2, side * 4.04, 2.025, 0.24, 0.08)
    box(g, ink, 0, 0.34, side * 4.08, 2, 0.12, 0.14)
  }
  if (steam && !lead) {
    disk(g, style === 'wood' ? '#913422' : '#27504b', 0, 2.2, 0, 1.12, 8.23, 0.27).rotation.x = Math.PI / 2
    for (const z of [-2.36, 0, 2.36]) disk(g, gold, 0, 2.45, z, 0.17, 0.12)
  }
  if (steam && lead) {
    const boiler = style === 'wood' ? '#388473' : '#263447'
    disk(g, boiler, 0, 0.6, -5.35, 0.612, 2.83).rotation.x = Math.PI / 2
    for (const z of [-4.17, -4.9, -5.73, -6.66])
      disk(g, accent, 0, 0.6, z, 0.632, 0.077).rotation.x = Math.PI / 2
    disk(g, body, 0, 0.6, -6.77, 0.48, 0.088).rotation.x = Math.PI / 2
    box(g, '#dd3847', 0, 0.12, -6.69, 1.86, 0.19, 0.4)
    for (const side of [-1, 1]) {
      box(g, ink, side * 0.73, 0.21, -5.38, 0.33, 0.12, 2.66)
      disk(g, accent, side * 0.62, 0.8, -5.31, 0.034, 2.58).rotation.x = Math.PI / 2
      for (const z of [-5.38, -6.12]) {
        disk(g, ink, side * 0.73, 0.07, z, 0.244, 0.21).rotation.z = Math.PI / 2
        disk(g, body, side * 0.85, 0.07, z, 0.177, 0.046).rotation.z = Math.PI / 2
      }
      if (style === 'wood') for (let i = 0; i < 5; i++)
        box(g, '#aa4427', side * (0.06 + i * 0.17), 0.055, -6.97, 0.065, 0.49, 0.09).rotation.x = 0.66
    }
  } else if (tube) {
    disk(g, style === 'tube' ? '#dde6ee' : '#ffe2a7', 0, 2.21, 0, 1.04, 8.12, 0.33).rotation.x = Math.PI / 2
    if (lead) for (const x of [-0.43, 0.43]) box(g, body, x, 1.45, -4.04, 0.07, 0.9, 0.09)
    if (lead) {
      box(g, accent, 0, 0.69, -4.086, 0.73, 0.5, 0.05)
      box(g, ink, 0, 2.05, -4.11, 1.3, 0.21, 0.06)
      box(g, '#ffbf45', 0, 2.05, -4.15, 0.79, 0.075, 0.03)
      if (style === 'heritage') {
        disk(g, gold, 0, 2.36, -4.067, 0.17, 0.17).rotation.x = Math.PI / 2
        for (const z of [-2, 0, 2]) box(g, '#8d2230', 0, 2.52, z, 0.84, 0.14, 0.8)
      }
    }
  } else if (mono) {
    if (lead) ball(g, body, 0, 0.62, -4, 1.02, 0.47, 1.31)
    if (lead) {
      box(g, accent, 0, 0.7, -5.24, 0.61, 0.11, 0.11)
      ball(g, '#27889e', 0, 2.21, -3.71, 1.035, 0.28, 1.09)
    }
    box(g, body, 0, 2.29, 0, 1.56, 0.19, 7.96)
  } else if (style === 'brick') {
    box(g, body, 0, 2.29, 0, 2.02, 0.15, 8.04)
    if (lead) {
      box(g, '#e44437', 0, 0.56, -4.37, 1.96, 0.33, 0.65)
      box(g, gold, 0, 0.81, -4.26, 1.71, 0.2, 0.45)
    }
    for (let z = -3.5; z <= 3.5; z++)
      for (const x of [-0.51, 0.51]) disk(g, accent, x, 2.45, z, 0.32, 0.23)
  } else if (style === 'metro') {
    box(g, body, 0, 2.27, 0, 1.98, 0.17, 8)
    if (lead) {
      box(g, '#463385', 0, 0.71, -4.17, 1.96, 0.65, 0.44).rotation.x = 0.32
      box(g, '#343457', 0, 2.14, -4.15, 2.05, 0.31, 0.56)
    }
    for (const end of [-1, 1]) {
      for (let i = 0; i < 7; i++) box(g, ink, 0, 2.42, end * (1.28 + 0.21 * i), 1.36, 0.17, 0.13)
      box(g, '#ffc43d', 0, 2.03, end * 4.09, 1.09, 0.12, 0.04)
    }
  } else if (!steam) {
    for (const z of [-2.26, 2.26]) box(g, '#c5dbe1', 0, 2.38, z, 1.23, 0.15, 1.59)
    if (!lead) return bake(g)
    box(g, body, 0, 0.71, -4.22, 1.94, 0.69, 0.47).rotation.x = 0.32
    box(g, accent, 0, 0.44, -4.49, 1.72, 0.115, 0.11)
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
    box(connection, '#101823', 0, 0.15, spacing / 2, 0.28, 0.16, length)
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const z = spacing / 2 + end * 0.29
        disk(connection, '#192332', side * 0.79, 0.29, z, 0.085, 0.4).rotation.x = Math.PI / 2
        disk(connection, '#89919d', side * 0.79, 0.29, z - end * 0.19, 0.123, 0.067).rotation.x = Math.PI / 2
      }
      box(connection, '#384361', side * 0.55, 1.2, spacing / 2, 0.12, 1.68, length)
      for (let i = -3; i <= 3; i++)
        box(connection, '#637088', side * 0.55, 1.2, spacing / 2 + i * 0.12, 0.18, 1.66, 0.05)
    }
    bake(connection)
  }
  const cap = lead ? box(root, ink, 0, 0.71, 4, 1, 0.66, 0.13) : undefined
  const shell = group(root)
  const roof = group(root)
  const trim = group(root)
  box(shell, ink, 0, 0.24, 0, 2, 0.26, 8)
  box(shell, '#86babe', 0, 0.38, 0, 1.97, 0.04, 7.96)
  box(shell, ['#326091', '#15786f', '#694fa5'][index], 0, 0.405, 0, 0.86, 0.012, 7.96)
  box(roof, white, 0, 2.18, 0, 2.05, 0.12, 8.06)
  box(roof, '#435777', 0, 2.29, 0, 1.76, 0.11, 7.86)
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
    box(trim, blue, s * 0.97, 2.08, 0, 0.1, 0.16, 8)
    box(shell, gold, 0.82 * s, 1.23, -0.7, 0.045, 1.72, 0.045)
    box(roof, white, 0.43 * s, 2.111, 0, 0.105, 0.05, 7.7)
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
  bake(roof)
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
  return (door: number, lights: boolean, colour: string, style: string, preview: boolean) => {
    connection.visible = !preview
    if (cap) cap.visible = preview
    for (let i = 0; i < designs.length; i++) designs[i].visible = fleet[i][0] === style
    paint.color.set(colour)
    roof.visible = !(lead && steamPowered(style))
    lamps.visible = lights
    lamps.position.z = steamPowered(style) ? -2.67 : style === 'brick' ? -0.6 :
      style === 'electric' ? -0.42 : style === 'mono' ? -0.93 : style === 'metro' ? -0.31 : 0
    doors[1].position.z = 0.326 + door * 0.67
    doors[0].position.z = -doors[1].position.z
  }
}
