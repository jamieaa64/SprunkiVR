import * as T from 'three'
import { motion, flight, launch, reflectRim } from '../physics.mjs'
import { bonuses, level, ranks, cardStatus } from '../characters/packs.mjs'
import { heartPrice, runProgress, xpValues, xpGoal } from './blaster-xp.mjs'
import { pickups } from './orbs'
import './blaster.css'
import { chorus } from './chorus.mjs'
import { shadow } from '../meadow'
import {
  bake,
  ball,
  board,
  box,
  cone,
  disk,
  floor,
  group,
  hero,
  note,
  vec,
  type Game,
  type Hero,
  type Parts,
} from './common'

const radius = 4.9
export function blaster({ pack, sound, room, book, band }: Parts, who: Hero): Game {
  const world = new T.Group(),
    arena = group(world)
  disk(arena, '#342557', 0, -0.43, 0, 5.38, 0.68)
  disk(arena, '#f34fa9', 0, -0.19, 0, 5.44, 0.11)
  disk(arena, '#4efaff', 0, -0.08, 0, 5.39, 0.08)
  disk(arena, '#382b75', 0, -0.046, 0, 5.32, 0.09)
  for (let i = 1; i <= 6; i++)
    disk(arena, i % 2 ? '#6049a2' : '#524197', 0, -0.01 + i * 0.002, 0, 5.17 - i * 0.75, 0.02)
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      x = Math.sin(a),
      z = Math.cos(a)
    const color = i % 2 ? '#4bf1ff' : '#ff72c7'
    box(arena, color, 5.15 * x, 0.016, 5.15 * z, 0.42, 0.024, 0.095).rotation.y = a
    if (z < 0.38) {
      const h = 1.3 + Math.sin(a * 9) * 0.58
      box(arena, '#362467', x * 7.3, h * 0.5 - 1, z * 7.3, 0.65, h + 1, 0.68)
      for (let k = 0; k < 4; k++) box(arena, color, x * 7.3, h - 0.22 * k, z * 7.3, 0.68, 0.108, 0.72)
    }
    ball(arena, '#c6aeff', x * (11 + (i % 4)), (i % 7) - 2, z * 11, 0.045)
  }
  bake(arena)
  const pair = room.live
  function makePlayer(who: Hero) {
    const player = hero(world, who)
    player.root.scale.setScalar(1.65)
    player.shade.scale.set(1.22, 0.71, 1)
    const ring = group(world)
    for (let i = 0; i < 12; i++)
      box(
        ring,
        '#fff58a',
        0.57 * Math.sin((i * Math.PI) / 6),
        0.024,
        0.57 * Math.cos((i * Math.PI) / 6),
        0.21,
        0.02,
        0.055,
      ).rotation.y = (i * Math.PI) / 6
    bake(ring)

    return {
      player,
      ring,
      origin: player.root.position,
      aim: vec(),
      goal: vec(),
      cooldown: 0,
      auto: false,
      move: false,
      held: false,
      stride: 0,
    }
  }
  const team = [makePlayer(who)]
  if (pair) team.push(makePlayer(who === 'J' ? 'E' : 'J'))
  const me = team[pair && room.role === 'guest' ? 1 : 0]
  const foes = Array.from({ length: pack.bossIndex }, (_, i) => {
    const root = group(world)
    root.visible = false
    const face = pack.figure(i)
    root.add(face)
    const shade = shadow(world, 0, 0.012, 0, 0.88, 0.61)
    shade.visible = false
    const halo = group(root)
    for (let j = 0; j < 9; j++) {
      const a = (j * Math.PI * 2) / 9
      cone(
        halo,
        j % 2 ? '#f483f5' : '#ffec73',
        Math.sin(a) * 0.51,
        0.39 + Math.cos(a) * 0.51,
        0,
        0.055,
        0.22,
      ).rotation.z = -a
    }
    bake(halo)
    return {
      root,
      face,
      halo,
      shade,
      night: undefined as ReturnType<typeof pack.performer> | undefined,
      grace: 0,
      motion: motion(),
      life: 0,
      changed: false,
    }
  })
  const shots = Array.from({ length: 14 }, () => {
    const root = note(world, who === 'E' ? '#ffef54' : '#74fffb', 0, 0, 0, 0.92)
    root.visible = false
    return { root, dir: vec(), bounced: 0 }
  })
  const chorusMix = chorus()
  const orbs = pickups(world)
  let run = runProgress(),
    bought = false
  const album = book.current.album
  let rank = level(album.xp),
    perks = bonuses(rank)
  let award = '',
    awardUntil = 0
  function applyRank(after: number) {
    if (after <= rank || (pair && room.role === 'guest')) return
    const next = bonuses(after)
    lives += next.lives - perks.lives
    rank = after
    perks = next
  }
  function earn(i: number, night: boolean) {
    const rare = cardStatus(album, pack.key, i)
    const before = level(album.xp)
    book.collect(pack.key, i, night, night ? 2 : 1)
    const after = level(album.xp)
    applyRank(after)
    if (after > before || time >= awardUntil || rare < 1 + Number(night)) {
      award =
        after > before
          ? 'Rank ' + after + ' · ' + ranks[after - 1].reward
          : pack.cards[i].name +
            (night ? ' · +2 rank XP' : ' · +1 rank XP') +
            (rare < 1 + Number(night) ? (night ? ' · Foil!' : ' · New card!') : '')
      awardUntil = time + (after > before ? 2.3 : 1.15)
    }
  }
  let wave = 1,
    lives = 3,
    score = 0,
    time = 0,
    invincible = 0
  const states = ['ready', 'live', 'won', 'lost', 'paused', 'upgrade'] as const
  let state: (typeof states)[number] = 'ready'
  function spawn() {
    const count = wave + 3
    for (let j = 0; j < count; j++) {
      const index = (j * 7 + wave * 3 - 3) % foes.length
      const f = foes[index]
      f.shade.visible = f.root.visible = f.face.visible = true
      if (!f.night) {
        f.night = pack.performer(index, true)
        f.root.add(f.night.root)
      }
      f.halo.visible = f.night.root.visible = f.changed = false
      f.life = f.grace = 0
      const a = (j * Math.PI * 2) / count + wave * 0.75
      f.root.position.set(radius * Math.sin(a), 0.018, radius * Math.cos(a))
      f.shade.position.set(f.root.position.x, 0.012, f.root.position.z)
      f.root.scale.setScalar(1.51)
      f.face.rotation.x = -0.33
    }
  }
  function reset() {
    for (const f of foes) f.shade.visible = false
    for (const f of [...foes, ...shots]) f.root.visible = false
    run = runProgress()
    bought = false
    orbs.reset()
    rank = level(album.xp)
    perks = bonuses(rank)
    lives = perks.lives
    awardUntil = 0
    wave = 1
    score = time = invincible = 0
    team.forEach((p, i) => {
      p.player.root.rotation.set(-0.28, 0, 0)
      p.cooldown = p.stride = 0
      p.auto = p.held = p.move = false
      p.origin.set(pair ? (i ? 0.79 : -0.79) : 0, 0.02, 0)
      p.goal.copy(p.origin)
      p.ring.position.copy(p.origin)
      p.player.root.visible = true
      p.player.pose(0.4, 0)
    })
    state = 'ready'
    spawn()
  }
  reset()
  function fire(p: typeof me) {
    const { player, origin, aim, held } = p
    const b = shots.find((b) => !b.root.visible)
    if (!b) return
    let target = aim
    if (!held) {
      let near = Infinity
      for (const f of foes) {
        if (!f.root.visible || f.life > 0 || f.grace > 0) continue
        const d = origin.distanceTo(f.root.position)
        if (d < near) {
          near = d
          target = f.root.position
        }
      }
      if (!isFinite(near)) return
    }
    b.dir.subVectors(target, origin).setY(0)
    if (b.dir.length() < 0.02) return
    b.dir.normalize()
    const angle = Math.atan2(b.dir.x, b.dir.z)
    // Keep the first note on target, then fan additional notes either side.
    for (let n = 0; n <= run.chords; n++) {
      const shot = n === 0 ? b : shots.find((s) => !s.root.visible)
      if (!shot) break
      const theta = angle + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.21
      shot.dir.set(Math.sin(theta), 0, Math.cos(theta))
      shot.root.position.copy(origin).y = 0.51
      shot.bounced = 0
      shot.root.visible = true
    }
    player.root.rotation.y = angle
    p.cooldown = perks.delay * 0.84 ** run.tempo
    sound(680, 320, 0.07)
  }
  const start = () => {
    if (state === 'ready') state = 'live'
  }
  const canBuy = () =>
    !pair && !bought && book.current.gold >= heartPrice && (state === 'paused' || state === 'ready')
  function collect(type: number) {
    run.collect(type)
    book.earnGold()
    sound(670, 880 + type * 210, 0.14)
    award = '+' + xpValues[type] + ' XP · +1 gold'
    awardUntil = time + 0.86
    return run.points > 0
  }
  return {
    world,
    sky: '#221942',
    title: 'Sprunki Blaster',
    help: 'Tap or hold to play notes. Zombies need another hit. Collect blue (10 XP), green (25 XP) and purple (100 XP) orbs. Move close or wait for them to fly to you. Each level pauses for a team upgrade until the end of the run. Buy one extra heart for 10 gold before a solo run or while paused. Your gold, cards and rank stay with your profile. Move with WASD or the stick. Hold Space for nearest-target fire.',
    best: () => score,
    recast: () => applyRank(level(album.xp)),
    music(stop = false) {
      const line = chorusMix(foes, !stop && state === 'live', band.seconds)
      if (line) band.sync(line)
      if (stop || state !== 'live') return
      // Keep the pose on the local audio clock on both devices. A voice
      // waiting for the next downbeat stays still until the sound starts.
      const seconds = band.seconds
      for (const [i, f] of foes.entries()) {
        if (!f.root.visible) continue
        const key = i + (f.changed ? 20 : 0)
        const accent = band.waiting(key) ? 0 : band.energy(key, seconds)
        if (f.changed) f.night?.animate(seconds, 0.16 + 0.64 * accent, false, undefined, -0.55)
        else f.face.rotation.x = -0.33 - 0.135 * accent
      }
    },
    ledger: () => [
      'Lv ' + run.level,
      state === 'upgrade' ? xpGoal(run.level - 1) + ' XP ✓' : run.xp + ' / ' + run.goal + ' XP',
      'Wave ' + wave + '/5',
      '♥ ' + lives,
      book.current.gold + ' gold',
      pack.key === 'dino' ? 'Dino' : 'Sprunki',
    ],
    xpProgress: () => (state === 'upgrade' ? 1 : run.xp / run.goal),
    controls() {
      if (state === 'lost' || state === 'won') return [['again', 'Play again', true]]
      if (state === 'upgrade')
        return [
          ['chord', '♫ Chord\n+1 note'],
          ['tempo', '♪ Tempo\nFaster notes'],
          ['heart', '♥ Heart\n+1 life'],
        ]
      const controls: import('./common').Button[] = [
        ['auto', me.auto ? 'Auto fire on' : 'Auto fire', me.auto],
        ['move', me.move ? 'Tap to move' : 'Move here', me.move],
        ['start', state === 'ready' ? 'Start wave' : state === 'live' ? 'Pause' : 'Resume', true],
      ]
      if (canBuy()) controls.push(['buy', '♥ +1 · ' + heartPrice + ' gold'])
      return controls
    },
    result() {
      if (state !== 'lost' && state !== 'won') return
      return {
        won: state === 'won',
        summary:
          'Wave ' +
          wave +
          ' of 5   •   ' +
          score +
          ' tagged · Lv ' +
          run.level +
          ' · +' +
          run.collected +
          ' gold',
      }
    },
    status: () => {
      const next = ranks[level(album.xp)]
      if (state === 'upgrade') return 'Level ' + run.level + '! Pick a power'
      const progress =
        'Rank ' +
        level(album.xp) +
        (next ? ' · ' + (next.at - album.xp) + ' to ' + next.reward : ' · Max rank')
      const label =
        state === 'lost'
          ? 'Try again'
          : state === 'won'
            ? 'All clear!'
            : state === 'paused'
              ? 'Paused'
              : time < awardUntil
                ? award
                : progress
      return score + ' tagged · ' + label
    },
    action(key, i = 0) {
      const p = team[i]
      if (key === 'again') return reset()
      if (state === 'upgrade') {
        if (!run.spend(key)) return
        if (key === 'heart') lives++
        state = 'live'
        invincible = Math.max(0.8, invincible)
        award =
          key === 'heart'
            ? 'Extra heart!'
            : key === 'chord'
              ? 'Chord × ' + (1 + run.chords)
              : 'Faster notes!'
        awardUntil = time + 1.25
        sound(570, 1230, 0.24)
        return
      }
      if (key === 'buy' && canBuy() && book.buyHeart()) {
        lives++
        bought = true
        sound(410, 1200, 0.25)
        return
      }
      if (key === 'auto') {
        p.auto = !p.auto
        start()
      }
      if (key === 'move') p.move = !p.move
      if (key === 'start') state = state === 'live' ? 'paused' : 'live'
    },
    point(ray, down, i = 0) {
      const p = team[i],
        { move, goal, aim } = p
      if (state !== 'ready' && state !== 'live') return
      const at = ray.intersectPlane(floor, vec())
      if (!at) return
      if (down && move) {
        goal.copy(at).clampLength(0, 4.55)
        p.move = false
        start()
        return
      }
      if (down) {
        p.held = true
        start()
      }
      if (p.held) {
        // Aim at the body if the pointer was over a head above the floor.
        const picked = foes
          .filter((f) => f.root.visible && !f.life && f.grace <= 0)
          .find((f) => ray.distanceToPoint(vec().copy(f.root.position).setY(0.57)) < 0.57)
        aim.copy(picked ? picked.root.position : at)
        if (down && p.cooldown <= 0) fire(p)
      }
    },
    release(i = 0) {
      team[i].held = false
    },
    camera: (aspect) => board(aspect, 5.84, 6.33, 0.715, 37),
    pack: () => [
      time,
      score,
      lives,
      wave,
      states.indexOf(state),
      ...team.flatMap((p) => [
        p.origin.x,
        p.origin.z,
        p.player.root.rotation.y,
        p.stride,
        +p.player.root.visible,
        p.cooldown,
        +p.auto,
        +p.move,
      ]),
      ...shots.flatMap((b) => [+b.root.visible, b.root.position.x, b.root.position.z]),
      ...foes.flatMap((f) => [
        +f.root.visible,
        +f.changed + (f.life > 0 ? 2 : 0),
        ...f.root.position.toArray(),
        f.root.rotation.y,
        f.root.scale.x,
      ]),
      rank,
      ...run.pack(),
      ...orbs.pack(),
    ],
    apply(data) {
      let k = 0
      const restart = data[0] < time || data[4] === 0
      const previous = state
      time = data[k++]
      if (data[k] > score) sound(440, 990, 0.24)
      score = T.MathUtils.clamp(Math.floor(data[k++]), 0, 30)
      lives = T.MathUtils.clamp(data[k++], 0, 10)
      wave = data[k++]
      state = states[data[k++]] ?? 'ready'
      for (const p of team) {
        p.origin.set(data[k++], 0.02, data[k++])
        p.player.root.rotation.y = data[k++]
        p.stride = data[k++]
        p.player.root.visible = !!data[k++]
        p.cooldown = data[k++]
        p.auto = !!data[k++]
        p.move = !!data[k++]
        p.ring.position.copy(p.origin)
        p.player.pose(time, p.stride, p.cooldown > 0.11)
      }
      for (const b of shots) {
        b.root.visible = !!data[k++]
        b.root.position.set(data[k++], 0.51, data[k++])
      }
      foes.forEach((f, i) => {
        const visible = !!data[k++]
        const pose = data[k++]
        const turned = (pose & 1) === 1,
          gone = pose >= 2
        // A hit can land in the same frame that a different orb pauses the game.
        if (visible && state !== 'ready' && f.root.visible && !f.life && !restart) {
          if (!f.changed && (turned || gone)) earn(i, false)
          if (turned && gone) earn(i, true)
        }
        f.shade.visible = f.root.visible = visible
        f.halo.visible = f.changed = turned
        f.life = gone ? 1 : 0
        f.root.position.fromArray(data, k)
        k += 3
        f.root.rotation.y = data[k++]
        f.root.scale.setScalar(data[k++])
        if (!f.root.visible) return
        f.shade.position.set(f.root.position.x, 0.012, f.root.position.z)
        f.face.visible = !f.changed
        f.face.rotation.x = -0.33
        if (f.changed) {
          if (!f.night) {
            f.night = pack.performer(i, true)
            f.root.add(f.night.root)
          }
          f.halo.rotation.z = time * 2
        }
        if (f.night) f.night.root.visible = f.changed
      })
      rank = data[k++]
      const paid = restart ? 0 : run.collected
      run.apply(data, k)
      orbs.apply(data, k + 6)
      for (let i = paid; i < run.collected; i++) book.earnGold()
      if (state === 'upgrade' && previous !== state) sound(430, 1340, 0.46)
    },
    update(dt, input, guest) {
      if (state === 'ready' && (input.fire || input.x || input.z || guest?.x || guest?.z || guest?.fire))
        start()
      if (state !== 'live') for (const p of team) p.player.pose(time + 0.4, 0, state === 'won')
      if (state !== 'live') return
      time += dt
      invincible -= dt
      for (const [i, p] of team.entries()) {
        const { origin, goal, player, ring, auto, held } = p
        p.cooldown -= dt
        const control = i ? guest! : input
        const stride = vec(control.x, 0, control.z)
        if (stride.lengthSq()) goal.copy(origin).addScaledVector(stride, dt * perks.speed)
        const walking = Math.hypot(origin.x - goal.x, origin.z - goal.z) > 0.015
        const delta = vec()
          .subVectors(goal, origin)
          .setY(0)
          .clampLength(0, dt * perks.speed)
        origin.add(delta).setY(0).clampLength(0, 4.55).y = 0.02
        ring.position.copy(origin)
        p.stride = walking ? Math.sin(time * 12) : 0
        player.pose(time, p.stride, p.cooldown > 0.11)
        player.root.visible = invincible < 0 || Math.sin(time * 30) > -0.38
        if ((control.fire || auto || held) && p.cooldown <= 0) fire(p)
      }
      for (const b of shots) {
        if (!b.root.visible) continue
        b.root.position.addScaledVector(b.dir, dt * 11)
        if (reflectRim(b.root.position, b.dir, 5.55)) {
          if (b.bounced >= perks.bounces) {
            b.root.visible = false
            continue
          }
          b.bounced++
          sound(950, 760, 0.06)
        }
        for (const [i, f] of foes.entries()) {
          if (
            !f.root.visible ||
            f.life > 0 ||
            f.grace > 0 ||
            b.root.position.distanceToSquared(f.root.position) > 0.51
          )
            continue
          b.root.visible = false
          earn(i, f.changed)
          if (!f.changed) score++
          // Only the host rolls. A phase change keeps the enemy alive,
          // gives it time to transform and needs another deliberate hit.
          if (!f.changed && Math.random() < 0.35) {
            f.changed = true
            f.grace = 0.53
            f.face.visible = false
            f.halo.visible = f.night!.root.visible = true
            f.root.position.addScaledVector(b.dir, 0.78).clampLength(0, radius)
            sound(380, 140, 0.26)
          } else {
            orbs.drop(f.root.position, f.changed)
            launch(f.motion, f.root.position.y, { vx: 1.7 * b.dir.x, vy: 3.5, vz: 1.7 * b.dir.z })
            f.life = 0.94
            sound(440, 990, 0.24)
          }
          break
        }
      }
      for (const [i, f] of foes.entries()) {
        if (!f.root.visible) continue
        const pos = f.root.position
        if (f.changed) {
          f.halo.rotation.z = time * 2
          f.grace = Math.max(0, f.grace - dt)
          f.root.scale.setScalar(1.6 + 0.22 * Math.sin((Math.PI * f.grace) / 0.53))
        }
        if (f.life > 0) {
          f.life = Math.max(0, f.life - dt)
          f.root.rotation.y = 0
          f.root.scale.setScalar(Math.min(1.62, f.life * 4))
          flight(f.motion, pos, dt)
          pos.y = f.motion.height + 0.018
          f.shade.position.set(pos.x, 0.012, pos.z)
          if (f.life <= 0) f.shade.visible = f.root.visible = false
          continue
        }
        if (f.grace > 0) {
          pos.y = 0.05 + 0.36 * Math.sin((Math.PI * f.grace) / 0.53)
          f.shade.position.set(pos.x, 0.012, pos.z)
          continue
        }
        const origin = team.reduce((a, b) =>
          a.origin.distanceToSquared(pos) < b.origin.distanceToSquared(pos) ? a : b,
        ).origin
        const dir = vec().subVectors(origin, pos).setY(0)
        if (dir.length() < 0.64) {
          if (invincible <= 0) {
            lives--
            invincible = 1.2
            sound(230, 70, 0.34)
            if (!lives) {
              state = 'lost'
              for (const p of team) p.player.root.visible = true
              return
            }
          }
          pos.copy(origin).addScaledVector(dir.normalize(), -2.2)
        } else pos.addScaledVector(dir.normalize(), dt * (0.38 + wave * 0.17) * (f.changed ? 1.24 : 1))
        f.shade.position.set(pos.x, 0.012, pos.z)
        pos.y = 0.024 + 0.064 * Math.abs(Math.sin(time * 5 + i))
        f.root.rotation.y = Math.sin(time * 4 + i) * 0.25
      }
      orbs.update(dt, team, collect)
      const active = foes.some((f) => f.root.visible)
      if (run.points > 0 && (wave < 5 || foes.some((f) => f.root.visible && !f.life))) {
        state = 'upgrade'
        for (const p of team) {
          p.held = false
          p.player.root.visible = true
        }
        sound(430, 1340, 0.46)
        return
      }
      if (!active && !orbs.pending) {
        if (wave === 5) state = 'won'
        else {
          wave++
          spawn()
          invincible = 0.8
        }
        sound(520, 1350, 0.52)
      }
    },
  }
}
