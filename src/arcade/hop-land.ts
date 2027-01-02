import { futureStage, rooftop } from './hop-future'
import * as T from 'three'
import { ball, box, bake, bakeSteps, disk, group, note, pine, skies } from './common'
import { crossings, meadowBank, platform, terrainLinks, upper, type Crate } from './hop-platforms'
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

const noteHeights = [
  [0.95, 1.39, 0.95],
  [0.8, 1.12, 1.5],
  [1.5, 1.12, 0.8],
  [1.41, 0.86, 1.41],
  [0.85, 0.85, 0.85],
]

// Score and save a note as soon as the magnet catches it. Only its visual
// journey continues, so another runner cannot score the same note in flight.
function courseNote(world: T.Group, index: number) {
  const root = note(world, '#ffb000', 0, 0, 0, 0.94)
  root.name = 'Hop note ' + index
  let target: T.Vector3 | undefined
  let start = 0, duration = 0
  let previewAt = -1, previewDuration = 0
  const height = (time: number, x: number, y: number) => y + 0.08 * Math.sin(time * 4 + x)
  function flight(x: number, y: number, at: number, runner: T.Vector3) {
    return 0.24 + 0.08 * Math.hypot(x - runner.x, height(at, x, y) - runner.y, runner.z)
  }
  function draw(x: number, y: number, runner: T.Vector3, at: number, t: number) {
    root.visible = t >= 0 && t < 1 && Math.abs(runner.x - x) <= 4
    if (!root.visible) return
    const arc = Math.sin(Math.PI * t)
    const pull = t * t * (3 - 2 * t)
    root.position.set(
      T.MathUtils.lerp(x, runner.x, pull),
      T.MathUtils.lerp(height(at, x, y), runner.y + 0.68, pull) + 0.56 * arc,
      (runner.z + 0.48) * pull + 0.24 * arc,
    )
    root.rotation.y = 0.55 * Math.sin(at * 3 + x) * (1 - t)
    root.rotation.z = -0.13 + 0.58 * arc * Math.sign(runner.x - x)
    root.scale.setScalar((0.94 + 0.22 * arc) * (1 - T.MathUtils.smoothstep(t, 0.72, 1)))
  }
  return {
    x: 0,
    y: 0,
    available: true,
    reset(available: boolean) {
      target = undefined
      previewAt = -1
      root.visible = this.available = available
      root.position.set(this.x, this.y, 0)
      root.rotation.set(0, 0, -0.13)
      root.scale.setScalar(0.94)
    },
    reached(pos: T.Vector3, pull: number) {
      return this.available && Math.abs(pos.x - this.x) < 0.38 + pull &&
        Math.abs(pos.y + 0.65 - this.y) < 0.59 + pull
    },
    collect(time: number, runner?: T.Vector3) {
      this.available = false
      target = runner
      root.visible = !!runner
      if (!runner) return
      start = time
      duration = flight(this.x, this.y, time, runner)
    },
    beginPreview() {
      previewAt = -1
    },
    preview(time: number, pos: T.Vector3, pull: number) {
      if (previewAt >= 0 || !this.reached(pos, pull)) return
      previewAt = time
      previewDuration = pull ? flight(this.x, this.y, time, pos) : 0
    },
    // Only the visual changes during replay. A corrected path restores the
    // note, and a confirmed catch continues the same arc on the local clock.
    pose(time: number, local?: T.Vector3, shown?: T.Vector3) {
      if (this.available) {
        if (shown && previewAt >= 0) {
          if (previewDuration) draw(this.x, this.y, shown, previewAt, (time - previewAt) / previewDuration)
          else root.visible = false
          return
        }
        root.visible = true
        root.position.set(this.x, height(time, this.x, this.y), 0)
        root.rotation.set(0, 0.55 * Math.sin(time * 3 + this.x), -0.13)
        root.scale.setScalar(0.94)
      } else if (target) {
        if (shown && target !== local) return
        draw(this.x, this.y, shown ?? target, start, (time - start) / duration)
        if (!shown && !root.visible) target = undefined
      }
    },
  }
}

