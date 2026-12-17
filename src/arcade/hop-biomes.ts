import type { Group } from 'three'
import { ball, box, cone, disk, group } from './common'

function glint(g: Group, x: number, y: number, z: number, r: number) {
  for (const side of [-1, 1]) {
    cone(g, '#fffcbe', x, y + side * r * 0.48, z, r * 0.15, r).rotation.z = side > 0 ? 0 : Math.PI
    cone(g, '#fffcbe', x + side * r * 0.31, y, z, r * 0.13, r * 0.65).rotation.z =
      (-side * Math.PI) / 2
  }
}

export function crystals(g: Group, x: number, y: number, z: number, size: number) {
  const cluster = group(g, x, y, z)
  cluster.scale.setScalar(size)
  for (const side of [-1, 0, 1]) {
    const shard = group(cluster, side * 0.12, 0, side * 0.07)
    shard.rotation.z = -side * 0.43
    const h = side === 0 ? 0.87 : side === 1 ? 0.55 : 0.36
    const [body, tip] =
      side < 0 ? ['#8760ed', '#f9a7ff'] : side > 0 ? ['#376cf8', '#60efff'] : ['#08c0d8', '#acfaff']
    disk(shard, body, 0, h / 2, 0, 0.14, h)
    cone(shard, tip, 0, h + 0.12, 0, 0.14, 0.25)
    box(shard, tip, -0.065, h * 0.62, 0.129, 0.032, h * 0.63, 0.016)
  }
  glint(cluster, 0.24, 1.06, 0.08, 0.15)
}

function balloon(g: Group, x: number, y: number, z: number, size: number, color: string) {
  const b = group(g, x, y, z)
  b.scale.setScalar(size)
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5
    ball(
      b,
      i % 2 ? color : '#fff0b9',
      0.49 * Math.cos(angle),
      0,
      0.49 * Math.sin(angle),
      0.315,
      0.87,
      0.315,
    )
  }
  cone(b, color, 0, -0.8, 0, 0.56, 0.78).rotation.z = Math.PI
  disk(b, '#924754', 0, -1.08, 0, 0.19, 0.11)
  for (const s of [-1, 1]) box(b, '#8f4650', s * 0.15, -1.26, 0, 0.025, 0.34, 0.025)
  box(b, '#af5854', 0, -1.5, 0, 0.38, 0.28, 0.39)
  box(b, '#ffb65c', 0, -1.39, 0, 0.42, 0.09, 0.42)
}

export function cloud(g: Group, x: number, y: number, z: number, size: number) {
  for (const k of [-1, 0, 1])
    ball(g, '#fff2de', x + k * size * 0.72, y, z, size * 0.8, size * (k ? 0.37 : 0.65), size * 0.54)
}

// These are merged into the same static mesh as the course. Only the current
// level is retained, even when the team restarts or changes levels in VR.
export function backdrop(land: Group, cave: boolean) {
  for (let i = 0; i < 26; i++) {
    const x = i * 2.6 - 10
    const wave = Math.sin(i * 4.61)
    if (cave) {
      const h = 3.3 + wave * 1.8
      cone(land, i % 2 ? '#362780' : '#293c8b', x, 8 - h / 2, -8, 2.2, h + 2).rotation.z = Math.PI
      cone(land, i % 2 ? '#483593' : '#3551a6', x, -2, -7, 2.8, 7 + wave * 4)
      if (i % 3 === 0) crystals(land, x, -1, -5.5, 1.8 + wave * 0.55)
      glint(land, x, 3.1 + wave * 1.87, -6, 0.12 + (i % 3) * 0.054)
    } else {
      ball(land, i % 2 ? '#ea889e' : '#f89c97', x, -3.5, -9, 4, 3 + wave, 2)
      cloud(land, x, 0.3 + wave * 0.73, -6, 1.75)
      if (i % 4 === 1) cloud(land, x, 5.45 + wave, -9, 1.28)
      if (i % 4 === 2)
        balloon(
          land,
          x,
          3.72 + wave * 0.91,
          -6.5,
          0.77 + wave * 0.24,
          ['#f94467', '#23afc6', '#8f55e5'][i % 3],
        )
      if (i % 8 === 4) disk(land, '#fff69c', x, 3.95, -11, 1.66, 0.07).rotation.x = Math.PI / 2
    }
  }
}

