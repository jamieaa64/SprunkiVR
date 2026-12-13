import { spring } from '../physics.mjs'
import { cast } from '../characters'
import { shadow } from '../meadow'
import * as T from 'three'
import {
  ball,
  box,
  bake,
  disk,
  group,
  hero,
  note,
  pine,
  skies,
  vec,
  clamp,
  type Game,
  type Hero,
  type Parts,
} from './common'

// Each pair of edges is in stage metres. Even the longest gap fits a running jump.
const islands = [
  [-3, 4, 0],
  [5.1, 8.8, 0.52],
  [10, 13.3, 1.02],
  [14.4, 19, 0.6],
  [20, 22.6, 1.18],
  [23.65, 27, 1.63],
  [28.25, 32, 0.75],
  [33.3, 37, 1.26],
  [38.2, 44, 1.62],
]
export function hop({ actor, sound, room }: Parts, who: Hero): Game {
  const world = new T.Group(),
    land = group(world),
    back = group(world)
  skies(back)
  const notes: { root: T.Group; x: number; y: number }[] = []
  const enemies: { root: T.Group; lo: number; hi: number; pace: number }[] = []
  function flag(x: number, y: number, color: string) {
    disk(land, '#5a4664', x, y + 1.13, -0.25, 0.055, 2.25)
    ball(land, '#ffdb47', x, y + 2.32, -0.25, 0.12)
    box(land, color, x + 0.46, y + 1.82, -0.25, 0.9, 0.64, 0.064)
    note(land, '#fff9ed', x + 0.42, y + 1.76, -0.19, 1.05)
  }
  for (const [i, [a, b, y]] of islands.entries()) {
    const x = (a + b) / 2,
      w = b - a
    box(land, '#ad6047', x, y - 0.86, 0, w - 0.14, 1.42, 1.96)
    box(land, '#754861', x, y - 1.65, 0, w - 0.68, 0.28, 1.46)
    box(land, '#6db43f', x, y - 0.23, 0, w, 0.34, 2.12)
    box(land, '#a3e558', x, y - 0.065, 0, w + 0.04, 0.13, 2.16)
    for (let k = 0; k < w * 3; k++) {
      ball(land, k % 2 ? '#7ec940' : '#97da4b', a + 0.16 + k / 3, y - 0.25, 1, 0.18, 0.26, 0.14)
      if (k % 3 === 0)
        box(land, '#d7884f', a + 0.3 + k / 3, y - 0.75 - (k % 2) * 0.48, 0.983, 0.34, 0.19, 0.035)
    }
    for (let j = 0; j < 3; j++) {
      const nx = (i === 0 ? x + 1.28 : x) + (j - 1) * 0.73,
        ny = y + 0.95 + (j === 1 ? 0.44 : 0)
      notes.push({ root: note(world, '#ffb000', nx, ny, 0, 0.94), x: nx, y: ny })
    }
    if ([1, 2, 3, 5, 6, 7, 8].includes(i)) {
      const root = group(world, x, y, 0)
      const body = actor((i * 3 + 2) % cast.length)
      body.scale.setScalar(1.35)
      root.add(body)
      shadow(root, 0, 0.015, 0, 0.82, 0.48)
      enemies.push({ root, lo: a + 0.52, hi: b - 0.54, pace: 0.7 + 0.07 * i })
    }
    pine(land, a + 0.45, y, -0.78, 1.02 + (i % 3) * 0.46)
    for (let j = 0; j < 4; j++) {
      const px = b - 0.32 - j * 0.23
      ball(land, '#269977', px, y + 0.08, -0.78, 0.18, 0.17, 0.17)
      ball(land, j % 2 ? '#fffdf0' : '#ff568a', px, y + 0.28, -0.75, 0.1)
    }
  }
  flag(15.04, 0.6, '#386aec')
  flag(43, 1.62, '#ff417c')
  for (let j = 0; j < 38; j++) {
    const x = j * 1.65 - 8
    ball(land, j % 2 ? '#51c68b' : '#59d1b2', x, -3, -6 - (j % 3), 3.3, 4 + Math.sin(j * 3.7) * 2.2, 2.9)
    if (j % 3 === 0)
      for (const k of [-1, 0, 1])
        ball(land, '#fffef6', x + k, 4.8 + Math.sin(j) * 1.5, -7, 1.1, k ? 0.41 : 0.81, 0.7)
  }
  bake(land)
  const pair = room.live
  const runners = (pair ? [who, who === 'E' ? ('J' as const) : ('E' as const)] : [who]).map((id, i) => {
    const player = hero(world, id)
    return {
      player,
      pos: player.root.position,
      spawn: pair ? (i ? 0.52 : -0.52) : 0,
      vx: 0,
      vy: 0,
      grace: 0,
      grounded: true,
      queued: 0,
      safe: 0,
      checkpoint: 0,
      left: false,
      right: false,
      keyHeld: false,
      landing: spring(),
      stride: 0,
    }
  })
  type Runner = (typeof runners)[number]
  const me = runners[pair && room.role === 'guest' ? 1 : 0]
  let lives = 3,
    score = 0,
    time = 0,
    cameraX = 2,
    ended = '',
    paused = false,
    record = 0
  function respawn(p: Runner) {
    p.pos.set(p.checkpoint || p.spawn, p.checkpoint ? 0.6 : 0, pair ? p.spawn * 0.32 : 0)
    p.vx = p.vy = p.grace = p.queued = p.stride = 0
    p.landing.reset()
    p.player.root.scale.setScalar(1.32)
    p.safe = 1.4
    p.grounded = true
    if (p === me) cameraX = p.pos.x + 2
  }
  function lose(p: Runner) {
    if (--lives <= 0) ended = 'Try again'
    sound(300, 80, 0.31)
    respawn(p)
  }
  function reset() {
    ended = ''
    lives = 3
    score = time = record = 0
    paused = false
    for (const p of runners) {
      p.checkpoint = 0
      p.left = p.right = p.keyHeld = false
      respawn(p)
      p.safe = 0
    }
    for (const item of [...notes, ...enemies]) item.root.visible = true
  }
  function scenery() {
    enemies.forEach((mob, i) => {
      const a = time * mob.pace + i * 2.7
      mob.root.position.x = mob.lo + (mob.hi - mob.lo) * (0.5 + 0.5 * Math.sin(a))
      mob.root.rotation.y = Math.cos(a) * 0.73
      mob.root.rotation.z = 0.08 * Math.sin(time * 8)
    })
    for (const item of notes) {
      item.root.position.y = item.y + 0.08 * Math.sin(time * 4 + item.x)
      item.root.rotation.y = 0.55 * Math.sin(time * 3 + item.x)
    }
  }
  const groundAt = (x: number) => islands.find(([a, b]) => x > a - 0.09 && x < b + 0.09)
  function pose(p: Runner) {
    const ground = groundAt(p.pos.x)
    const { player } = p
    player.shade.visible = !!ground
    player.shade.position.y = (ground?.[2] ?? 0) + 0.02
    player.root.visible = !!ended || p.safe < 0 || Math.sin(time * 27) > -0.55
    player.pose(time, ended ? 0 : p.stride, !p.grounded || !!ended)
  }
  function advance(p: Runner, input: import('./common').Input, dt: number) {
    const { pos, landing, player } = p
    p.safe -= dt
    if (input.jump && !p.keyHeld) p.queued = 0.14
    p.keyHeld = input.jump
    p.grace = p.grounded ? 0.085 : p.grace - dt
    if (p.grace > 0 && p.queued > 0) {
      p.grace = p.queued = 0
      p.vy = 8.55
      p.grounded = false
      sound(350, 890, 0.19)
    }
    p.queued -= dt
    const step = clamp(input.x + Number(p.right) - Number(p.left), -1, 1)
    p.vx = T.MathUtils.damp(p.vx, step * 4.45, p.grounded ? 24 : 13, dt)
    pos.x = clamp(pos.x + p.vx * dt, -2.8, 43.55)
    const last = pos.y
    pos.y += (p.vy - 9 * dt) * dt
    p.vy -= 18 * dt
    const ground = groundAt(pos.x)
    p.grounded = false
    if (ground && p.vy <= 0 && last >= ground[2] - 0.002 && pos.y <= ground[2]) {
      if (p.vy < -1.2) landing.kick(Math.max(-6, p.vy * 0.67))
      p.vy = 0
      p.grounded = true
      pos.y = ground[2]
      if (pos.x > 14.7 && !p.checkpoint) {
        p.checkpoint = 15.04
        sound(480, 1380, 0.4)
      }
    }
    if (pos.y < -2.65) lose(p)
    for (const { root: m } of enemies) {
      if (
        !m.visible ||
        Math.abs(m.position.x - pos.x) > 0.43 ||
        pos.y > m.position.y + 0.8 ||
        pos.y < m.position.y - 0.5
      )
        continue
      if (p.vy < 0 && last > m.position.y + 0.53) {
        landing.kick(-4)
        p.grace = 0
        p.vy = 6.8
        m.visible = false
        sound(235, 680, 0.13)
      } else if (p.safe <= 0) lose(p)
    }
    for (const item of notes) {
      if (
        item.root.visible &&
        Math.abs(pos.x - item.x) < 0.38 &&
        Math.abs(pos.y + 0.65 - item.y) < 0.59
      ) {
        item.root.visible = false
        sound(570 + (score % 4) * 89, 1190, 0.16)
        score++
      }
    }
    record = Math.max(record, Math.floor(pos.x))
    const stretch = landing.step(dt)
    player.root.scale.set(1.32 * (1 - stretch * 0.5), 1.32 * (1 + stretch), 1.32 * (1 - stretch * 0.5))
    player.root.rotation.y = T.MathUtils.damp(player.root.rotation.y, p.vx * 0.21, 12, dt)
    p.stride = p.grounded ? Math.sin(time * 14) * Math.abs(step) : 0.83
  }
  reset()
  return {
    world,
    sky: '#77d6ff',
    title: 'Meadow Hop',
    help: 'Reach the pink flag. Jump on roaming Sprunkis, collect notes and watch the gaps. In two-player mode both runners must finish. Use arrows or A/D and Space. On Quest use the left stick and trigger or pinch.',
    controls: () =>
      ended
        ? [['again', 'Play again', true]]
        : [
            ['left', '◀ Left', me.left],
            ['right', 'Right ▶', me.right],
            ['jump', 'Jump', true],
            ['pause', paused ? 'Resume' : 'Pause'],
          ],
    status: () =>
      (ended || '♫ ' + score + ' / ' + notes.length) +
      '   •   ' +
      (ended
        ? '♫ ' + score
        : pair
          ? runners
              .map(
                (p, i) =>
                  (i ? (who === 'E' ? 'J' : 'E') : who) + ' ' + Math.max(0, Math.floor(p.pos.x)) + 'm',
              )
              .join('  ')
          : Math.max(0, Math.floor(me.pos.x)) + ' / 43 m') +
      '   •   ' +
      '♥'.repeat(lives),
    best: () => (ended === 'Finish!' ? 43 : record),
    action(key, i = 0) {
      const p = runners[i]
      if (key === 'again') reset()
      if (key === 'pause') paused = !paused
      if (key === 'left') p.left = true
      if (key === 'right') p.right = true
      if (key === 'jump') p.queued = 0.14
    },
    release(i = 0) {
      runners[i].left = runners[i].right = false
    },
    camera(aspect) {
      const distance = Math.max(8.5, 4.65 / aspect)
      return {
        eye: vec(cameraX, 2.5 + distance * 0.149, distance),
        look: vec(cameraX, 1.58, 0),
        fov: 42,
      }
    },
    update(dt, input, guest) {
      if (paused || ended) return
      time += dt
      scenery()
      advance(runners[0], input, dt)
      if (guest && !ended) advance(runners[1], guest, dt)
      if (runners.every((p) => p.pos.x >= 42.7 && p.grounded)) {
        ended = 'Finish!'
        sound(520, 1700, 0.65)
      }
      cameraX = T.MathUtils.damp(cameraX, clamp(me.pos.x + 1.53, 1.65, 41), 8, dt)
      back.position.x = cameraX
      runners.forEach(pose)
    },
    pack: () => [
      time,
      lives,
      score,
      +paused,
      ended === 'Finish!' ? 1 : ended ? -1 : 0,
      record,
      ...runners.flatMap((p) => [
        p.pos.x,
        p.pos.y,
        p.safe,
        +p.grounded,
        p.stride,
        p.player.root.rotation.y,
        p.player.root.scale.y,
        +p.left,
        +p.right,
      ]),
      ...enemies.map((e) => +e.root.visible),
      ...notes.map((n) => +n.root.visible),
    ],
    apply(data) {
      let k = 0
      time = data[k++]
      lives = clamp(data[k++], 0, 3)
      if (data[k] > score) sound(670, 1190, 0.15)
      score = data[k++]
      paused = !!data[k++]
      ended = ['Try again', '', 'Finish!'][data[k++] + 1] ?? ''
      record = clamp(Math.floor(data[k++]), 0, 43)
      for (const p of runners) {
        p.pos.x = data[k++]
        p.pos.y = data[k++]
        p.safe = data[k++]
        if (p === me && p.grounded && !data[k]) sound(350, 890, 0.19)
        p.grounded = !!data[k++]
        p.stride = data[k++]
        p.player.root.rotation.y = data[k++]
        p.player.root.scale.y = data[k++]
        p.left = !!data[k++]
        p.right = !!data[k++]
        pose(p)
      }
      for (const item of [...enemies, ...notes]) item.root.visible = !!data[k++]
      scenery()
      cameraX = T.MathUtils.damp(cameraX, clamp(me.pos.x + 1.53, 1.65, 41), 8, 0.04)
      back.position.x = cameraX
    },
  }
}