export function* hopLand(world: T.Group) {
  const day = group(world),
    dark = group(world)
  const { animate, launch } = crossings(world)
  yield
  let active: ReturnType<typeof plan> | undefined
  skies(day)
  yield
  eclipse(dark)
  yield
  const noteGroup = group(world)
  const notes = Array.from({ length: 27 }, (_, i) => courseNote(noteGroup, i))
  // A plan owns only the next act's scenery. Its builders can stop at
  // any yield without touching the active platforms, notes or animation.
  function plan(route: ReturnType<typeof course>) {
    const root = new T.Group()
    const land = group(root)
    const future = futureStage(root)
    const crates: Crate[] = []
    return { root, future, crates, steps: build(land, future, crates, route) }
  }
  function* build(land: T.Group, future: ReturnType<typeof futureStage>, crates: Crate[], {
    islands,
    links,
    flags,
    night,
    biome,
    act,
    high,
    rest,
  }: ReturnType<typeof course>) {
    terrainLinks(land, links, biome, crates)
    for (const [i, [a, b, y]] of islands.entries()) {
      yield
      const x = (a + b) / 2,
        w = b - a
      if (biome >= 5) rooftop(group(land, x, y, 0), w, biome === 5, act)
      else if (biome) platform(land, biome, i, x, y, w, rest, act)
      else {
        meadowBank(land, x, y, w)
        for (let k = 0; k / 3 <= w - 0.31; k++) {
          ball(land, k % 2 ? '#7ec940' : '#97da4b', a + 0.16 + k / 3, y - 0.28, 1, 0.18, 0.26, 0.14)
          if (k % 3 === 0 && a + 0.3 + k / 3 <= b - 0.24)
            box(
              land,
              '#d7884f',
              a + 0.3 + k / 3,
              y - 0.75 - (k % 2) * 0.48,
              1.015,
              0.34,
              0.19,
              0.035,
            )
        }
      }
      if (i === islands.length - 1) continue // Keep the portal and boss in clear view.
      const size = 1.02 + (i % 3) * 0.46
      const treeX = flags.some((flag) => flag.x >= a && flag.x <= b) ? b - 0.55 : a + 0.45
      if (biome === 3) {
        crystals(land, treeX, y, -0.79, size * 0.78)
        continue
      }
      if (biome >= 4) continue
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
    yield
    yield* future.build(land, biome, act, links)
    if (biome === 2) fossilFalls(land, act === 2)
    else if (biome === 3 || biome === 4) backdrop(land, biome === 3)
    else if (biome < 2)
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
    yield
    yield* bakeSteps(land)
  }
  return {
    notes, noteGroup,
    plan,
    activate(next: ReturnType<typeof plan>, route: ReturnType<typeof course>) {
      if (active) {
        active.root.removeFromParent()
        active.root.traverse(m => {
          if (!(m instanceof T.Mesh)) return
          m.geometry.dispose()
          if (m.material instanceof T.MeshBasicMaterial) m.material.dispose()
        })
      }
      active = next
      world.add(next.root)
      day.visible = route.biome === 0
      dark.visible = route.night
      const { islands, rest, patterns } = route
      for (const [i, [a, b, y]] of islands.entries()) {
        const x = (a + b) / 2, w = b - a
        for (let j = 0; j < 3; j++) {
          const item = notes[i * 3 + j]
          item.x = x + (i === 0 ? 1.28 : 0) + (j - 1) * Math.min(0.54 + patterns[i] * 0.1, w * 0.32)
          item.y = y + (i === rest ? 0.86 : noteHeights[patterns[i]][j])
          item.reset(true)
        }
      }
    },
    animate(route: ReturnType<typeof course>, time: number, runners: { grounded: boolean; pos: T.Vector3 }[]) {
      for (const crate of active!.crates) {
        const standing = runners.some(p => p.grounded && Math.abs(p.pos.y - crate.top) < 0.001 &&
          Math.abs(p.pos.x - crate.mid) < crate.width / 2 + 0.24)
        if (standing && !crate.occupied) crate.hit = time
        crate.occupied = standing
        const age = time - crate.hit
        const squash = Math.sin(age * 25) * Math.exp(-age * 9)
        crate.body.scale.set(1 + squash * 0.17, 1 - squash * 0.33, 1)
        crate.dust.visible = age < 0.38
        if (crate.dust.visible) {
          const t = age / 0.38
          crate.dust.scale.set(0.68 + t, Math.sin(Math.PI * t), 1)
          crate.dust.position.y = crate.top + t * (0.6 - 0.95 * t)
        }
      }
      animate(route, time)
      active!.future.pose(time)
    },
    launch,
    scroll(x: number) {
      day.position.x = dark.position.x = x
      active!.future.scroll(x)
    },
  }
}
