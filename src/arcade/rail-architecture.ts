import type * as T from 'three'
import { ball, box, cone, disk, group } from './common'
import { beam, gold, ice, ink, lamp, pane, sides, snow } from './rail-body'
import { rear, spacing } from './rail-walk.mjs'

const ivory = '#fff1cf', copper = '#ae5437', leaf = '#128364'
const rainbow = ['#fc5560', '#ff9635', '#ffda49', '#51df99', '#51cfff', '#9c7af1']

// An arch in the XY plane. Rotate its parent to run along the platform.
export function arch(g: T.Group, colour: string, x: number, y: number, z: number, w: number, h: number, size = 0.14) {
  const point = (a: number) => [x + w * Math.cos(a), y + h * Math.sin(a), z]
  for (let i = 0; i < 12; i++)
    beam(g, colour, point(i * Math.PI / 12), point((i + 1) * Math.PI / 12), size)
}

function clockFace(parent: T.Group, z: number) {
  const g = group(parent, 0, 4.83, z)
  box(g, ink, 0, 1.06, 0, 0.11, 1.19, 0.13)
  disk(g, gold, 0, 0, 0, 0.79, 0.32).rotation.x = Math.PI / 2
  disk(g, ink, 0, 0, 0, 0.72, 0.36).rotation.x = Math.PI / 2
  disk(g, ivory, 0, 0, 0, 0.63, 0.39).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    box(g, ink, 0.53 * Math.sin(a), 0.53 * Math.cos(a), 0, 0.04, 0.106, 0.412).rotation.z = -a
  }
  box(g, ink, 0, 0.21, 0, 0.042, 0.44, 0.42)
  for (const s of sides)
    beam(g, ink, [0, 0, s * 0.21], [-s * 0.28, -0.16, s * 0.21], 0.074)
  disk(g, copper, 0, 0, 0, 0.084, 0.49).rotation.x = Math.PI / 2
}

export function planter(g: T.Group, x: number, y: number, z: number) {
  box(g, copper, x, y, z, 0.48, 0.3, 1.67)
  box(g, gold, x, y + 0.14, z, 0.53, 0.064, 1.76)
  for (let j = -2; j <= 2; j++) {
    const h = j % 2 ? 0.36 : 0.52
    ball(g, j % 2 ? leaf : '#6fbd53', x, y + h, z + j * 0.31, 0.28, h, 0.27)
    ball(g, j % 2 ? '#fe6281' : lamp, x + 0.18, y + h * 1.6, z + j * 0.31, 0.107)
  }
}

