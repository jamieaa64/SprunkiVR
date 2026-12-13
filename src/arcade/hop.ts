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
export function hop({ actor, sound }: Parts, who: Hero): Game {
  const world = new T.Group(),
    land = group(world),
    back = group(world)
  skies(back)
  const player = hero(world, who)
  const pos = player.root.position
  player.root.scale.setScalar(1.32)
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
  const landing = spring()
  let vx = 0,
    grace = 0
  let lives = 3,
    score = 0,
    time = 0,
    vy = 0,
    grounded = true,
    queued = 0,
    safe = 0,
    checkpoint = 0,
    cameraX = 2
  let left = false,
    right = false,
    keyHeld = false,
    ended = '',
    paused = false
  function respawn() {
    pos.set(checkpoint, checkpoint ? 0.6 : 0, 0)
    vx = vy = grace = 0
    landing.reset()
    player.root.scale.setScalar(1.32)
    safe = 1.4
    grounded = true
    cameraX = pos.x + 2
  }
  function lose() {
    if (--lives === 0) ended = 'Try again'
    sound(300, 80, 0.31)
    respawn()
  }
  function reset() {
    ended = ''
    lives = 3
    score = time = checkpoint = 0
    paused = false
    queued = 0
    left = right = keyHeld = false
    for (const item of [...notes, ...enemies]) item.root.visible = true
    respawn()
    safe = 0
  }
  reset()
  return {
    world,
    sky: '#77d6ff',
    title: 'Meadow Hop',
    help: 'Reach the pink flag. Jump on roaming Sprunkis to bounce, collect gold notes and watch the gaps. The blue flag saves your progress this run. Use arrow keys or A and D, then Space to jump. On Quest, use the left stick and trigger or pinch.',
    controls: () =>
      ended
        ? [['again', 'Play again', true]]
        : [
            ['left', '◀ Left', left],
            ['right', 'Right ▶', right],
            ['jump', 'Jump', true],
            ['pause', paused ? 'Resume' : 'Pause'],
          ],
    status: () =>
      (ended || '♫ ' + score + ' / ' + notes.length) +
      '   •   ' +
      (ended ? '♫ ' + score : Math.max(0, Math.floor(pos.x)) + ' / 43 m') +
      '   •   ' +
      '♥'.repeat(lives),
    action(key) {
      if (key === 'again') reset()
      if (key === 'pause') paused = !paused
      if (key === 'left') left = true
      if (key === 'right') right = true
      if (key === 'jump') queued = 0.14
    },
    release() {
      left = right = false
    },
    point(_ray, down) {
      if (down) queued = 0.14
    },
    camera(aspect) {
      const distance = Math.max(8.5, 4.65 / aspect)
      return {
        eye: vec(cameraX, 2.5 + distance * 0.149, distance),
        look: vec(cameraX, 1.58, 0),
        fov: 42,
      }
    },
    update(dt, input) {
      if (paused) return
      time += dt
      safe -= dt
      if (input.jump && !keyHeld) queued = 0.14
      keyHeld = input.jump
      if (ended) {
        player.pose(time, 0, true)
        player.root.visible = true
        return
      }
      // Allow a jump just after leaving an edge, including a late pinch.
      grace = grounded ? 0.085 : grace - dt
      if (grace > 0 && queued > 0) {
        grace = 0
        vy = 8.55
        grounded = false
        queued = 0
        sound(350, 890, 0.19)
      }
      queued -= dt
      const step = clamp(input.x + Number(right) - Number(left), -1, 1)
      vx = T.MathUtils.damp(vx, step * 4.45, grounded ? 24 : 13, dt)
      pos.x = clamp(pos.x + vx * dt, -2.8, 43.55)
      const last = pos.y
      pos.y += (vy - 9 * dt) * dt
      vy -= 18 * dt
      const ground = islands.find(([a, b]) => pos.x > a - 0.09 && pos.x < b + 0.09)
      grounded = false
      if (ground && vy <= 0 && last >= ground[2] - 0.002 && pos.y <= ground[2]) {
        if (vy < -1.2) landing.kick(Math.max(-6, vy * 0.67))
        vy = 0
        grounded = true
        pos.y = ground[2]
        if (pos.x > 14.7 && !checkpoint) {
          checkpoint = 15.04
          sound(480, 1380, 0.4)
        }
      }
      player.shade.visible = !!ground
      player.shade.position.y = (ground?.[2] ?? 0) + 0.02
      if (pos.y < -2.65) lose()
      for (const [i, mob] of enemies.entries()) {
        const m = mob.root
        if (!m.visible) continue
        const a = time * mob.pace + i * 2.7
        m.position.x = mob.lo + (mob.hi - mob.lo) * (0.5 + 0.5 * Math.sin(a))
        m.rotation.y = Math.cos(a) * 0.73
        m.rotation.z = 0.08 * Math.sin(time * 8)
        if (
          Math.abs(m.position.x - pos.x) > 0.43 ||
          pos.y > m.position.y + 0.8 ||
          pos.y < m.position.y - 0.5
        )
          continue
        if (vy < 0 && last > m.position.y + 0.53) {
          landing.kick(-4)
          grace = 0
          vy = 6.8
          m.visible = false
          sound(235, 680, 0.13)
        } else if (safe <= 0) lose()
      }
      for (const item of notes) {
        if (!item.root.visible) continue
        item.root.position.y = item.y + 0.08 * Math.sin(time * 4 + item.x)
        item.root.rotation.y = 0.55 * Math.sin(time * 3 + item.x)
        if (Math.abs(pos.x - item.x) < 0.38 && Math.abs(pos.y + 0.65 - item.y) < 0.59) {
          item.root.visible = false
          sound(570 + (score % 4) * 89, 1190, 0.16)
          score++
        }
      }
      if (pos.x >= 42.7 && grounded) {
        ended = 'Finish!'
        sound(520, 1700, 0.65)
      }
      cameraX = T.MathUtils.damp(cameraX, clamp(pos.x + 1.53, 1.65, 41), 8, dt)
      back.position.x = cameraX
      player.root.visible = safe < 0 || Math.sin(time * 27) > -0.55
      const stretch = landing.step(dt)
      player.root.scale.set(1.32 * (1 - stretch * 0.5), 1.32 * (1 + stretch), 1.32 * (1 - stretch * 0.5))
      player.root.rotation.y = T.MathUtils.damp(player.root.rotation.y, vx * 0.21, 12, dt)
      player.pose(time, grounded ? Math.sin(time * 14) * Math.abs(step) : 0.83, !grounded)
    },
  }
}
