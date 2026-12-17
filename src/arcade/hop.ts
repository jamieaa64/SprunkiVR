import { createCompanion } from '../characters'
import { spring } from '../physics.mjs'
import { rescueParty, finishX } from './rescue'
import { Cue, lifeFeedback, maxLives, recoilTime } from './hop-feedback'
import './hop.css'
import * as T from 'three'
import { group, hero, vec, clamp, type Game, type Hero, type Parts } from './common'
import { course, newSeed, levelDistance, levelCount, campaignDistance } from './hop-course.mjs'
import { hopLand } from './hop-land'

export function hop({ pack, sound, room, book, band }: Parts, who: Hero): Game {
  const world = new T.Group()
  const land = hopLand(world)
  const { notes } = land
  const rescue = rescueParty(world, { pack, sound, book })
  let seed = 0,
    level = 1,
    freed = 0
  let route: ReturnType<typeof course>
  function build(next: number, stage: number) {
    seed = next
    level = stage
    route = course(seed, level)
    land.build(route)
    rescue.arrange(route.islands, route.patrols, route.tempos)
  }
  const pair = room.live
  const runners = (pair ? [who, who === 'E' ? ('J' as const) : ('E' as const)] : [who]).map((id, i) => {
    const player = hero(world, id)
    const rex = id === 'E' ? createCompanion() : undefined
    if (rex) {
      rex.root.name = "E's T-rex"
      world.add(rex.root)
      rex.root.scale.setScalar(1.55)
    }
    const trail: { time: number; x: number; y: number }[] = []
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
      rex,
      trail,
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
  function reset(nextLevel = false) {
    ended = ''
    if (nextLevel) {
      freed += rescue.count()
      record = levelDistance * level
    } else {
      lives = maxLives
      record = score = freed = 0
    }
    build(nextLevel ? seed : newSeed(), nextLevel ? level + 1 : 1)
    time = 0
    paused = false
    for (const p of runners) {
      p.feedback.react(Cue.None, 0)
      p.checkpoint = 0
      p.left = p.right = p.keyHeld = false
      respawn(p)
      p.safe = 0
    }
    land.scroll(cameraX)
    runners.forEach(pose)
  }
  function scenery() {
    rescue.pose(time)
    for (const item of notes) {
      item.root.position.y = item.y + 0.08 * Math.sin(time * 4 + item.x)
      item.root.rotation.y = 0.55 * Math.sin(time * 3 + item.x)
    }
  }
  const groundAt = (x: number) => route.islands.find(([a, b]) => x > a - 0.09 && x < b + 0.09)
  function pose(p: Runner) {
    // Replay E’s footsteps so her companion follows jumps on host and guest alike.
    if (p.rex) {
      const { trail, pos, rex } = p,
        last = trail.at(-1)
      if (!last || time < last.time || Math.abs(last.x - pos.x) > 2 || Math.abs(last.y - pos.y) > 2)
        trail.length = 0
      if (trail.at(-1)?.time !== time) trail.push({ time, x: pos.x, y: pos.y })
      while (trail.length > 1 && trail[1].time <= time - 0.24) trail.shift()
      const target = trail[0]
      const x =
        target.x +
        (Math.abs(target.x - pos.x) < 0.55
          ? (target.x > pos.x ? 1 : -1) * (0.55 - Math.abs(target.x - pos.x))
          : 0)
      const ground = groundAt(x)
      rex.root.position.set(
        ground ? x : target.x,
        Math.max(ground?.[2] ?? -5, target.y) + 0.02,
        pos.z + 0.32,
      )
      rex.root.rotation.y = pos.x < target.x ? -1.03 : 1.03
      rex.animate(time, Math.abs(target.x - pos.x) > 0.08 ? Math.sin(time * 17) : 0)
    }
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
    // Keep the first runner on the ledge so both cameras see the charge.
    if (rescue.waiting && p.grounded && pos.x >= 38.3) {
      p.vx = p.stride = p.queued = 0
      return
    }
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
    pos.x = clamp(pos.x + p.vx * dt, -2.8, rescue.waiting ? 39.27 : rescue.health ? 42.26 : 43.37)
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
      for (const flag of route.flags) if (pos.x >= flag.x - 0.25) checkpoint(p, flag.x)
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
    record = Math.max(record, (level - 1) * levelDistance + Math.min(42, Math.floor(pos.x)))
    const stretch = landing.step(dt)
    player.root.scale.set(1.32 * (1 - stretch * 0.5), 1.32 * (1 + stretch), 1.32 * (1 - stretch * 0.5))
    player.root.rotation.y = T.MathUtils.damp(player.root.rotation.y, p.vx * 0.21, 12, dt)
    p.stride = p.grounded ? Math.sin(time * 14) * Math.abs(step) : 0.83
  }
  reset()
  return {
    world,
    get sky() {
      return route.theme.sky
    },
    title: 'Meadow Hop',
    music(stop = false) {
      band.nearby(stop || paused || ended ? [] : rescue.nearby(me.pos), time)
    },
    help: `Save the ${pack.mixed || pack.key === 'oc-deluxe' ? 'friends' : pack.key === 'dino' ? 'dinosaurs' : 'Sprunkis'} in four changing levels! Move closer to hear each part. Rescued friends follow you quietly. Jump on a Phase 2 head to rescue a friend. Each new blue flag restores one life up to ten. ${pack.key === 'sprunki' ? 'Your friends rush Mr Black and reveal his mask. ' : ''}Bounce on ${pack.boss} three times, then enter the portal. Both runners must reach it together. Cross the meadow, eclipse, crystal caves and sunset clouds. Use Left, Right and Jump, arrows or A/D and Space, or the Quest stick and trigger.`,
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
          freed +
          rescue.count() +
          ' of ' +
          rescue.total * level +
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
          (freed + saved === rescue.total * levelCount ? 'All ' : '') +
          (freed + saved) +
          ' freed!  •  ♫ ' +
          score +
          ' / ' +
          notes.length * levelCount
        )
      if (ended) return ended + '  •  Level ' + level + '  •  ' + (freed + saved) + ' rescued'
      if (rescue.freeing)
        return level < levelCount
          ? 'Through the portal!  •  Level ' + (level + 1) + ' ahead'
          : 'Through the portal!  •  ' + (freed + saved) + ' rescued'
      if (rescue.charging(time)) return 'Level ' + level + '  •  Friends, charge!'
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
          ? rescue.waiting
            ? pair && me.pos.x >= 38.3
              ? 'Wait for friend'
              : 'Reach Mr Black'
            : pack.boss + ' × ' + rescue.health
          : progress
      return (
        'Level ' +
        level +
        ' · ' +
        route.theme.name +
        '  •  ♥ ' +
        lives +
        '  •  ' +
        saved +
        ' / ' +
        rescue.total +
        ' saved  •  ♫ ' +
        score +
        '  •  ' +
        goal
      )
    },
    best: () => (ended === 'Finish!' ? campaignDistance : record),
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
        if (rescue.parade(time, dt)) {
          if (level < levelCount) {
            reset(true)
            return
          }
          ended = 'Finish!'
        }
      } else if (rescue.charging(time - dt)) {
        rescue.cues(time, time - dt)
        for (const p of runners) {
          if (p.pos.x >= 38.2) {
            p.pos.x = T.MathUtils.damp(p.pos.x, 38.77 + p.seat * 0.45, 6, dt)
            p.player.root.rotation.y = 0.57
            p.vx = p.stride = p.queued = 0
            p.safe = 1
          }
        }
      } else {
        rescue.patrol(time)
        advance(runners[0], input, dt)
        if (guest && !ended) advance(runners[1], guest, dt)
        if (!lives && !runners.some((p) => p.feedback.knocked())) ended = 'Try again'
        if (rescue.waiting && runners.every((p) => p.grounded && p.pos.x >= 38.3))
          rescue.startAttack(time)
        if (!rescue.charging(time)) rescue.follow(runners, dt, time)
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
      land.scroll(cameraX)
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
      seed,
      level,
      freed,
      ...runners.flatMap((p) => [p.feedback.cue, p.feedback.at]),
    ],
    apply(data) {
      let k = 0
      const meta = data.length - runners.length * 2 - 3
      const changed = seed !== data[meta] || level !== data[meta + 1]
      if (changed) {
        build(data[meta], data[meta + 1])
        cameraX = 2
      }
      freed = data[meta + 2]
      const previousTime = changed ? 0 : time
      time = data[k++]
      lives = clamp(data[k++], 0, maxLives)
      if (data[k] > score) sound(670, 1190, 0.15)
      score = data[k++]
      paused = !!data[k++]
      ended = ['Try again', '', 'Finish!'][data[k++] + 1] ?? ''
      record = clamp(Math.floor(data[k++]), 0, campaignDistance)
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
      land.scroll(cameraX)
    },
  }
}
