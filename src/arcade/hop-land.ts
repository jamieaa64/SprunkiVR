import * as T from 'three'
import { ball, box, bake, disk, group, note, pine, skies } from './common'
import { crossings, platform, terrainLinks, upper } from './hop-platforms'
import { backdrop, crystals, cycad, fossilFalls } from './hop-biomes'
import type { course } from './hop-course.mjs'

function eclipse(back: T.Group) {
  // A fixed backdrop follows horizontal progress, never head rotation.
  const moon = group(back, 3.5, 4.45, -10)
  for (const [r, z, colour] of [
    [2.03, 0, '#9e374b'],
    [1.76, 0.04, '#ff7651'],
    [1.57, 0.08, '#421736'],
  ] as const)
    disk(moon, colour, 0, 0, z, r, 0.028).rotation.x = Math.PI / 2
  ball(moon, '#ffe5b1', 0, 0, 0.14, 1.28, 0.57, 0.09)
  ball(moon, '#fa5237', 0, 0, 0.21, 0.54, 0.54, 0.08)
  ball(moon, '#260d2d', 0, 0, 0.27, 0.21, 0.52, 0.058)
  ball(moon, 'white', -0.13, 0.24, 0.33, 0.09)
  for (let i = 0; i < 72; i++)
    ball(
      back,
      i % 3 ? '#ff9669' : '#fecc95',
      15 * Math.sin(i * 2.4),
      0.7 + ((i * 1.68) % 9),
      -11,
      0.02 + 0.018 * (i % 3),
    )
  bake(back)
}

function deadTree(g: T.Group, x: number, y: number, size: number) {
  const tree = group(g, x, y, -0.83)
  tree.scale.setScalar(size)
  box(tree, '#291631', 0, 0.46, 0, 0.14, 0.98, 0.16).rotation.z = -0.11
  box(tree, '#291631', -0.01, 1.05, 0, 0.09, 0.48, 0.11).rotation.z = 0.36
  for (const s of [-1, 1]) {
    box(tree, '#291631', s * 0.19, 0.56 + s * 0.14, 0, 0.46, 0.091, 0.13).rotation.z = s * 0.54
    box(tree, '#291631', s * 0.36, 0.77 + s * 0.14, 0, 0.072, 0.24, 0.103).rotation.z = s * 0.2
    ball(tree, '#ff795a', s * 0.029, 0.43, 0.085, 0.016, 0.048, 0.015)
  }
}

const meadowColours = ['#ad6047', '#754861', '#6db43f', '#a3e558', '#7ec940', '#97da4b', '#d7884f']
const noteHeights = [
  [0.95, 1.39, 0.95],
  [0.8, 1.12, 1.5],
  [1.5, 1.12, 0.8],
  [1.41, 0.86, 1.41],
  [0.85, 0.85, 0.85],
]

