import type { Group } from 'three'
import { ball, box, cone, disk, group } from './common'

function glint(g: Group, x: number, y: number, z: number, r: number) {
  for (const side of [-1, 1]) {
    cone(g, '#fffcbe', x, y + side * r * 0.48, z, r * 0.15, r).rotation.z = side > 0 ? 0 : Math.PI
    cone(g, '#fffcbe', x + side * r * 0.31, y, z, r * 0.13, r * 0.65).rotation.z = (-side * Math.PI) / 2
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