// Build the far side first. Keep columns behind the Platform 2 path and
// attach overhead pieces to the same cutaway as the station roof.
export function valleyHall(g: T.Group, roof: T.Group, id: number, colour: string) {
  const mid = rear / 2
  if (!id) {
    for (const s of sides) {
      const x = 0.35 + s * 6.15
      for (const y of [3.96, 4.36]) box(roof, colour, x, y, mid, 0.26, 0.18, 34)
      for (let i = 0; i < 7; i++) {
        const z = mid - 16.5 + i * 5.5
        box(g, colour, x, 2.08, z, 0.17, 4.15, 0.17)
        for (const y of [0.56, 3.61]) box(g, gold, x, y, z, 0.28, 0.16, 0.28)
        for (const d of sides)
          beam(roof, colour, [x, 3.02, z], [x, 3.97, z + d * 1.17], 0.13)
        if (s === 1) {
          arch(roof, colour, 0.35, 4, z, 6.15, 2.54, 0.19)
          arch(roof, ivory, 0.35, 4, z, 5.98, 2.34, 0.073)
        }
      }
    }
    for (let i = -5; i <= 5; i++) {
      const a = i * Math.PI / 12
      box(roof, i % 2 ? '#5b99af' : ivory, 0.35 + 6.15 * Math.sin(a), 4 + 2.54 * Math.cos(a), mid, 0.11, 0.13, 34)
    }
    for (const z of [mid - 16.5, mid + 16.5]) clockFace(roof, z)
  }
  for (const z of [0, spacing, rear]) {
    const facade = group(g, -6.38, 0, z)
    facade.rotation.y = Math.PI / 2
    if (id === 0 || id === 1 || id === 4) {
      // Brick train shed, flower conservatory and riveted bridge spans.
      const stone = !id ? copper : id === 1 ? leaf : '#765989'
      const height = id === 4 ? 3.6 : 2.53
      box(facade, stone, 0, 0.54, 0, 9.06, 1.3, 0.48)
      for (const x of [-2.22, 2.22]) {
        arch(facade, stone, x, height, 0, 2.18, 1.72, 0.38)
        arch(facade, ivory, x, height, 0.21, 2.06, 1.58, 0.13)
        for (let n = -2; n <= 2; n++)
          beam(facade, stone, [x, height, 0], [x + 2.06 * Math.sin(n * 0.55), height + 1.55 * Math.cos(n * 0.55), 0], 0.092)
        box(facade, stone, x, height, 0, 4.44, 0.16, 0.24)
        if (!id) {
          box(facade, pane, x, 1.78, -0.11, 4.31, 1.48, 0.09)
          for (let j = -2; j <= 2; j++)
            box(facade, '#7cbdca', x + j * 0.78, 1.84, -0.04, 0.68, 1.19, 0.09)
        }
        if (id === 1) planter(g, -5.91, 1.13, z + x)
        if (id === 4) for (const s of sides)
          beam(facade, colour, [x + s * 1.99, 1, 0], [x - s * 1.99, height, 0], 0.16)
      }
      for (const x of [-4.44, 0, 4.44]) {
        box(facade, stone, x, height / 2, 0, 0.39, height, 0.48)
        box(facade, ivory, x, height, 0, 0.52, 0.17, 0.56)
      }
    } else {
      // Timber lodge, mill loft or striped seaside pavilion.
      const wood = id === 2 ? '#834731' : id === 3 ? '#863d38' : '#10758f'
      const rise = id === 2 ? 2.6 : id === 3 ? 1.88 : 1.23
      box(facade, id === 3 ? '#de7350' : ivory, 0, 1.58, -0.38, 8.96, 3.28, 0.63)
      for (const s of sides) {
        beam(facade, colour, [0, 3.14 + rise, -0.16], [s * 4.59, 3.14, -0.16], 0.27, 2.46)
        beam(facade, ivory, [0, 3.14 + rise, 1.12], [s * 4.59, 3.14, 1.12], 0.17)
        beam(facade, wood, [0, 3.1, 0], [s * 2.19, 3.1 + rise / 2, 0], 0.15)
      }
      box(facade, wood, 0, 3.09, 0, 9, 0.24, 0.36)
      box(facade, wood, 0, 3.1 + rise / 2, 0, 0.18, rise, 0.18)
      for (const x of [-3.25, -1.08, 1.08, 3.25]) {
        box(facade, wood, x, 1.71, 0, 1.64, 1.98, 0.19)
        box(facade, pane, x, 1.71, 0.12, 1.39, 1.76, 0.08)
        for (const s of sides) for (const d of sides)
          box(facade, id === 2 ? lamp : ice, x + s * 0.32, 1.71 + d * 0.41, 0.18, 0.57, 0.74, 0.04)
        if (id === 5) for (let j = -2; j <= 2; j++)
          box(facade, j % 2 ? ivory : '#f8575c', x + j * 0.4, 2.75, 0.54, 0.4, 0.19, 1.16).rotation.x = 0.28
      }
    }
  }
}

