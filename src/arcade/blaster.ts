export { duo } from './duo'
export { blasterBoard, blasterButton } from './blaster-menu'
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
  board,
  box,
  cone,
  floor,
  group,
  movementLead,
  hero,
  note,
  vec,
  type Game,
  type Hero,
  type Parts,
} from './common'

import { gear, radius, vitality, waveSize, offers, totalTags } from './blaster-rules.mjs'
import { idleWork } from './idle-work'
import { loadout } from './blaster-kit'
import { disco, equipment, foeSigns } from './blaster-world'

export function blaster(parts: Parts, who: Hero): Game {
  const { pack, sound, room, book, band } = parts
  const world = new T.Group()
  disco(world)
  const pair = room.live
  function makePlayer(who: Hero) {
    const lead = group(world)
    lead.name = 'Local movement'
    const player = hero(lead, who, false)
    player.root.scale.setScalar(1.65)
    player.shade.scale.set(1.22, 0.71, 1)
    const ring = group(lead)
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
      lead,
      showGear: equipment(lead),
      ring,
      origin: player.root.position,
      aim: vec(),
      goal: vec(),
      cooldown: 0,
      kit: loadout(parts),
      ready: false,
      auto: false,
      move: false,
      held: false,
      stride: 0,
    }
  }
  function walk(origin: T.Vector3, goal: T.Vector3, control: { x: number; z: number }, distance: number) {
    const stride = vec(control.x, 0, control.z)
    if (stride.lengthSq()) goal.copy(origin).addScaledVector(stride, distance)
    const walking = Math.hypot(origin.x - goal.x, origin.z - goal.z) > 0.015
    const delta = vec()
      .subVectors(goal, origin)
      .setY(0)
      .clampLength(0, distance)
    origin
      .add(delta)
      .setY(0)
      .clampLength(0, radius - 0.48).y = 0.02
    return walking
  }
  const team = [makePlayer(who)]
  if (pair) team.push(makePlayer(who === 'J' ? 'E' : 'J'))
  // The roster is shared. Each player chooses their own weapon.
  const kit = team[0].kit
  let boost = ''
  const showMovement = movementLead()
  const me = team[pair && room.role === 'guest' ? 1 : 0]
  const foes = Array.from({ length: pack.bossIndex }, (_, i) => {
    const root = group(world)
    root.visible = false
    let face: T.Group | undefined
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
      get prepared() { return !!face },
      get face() {
        if (!face) {
          face = pack.figure(i)
          root.add(face)
        }
        return face
      },
      halo,
      shade,
      night: undefined as ReturnType<typeof pack.performer> | undefined,
      signs: foeSigns(world),
      hp: 0,
      max: 0,
      grace: 0,
      motion: motion(),
      life: 0,
      changed: false,
    }
  })
  const shots = Array.from({ length: 14 }, () => {
    const root = note(world, '#ffffff', 0, 0, 0, 0.92)
    const mesh = root.children[0] as T.Mesh
    mesh.material = new T.MeshBasicMaterial({ color: gear[0].color })
    root.visible = false
    return { root, dir: vec(), bounced: 0, age: 0, mesh, weapon: 0 }
  })
  function styleShot(shot: (typeof shots)[number], weapon: number) {
    // A note keeps its original speed, damage and colour across upgrades.
    shot.weapon = weapon
    const material = shot.mesh.material as T.MeshBasicMaterial
    material.color.set(gear[weapon].color)
    shot.root.scale.setScalar([1.05, 0.86, 0.72, 1][weapon])
  }
  const chorusMix = chorus()
  const orbs = pickups(world)
  let run = runProgress(),
    bought = false
  const album = book.current.album
  // The host supplies only the XP needed to calculate shared perks.
  // Local albums keep earning independently from the same confirmed hits.
  let teamXP = album.xp
  let seed = room.match?.seed
  function roll() {
    if (!seed) return Math.random()
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  let rank = level(teamXP),
    perks = bonuses(rank)
  let award = '',
    awardUntil = 0
  function applyRank(after: number) {
    if (after <= rank) return
    const next = bonuses(after)
    lives += next.lives - perks.lives
    rank = after
    perks = next
  }
  function earn(i: number, night: boolean) {
    const card = pack.cards[i]
    const rare = card.pack === 'oc-deluxe' ? 2 : cardStatus(album, card.pack, card.index)
    const before = level(album.xp)
    book.collect(card.pack, card.index, night, night ? 2 : 1)
    const after = level(album.xp)
    teamXP = pair ? teamXP + (night ? 2 : 1) : album.xp
    applyRank(level(teamXP))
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
  let order: number[] = [],
    cursor = 0,
    remaining = 0
  const warming = idleWork()
  // Follow the real loadout, including short rosters and progression.
  // The guest receives the same full roster, but never advances the host cursor.
  function* prepareWave(ids: number[], offset: number, number: number) {
    if (number > 5) return
    for (let j = 0; j < Math.min(ids.length, waveSize(number)); j++) {
      const foe = foes[ids[(offset + j) % ids.length]]
      if (!foe.prepared) {
        void foe.face
        yield
      }
    }
  }
  function prepareFirst() {
    warming.schedule(prepareWave(kit.attackers(), 0, 1))
  }
  function prepareNext() {
    warming.schedule(prepareWave(order, cursor + remaining, wave + 1))
  }
  function spawn() {
    while (remaining > 0) {
      const index = order[cursor % order.length],
        f = foes[index]
      if (f.root.visible) break
      const j = waveSize(wave) - remaining
      f.shade.visible = f.root.visible = f.face.visible = true
      if (f.night) f.night.root.visible = false
      f.halo.visible = f.changed = false
      f.life = f.grace = 0
      f.hp = f.max = vitality(wave, j)
      const origin = team[cursor % team.length].origin
      let a = j * 2.4 + wave * 0.75
      // Fan out from each runner, even when a runner reaches the boundary.
      const range = 5.1 + (j % 3) * 0.72
      for (let tries = 0; tries < 12; tries++) {
        f.root.position.set(origin.x + range * Math.sin(a), 0.018, origin.z + range * Math.cos(a))
        if (f.root.position.length() < radius) break
        a += 1.7
      }
      f.shade.position.set(f.root.position.x, 0.012, f.root.position.z)
      f.root.scale.setScalar(size(f.max))
      f.face.rotation.x = -0.5
      remaining--
      cursor++
    }
  }
  const size = (max: number) => (max === 6 ? 2.92 : max === 4 ? 2.03 : 1.46)
  const delay = (weapon: number) => ((gear[weapon].delay * perks.delay) / 0.18) * 0.84 ** run.tempo
  function reset() {
    for (const f of foes) f.shade.visible = false
    for (const f of [...foes, ...shots]) f.root.visible = false
    boost = ''
    remaining = cursor = 0
    run = runProgress()
    bought = false
    orbs.reset()
    rank = level(pair ? teamXP : album.xp)
    perks = bonuses(rank)
    lives = perks.lives
    awardUntil = 0
    wave = 1
    score = time = invincible = 0
    team.forEach((p, i) => {
      p.player.root.rotation.set(-0.28, 0, 0)
      p.cooldown = p.stride = 0
      p.kit.reset()
      p.ready = false
      p.auto = p.held = p.move = false
      p.origin.set(pair ? (i ? 0.79 : -0.79) : 0, 0.02, 0)
      p.goal.copy(p.origin)
      p.ring.position.copy(p.origin)
      p.player.root.visible = true
      p.player.pose(0.4, 0)
    })
    state = 'ready'
    prepareFirst()
  }
  reset()
  function hit(f: (typeof foes)[number], i: number, dir: T.Vector3, weapon: number) {
    f.hp = Math.max(0, f.hp - gear[weapon].damage)
    if (f.hp > 0) {
      f.root.position.addScaledVector(dir, 0.18).clampLength(0, radius)
      sound(380, 270, 0.08)
      return
    }
    earn(i, f.changed)
    if (!f.changed) score++
    if (!f.changed && roll() < 0.35) {
      f.changed = true
      f.hp = f.max
      f.grace = 0.53
      f.face.visible = false
      if (!f.night) {
        f.night = pack.performer(i, true)
        f.root.add(f.night.root)
      }
      f.halo.visible = f.night.root.visible = true
      f.root.position.addScaledVector(dir, 0.78).clampLength(0, radius)
      sound(380, 140, 0.26)
    } else {
      orbs.drop(f.root.position, f.changed, roll())
      launch(f.motion, f.root.position.y, { vx: 1.7 * dir.x, vy: 3.5, vz: 1.7 * dir.z })
      f.life = 0.94
      sound(440, 990, 0.24)
    }
  }
  const direction = vec(),
    offset = vec()
  function fire(p: typeof me) {
    const { player, origin, aim, held } = p
    const { weapon } = p.kit
    const style = gear[weapon]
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
    direction.subVectors(target, origin).setY(0)
    if (direction.lengthSq() < 0.0004) direction.set(0, 0, 1)
    direction.normalize()
    const angle = Math.atan2(direction.x, direction.z)
    if (!style.notes) {
      const reach = 2.22 + run.chords * 0.31
      if (!held && origin.distanceTo(target) > reach) return
      for (const [i, f] of foes.entries()) {
        if (!f.root.visible || f.life || f.grace) continue
        offset.subVectors(f.root.position, origin).setY(0)
        if (
          offset.length() > reach + 0.1 * f.max ||
          direction.dot(offset.normalize()) < Math.cos(1.12 + run.chords * 0.14)
        )
          continue
        hit(f, i, offset, weapon)
      }
    } else
      for (let n = 0; n < style.notes + run.chords; n++) {
        // A miss can travel two whole arena widths. Reuse the oldest tail
        // when both runners are playing rapid chords, keeping the network cap.
        const shot =
          shots.find((s) => !s.root.visible) ?? shots.reduce((a, b) => (a.age > b.age ? a : b))
        shot.age = 0
        const theta = angle + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * (weapon === 1 ? 0.31 : 0.21)
        shot.dir.set(Math.sin(theta), 0, Math.cos(theta))
        styleShot(shot, weapon)
        shot.root.position.copy(origin).y = 0.51
        shot.bounced = 0
        shot.root.visible = true
      }
    player.root.rotation.y = angle
    p.cooldown = delay(weapon)
    sound(
      [680, 420, 1010, 280][weapon],
      weapon === 3 ? 1100 : 320,
      weapon === 3 ? 0.2 : 0.06,
    )
  }
  const start = () => {
    if (state === 'ready' && kit.ready) {
      order = kit.start()
      remaining = waveSize(wave)
      spawn()
      prepareNext()
      state = 'live'
    }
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
    close() { warming.cancel(); return [] },
    sky: '#221942',
    title: 'Sprunki Blaster',
    help: 'Everything open lets you choose any attackers and gear. In Progression, spend gold to make friends. Only those still locked attack. Each level earns a skill point (SP) to unlock gear permanently. Pick your boost to continue. Move with WASD or the stick. Tap to aim, or use Auto fire. Follow yellow arrows to distant attackers. Giants have a health bar.',
    teamRank(xp) {
      teamXP = xp
      rank = level(xp)
      perks = bonuses(rank)
      lives = perks.lives
    },
    best: () => score,
    recast: () => {
      if (!pair) applyRank(level(album.xp))
      if (state === 'ready') { kit.reset(); prepareFirst() }
    },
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
        else f.face.rotation.x = -0.5 - 0.135 * accent
      }
    },
    ledger: () => [
      'Lv ' + run.level,
      state === 'upgrade' ? xpGoal(run.level - 1) + ' XP ✓' : run.xp + ' / ' + run.goal + ' XP',
      'Wave ' + wave + '/5',
      '♥ ' + lives,
      book.current.gold + ' gold',
      pack.mixed
        ? 'Mixed'
        : pack.key === 'oc-deluxe'
          ? 'OC Deluxe'
          : pack.key === 'dino'
            ? 'Dino'
            : 'Sprunki',
    ],
    xpProgress: () => (state === 'upgrade' ? 1 : run.xp / run.goal),
    controls() {
      if (state === 'lost' || state === 'won') return [['again', 'Play again', true]]
      if (state === 'upgrade') {
        const weapons = me.kit.weapons(run.level)
        if (boost) return [...weapons, ['readyBoost', 'Ready', me.ready]]
        return [...me.kit.choices(run.level), ...weapons]
      }
      if (state === 'ready') {
        const options = [...kit.roster(), ...me.kit.weapons(1)]
        if (canBuy()) options.push(['buy', '♥ +1 · ' + heartPrice + ' gold'])
        if (pair) options.push(['readyManual', 'Ready · Aim', me.ready && !me.auto],
          ['readyAuto', 'Ready · Auto', me.ready && me.auto])
        else if (kit.ready) options.push(['start', 'Start wave'], ['auto', 'Auto fire', true])
        return options
      }
      const controls: import('./common').Button[] = [
        ['auto', me.auto ? 'Auto fire on' : 'Auto fire', me.auto],
        ['move', me.move ? 'Tap to move' : 'Move here', me.move],
        ['start', state === 'live' ? 'Pause' : 'Resume', true],
      ]
      if (!pair && state === 'paused') controls.push(['lineup', 'New run'])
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
      if (pair && (state === 'ready' || boost)) {
        const other = team[0] === me ? team[1] : team[0]
        if (me.ready) return 'Waiting for teammate'
        if (boost) return 'Team boost · ' + me.kit.choices(run.level).find(([id]) => id === boost)![1].split('\n')[0]
        return other.ready ? 'Teammate ready · Pick your weapon' : 'Pick your weapon'
      }
      if (state === 'upgrade' || state === 'ready') return me.kit.heading(run.level)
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
      if (key === 'again' || (key === 'lineup' && !pair && state === 'paused')) return reset()
      if (
        (state === 'ready' || state === 'upgrade') &&
        p.kit.act(key, run.level, state === 'ready')
      ) {
        p.ready = false
        if (!pair && state === 'ready') prepareFirst()
        return
      }
      if (pair && state === 'ready') {
        if (key !== 'readyManual' && key !== 'readyAuto') return
        p.auto = key === 'readyAuto'
        p.ready = true
        if (team.every(q => q.ready)) start()
        return
      }
      if (state === 'upgrade') {
        if (pair) {
          if (!boost && offers(run.level).includes(key)) boost = key
          else if (!boost || key !== 'readyBoost') return
          p.ready = true
          if (!team.every(q => q.ready)) return
          key = boost
          boost = ''
        }
        if (!offers(run.level).includes(key) || !run.spend(key)) return
        kit.clear()
        if (key === 'heart') lives++
        state = 'live'
        invincible = Math.max(0.8, invincible)
        award =
          key === 'heart'
            ? 'Extra heart!'
            : key === 'chord'
              ? 'Chord × ' + (1 + run.chords)
              : key === 'boots'
                ? 'Jet boots!'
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
      if (key === 'start') {
        if (state === 'ready') start()
        else state = state === 'live' ? 'paused' : 'live'
      }
    },
    point(ray, down, i = 0) {
      const p = team[i],
        { move, goal, aim } = p
      if (state !== 'live') return
      const at = ray.intersectPlane(floor, vec())
      if (!at) return
      if (down && move) {
        goal.copy(at).clampLength(0, radius - 0.48)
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
    camera(aspect) {
      for (const p of team)
        p.showGear(
          p.origin,
          p.player.root.rotation.y,
          p.kit.weapon,
          p.cooldown,
          delay(p.kit.weapon),
          p.player.root.visible,
        )
      for (const f of foes)
        f.signs(f.root.position, me.origin, f.root.visible && !f.life ? f.hp : 0, f.max, aspect)
      const cam = board(Math.max(0.72, aspect), 4.7, 7.5, 0.96, 41)
      cam.eye.add(me.origin).add(me.lead.position)
      cam.look.add(me.origin).add(me.lead.position)
      return cam
    },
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
      kit.weapon,
      ...foes.flatMap((f) => [f.hp, f.max]),
    ],
    apply(data) {
      let k = 0
      const restart = data[0] < time || data[4] === 0
      const previous = state
      const previousWave = wave
      time = data[k++]
      if (data[k] > score) sound(440, 990, 0.24)
      score = T.MathUtils.clamp(Math.floor(data[k++]), 0, totalTags)
      lives = T.MathUtils.clamp(data[k++], 0, 12)
      wave = data[k++]
      state = states[data[k++]] ?? 'ready'
      if (state === 'ready' && previous !== 'ready') prepareFirst()
      else if (state === 'live' && (previous === 'ready' || previousWave !== wave)) {
        let offset = 0
        for (let n = 1; n <= Math.min(wave, 5); n++) offset += waveSize(n)
        warming.schedule(prepareWave(kit.attackers(), offset, wave + 1))
      }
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
        f.face.rotation.x = -0.5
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
      k += 7
      orbs.apply(data, k)
      k += orbs.size
      kit.sync(data[k++])
      perks = bonuses(rank)
      for (const f of foes) {
        f.hp = data[k++]
        f.max = data[k++]
      }
      for (let i = paid; i < run.collected; i++) book.earnGold()
      if (state === 'upgrade' && previous !== state) sound(430, 1340, 0.46)
    },
    predict(seat, inputs) {
      const p = team[seat]
      if (!inputs.length || state !== 'live') {
        showMovement(p.lead.position, p.origin)
        return
      }
      const pos = p.origin.clone(), goal = p.goal.clone()
      const distance = perks.speed * (1 + 0.2 * run.boots) / 60
      for (const input of inputs) walk(pos, goal, input, distance)
      showMovement(p.lead.position, p.origin, pos, distance * 90)
    },
    update(dt, input, guest) {
      if (state !== 'live') for (const p of team) p.player.pose(time + 0.4, 0, state === 'won')
      if (state !== 'live') return
      time += dt
      invincible -= dt
      const speed = perks.speed * (1 + 0.2 * run.boots)
      for (const [i, p] of team.entries()) {
        const { origin, goal, player, ring, auto, held } = p
        p.cooldown -= dt
        const control = i ? guest! : input
        const walking = walk(origin, goal, control, dt * speed)
        ring.position.copy(origin)
        p.stride = walking ? Math.sin(time * 12) : 0
        player.pose(time, p.stride, p.cooldown > 0.11)
        player.root.visible = invincible < 0 || Math.sin(time * 30) > -0.38
        if ((control.fire || auto || held) && p.cooldown <= 0) fire(p)
      }
      for (const b of shots) {
        if (!b.root.visible) continue
        b.age += dt
        b.root.position.addScaledVector(b.dir, dt * (b.weapon === 2 ? 19 : 14))
        if (reflectRim(b.root.position, b.dir, radius + 0.8)) {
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
            b.root.position.distanceToSquared(f.root.position) > (0.64 + f.max * 0.051) ** 2
          )
            continue
          b.root.visible = false
          hit(f, i, b.dir, b.weapon)
          break
        }
      }
      for (const [i, f] of foes.entries()) {
        if (!f.root.visible) continue
        const pos = f.root.position
        if (f.changed) {
          f.halo.rotation.z = time * 2
          f.grace = Math.max(0, f.grace - dt)
          f.root.scale.setScalar(size(f.max) + 0.22 * Math.sin((Math.PI * f.grace) / 0.53))
        }
        if (f.life > 0) {
          f.life = Math.max(0, f.life - dt)
          f.root.rotation.y = 0
          f.root.scale.setScalar(Math.min(size(f.max), f.life * 5))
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
        if (dir.length() > 11) {
          // Bring distant pursuers back into the next stretch of the chase.
          const a = i * 2.4 + time * 0.91
          pos.set(origin.x + 8 * Math.sin(a), 0.02, origin.z + 8 * Math.cos(a))
          if (pos.length() > radius)
            pos
              .set(origin.x - 8 * Math.sin(a), 0.02, origin.z - 8 * Math.cos(a))
              .clampLength(0, radius)
        } else if (dir.length() < 0.54 + f.max * 0.065) {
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
          pos.copy(origin).addScaledVector(dir.normalize(), -2.2).clampLength(0, radius)
        } else
          pos.addScaledVector(
            dir.normalize(),
            dt *
              (0.92 + wave * 0.23) *
              (f.changed ? 1.24 : 1) *
              (f.max === 6 ? 0.61 : f.max === 4 ? 0.82 : 1),
          )
        f.shade.position.set(pos.x, 0.012, pos.z)
        pos.y = 0.024 + 0.064 * Math.abs(Math.sin(time * 5 + i))
        f.root.rotation.y = Math.sin(time * 4 + i) * 0.25
      }
      orbs.update(dt, team, collect)
      if (remaining) spawn()
      const active = foes.some((f) => f.root.visible)
      if (run.points > 0 && (wave < 5 || foes.some((f) => f.root.visible && !f.life))) {
        for (const p of team) p.ready = false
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
          remaining = waveSize(wave)
          spawn()
          prepareNext()
          invincible = 0.8
        }
        sound(520, 1350, 0.52)
      }
    },
  }
}