export function hopLand(world: T.Group) {
  const land = group(world),
    day = group(world),
    dark = group(world)
  const { animate, launch } = crossings(world)
  skies(day)
  eclipse(dark)
  const notes = Array.from({ length: 27 }, () => ({
    root: note(world, '#ffb000', 0, 0, 0, 0.94),
    x: 0,
    y: 0,
  }))
  function build({
    islands,
    links,
    flags,
    night,
    biome,
    act,
    patterns,
    high,
    rest,
  }: ReturnType<typeof course>) {
    const [wall, base, rim, top, odd, even, brick] = meadowColours
    day.visible = biome === 0
    dark.visible = night
    for (const old of land.children) if (old instanceof T.Mesh) old.geometry.dispose()
    land.clear()
    terrainLinks(land, links, biome)
    for (const [i, [a, b, y]] of islands.entries()) {
      const x = (a + b) / 2,
        w = b - a
      if (biome) platform(land, biome, i, x, y, w, rest, act)
      else {
        box(land, wall, x, y - 3.12, 0, w, 5.92, 2.02)
        box(land, base, x, y - 4.61, 0, w, 4, 2.035)
        box(land, rim, x, y - 0.23, 0, w, 0.34, 2.12)
        box(land, top, x, y - 0.065, 0, w + 0.04, 0.13, 2.16)
        for (let k = 0; k / 3 <= w - 0.31; k++) {
          ball(land, k % 2 ? odd : even, a + 0.16 + k / 3, y - 0.28, 1, 0.18, 0.26, 0.14)
          if (k % 3 === 0 && a + 0.3 + k / 3 <= b - 0.24)
            box(land, brick, a + 0.3 + k / 3, y - 0.75 - (k % 2) * 0.48, 1.015, 0.34, 0.19, 0.035)
        }
      }
      for (let j = 0; j < 3; j++) {
        const item = notes[i * 3 + j]
        item.x = x + (i === 0 ? 1.28 : 0) + (j - 1) * Math.min(0.54 + patterns[i] * 0.1, w * 0.32)
        item.y = y + (i === rest ? 0.86 : noteHeights[patterns[i]][j])
        item.root.position.set(item.x, item.y, 0)
        item.root.visible = true
      }
      if (i === islands.length - 1) continue // Keep the portal and boss in clear view.
      const size = 1.02 + (i % 3) * 0.46
      const treeX = flags.some((flag) => flag.x >= a && flag.x <= b) ? b - 0.55 : a + 0.45
      if (biome === 3) {
        crystals(land, treeX, y, -0.79, size * 0.78)
        continue
      }
      if (biome === 4) continue
      if (biome === 2) {
        if (i && i !== rest && (i + act) % 2 === 0) continue
        cycad(land, treeX, y, size)
        for (let j = 0; j < 3; j++) {
          const px = x + j * 0.29 - 0.3
          ball(land, '#ffebb7', px, y + 0.14, -0.83, 0.14, 0.19, 0.14)
          ball(land, '#97705c', px + 0.05, y + 0.2, -0.713, 0.045)
        }
        continue
      }
      if (night) deadTree(land, treeX, y, size)
      else pine(land, treeX, y, -0.78, size)
      for (let j = 0; j < 4; j++) {
        const px = b - 0.32 - j * 0.23
        ball(land, night ? '#491636' : '#269977', px, y + 0.08, -0.78, 0.18, 0.17, 0.17)
        ball(land, night ? '#ff8b66' : j % 2 ? '#fffdf0' : '#ff568a', px, y + 0.28, -0.75, 0.1)
        if (night) ball(land, '#271329', px, y + 0.28, -0.68, 0.025, 0.069, 0.02)
      }
    }
    for (const { x, y } of flags) {
      disk(land, '#5a4664', x, y + 1.13, -0.25, 0.055, 2.25)
      ball(land, '#ffdb47', x, y + 2.32, -0.25, 0.12)
      box(land, '#386aec', x + 0.46, y + 1.82, -0.25, 0.9, 0.64, 0.064)
      note(land, '#fff9ed', x + 0.42, y + 1.76, -0.19, 1.05)
    }
    for (const [a, b, y] of high) upper(land, biome, a, b, y)
    if (biome === 2) fossilFalls(land, act === 2)
    else if (biome > 2) backdrop(land, biome === 3)
    else
      for (let j = 0; j < 38; j++) {
        const x = j * 1.65 - 8
        ball(
          land,
          night ? (j % 2 ? '#542046' : '#731e42') : j % 2 ? '#51c68b' : '#59d1b2',
          x,
          -3,
          -6 - (j % 3),
          3.3,
          4 + Math.sin(j * 3.7) * 2.2,
          2.9,
        )
        if (j % 3 === 0)
          for (const k of [-1, 0, 1])
            ball(
              land,
              night ? '#702441' : '#fffef6',
              x + k,
              4.8 + Math.sin(j) * 1.5,
              -7,
              1.1,
              k ? 0.41 : 0.81,
              0.7,
            )
      }
    bake(land)
  }
  return {
    notes,
    build,
    animate,
    launch,
    scroll(x: number) {
      day.position.x = dark.position.x = x
    },
  }
}
