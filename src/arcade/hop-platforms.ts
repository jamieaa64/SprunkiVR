import * as T from 'three'
import { bake, ball, box, cone, disk, group } from './common'
import { cloud } from './hop-biomes'
import { moonTimeLeft } from './hop-terrain.mjs'
import type { course } from './hop-course.mjs'

// A fossilised spine runs along the walking surface. The ribs curl down
// beneath it and the skull points towards the next jump.
const ribArc = new T.TorusGeometry(0.46, 0.071, 5, 10, 2.55)
function ribBridge(g: T.Group, w: number) {
  const ivory = '#ffe6aa'
  box(g, '#a75a35', 0, -0.16, 0, w - 0.09, 0.19, 0.81)
  const count = Math.ceil(w / 0.38)
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * w
    const arch = Math.sin((Math.PI * (i + 0.5)) / count)
    ball(g, ivory, x, -0.135, 0, (w / count) * 0.56, 0.14, 0.65)
    for (const s of [-1, 1]) {
      const rib = group(g, x, -0.1, s * 0.48)
      rib.rotation.z = -0.18
      const arc = ball(rib, ivory, 0, -0.46, 0, 1)
      arc.geometry = ribArc
      arc.rotation.set(0, (-s * Math.PI) / 2, -0.97)
      rib.scale.y = 0.7 + 0.84 * arch
    }
  }
  const skull = group(g, w / 2 - 0.41, -0.38, 0.82)
  ball(skull, ivory, -0.08, 0, 0, 0.36, 0.3, 0.42)
  ball(skull, ivory, 0.23, -0.08, 0, 0.25, 0.14, 0.34)
  ball(skull, '#6f403a', -0.025, 0.025, 0.386, 0.121, 0.119, 0.048)
  ball(skull, '#6f403a', 0.29, -0.053, 0.32, 0.047)
  for (let i = 0; i < 4; i++)
    cone(skull, '#fffae6', i * 0.1 + 0.08, -0.24, 0.2, 0.052, 0.18).rotation.z = Math.PI
}

function basalt(g: T.Group, w: number, hot: boolean) {
  const count = Math.ceil(w / 0.74)
  for (let i = 0; i < count; i++) {
    const width = w / count
    const x = (i + 0.5) * width - w / 2
    const depth = 0.62 + 0.14 * Math.sin(i * 4.74)
    const stone = group(g, x, 0, 0)
    stone.scale.set(width * 0.58, 1, depth * 1.32)
    for (const [y, h, color] of [
      [-2.98, 5.04, i % 2 ? '#533651' : '#453452'],
      [-0.39, 0.14, hot ? '#ff6734' : '#c56245'],
      [-0.215, 0.21, '#893e41'],
      [-0.055, 0.11, '#ffb353'],
    ] as const) {
      const pillar = disk(stone, color, 0, y, 0, 1, h)
      pillar.geometry = hexagon
    }
    for (let j = 0; j < 3; j++)
      box(
        stone,
        hot ? '#f84b36' : '#815166',
        0.1,
        -0.56 - j * 0.195,
        1,
        0.095,
        0.22,
        0.034,
      ).rotation.z = j % 2 ? 0.64 : -0.64
  }
}
const hexagon = new T.CylinderGeometry(1, 1, 1, 6)

