import { spring } from '../physics.mjs'
import { rescueParty, finishX } from './rescue'
import { Cue, lifeFeedback, maxLives, recoilTime } from './hop-feedback'
import './hop.css'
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
export function hop({ pack, sound, room, book }: Parts, who: Hero): Game {
  const world = new T.Group(),
    land = group(world),
    back = group(world)
  skies(back)
  const notes: { root: T.Group; x: number; y: number }[] = []
  const rescue = rescueParty(world, { pack, sound, book }, islands)
  function flag(x: number, y: number, color: string) {
    disk(land, '#5a4664', x, y + 1.13, -0.25, 0.055, 2.25)
    ball(land, '#ffdb47', x, y + 2.32, -0.25, 0.12)
    box(land, color, x + 0.46, y + 1.82, -0.25, 0.9, 0.64, 0.064)
    note(land, '#fff9ed', x + 0.42, y + 1.76, -0.19, 1.05)
  }
  const patrols = new Map([
    [1, 0],
    [2, 17],
    [3, 13],
    [5, 5],
    [6, 4],
    [7, 18],
  ])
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
    const patrol = patrols.get(i)
    if (i === 8) rescue.spawn(pack.bossIndex, 39.78, 41.45, y)
    else if (patrol !== undefined) rescue.spawn(patrol, a + 0.63, b - 0.56, y)
    pine(land, a + 0.45, y, -0.78, 1.02 + (i % 3) * 0.46)
    for (let j = 0; j < 4; j++) {
      const px = b - 0.32 - j * 0.23
      ball(land, '#269977', px, y + 0.08, -0.78, 0.18, 0.17, 0.17)
      ball(land, j % 2 ? '#fffdf0' : '#ff568a', px, y + 0.28, -0.75, 0.1)
    }
  }
  flag(15.04, 0.6, '#386aec')
  flag(33.66, 1.26, '#386aec')
  flag(38.6, 1.62, '#386aec')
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
    const shield = new T.Mesh(
      new T.TorusGeometry(0.31, 0.028, 6, 28),
      new T.MeshBasicMaterial({ color: '#fff6a2' }),
    )
    shield.rotation.x = -Math.PI / 2
    shield.position.y = 0.08
    shield.visible = false
    player.root.add(shield)
    return {
      player,
      feedback: lifeFeedback(world, player, sound),
      shield,
      seat: i,
      facing: 1,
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
  let lives = maxLives,
    score = 0,
    time = 0,
    cameraX = 2,
    ended = '',
    paused = false,
    record = 0
  function respawn(p: Runner) {
    p.pos.set(p.checkpoint || p.spawn, groundAt(p.checkpoint)?.[2] ?? 0, pair ? p.spawn * 0.32 : 0)
    p.vx = p.vy = p.grace = p.queued = p.stride = 0
    p.facing = 1
    p.landing.reset()
    p.player.root.rotation.y = 0
    p.player.root.scale.setScalar(1.32)
    p.safe = 1.4
    p.grounded = true
    if (p === me) cameraX = p.pos.x + 2
  }
  function lose(p: Runner, knockback = 0) {
    lives--
    if (knockback) {
      p.feedback.react(knockback < 0 ? Cue.KnockLeft : Cue.KnockRight, time)
      p.vx = p.vy = p.stride = p.queued = 0
      p.player.root.rotation.y = 0
      p.player.root.scale.setScalar(1.32)
      return
    }
    // A fall is already visible. Show the lost heart back on solid ground.
    p.feedback.react(Cue.Lost, time)
    if (!lives) ended = 'Try again'
    respawn(p)
  }
  function checkpoint(p: Runner, reached: number) {
    if (reached <= p.checkpoint) return
    // Both runners have their own return point, but share one award per flag.
    const first = runners.every((other) => reached > other.checkpoint)
    p.checkpoint = reached
    p.safe = Math.max(p.safe, 1.1)
    const heal = first && lives < maxLives
    if (heal) lives++
    p.feedback.react(heal ? Cue.Heal : Cue.Flag, time)
  }
  function reset() {
    ended = ''
    lives = maxLives
    score = time = record = 0
    paused = false
    for (const p of runners) {
      p.feedback.react(Cue.None, 0)
      p.checkpoint = 0
      p.left = p.right = p.keyHeld = false
      respawn(p)
      p.safe = 0
    }
    rescue.reset()
    for (const item of notes) item.root.visible = true
    runners.forEach(pose)
  }
  function scenery() {
    rescue.pose(time)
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
    // Show checkpoint protection with a ring instead of flashing the player in VR.
    p.shield.visible = p.safe > 0 && !ended && !rescue.freeing
    const finished = !!ended || rescue.freeing
    // Two close runners share a single readable counter. Prioritise the hit.
    const other = runners[1 - p.seat]
    const close =
      other && Math.abs(p.pos.x - other.pos.x) < 1.75 && Math.abs(p.pos.y - other.pos.y) < 0.85
    const showLives =
      !close || (p.feedback.at === other.feedback.at ? p === me : p.feedback.at > other.feedback.at)
    p.feedback.pose(time, lives, ended ? 0 : p.stride, !p.grounded || finished, finished, showLives)
  }
  function advance(p: Runner, input: import('./common').Input, dt: number) {
    const { pos, landing, player } = p
    if (p.feedback.knocked()) {
      if (time - p.feedback.at >= recoilTime) {
        p.feedback.react(Cue.Lost, p.feedback.at)
        if (lives) respawn(p)
      }
      return
    }
    if (!lives) return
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
    if (Math.abs(p.vx) > 0.28) p.facing = Math.sign(p.vx)
    pos.x = clamp(pos.x + p.vx * dt, -2.8, rescue.health ? 42.26 : 43.37)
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
      const reached = pos.x > 38.33 ? 38.6 : pos.x > 33.5 ? 33.66 : pos.x > 14.7 ? 15.04 : 0
      checkpoint(p, reached)
    }
    if (pos.y < -2.65) return lose(p)
    const contact = rescue.collide(p, p.seat, last, time)
    if (contact && contact !== 'bounce') return lose(p, contact.knockback)
    if (contact === 'bounce') {
      landing.kick(-4)
      p.grace = 0
      p.grounded = false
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
    record = Math.max(record, Math.min(42, Math.floor(pos.x)))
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
    help: `Save the ${pack.key === 'dino' ? 'dinosaurs' : 'Sprunkis'}! Land on a Phase 2 head to bring back its Phase 1 friend. They run and jump after you. Followers stay with you through falls. Each new blue flag restores one life, up to ten. You return to your last flag when you get hurt. Bounce on ${pack.boss} three times to unlock the portal, then take your friends through. Two players share lives and both runners must reach the portal. Hold Left or Right with one thumb and tap Jump with the other. Use arrows or A/D and Space. On Quest use the left stick and trigger or pinch.`,
    controls: () =>
      ended
        ? [['again', 'Play again', true]]
        : rescue.freeing
          ? [['pause', paused ? 'Resume' : 'Pause']]
          : [
              ['left', '◀ Left', me.left],
              ['right', 'Right ▶', me.right],
              ['jump', 'Jump', true],
              ['pause', paused ? 'Resume' : 'Pause'],
            ],
    result() {
      if (!ended) return
      const won = ended === 'Finish!'
      return {
        won,
        summary:
          rescue.count() +
          ' of ' +
          rescue.total +
          (won ? ' freed' : ' rescued') +
          '   •   ' +
          score +
          (score === 1 ? ' note' : ' notes'),
      }
    },
    status() {
      const saved = rescue.count()
      if (ended === 'Finish!')
        return (
          (saved === rescue.total ? 'All ' + saved : saved) +
          ' freed!  •  ♫ ' +
          score +
          ' / ' +
          notes.length
        )
      if (ended) return ended + '  •  ' + saved + ' rescued'
      if (rescue.freeing) return 'Through the portal!  •  ' + saved + ' rescued'
      const progress = pair
        ? runners
            .map(
              (p, i) =>
                (i ? (who === 'E' ? 'J' : 'E') : who) + ' ' + Math.max(0, Math.floor(p.pos.x)) + 'm',
            )
            .join('  ')
        : Math.max(0, Math.floor(me.pos.x)) + ' / 43 m'
      const goal = !rescue.health
        ? pair && me.pos.x >= finishX
          ? 'Wait for friend'
          : 'Enter portal'
        : me.pos.x >= 36
          ? pack.boss + ' × ' + rescue.health
          : progress
      return (
        '♥ ' + lives + '  •  ' + saved + ' / ' + rescue.total + ' saved  •  ♫ ' + score + '  •  ' + goal
      )
    },
    best: () => (ended === 'Finish!' ? 43 : record),
    action(key, i = 0) {
      const p = runners[i]
      if (key === 'again') reset()
      if (key === 'pause') paused = !paused
      if (key === 'left') p.left = true
      if (key === 'right') p.right = true
      if (key === 'jump' && !p.feedback.knocked() && !paused) p.queued = 0.14
    },
    release(i = 0) {
      runners[i].left = runners[i].right = false
    },
    camera(aspect) {
      // Leave room for a backwards stumble and its heart badge on narrow phones.
      const distance = Math.max(8.5, 6.9 / aspect)
      const lead = distance * aspect * Math.tan(T.MathUtils.degToRad(21)) - 1.65
      const x = clamp(cameraX, me.pos.x - lead, me.pos.x + lead)
      // Frame the higher jumps on the final island without tracking head bob.
      const rise = 1.23 * T.MathUtils.smoothstep(cameraX, 32, 39)
      return {
        eye: vec(x, rise + 2.5 + distance * 0.149, distance),
        look: vec(x, rise + 1.58, 0),
        fov: 42,
      }
    },
    update(dt, input, guest) {
      if (paused || ended) return
      time += dt
      if (rescue.freeing) {
        for (const p of runners) {
          p.pos.x = T.MathUtils.damp(p.pos.x, 43.5 - p.seat * 0.54, 6, dt)
          p.player.root.rotation.y = T.MathUtils.damp(p.player.root.rotation.y, -0.52, 6, dt)
        }
        if (rescue.parade(time, dt)) ended = 'Finish!'
      } else {
        rescue.patrol(time)
        advance(runners[0], input, dt)
        if (guest && !ended) advance(runners[1], guest, dt)
        if (!lives && !runners.some((p) => p.feedback.knocked())) ended = 'Try again'
        rescue.follow(runners, dt, time)
        if (
          lives &&
          !rescue.health &&
          runners.every((p) => p.pos.x >= finishX && p.grounded && !p.feedback.knocked())
        ) {
          rescue.release(time)
          for (const p of runners) p.stride = 0
        }
      }
      scenery()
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
      ...notes.map((n) => +n.root.visible),
      ...rescue.pack(),
      ...runners.flatMap((p) => [p.feedback.cue, p.feedback.at]),
    ],
    apply(data) {
      let k = 0
      const previousTime = time
      time = data[k++]
      lives = clamp(data[k++], 0, maxLives)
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
        const size = data[k++]
        p.player.root.scale.set((3 * 1.32 - size) / 2, size, (3 * 1.32 - size) / 2)
        p.left = !!data[k++]
        p.right = !!data[k++]
      }
      for (const item of notes) item.root.visible = !!data[k++]
      rescue.apply(data, k, time, previousTime)
      k = data.length - runners.length * 2
      for (const p of runners) p.feedback.react(data[k++], data[k++])
      runners.forEach(pose)
      scenery()
      cameraX = T.MathUtils.damp(cameraX, clamp(me.pos.x + 1.53, 1.65, 41), 8, 0.04)
      back.position.x = cameraX
    },
  }
}