// Each Cavern Line hall uses its own structural rhythm above the tiles.
export function cavernHall(roof: T.Group, id: number, colour: string) {
  for (let i = -2; i <= 4; i++) {
    const z = i * 8.6
    if (id === 0) {
      for (const x of [-1.52, 3.54]) {
        arch(roof, copper, x, 3.41, z, 2.52, 0.86, 0.24)
        arch(roof, lamp, x, 3.38, z, 2.45, 0.76, 0.076)
      }
    } else if (id === 1 || id === 2) {
      // The Museum has fluted columns, Old Town has brick vaults.
      for (const x of [-5.42, 6.36]) {
        box(roof, colour, x, 2.1, z, 0.38, 3.69, 0.64)
        for (const y of [0.68, 3, 3.26])
          box(roof, ivory, x, y, z, 0.53, 0.17, 0.99)
        if (id === 1) for (const n of [-1, 0, 1])
          box(roof, '#f8c078', x, 1.86, z + n * 0.18, 0.42, 2.1, 0.087)
        else for (let j = 0; j < 7; j++)
          box(roof, copper, x, 0.92 + j * 0.3, z, 0.4, 0.26, j % 2 ? 0.83 : 0.61)
      }
      arch(roof, id === 1 ? colour : copper, 0.36, 3.09, z, 5.7, 1.03, 0.26)
      for (const x of [-3.51, 3.98]) {
        disk(roof, gold, x, 3.71, z, 0.05, 0.83)
        disk(roof, lamp, x, 3.29, z, 0.34, 0.36)
        for (const y of [3.11, 3.47]) disk(roof, colour, x, y, z, 0.38, 0.07)
      }
    } else if (id === 3) {
      for (const x of [-1.52, 3.58]) {
        arch(roof, '#43eddc', x, 3.08, z, 2.42, 0.85)
        for (const d of sides) ball(roof, ice, x + d * 1.47, 3.54, z + d * 0.46, 0.21)
      }
    } else {
      for (const x of [-4.84, 2.86, 5.78]) for (let n = -2; n <= 2; n++) {
        const h = 1.23 - 0.27 * Math.abs(n)
        const gem = cone(roof, n % 2 ? '#b77bff' : ice, x, 4.04 - h / 2, z + n * 0.43, 0.34, h)
        gem.rotation.x = Math.PI + 0.18 * n
      }
    }
  }
}

// The Metro skyline is visible from both tracks. Keep the low foreground
// open beneath the silhouette so visitors and passing trains stand out.
export function metroHall(g: T.Group, id: number, colour: string) {
  for (const z of [0, spacing, rear]) {
    const bay = group(g, -6.63, 0, z)
    bay.rotation.y = Math.PI / 2
    box(bay, ink, 0, 0.21, 0, 9.06, 0.48, 1.68)
    if (id === 1) {
      for (let n = -4; n <= 4; n++) {
        const h = 3.43 + 2.02 * Math.cos(n * 0.85)
        disk(bay, n % 2 ? '#a849bb' : colour, n * 0.89, h / 2, 0, 0.37, h)
        disk(bay, gold, n * 0.89, h, 0, 0.42, 0.19)
        box(bay, ink, n * 0.89, h - 0.58, 0.37, 0.38, 0.59, 0.064)
      }
      for (const s of sides) {
        ball(bay, lamp, s * 0.86, 1.94, 0.54, 0.48, 0.32, 0.15)
        box(bay, lamp, s * 0.86 + 0.37, 2.93, 0.54, 0.16, 2.05, 0.13)
      }
      box(bay, lamp, 0.37, 3.91, 0.54, 1.88, 0.39, 0.13)
    } else if (id === 2) {
      rainbow.forEach((tint, i) => arch(bay, tint, 0, 1.44, 0, 4.38 - i * 0.29, 4.38 - i * 0.29, 0.32))
      for (const s of sides) for (let j = 0; j < 3; j++)
        ball(bay, snow, s * (3.7 - j * 0.54), 1.09, 0, 0.69, j === 1 ? 0.9 : 0.57, 0.62)
    } else if (id === 3) {
      for (const s of sides) {
        box(bay, colour, s * 4, 2.96, 0, 0.46, 5.92, 0.54)
        box(bay, snow, s * 4, 5.87, 0, 0.57, 0.22, 0.58)
        beam(bay, ink, [s * 4, 5.65, 0], [0, 2.8, 0], 0.13)
        for (let n = 1; n <= 5; n++) {
          const h = 2.4 + n * 0.43
          box(bay, ivory, s * n * 0.61, 0.4 + h / 2, 0, 0.058, h, 0.058)
        }
      }
    } else {
      for (const s of sides) {
        box(bay, colour, s * 3.94, 1.98, 0, 0.38, 3.96, 0.42)
        beam(bay, colour, [s * 4, 3.88, 0], [0, 5.01, 0], 0.38)
      }
      if (!id) {
        box(bay, colour, 0, 3.94, 0, 7.8, 0.46, 0.86)
        for (let j = -2; j <= 2; j++) box(bay, lamp, j * 1.27, 3.93, 0.44, 1.02, 0.21, 0.05)
      } else {
        const vertex = (n: number) => [1.52 * Math.sin(n * 4 * Math.PI / 5), 3.03 + 1.52 * Math.cos(n * 4 * Math.PI / 5), 0]
        for (let n = 0; n < 5; n++) beam(bay, gold, vertex(n), vertex(n + 1), 0.23)
        for (const s of sides) planter(g, -6.5, 0.64, z + s * 2.61)
      }
    }
  }
}