// Give the four later worlds their own walkable silhouettes.
export function platform(
  land: T.Group,
  biome: number,
  i: number,
  x: number,
  y: number,
  w: number,
  rest: number,
  act: number,
) {
  const g = group(land, x, y, 0)
  if (biome === 1) {
    box(g, '#e9848b', 0, -0.05, 0, w, 0.1, 1.03)
    const n = Math.ceil(w / 0.52)
    for (let j = 0; j < n; j++) {
      const at = w * ((j + 0.5) / n - 0.5)
      const h = 0.74 + 1.3 * Math.cos((Math.PI * at) / w) + 0.21 * Math.sin(j * 4.85)
      box(g, j % 2 ? '#542054' : '#361d47', at, -h / 2 - 0.07, 0, w / n, h, 1.05)
      cone(g, '#281438', at, -h - 0.37, 0, (w / n) * 0.57, 0.8).rotation.z = Math.PI
      if (j % 3 === 1) {
        ball(g, '#ffac70', at, -0.48, 0.54, 0.15, 0.082, 0.026)
        ball(g, '#230c41', at, -0.48, 0.56, 0.035, 0.08, 0.023)
      }
    }
  } else if (biome === 2) {
    if (i !== rest && i !== 0 && i !== 8 && (i + act) % 2 === 0) ribBridge(g, w)
    else basalt(g, w, act === 2)
  } else if (biome === 3) {
    box(g, '#98fcff', 0, -0.07, 0, w, 0.14, 1.36)
    const n = Math.ceil(w / 0.51)
    for (let j = 0; j < n; j++) {
      const at = w * ((j + 0.5) / n - 0.5)
      const h = 1.26 + Math.cos(j * 2.39) * 0.64
      const shard = group(g, at, -0.12, 0)
      shard.rotation.z = -at * 0.13
      cone(shard, ['#3962d6', '#8848ee', '#1ccce7'][j % 3], 0, -h / 2, 0, 0.47, h).rotation.z =
        Math.PI
      cone(shard, '#58e1ff', 0, -h / 3, 0.39, 0.24, h * 0.68).rotation.z = Math.PI
    }
  } else {
    box(g, '#fff9e9', 0, -0.06, 0, w, 0.12, 0.92)
    for (let j = 0; j < 2; j++)
      for (let k = -w / 2 + 0.36; k < w / 2; k += 0.64) {
        const r = 0.33 + 0.09 * Math.sin(k * 5.67)
        ball(g, j ? '#fff9ed' : '#dba5da', k, -r - (j ? 0 : 0.31), 0, 0.51, r, j ? 0.84 : 0.73)
      }
  }
}

// Each side face ends where the next starts. Overlapping layers at the
// same x flicker when the camera looks across a hollow towards a bank.
export function meadowBank(land: T.Group, x: number, y: number, w: number) {
  function layer(colour: string, top: number, bottom: number, depth: number) {
    box(land, colour, x, y - (top + bottom) / 2, 0, w, bottom - top, depth)
  }
  layer('#a3e558', 0, 0.13, 2.16)
  layer('#6db43f', 0.13, 0.4, 2.12)
  layer('#ad6047', 0.4, 2.61, 2.02)
  layer('#754861', 2.61, 6.61, 2.035)
}

export type Crate = {
  body: T.Group; dust: T.Group; mid: number; width: number; top: number
  hit: number; occupied: boolean
}