export function cycad(g: Group, x: number, y: number, scale: number) {
  const tree = group(g, x, y, -0.88)
  tree.scale.setScalar(scale)
  for (let k = 0; k < 6; k++)
    disk(tree, k % 2 ? '#ab5c35' : '#c37b41', 0, 0.07 + 0.126 * k, 0, 0.115 - k * 0.007, 0.13)
  for (let i = -2; i <= 2; i++) {
    const leaf = group(tree, 0, 0.75, 0)
    leaf.rotation.z = i * 0.75
    ball(leaf, i % 2 ? '#118859' : '#52b949', 0, 0.25, 0, 0.092, 0.35, 0.068)
    ball(leaf, '#bbec66', 0, 0.27, 0.059, 0.014, 0.23, 0.014)
  }
}

// A herd of long-necks at the foot of the falls. Mirror every second
// dinosaur, keeping their faces turned towards the nearest waterfall.
export function fossilFalls(land: Group, sunset: boolean) {
  // Act 2 swaps the river for a lava flow and the distant waterfalls
  // for volcanic vents. Keep the blue jumping springs cool in both acts.
  box(land, sunset ? '#f65d32' : '#21869d', 21, -2.47, -4, 74, 0.72, 15)
  for (let j = 0; j < 82; j++) {
    const x = ((j * 8.57) % 65) - 11
    ball(land, sunset ? '#ffcb55' : '#75e2df', x, -2.1, 2 - ((j * 3.17) % 10), 0.77, 0.027, 0.15)
  }
  for (let j = 0; j < 6; j++) {
    const x = j * 15 - 11
    const h = 9 + Math.sin(j * 2.49) * 2
    cone(land, sunset ? '#794059' : '#418383', x, 2.5, -15, 7.6, h)
    cone(land, sunset ? '#ff6645' : '#3f996d', x, 2.55 + h * 0.4, -15, 1.58, h * 0.21)
    if (sunset)
      for (let k = 0; k < 7; k++)
        ball(
          land,
          k % 2 ? '#d27262' : '#b46461',
          x + k * 0.51,
          2.5 + h / 2 + 0.47 * k,
          -15,
          0.45 + k * 0.13,
        )
  }
  for (let i = -1; i < 6; i++) {
    const x = i * 12
    const h = 3.5 + Math.sin(i * 3.6) * 0.83
    const rock = sunset ? '#a65c58' : '#438481'
    for (const s of [-1, 1]) {
      ball(land, rock, x + s * 3.6, -2, -10, 5.2, h + 2, 2)
      ball(land, sunset ? '#6f3f50' : '#418c58', x + s * 2, h - 0.45, -9, 2.46, 0.55, 1.2)
      for (let j = 0; j < 5; j++)
        ball(
          land,
          sunset ? '#814951' : '#24916c',
          x + s * (0.8 + j * 0.75),
          h - 0.25,
          -8.31,
          0.83,
          0.34 + 0.36 * Math.abs(Math.sin(i + j)),
          0.6,
        )
    }
    for (let j = -2; j <= 2; j++) {
      box(
        land,
        sunset ? (j % 2 ? '#ffbc48' : '#fb5428') : j % 2 ? '#9be7e9' : '#54c1d4',
        x + j * 0.37,
        h / 2 - 2.85,
        -7.9,
        0.39,
        h + 5.2,
        0.4,
      )
      ball(
        land,
        sunset ? '#ff922d' : '#d4fffa',
        x + j * 0.39,
        -1.9 + Math.sin(j) * 0.24,
        -7.5,
        0.86,
        0.54,
        0.64,
      )
    }
    const dino = group(land, x + 5.8, -1.44, -5.6)
    const side = i % 2 ? 1 : -1
    const skin = i % 2 ? '#336d76' : '#28715c'
    ball(dino, skin, 0, 0.35, 0, 2, 1.36, 0.86)
    ball(dino, skin, -side * 2.13, 0.55, 0, 1.96, 0.29, 0.36).rotation.z = -side * 0.22
    for (let j = 0; j < 10; j++)
      ball(
        dino,
        skin,
        side * (1.04 + Math.sin(j * 0.15)),
        0.87 + j * 0.42,
        0,
        0.63 - j * 0.04,
        0.83,
        0.44,
      )
    ball(dino, skin, side * 2.33, 4.87, 0, 0.75, 0.51, 0.52)
    ball(dino, '#93c76f', side * 2.62, 4.72, 0.27, 0.54, 0.29, 0.31)
    ball(dino, '#ffe79b', side * 2.16, 5.02, 0.5, 0.134)
    ball(dino, '#243451', side * 2.18, 5.02, 0.6, 0.072)
    for (let j = 0; j < 5; j++)
      ball(
        dino,
        '#88be75',
        side * (1.06 + Math.sin(j * 0.27)),
        1 + j * 0.77,
        0.43,
        0.13,
        0.16,
        0.08,
      )
  }
}