export function skyHall(g: T.Group, id: number, tint: string) {
  for (const z of [0, spacing, rear]) {
    const bay = group(g, -6.87, 0, z)
    bay.rotation.y = Math.PI / 2
    box(bay, ink, 0, 0.02, 0.4, 9.06, 0.39, 2.6)
    box(bay, tint, 0, -4, 0, 1.13, 8, 1.12)
    if (id === 2) {
      for (const s of sides) {
        beam(bay, copper, [s * 2.36, 0, 0], [s * 3.51, 3.94, 0], 0.32)
        for (let i = 0; i < 3; i++)
          ball(bay, i % 2 ? '#70c246' : leaf, s * (1.53 + i * 1.02), 4.2 - 0.21 * i, 0, 1.36, 0.95, 1.03)
        planter(g, -6.27, 0.47, z + s * 2.8)
        for (let i = 0; i < 4; i++) {
          const x = s * (1.36 + i * 0.61)
          beam(bay, leaf, [x, 3.9, 0.5], [x, 2.59 - 0.57 * (i % 2), 0.5], 0.095)
          ball(bay, '#ff8091', x, 2.59 - 0.57 * (i % 2), 0.5, 0.17)
        }
      }
    } else if (id === 3 || id === 4) {
      for (let n = -3; n <= 3; n++) {
        const h = 5.67 - 1.22 * Math.abs(n)
        if (id === 3) cone(bay, n % 2 ? '#c280fb' : ice, n * 1.1, h / 2, 0, 1.03, h).rotation.z = -n * 0.12
        else {
          disk(bay, snow, n * 1.12, h / 2, 0, 0.54, h)
          disk(bay, ice, n * 1.12, h, 0, 0.54, 0.64)
          ball(bay, snow, n * 1.12, h + 0.32, 0, 0.54)
        }
      }
    } else {
      for (let i = 0; i < 3; i++)
        arch(bay, id ? ['#ff5eae', '#55f2fc', '#ffe875'][i] : tint, 0, 1.12 + i * 0.6, 0, 4.36, 3.24, 0.19)
      for (const s of sides) box(bay, ink, s * 4.3, 1.42, 0, 0.29, 2.84, 0.29)
    }
  }
}