// A sloped box uses the exact rise and run from the collision surface.
// Its vertical ends meet the flat banks without stairs or tiny gaps.
export function terrainLinks(
  land: T.Group,
  links: ReturnType<typeof course>['links'],
  biome: number,
  crates: Crate[],
) {
  const banks = [
    null,
    ['#e9848b', '#873563', '#361d47', 1.04],
    ['#ffb353', '#893e41', '#453452', 1.4],
    ['#98fcff', '#388fd2', '#553180', 1.32],
    ['#fff9e9', '#ffe6db', '#dba5da', 0.96],
    ['#58faff', '#472983', '#20154b', 1.57],
    ['#cde3e9', '#ffb12c', '#344665', 1.65],
  ] as const
  for (const { kind, x, end, floor, y, base } of links) {
    if (kind === 'dash' || kind === 'pit' || kind === 'glide' || kind === 'jet' || kind === 'moon')
      continue
    const w = end - x
    const mid = (x + end) / 2
    const block = kind === 'block'
    const hollow = kind === 'retry' || kind === 'climb'
    const dy = hollow || block ? 0 : y - floor
    const piece = group(land, mid, (block ? floor : base) + dy / 2)
    piece.matrixAutoUpdate = false
    piece.matrix.makeShear(dy / w, 0, 0, 0, 0, 0).setPosition(piece.position)
    if (!biome) meadowBank(piece, 0, 0, w)
    else {
      const [cap, rim, earth, depth] = banks[biome]!
      box(piece, earth, 0, -0.675, 0, w, 0.57, depth - 0.14)
      box(piece, rim, 0, -0.26, 0, w, 0.26, depth - 0.04)
      box(piece, cap, 0, -0.065, 0, w, 0.13, depth)
    }
    if (block) {
      const h = base - floor
      // Keep the moving shell separate from the merged terrain.
      const body = group(land.parent!, mid, floor)
      body.name = 'Jump crate'
      const crate = group(body, 0, h / 2)
      const dust = group(land.parent!, mid, base, 0.5)
      dust.visible = false
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          ball(dust, i % 2 ? '#fff9d2' : '#ffce51', side * (w / 2 + i * 0.13),
            0.38 - i * 0.1, 0.06 * i, 0.07, 0.14, 0.07).rotation.z = -side * (0.38 + i * 0.25)
        }
      }
      bake(dust)
      crates.push({ body, dust, mid, width: w, top: base, occupied: false, hit: -1 })
      const panel = h - 0.24
      box(crate, '#93432f', 0, 0, 0, w, panel, 1.37)
      box(crate, '#ec8d31', 0, 0, 0.694, w - 0.12, panel, 0.05)
      for (const side of [-1, 1]) {
        box(crate, '#ffcf56', 0, side * (h / 2 - 0.06), 0, w, 0.12, 1.48)
        box(crate, '#ffda66', side * (w / 2 - 0.09), 0, 0.715, 0.13, panel, 0.07)
        box(crate, '#fff8c9', side * 0.135, 0, 0.739, 0.37, 0.106, 0.042).rotation.z = -side * 0.68
        for (const top of [-1, 1])
          ball(crate, '#813d3d', side * (w / 2 - 0.09), top * (h / 2 - 0.12), 0.756, 0.041)
      }
      bake(body)
    } else if (hollow) {
      // The arrow sits behind the runner and points at the reachable bank.
      const sign = group(land, mid, base, -0.51)
      sign.scale.x = kind === 'climb' ? -1 : 1
      box(sign, '#784031', 0, 0.57, 0, 0.1, 1.12, 0.1)
      box(sign, '#56304b', 0, 1.24, 0, 0.82, 0.61, 0.14)
      box(sign, '#ffce50', 0, 1.24, 0.076, 0.74, 0.53, 0.04)
      const arrow = group(sign, 0, 1.24, 0.11)
      arrow.rotation.z = -0.45
      box(arrow, '#592745', 0, 0, 0, 0.49, 0.085, 0.03)
      for (const side of [-1, 1])
        box(arrow, '#592745', -0.125, side * 0.078, 0, 0.26, 0.084, 0.03).rotation.z = side * 0.76
    } else if (!biome && w > 0.5) {
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.5) / 5
        ball(
          land,
          i % 2 ? '#97da4b' : '#7ec940',
          x + w * t,
          floor + dy * t - 0.29,
          1,
          w * 0.11,
          0.24,
          0.14,
        )
        if (i % 2) ball(land, '#64b240', x + w * t, floor + dy * t, -0.63, 0.12, 0.16, 0.12)
      }
    }
  }
}

export function upper(land: T.Group, biome: number, a: number, b: number, y: number) {
  const x = (a + b) / 2
  const w = b - a
  if (biome === 2) {
    const bone = group(land, x, y - 0.12, 0)
    disk(bone, '#ffde9e', 0, 0, 0, 0.105, w - 0.25).rotation.z = Math.PI / 2
    for (const s of [-1, 1])
      for (const j of [-1, 1])
        ball(bone, '#fff1cc', s * (w / 2 - 0.13), j * 0.08, 0, 0.14, 0.11, 0.18)
  } else if (biome === 4) {
    const shelf = group(land, x, y, 0)
    shelf.scale.set(w / 3.1, 0.37, 0.76)
    cloud(shelf, 0, -0.65, 0, 1)
    box(land, '#fff8ed', x, y - 0.06, 0, w, 0.12, 0.64)
  } else {
    box(land, '#67498c', x, y - 0.113, 0, w, 0.13, 0.56)
    const trim =
      biome === 5
        ? '#fe54da'
        : biome === 6
          ? '#ff992a'
          : biome === 3
            ? '#3fe9fe'
            : biome === 1
              ? '#fda2ef'
              : '#ffdf68'
    box(land, trim, x, y - 0.04, 0, w + 0.04, 0.08, 0.64)
  }
  for (const side of [-1, 1])
    box(land, 'white', x + side * 0.075, y - 0.095, 0.33, 0.198, 0.05, 0.02).rotation.z =
      -side * 0.44
}