// Repeat the far-side motif over the walking route, above the kiosk signs.
// The central lift, stair entrances and the whole aisle stay unobstructed.
export function platformCanopy(g: T.Group, line: 'valley' | 'metro' | 'sky', id: number, colour: string) {
  if (!id) return
  const garden = (line === 'valley' && id === 1) || (line === 'sky' && id === 2)
  const y = line === 'sky' ? 3.75 : 3.31
  for (const z of [0, spacing, rear]) {
    if (line === 'valley') {
      for (const s of sides) {
        const at = z + s * 4.48
        box(g, colour, 6.48, 1.9, at, 0.15, 3.8, 0.15)
        beam(g, colour, [6.48, 2.66, at], [5.56, y + 0.25, at], 0.14)
        beam(g, colour, [6.48, 3.62, at], [2.78, y, at], 0.16)
        beam(g, ivory, [6.48, 4.34, at], [3.36, y, at], 0.093)
      }
      box(g, colour, 2.83, y, z, 0.18, 0.18, spacing)
      if (id === 1 || id === 4) {
        const truss = group(g, 6.39, 0, z)
        truss.rotation.y = -Math.PI / 2
        arch(truss, colour, 0, 2.91, 0, 4.41, 1.56, 0.18)
        for (let i = -3; i <= 3; i++) {
          const top = 2.91 + 1.56 * Math.sqrt(1 - (i / 4) ** 2)
          beam(truss, id === 4 ? gold : leaf, [i * 1.1, top, 0], [i * 1.1, y, -3.52], 0.082)
        }
      } else {
        for (let n = 0; n < 12; n++) {
          const tile = id === 5 ? n % 2 ? ivory : '#e65752' : colour
          const at = z + (n - 5.5) * spacing / 12
          box(g, tile, 4.72, 3.55, at, 4.13, 0.12, spacing / 12).rotation.z = 0.089
          box(g, id === 2 ? '#a9693b' : tile, 2.71, 3.22, at, 0.14, id === 3 ? 0.36 : 0.28, spacing / 12)
          if (id === 5) ball(g, tile, 2.71, 3.08, at, 0.088, 0.18, 0.37)
        }
        if (id === 2) for (const d of sides)
          beam(g, '#a9693b', [2.81, 3.06, z + d * 4.49], [2.81, 3.86, z], 0.13)
        if (id === 3) {
          const wheel = group(g, 6.36, 3.93, z)
          for (let j = 0; j < 8; j++) {
            const spoke = group(wheel)
            spoke.rotation.x = j * Math.PI / 4
            box(spoke, ivory, 0, 0.45, 0, 0.12, 0.92, 0.12)
            box(spoke, copper, 0, 0.89, 0, 0.33, 0.16, 0.73)
          }
        }
      }
    }
    if (garden) {
      for (const d of sides) {
        const at = z + d * 2.19
        const x = line === 'valley' ? 3.18 : 4.67
        const h = line === 'valley' ? 2.84 : 3.07
        box(g, colour, x, y + 0.02, at, 0.12, 0.12, 2.01)
        for (const s of sides) box(g, ink, x, (y + h) / 2, at + s * 0.69, 0.033, y - h, 0.033)
        planter(g, x, h, at)
        for (const s of sides) for (let n = 0; n < 3; n++)
          ball(g, n % 2 ? leaf : '#62b94e', x - 0.23, h - 0.18 * n, at + s * 0.54, 0.12, 0.17, 0.17)
      }
    }
    if (line === 'metro') {
      if (id === 1) {
        for (let n = -6; n <= 6; n++) {
          const at = z + n * 0.667
          box(g, snow, 2.27, 3.19, at, 1.27, 0.112, 0.63)
          if (![0, 3].includes((n + 7) % 7)) box(g, ink, 2.54, 3.065, at - 0.33, 0.76, 0.16, 0.29)
        }
      } else if (id === 2) {
        for (const [n, tint] of rainbow.entries())
          box(g, tint, 1.95 + n * 0.78, 3.24 - n * 0.045, z, 0.76, 0.12, spacing)
      } else {
        for (const s of sides) {
          beam(g, id === 3 ? copper : leaf, [6.29, 2.75, z + s * 4.5], [3.57, 3.26, z + s * 4.5], 0.17)
          box(g, gold, 2.6, 3.04, z + s * 2.08, 0.57, 0.36, 0.57).rotation.y = Math.PI / 4
          box(g, lamp, 2.6, 2.86, z + s * 2.08, 0.47, 0.11, 0.47).rotation.y = Math.PI / 4
        }
      }
    }
    if (line === 'sky' && !garden) {
      for (const s of sides) {
        const at = z + s * 2.44
        beam(g, tintForSky(id, s), [6.29, 3.35, at], [1.29, 4.14, at], 0.145)
        if (id === 3) for (let i = 0; i < 3; i++)
          cone(g, i % 2 ? ice : '#c495fb', 4.98, 3.26, at + i * 0.38, 0.26, i === 1 ? 1.19 : 0.79).rotation.x = Math.PI
        if (id === 4) for (let i = 0; i < 3; i++)
          ball(g, snow, 4.98, 3.46, at + i * 0.47, 0.43, i === 1 ? 0.53 : 0.35, 0.47)
      }
    }
  }
}

function tintForSky(id: number, s: number) {
  return id === 1 ? s === 1 ? '#ff67e1' : ice : snow
}