export function crossings(world: T.Group) {
  const bridges = Array.from({ length: 7 }, () => {
    const g = group(world)
    for (let i = -2; i <= 2; i++) {
      box(g, '#ffbdff', i * 0.2, -0.054, 0, 0.17, 0.105, 0.72)
      ball(g, '#a83edf', i * 0.2, -0.12, 0, 0.082, 0.09, 0.38)
    }
    return bake(g)
  })
  const vents = Array.from({ length: 3 }, () => {
    const g = group(world)
    disk(g, '#193e53', 0, 0.02, 0, 0.53, 0.04)
    disk(g, '#6efbff', 0, 0.05, 0, 0.42, 0.04)
    for (let j = 0; j < 10; j++)
      ball(g, '#79efff', 0.38 * Math.sin(j * 4), j * 0.12, 0.35 * Math.cos(j * 4), 0.052)
    return bake(g)
  })
  const pistons = vents.map(() => {
    const g = group(world)
    disk(g, '#384560', 0, 0.014, 0, 0.53, 0.028)
    disk(g, '#ff892a', 0, 0.046, 0, 0.47, 0.042)
    for (const side of [-1, 1])
      box(g, '#fff9c7', side * 0.14, 0.077, 0, 0.4, 0.029, 0.11).rotation.y = -side * 0.78
    return bake(g)
  })
  const plumes = vents.map(() => {
    const jet = group(world)
    for (let j = -1; j <= 1; j++) {
      const h = j ? 0.78 : 1
      disk(jet, j ? '#7ae8ff' : '#dffffd', j * 0.18, h / 2, -0.16, 0.087, h)
      ball(jet, 'white', j * 0.18, h, -0.16, 0.12, 0.03, 0.13)
    }
    return bake(jet)
  })
  const fired = vents.map(() => -10)
  function launch(i: number, time: number) {
    fired[i] = time
  }
  function animate(route: ReturnType<typeof course>, time: number) {
    bridges.forEach((g, i) => {
      const floor = route.bridges[i]
      const remaining = moonTimeLeft(time, i, route.act)
      g.visible = !!floor && remaining > 0
      if (!g.visible) return
      g.position.set((floor[0] + floor[1]) / 2, floor[2], 0)
      g.scale.x = floor[1] - floor[0]
      g.scale.z = Math.min(1, 0.12 + remaining * 1.3)
    })
    vents.forEach((g, i) => {
      const vent = route.vents[i]
      const jet = plumes[i]
      if (time === 0) fired[i] = -10
      const age = time - fired[i]
      jet.visible = !!vent && age >= 0 && age < 0.93
      const piston = pistons[i]
      piston.visible = !!vent && route.biome === 6
      g.visible = !!vent && !piston.visible
      if (!vent) return
      if (piston.visible) {
        piston.position.set(vent[0], vent[1], 0)
        piston.scale.y = 1 + (age >= 0 && age < 0.38 ? Math.sin((Math.PI * age) / 0.38) * 9 : 0)
      }
      if (jet.visible) {
        jet.position.set(vent[0], vent[1], 0)
        jet.scale.y = Math.max(
          0.05,
          (12.3 - 9 * age) * age * (1 - T.MathUtils.smoothstep(age, 0.56, 0.93)),
        )
      }
      g.position.set(vent[0], vent[1], 0)
      g.rotation.y = time * 1.7
      g.scale.y = 1.1 + 0.42 * Math.sin(time * 5)
    })
  }
  return { animate, launch }
}
