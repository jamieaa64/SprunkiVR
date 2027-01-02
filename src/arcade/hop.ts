import { castOffset, gamePacks } from '../characters/lineup.mjs'
import { finish, idleWork, prepare } from './idle-work'
import { gameCast, resources } from '../characters/resources'
import { createCompanion } from '../characters'
import { spring } from '../physics.mjs'
import { portalX } from './hop-cage'
import { demonstrate, lessonCamera, lessonSounds, lessonTime, portalTime, startX } from './hop-intro'
import { gear, meetingLights } from './hop-gear'
import { gateway, rescueParty, finishX } from './rescue'
import { Cue, lifeFeedback, maxLives, recoilTime } from './hop-feedback'
import { motionTrail } from './hop-motion'
import { jumpHud } from './hop-hud'
import './hop.css'
import * as T from 'three'
import { movementLead, group, hero, vec, clamp, type Button, type Game, type Hero, type Parts, type Player } from './common'
import { pickups } from './hop-pickups'
import {
  course,
  newSeed,
  levelDistance,
  levelCount,
  campaignDistance,
  magnet,
  shield,
  spent,
  guardianSlots,
  rescueLimit,
  rescueHistory,
  meadowGuests,
  themes,
} from './hop-course.mjs'
import { friendsMeadow, meadowCamera, meadowExit, type FriendsMeadow } from './hop-meadow'
import { flyingMetro } from './hop-metro'
import { floorAt, metroHit, moveRunner } from './hop-terrain.mjs'
import { hopLand } from './hop-land'
export { duo } from './duo'

// Keep rescue bits and co-op slots stable. Only the lookup of each
// character changes, including its recording, foil and meadow figure.
export function worldCasts(base: Parts['pack'], guardians: number[]) {
  const original = base.cards.find(c => c.pack === 'sprunki')
  const dino = base.cards.find(c => c.pack === 'dino')
  const vanilla = base.key === 'sprunki' && !base.mixed
    ? base
    : gameCast(1, original?.index ?? 0, true)
  if (!dino) return themes.map(() => vanilla)

  // An older mixed roster may still contain OCs. Only carry the two
  // playable packs into later worlds, keeping the chosen cast rotation.
  const later = base.cards.some(c => c.pack === 'oc-deluxe')
    ? gameCast(original ? 3 : 2, dino.index, true)
    : base
  const { cards } = gameCast(2, dino.index, true)
  const from = guardianSlots(cards)[2]
  const to = guardians[2]
  ;[cards[to], cards[from]] = [cards[from], cards[to]]
  cards[19] = later.cards[19]
  const fossils = resources(later.key, cards, true)
  return themes.map((_, biome) => biome < 2 ? vanilla : biome === 2 ? fossils : later)
}

// Keep the opening detached and silent until the picker confirms the
// request. Both seats construct the runners in the host's order.
export async function prepareHop(
  base: Omit<Parts, 'pack'>, mask: number, who: Player, current: () => boolean,
) {
  if (who !== 'E' && who !== 'J') throw Error('Missing hero')
  const { room, book } = base
  const pack = gameCast(gamePacks(mask, 'hop'), room.live ? 0 : castOffset(book.current.album, 'hop'), true)
  const first = room.live && room.role === 'guest' ? (who === 'E' ? 'J' : 'E') : who
  const game = await prepare(createHop({ ...base, pack }, first), current)
  if (game && current()) return { pack, game }
}

export type HopStart = NonNullable<Awaited<ReturnType<typeof prepareHop>>>

export function hop(parts: Parts, who: Hero): Game {
  return finish(createHop(parts, who))
}

function* createHop({ pack, sound, room, book, band, xr, openSetting }: Parts, who: Hero): Generator<void, Game> {
  const root = new T.Group()
  const world = group(root)
  const entrance = gateway(world, -1.24, 1.14)
  const warmup = idleWork()
  let enteringAt = -1, leavingAt = -1
  const showingGear = () => arrival < 0 && route.biome >= 3 && route.biome <= 5 &&
    (route.act === 1 || practice?.level === level)
  const arriving = () => enteringAt >= 0 && time - enteringAt < portalTime + (showingGear() ? lessonTime : 0)
  const leaving = () => leavingAt >= 0 ? T.MathUtils.smoothstep(time - leavingAt, 0, 0.88) :
    arrival < 0 ? rescue.departure(time) : 0
  let reunion: Generator<void> | undefined
  let history = rescueHistory(undefined)
  let arrival = -1
  let visualTime = 0
  let soloStep = 1 / 60
  const buffer = 0.1
  let playback = -buffer
  const lawn = {
    solids: [{ a: 0, b: 10, y: 0, endY: 0, bottom: -6, left: true, right: true, bridge: -1 }],
  }
  const land = yield* hopLand(world)
  yield
  const { notes } = land
  const items = pickups(world)
  let metro: ReturnType<typeof flyingMetro> | undefined
  const pair = room.live
  const lights = pair ? meetingLights(root) : undefined
  // Cheetah gives both players the seed before loading. Only a snapshot
  // reader without a match has to wait for the route.
  let awaitingRoute = pair && room.role === 'guest' && !room.match
  const guardians = guardianSlots(pack.cards)
  const casts = worldCasts(pack, guardians)
  const partyMusic = Array.from({ length: 40 }, (_, i) => i < 6 ? 0.72 : -1)
  let playing: Parts['pack'] | undefined
  const slot = book.active
  let boosts = 0,
    saving = false,
    savedAt = -10,
    saveFailed = false
  const protectedTeam = () => !!(boosts & shield) && !(boosts & spent)
  yield
  // Practice uses the current seed so a repeat visit has the same terrain.
  let practice: { level: number; boss: boolean } | undefined
  let picker: 'worlds' | number | undefined
  const cheats = () => !pair && document.body.classList.contains('dev-unlocked')
  const rescue = rescueParty(world, { pack, sound, book }, () => !practice)
  yield
  let courseSeed = room.match?.seed
  let seed = 0,
    level = 1,
    freed = 0
  let route: ReturnType<typeof course>
  function plan(seed: number, level: number) {
    const route = course(seed, level, guardians)
    const rigs = new Map<string, ReturnType<typeof pack.performer>>()
    const scene = land.plan(route)
    function* warm() {
      yield* scene.steps
      yield* rescue.upcoming(route, casts[route.biome], rigs)
    }
    return { seed, route, scene, rigs, warm }
  }
  let upcoming: ReturnType<typeof plan> | undefined
  function* build(next: number, stage: number, friends = 0) {
    warmup.cancel()
    reunion = undefined
    seed = next
    level = stage
    // Only the host's exact route can consume the prepared scene.
    const prepared = upcoming?.seed === seed && upcoming.route.level === level
      ? upcoming
      : plan(seed, level)
    upcoming = undefined
    route = prepared.route
    yield* prepared.scene.steps
    land.activate(prepared.scene, route)
    yield
    items.build(route)
    if (route.biome === 6) metro ??= flyingMetro(world, sound, band)
    metro?.update(0, 0, false)
    pack = casts[route.biome]
    rescue.arrange(route, friends, pack, prepared.rigs)
  }
  const runners = (pair ? [who, who === 'E' ? ('J' as const) : ('E' as const)] : [who]).map(
    (id, i) => {
      const lead = group(root)
      lead.name = 'Local movement'
      const player = hero(lead, id)
      const rex = id === 'E' ? createCompanion() : undefined
      if (rex) {
        rex.root.name = "E's T-rex"
        root.add(rex.root)
        rex.root.scale.setScalar(1.55)
      }
      return {
        player,
        lead,
        rex,
        yaw: 0,
        size: 1.32,
        feedback: lifeFeedback(world, player, sound),
        gear: gear(player),
        lives: maxLives,
        hit: vec(),
        seat: i,
        facing: 1,
        pos: player.root.position,
        spawn: pair ? (i ? 0.52 : -0.52) : 0,
        vx: 0,
        vy: 0,
        grace: 0,
        grounded: true,
        airUsed: false,
        diving: false,
        dash: 0,
        queued: 0,
        safe: 0,
        checkpoint: 0,
        reachedGate: false,
        left: false,
        right: false,
        keyHeld: false,
        waitForRelease: false,
        landing: spring(),
        stride: 0,
      }
    },
  )
  yield
  const showMovement = movementLead()
  const shownRunner = vec()
  type Runner = (typeof runners)[number]
  const remotePath = motionTrail()
  const footsteps = motionTrail()
  const companion = runners.find(p => p.rex)
  let facing = 1
  const me = runners[pair && room.role === 'guest' ? 1 : 0]
  let score = 0,
    time = 0,
    cameraX = 2,
    ended = '',
    paused = false,
    record = 0
  function save(clear = false) {
    saving = false
    if (pair || practice || book.active !== slot) return
    const flag = arrival >= 0 ? 3 : route.flags.findIndex((f) => f.x === me.checkpoint) + 1
    const collected = notes.reduce((bits, n, i) => (n.available ? bits : bits | (1 << i)), 0)
    saveFailed = !book.saveHop(
      clear
        ? null
        : [
            2,
            seed,
            level,
            flag,
            me.lives,
            score,
            freed,
            collected,
            rescue.checkpoint(),
            boosts,
            ...history,
            +(arrival >= 0),
          ],
    )
    savedAt = time
  }
  function respawn(p: Runner, resetCamera = true) {
    if (p === companion) {
      footsteps.clear()
      facing = 1
    }
    if (p !== me) remotePath.clear()
    p.lead.position.setScalar(0)
    p.pos.set(
      p.checkpoint || p.spawn,
      route.flags.find((f) => f.x === p.checkpoint)?.y ?? 0,
      pair ? p.spawn * 0.32 : 0,
    )
    p.dash = p.vx = p.vy = p.grace = p.queued = p.stride = 0
    p.facing = 1
    p.landing.reset()
    p.yaw = 0
    p.size = 1.32
    p.safe = 1.4
    p.grounded = true
    p.reachedGate = false
    p.diving = p.airUsed = false
    if (resetCamera && p === me) cameraX = p.pos.x + 2
  }
  function lose(p: Runner, knockback = 0) {
    const protectedHit = protectedTeam()
    if (protectedHit) {
      boosts |= spent
      sound(970, 320, 0.26)
      if (knockback) {
        p.safe = 1.4
        return
      }
    } else p.lives--
    p.hit.copy(p.pos)
    const cue = knockback ? (knockback < 0 ? Cue.KnockLeft : Cue.KnockRight)
      : protectedHit ? Cue.ShieldFall : Cue.Fall
    p.feedback.react(cue, time)
    p.vx = p.vy = p.stride = p.queued = 0
    p.yaw = 0
    p.size = 1.32
  }
  function carry(p: Runner) {
    const age = time - p.feedback.at
    if (age >= recoilTime) {
      p.feedback.react(p.feedback.cue === Cue.ShieldFall ? Cue.None : Cue.Lost, p.feedback.at)
      if (p.lives) respawn(p, false)
      else ended = 'Try again'
      return
    }
    const t = T.MathUtils.smoothstep(age, 0.41, recoilTime)
    const floor = route.flags.find(f => f.x === p.checkpoint)?.y ?? 0
    p.pos.x = T.MathUtils.lerp(p.hit.x, p.checkpoint || p.spawn, t)
    p.pos.y = T.MathUtils.lerp(p.hit.y, floor, t) + Math.sin(Math.PI * t) * 1.65
    p.pos.z = p.hit.z + Math.sin(Math.PI * t) * 0.72
  }
  function checkpoint(p: Runner, reached: number) {
    if (reached <= p.checkpoint) return
    p.checkpoint = reached
    if (!pair) saving = true
    p.safe = Math.max(p.safe, 1.1)
    const heal = Math.min(2, maxLives - p.lives)
    p.lives += heal
    p.feedback.react(heal === 2 ? Cue.HealTwo : heal === 1 ? Cue.Heal : Cue.Flag, time)
  }
  // Reuse the same hidden meadow across acts. During the parade each
  // idle callback prepares one more visitor. A fast guest can catch up
  // immediately by finishing the same iterator before revealing it.
  const meadow = friendsMeadow(root, casts)
  let garden: FriendsMeadow | undefined
  function* gather() {
    garden ??= yield* meadow
    const guests = meadowGuests(
      seed, guardians, history, level, rescue.checkpoint(), (slot, biome) => biome * 20 + slot,
    )
    yield* garden.gather(route.biome, guests)
  }
  function* showMeadow(at: number) {
    warmup.cancel()
    visualTime = time
    playback = time - buffer
    remotePath.clear()
    footsteps.clear()
    arrival = at
    world.visible = at < 0
    if (at >= 0) {
      yield* (reunion ?? gather())
      garden!.pose(time - at)
    }
    if (garden) garden.root.visible = at >= 0
  }
  function* enterMeadow(held = [false, false]) {
    yield* showMeadow(time)
    enteringAt = paused ? -1 : time
    record = levelDistance * level
    for (const p of runners) {
      respawn(p)
      p.pos.setX(1.04 + p.seat * 0.56).setY(0)
      p.left = p.right = p.keyHeld = false
      // Holding right through the parade must not skip the reunion.
      p.waitForRelease = held[p.seat]
    }
  }
  function* reset(nextLevel = false, run?: number[]) {
    ended = ''
    saving = false
    savedAt = -10
    boosts = run?.[9] ?? 0
    yield* showMeadow(-1)
    if (nextLevel) {
      history[level - 1] = rescue.checkpoint() & (route.act === 1 ? 127 : 63)
      freed += rescue.count()
      record = levelDistance * level
    } else {
      history = rescueHistory(run)
      for (const p of runners) p.lives = run?.[4] ?? maxLives
      score = run?.[5] ?? 0
      freed = run?.[6] ?? 0
      record = ((run?.[2] ?? 1) - 1) * levelDistance
    }
    const bossStart = !nextLevel && practice?.boss
    yield* build(
      nextLevel || practice ? seed : (run?.[1] ?? courseSeed ?? newSeed()),
      nextLevel ? level + 1 : (practice?.level ?? run?.[2] ?? 1),
      run?.[8],
    )
    if (run)
      notes.forEach((n, i) => {
        n.reset(!(run[7] & (1 << i)))
      })
    // Fresh starts, retries and act changes all enter through the same gate.
    // A saved flag is already partway through the act, far from that gate.
    enteringAt = run || bossStart ? -1 : 0
    leavingAt = -1
    entrance(0, true, 0)
    time = visualTime = 0
    playback = -buffer
    paused = !!run
    for (const p of runners) {
      p.waitForRelease = false
      p.feedback.react(Cue.None, 0)
      p.checkpoint = bossStart ? route.flags[2].x : run?.[3] ? route.flags[run[3] - 1].x : 0
      p.left = p.right = p.keyHeld = false
      respawn(p)
      if (!p.checkpoint) p.safe = 0
    }
    if (awaitingRoute) world.visible = false
    else if (run?.[0] === 2 && run.at(-1)) yield* enterMeadow()
    else {
      yield* rescue.opening()
      rescue.pose(0)
    }
    if (nextLevel) save()
    land.noteGroup.visible = !(arriving() && showingGear())
    items.pose(time, boosts)
    land.animate(route, time, runners)
    land.scroll(cameraX)
    runners.forEach(pose)
  }
  function together(p: Runner) {
    return p.pos.x >= 38.3 && p.pos.y >= 1.62 && !p.feedback.knocked()
  }
  function updateGate() {
    // Count the first landing, then allow hopping in place. Walking back
    // clears the tick on both the host simulation and the guest display.
    for (const p of runners) p.reachedGate = together(p) && (p.grounded || p.reachedGate)
  }
  function scenery() {
    // Act 1 leads straight to Act 2. Act 2 needs the reunion first.
    // The portal parade and the meadow both leave time for preparation.
    if (!upcoming && level < levelCount && (arrival >= 0 || (route.act === 1 && rescue.freeing))) {
      upcoming = plan(seed, level + 1)
      warmup.schedule(upcoming.warm())
    }
    if (lights) {
      const x = arrival >= 0 ? meadowExit : rescue.freeing ? 0 : rescue.waiting || rescue.opened ? 38.3 :
        !rescue.health && !rescue.freeing && !rescue.caged() ? finishX : 0
      const ready = (p: Runner) => {
        if (x === 38.3) return rescue.waiting ? p.reachedGate : together(p)
        return p.grounded && p.pos.x >= x && !p.feedback.knocked()
      }
      lights(leavingAt < 0 ? x : 0, arrival >= 0 ? 4.04 : 4.52, ready(runners[0]), ready(runners[1]))
    }
    if (arrival >= 0) {
      if (!pair) garden!.pose(time - arrival)
      return
    }
    if (route.act === 2 && rescue.freeing && !reunion) {
      reunion = gather()
      warmup.schedule(reunion)
    }
    // The first arc of notes crosses the runners during the close-up.
    land.noteGroup.visible = !(arriving() && showingGear())
    const age = time - enteringAt
    entrance(time, true, enteringAt < 0 ? 0 : T.MathUtils.smoothstep(age, 0.08, 0.44) *
      (1 - T.MathUtils.smoothstep(age, 1.04, 1.44)))
    metro?.update(time, me.pos.x, route.biome === 6 && rescue.waiting && !arriving() && !ended)
    rescue.approach(Math.max(runners[0].pos.x, runners[1]?.pos.x ?? 0))
    rescue.pose(time)
    items.pose(time, boosts)
    land.animate(route, time, runners)
    for (const item of notes) item.pose(time)
  }
  // The shadow shares the local offset but stays on the floor during a bounce.
  function groundShadow(p: Runner, at: number) {
    const offset = p.lead.position
    const floor = floorAt(arrival >= 0 ? lawn : route, p.pos.x + offset.x, p.pos.y + offset.y, at)
    const { shade } = p.player
    shade.visible = Number.isFinite(floor)
    shade.position.y = shade.visible ? floor + 0.02 - offset.y : 0
  }
  // The pet follows the path E actually sees, including unconfirmed jumps.
  // Keep its side at rest so a tiny correction cannot flip it across E.
  function followE(p: Runner, clock: number, dt: number) {
    const rex = p.rex!
    const pos = shownRunner.addVectors(p.pos, p.lead.position)
    if (arriving() && showingGear()) {
      const age = time - enteringAt - portalTime
      rex.root.position.set(T.MathUtils.lerp(startX(p.spawn), p.spawn,
        T.MathUtils.smoothstep(age, 0.54, 1.8)) - 0.57, 0.02, pos.z - 0.23)
      rex.root.rotation.y = 1.03
      rex.animate(clock, age > 0.54 && age < 1.8 ? Math.sin(clock * 15) : 0)
      return
    }
    const first = footsteps.push(clock, pos)
    const target = footsteps.read(clock - 0.24)!.pos
    const dx = pos.x - target.x
    if (Math.abs(dx) > 0.08) facing = Math.sign(dx)
    const x = Math.abs(dx) < 0.55 ? pos.x - facing * 0.55 : target.x
    const ground = floorAt(arrival >= 0 ? lawn : route, x, target.y + 0.55, clock)
    const goal = Number.isFinite(ground) ? x : target.x
    const pet = rex.root.position
    pet.x = first || Math.abs(goal - pet.x) > 2 ? goal : pet.x + clamp(goal - pet.x, -6 * dt, 6 * dt)
    const y = Math.max(ground, target.y) + 0.02
    pet.y = first ? y : pet.y + clamp(y - pet.y, -18 * dt, 14 * dt)
    pet.z = pos.z + 0.32
    rex.root.rotation.y = first ? facing * 1.03 : T.MathUtils.damp(rex.root.rotation.y, facing * 1.03, 18, dt)
    rex.animate(clock, Math.abs(dx) > 0.08 ? Math.sin(clock * 17) : 0)
  }
  function pose(p: Runner) {
    if (p !== me) remotePath.push(time, p.pos, p.stride, p.yaw, p.size)
    if (!pair && p.rex) followE(p, time, soloStep)
    paint(p, time, p.stride, p.yaw, p.size)
  }
  function paint(p: Runner, clock: number, stride: number, yaw: number, size: number) {
    const { player } = p
    player.root.rotation.y = yaw
    const width = (3 * 1.32 - size) / 2
    player.root.scale.set(width, size, width)
    groundShadow(p, clock)
    const inside = arriving()
    const out = leaving()
    const transit = inside || out > 0
    const active = arrival < 0 && !ended && !rescue.freeing && !transit
    const flying = p.feedback.knocked() && clock - p.feedback.at >= 0.36
    const lesson = inside && showingGear()
    const demo = lesson ? time - enteringAt - portalTime : -1
    const { model } = player
    if (demo >= 0) {
      demonstrate(player, demo, route.biome, p.spawn)
      if (p.rex) p.rex.root.visible = true
      p.feedback.hide()
    }
    // The gear is already waiting on the platform as the portal opens.
    p.gear(time, active || lesson ? route.biome : -1, p.airUsed, p.dash, p.facing, flying,
      active && protectedTeam(), active && p.safe > 0, p.diving, lesson ? Math.max(0, demo) : -1, p.spawn)
    if (demo >= 0) return
    const t = inside ? 1 - T.MathUtils.smoothstep(time - enteringAt, 0.4, portalTime) : out
    model.visible = t < 1
    model.scale.setScalar(1 - t * t)
    if (p.rex) p.rex.root.visible = t < 0.48
    model.position.z = -0.45 * t
    if (transit || arrival >= 0) {
      p.feedback.hide()
      player.pose(clock, stride, transit || clock - arrival < 1.15)
      player.root.rotation.y = transit ? 0 : yaw
      const gateX = arrival >= 0 ? (inside ? 0.48 : 9.52) : inside ? -1.24 : portalX
      const exitX = inside && showingGear() ? startX(p.spawn) : p.pos.x
      model.position.x = (T.MathUtils.lerp(exitX, gateX, t) - p.pos.x) / width
      player.shade.position.x += model.position.x * width
      model.position.y += (1.12 * t + Math.sin(Math.PI * t) * 0.97) / size
      model.rotation.set(0, 0, 0)
      if (transit) {
        model.rotation.y = inside ? 0.67 * t : 0.68 + t * 0.37
        player.shade.visible = t < 0.15
      }
      return
    }
    model.rotation.y = 0
    const finished = !!ended || rescue.freeing
    // Stagger overlapping feedback by showing the most recent change.
    const other = runners[1 - p.seat]
    const close =
      other && Math.abs(p.pos.x - other.pos.x) < 1.75 && Math.abs(p.pos.y - other.pos.y) < 0.85
    const showLives =
      !close || (p.feedback.at === other.feedback.at ? p === me : p.feedback.at > other.feedback.at)
    p.feedback.pose(Math.max(clock, p.feedback.at), p.lives, ended ? 0 : stride,
      !p.grounded || finished, finished, showLives, p.lead.position, route.biome === 4 && !flying)
  }
  // Predict only the runner body. Rewards, hits and cues run on verified ticks.
  function motionStep(p: Runner, input: { x: number; z: number; jump: boolean }, dt: number, at: number, commit: boolean) {
    const { pos } = p
    if (input.jump && !p.keyHeld) p.queued = 0.14
    p.keyHeld = input.jump
    p.grace = p.grounded ? 0.085 : p.grace - dt
    if (p.grace > 0 && p.queued > 0) {
      p.grace = p.queued = 0
      const vent =
        arrival >= 0
          ? -1
          : route.vents.findIndex(
              ([x, y]) => Math.abs(x - pos.x) < 0.54 && Math.abs(y - pos.y) < 0.1,
            )
      const launch = vent >= 0
      if (launch && commit) land.launch(vent, at)
      p.vy = launch ? 12.3 : 8.55
      p.grounded = false
      if (commit) sound(350, launch ? 1560 : 890, launch ? 0.38 : 0.19)
    } else if (
      arrival < 0 &&
      !p.grounded &&
      !p.airUsed &&
      p.queued > 0 &&
      route.biome >= 3 &&
      route.biome <= 5
    ) {
      p.queued = 0
      p.airUsed = true
      // Limit the second arc above the highest crystals so it stays in
      // the shared camera and inside the validated co-op frame.
      if (route.biome === 3) p.vy = Math.min(8.15, Math.sqrt(Math.max(0, 36 * (7.74 - pos.y))))
      if (route.biome === 5) {
        p.dash = 0.31
        p.vy = Math.max(0, p.vy)
      }
      if (commit) sound(680, 1320, 0.23)
    }
    // Account for the half-step of gravity, keeping the glide speed the
    // same on a slow phone and a headset.
    if (route.biome === 4 && p.airUsed) {
      if (input.z > 0.5) p.diving = true
      if (p.diving) p.vy = -8
      else p.vy = Math.max(-0.96 + 9 * dt, p.vy)
    }
    p.queued -= dt
    if (input.x < 0.1) p.waitForRelease = false
    const steer = (p.waitForRelease ? 0 : input.x) || Number(p.right) - Number(p.left)
    if (p.grounded) p.dash = 0
    // A boost keeps thrust in the last facing direction even with the
    // stick centred. Steering can still reverse it during the burst.
    const step = p.dash > 0 ? Math.sign(steer) || p.facing : steer
    // A turn starts on this tick. Jumping changes the vertical motion,
    // but held directions accelerate identically before and after takeoff.
    if (step * p.vx < 0) p.vx = 0
    p.vx = T.MathUtils.damp(
      p.vx,
      step * (p.dash > 0 ? 9.4 : 4.45),
      p.dash > 0 ? 30 : step || p.grounded ? 24 : 13,
      dt,
    )
    p.dash = Math.max(0, p.dash - dt)
    if (Math.abs(p.vx) > 0.28) p.facing = Math.sign(p.vx)
    const x = pos.x + p.vx * dt
    const targetX =
      arrival >= 0
        ? clamp(x, 0.5, 9.58)
        : clamp(x, -2.8, rescue.waiting ? 39.27 : rescue.health ? 42.26 : 43.37)
    return { step, impact: moveRunner(arrival >= 0 ? lawn : route, p, targetX, dt, at) }
  }
  function rebound(p: Runner) {
    p.diving = p.airUsed = false
    p.grace = 0
    p.grounded = false
  }
  function advance(p: Runner, input: import('./common').Input, dt: number) {
    const { pos, landing } = p
    if (p.feedback.knocked()) return carry(p)
    if (!p.lives) return
    p.safe -= dt
    const last = pos.y
    const { impact, step } = motionStep(p, input, dt, time, true)
    if (p.grounded) {
      if (impact < -1.2) landing.kick(Math.max(-6, impact * 0.67))
      p.diving = p.airUsed = false
      if (arrival < 0)
        for (const flag of route.flags) if (pos.x >= flag.x - 0.25) checkpoint(p, flag.x)
    }
    if (arrival < 0) {
      if (pos.y < (route.biome === 2 ? -2.04 : -2.65)) return lose(p)
      if (rescue.tryCage(p, last, time)) {
        rebound(p)
        saving = !pair
        return
      }
      if (route.biome === 6 && rescue.waiting && p.safe <= 0 && metroHit(time, pos.x, pos.y))
        return lose(p, -1)
      const contact = rescue.collide(p, p.seat, last, time)
      if (contact && contact !== 'bounce') return lose(p, contact.knockback)
      if (contact === 'bounce') {
        if (!pair && !rescue.health && !rescue.caged() && me.checkpoint === route.flags[2].x) saving = true
        rebound(p)
        landing.kick(-4)
      }
      const next = items.collect(pos.x, pos.y, boosts)
      if (next !== boosts) sound(560, 1490, 0.35)
      boosts = next
      const pull = boosts & magnet ? 1.1 : 0
      for (const item of notes) {
        if (item.reached(pos, pull)) {
          item.collect(time, pull ? pos : undefined)
          sound(570 + (score % 4) * 89, 1190, 0.16)
          score++
        }
      }
      record = Math.max(record, (level - 1) * levelDistance + Math.min(42, Math.floor(pos.x)))
    }
    p.size = 1.32 * (1 + landing.step(dt))
    p.yaw = T.MathUtils.damp(p.yaw, p.vx * 0.21, 12, dt)
    p.stride = p.grounded ? Math.sin(time * 14) * Math.abs(step) : 0.83
  }
  // Reopen a solo checkpoint paused so the player can read the location
  // before moving. Room sessions always start fresh and never write it.
  const hud = jumpHud()
  let tip = ''
  let choosing = !pair && !!book.current.run
  function controls(): Button[] {
    if (ended) return [['again', 'Play again', true]]
    if (paused && cheats()) {
      const back: Button = ['levelsBack', '← Back']
      if (picker === 'worlds') return [
        ...themes.map(({ name }, i): Button => ['world' + i, name, i === route.biome]), back,
      ]
      if (picker !== undefined) return [
        ['act1', 'Act 1'], ['act2', 'Act 2'],
        ['boss1', 'Guardian'], ['boss2', 'Mr Black'], back,
      ]
    }
    if (paused) {
      const options: Button[] = choosing
        ? [['continue', 'Continue', true], ['fresh', 'New run']]
        : [['pause', '▶']]
      if (!choosing && !xr?.isPresenting) {
        options.push(['jumpPads', 'On-screen controls\n' + hud.controls], ['jumpGuide', 'Controller guide'])
      }
      if (cheats()) options.push(['levels', '⚡ Levels'])
      return options
    }
    const pause: Button = ['pause', 'Ⅱ']
    if (arrival < 0 && rescue.freeing) return [pause]
    return [
      ['left', '◀', me.left],
      ['right', '▶', me.right],
      ...(arrival < 0 && route.biome === 4 ? [['dive', '↓'] as Button] : []),
      ['jump', '↑', true], pause,
    ]
  }
  yield* reset(false, choosing ? book.current.run : undefined)
  return {
    world: root,
    close() {
      metro?.close()
      hud.close()
      warmup.cancel()
      upcoming = undefined
      rescue.cancel()
      return []
    },
    get sky() {
      return arrival >= 0 ? '#93dcff' : route.theme.sky
    },
    title: 'Sprunki Jump',
    music(stop = false) {
      if (stop || paused || ended || arrival >= 0) metro?.quiet()
      if (!stop && playing !== pack) {
        if (playing) band.leaveArcade()
        band.arcadeMode(pack.cards)
        playing = pack
      }
      const music = world.visible ? rescue.music(time) : level === levelCount ? partyMusic : []
      band.nearby(stop || paused || ended ? [] : music, time)
    },
    help: 'Seven worlds, two acts each. Jump again in midair to use the glowing boots, glider or booster. Press Down to descend quickly while gliding. In Robot Works, jump from a piston to reach the next roof. Flashing arrows and a short horn warn of the purple Metro. Stay low or jump over it. Move with Left and Right or A/D. Jump with W, Space, ↑ or the Quest trigger. Press P or Enter for settings. On a controller, use the stick or D-pad to move, A to jump, Down to dive and B to pause. Run up slopes and jump over blocks. In a hollow, jump back left to retry. Jump onto shelves from the side. Bounce on heads to add friends to your music. Each blue flag restores up to two hearts per runner and saves solo progress. Follow the high path for a shield. The red magnet pulls notes towards you. Let your friends break the barrier. Bounce twice to free the trapped friend in Act 1. Drive Mr Black away with three bounces in Act 2, then jump on the cage. After Act 2, visit your rescued friends in the meadow. Walk right to continue. Both runners must reach the portal.',
    controls,
    result() {
      if (!ended) return
      const won = ended === 'Finish!'
      return {
        won,
        symbols: '☺  ' + (freed + rescue.count()) + ' / ' + rescueLimit(level) + '      ♫  ' + score,
        summary:
          freed +
          rescue.count() +
          ' of ' +
          rescueLimit(level) +
          (won ? ' freed' : ' rescued') +
          '   •   ' +
          score +
          (score === 1 ? ' note' : ' notes'),
      }
    },
    hud(bar) {
      const cumulative = arrival >= 0 || !!ended
      return hud.draw(bar, me.lives, rescue.count() + (cumulative ? freed : 0),
        cumulative ? rescueLimit(level) : rescue.total, score, tip)
    },
    status() {
      tip = ''
      const saved = rescue.count()
      const place = route.theme.name + ' · Act ' + route.act
      if (picker !== undefined && cheats()) {
        tip = (picker === 'worlds' ? 'Choose a world' : themes[picker].name) + ' · No saves'
        return tip
      }
      if (arrival >= 0 && !ended) {
        tip = saveFailed ? 'Save failed' : ''
        return 'Friends Meadow  •  ' + (freed + saved) + ' rescued  •  ' + tip
      }
      if (choosing) {
        tip = place
        return (
          place +
          '  •  ' +
          (me.checkpoint
            ? 'Flag ' + (route.flags.findIndex((f) => f.x === me.checkpoint) + 1)
            : 'Start') +
          '  •  ♥ ' +
          me.lives
        )
      }
      if (saveFailed && paused) {
        tip = 'Storage unavailable • Progress is in memory only'
        return tip
      }
      if (ended === 'Finish!')
        return (
          (freed + saved === rescueLimit(levelCount) ? 'All ' : '') +
          (freed + saved) +
          ' freed!  •  ♫ ' +
          score +
          ' / ' +
          notes.length * levelCount
        )
      if (ended) return ended + '  •  ' + place + '  •  ' + (freed + saved) + ' rescued'
      if (rescue.freeing) return 'Through the portal!  •  ' + place
      const progress = pair
        ? runners
            .map(
              (p, i) =>
                (i ? (who === 'E' ? 'J' : 'E') : who) +
                ' ' +
                Math.max(0, Math.floor(p.pos.x)) +
                'm',
            )
            .join('  ')
        : Math.max(0, Math.floor(me.pos.x)) + ' / 43 m'
      tip = paused ? place : saveFailed && time - savedAt < 1.1 ? 'Save failed' : ''
      return (
        place +
        '  •  ♥ ' +
        me.lives +
        '  •  ' +
        saved +
        ' / ' +
        rescue.total +
        ' saved  •  ♫ ' +
        score +
        (boosts & magnet ? ' · Magnet' : '') +
        (protectedTeam() ? ' · Shield' : '') +
        '  •  ' +
        (time - savedAt < 1.1 && (saveFailed || me.pos.x < 36)
          ? saveFailed
            ? 'Save failed'
            : 'Saved'
          : progress)
      )
    },
    best: () => practice ? 0 : (ended === 'Finish!' ? campaignDistance : record),
    action(key, i = 0) {
      const p = runners[i]
      if (paused && !choosing && picker === undefined) {
        if (key === 'jumpPads') return hud.cycle()
        if (key === 'jumpGuide') return openSetting('controller-settings')
      }
      if (paused && cheats()) {
        if (key === 'levels') {
          picker = 'worlds'
          return
        }
        if (picker !== undefined) {
          if (key === 'levelsBack') picker = picker === 'worlds' ? undefined : 'worlds'
          else if (picker === 'worlds') {
            const world = themes.findIndex((_, index) => key === 'world' + index)
            if (world >= 0) picker = world
          } else if (/^(act|boss)[12]$/.test(key)) {
            practice = { level: picker * 2 + Number(key.at(-1)), boss: key.startsWith('boss') }
            picker = undefined
            choosing = saveFailed = false
            finish(reset())
          }
          return
        }
      }
      if (choosing) {
        if (key === 'continue') {
          choosing = paused = false
          if (arrival >= 0 || !me.checkpoint) enteringAt = time
        }
        if (key === 'fresh') {
          choosing = false
          finish(reset())
          save(true)
          savedAt = -10
        }
        return
      }
      if (key === 'again') {
        if (courseSeed) courseSeed = (courseSeed * 48271) % 999999 + 1
        if (practice && level !== practice.level) practice = { level, boss: false }
        choosing = !pair && !practice && ended === 'Try again' && !!book.current.run
        finish(reset(false, choosing ? book.current.run : undefined))
      }
      if (key === 'pause') {
        paused = !paused
        if (paused) for (const runner of runners) runner.left = runner.right = false
      }
      if (key === 'left') p.left = true
      if (key === 'right') p.right = true
      if (key === 'dive' && !paused && route.biome === 4 && p.airUsed) p.diving = true
      if (key === 'jump' && !p.feedback.knocked() && !paused && !(arriving() && showingGear())) p.queued = 0.14
    },
    release(i = 0) {
      runners[i].left = runners[i].right = false
    },
    camera(aspect, xr, dt = 1 / 60) {
      if (pair && !paused && !ended) {
        // Correct the animation clock gently when several ticks arrive together.
        visualTime += dt * (1 + clamp(time - visualTime, -0.1, 0.1))
        // Keep about six ticks in reserve for jitter. Ease back to that
        // distance after a stall without skipping a whole packet of movement.
        const error = time - playback - dt - buffer
        playback = clamp(playback + dt * clamp(1 + 2 * error, 0.8, 1.25), time - 0.5, time)
        const other = runners[1 - me.seat]
        const sample = remotePath.read(playback)
        if (sample) {
          other.lead.position.subVectors(sample.pos, other.pos)
          paint(other, sample.time, sample.stride, sample.yaw, sample.size)
        }
        if (companion) followE(companion, visualTime, dt)
        if (arrival >= 0) garden!.pose(Math.max(0, visualTime - arrival))
        else rescue.showFollowers(playback)
      }
      if (arrival >= 0) return meadowCamera(aspect)
      const runnerX = me.pos.x + me.lead.position.x
      const runnerY = me.pos.y + me.lead.position.y
      // Leave room for a backwards stumble and its heart badge on narrow phones.
      // Frame both paths as a section. Keep the XR table at a fixed
      // scale and avoid moving it up and down with individual jumps.
      const [first] = route.high[0]
      const last = route.high[route.high.length - 1][1]
      const fork =
        T.MathUtils.smoothstep(cameraX, first - 6, first + 1) *
        (1 - T.MathUtils.smoothstep(cameraX, last + 2, last + 8))
      const tall = route.biome === 2 || route.biome === 3 || route.biome === 6
      const approach = T.MathUtils.smoothstep(cameraX, 33, 40)
      const framing = tall ? 12.4 + 1.4 * fork : 8.8 + 4.3 * fork
      const distance = Math.max(
        xr ? (tall ? 13.8 : 13.1) : T.MathUtils.lerp(framing, 8.5, approach),
        6.9 / aspect,
      )
      const lead = distance * aspect * Math.tan(T.MathUtils.degToRad(21)) - 1.65
      // Follow the displayed runner between confirmations. On narrow screens
      // leave room to ease into turns instead of riding the edge of the clamp.
      if (pair && !paused && !ended) {
        const margin = lead * 0.55
        const target = clamp(clamp(runnerX + 1.53, 1.65, 41), runnerX - margin, runnerX + margin)
        const next = T.MathUtils.damp(cameraX, target, 8, dt)
        const step = Math.max(6, Math.abs(me.vx) + 1) * dt
        cameraX = clamp(cameraX + clamp(next - cameraX, -step, step), runnerX - lead, runnerX + lead)
        land.scroll(cameraX)
      }
      // Centre hollows so their front rim cannot hide a runner against a wall.
      const hollow = route.links.find(
        (l) => l.kind === 'retry' && runnerX > l.x && runnerX < l.end,
      )
      const centre = hollow
        ? T.MathUtils.lerp(
            cameraX,
            runnerX,
            T.MathUtils.smoothstep(hollow.floor - runnerY, 0, 1.45),
          )
        : cameraX
      // Portrait framing normally looks ahead, which clips the entrance on the left.
      const reveal = enteringAt < 0 ? 1 : T.MathUtils.smoothstep(time - enteringAt, 0.75, 1.52)
      const x = T.MathUtils.lerp(Math.min(centre, 0), clamp(centre, runnerX - lead, runnerX + lead), reveal)
      // Frame the higher jumps on the final island without tracking head bob.
      let rise = T.MathUtils.lerp(tall ? 1.8 + 0.82 * fork : 0.28 + 2.06 * fork, 1.23, approach)
      // Frame the bottom of each recovery route before the jump. Anchor
      // this to the terrain, so jumping in place never moves the camera.
      for (const l of route.links) {
        if (l.kind !== 'retry') continue
        const away = Math.abs(x - (l.x + l.end) / 2)
        const maxRise = l.base + distance * 0.36 - 2.4
        rise = T.MathUtils.lerp(Math.min(rise, maxRise), rise, T.MathUtils.smoothstep(away, 2.5, 7))
      }
      if (!xr && arriving() && showingGear()) {
        const view = lessonCamera(time - enteringAt - portalTime, route.biome, pair, aspect)
        const cx = T.MathUtils.lerp(x, view.centre, view.focus)
        const cy = T.MathUtils.lerp(rise + 1.58, view.height * 0.38, view.focus)
        const z = T.MathUtils.lerp(distance, view.distance, view.focus)
        return { eye: vec(cx, cy + z * 0.149 + 0.92 * (1 - view.focus), z), look: vec(cx, cy, 0), fov: 42 }
      }
      return {
        eye: vec(x, rise + 2.5 + distance * 0.149, distance),
        look: vec(x, rise + 1.58, 0),
        fov: 42,
      }
    },
    predict(seat, inputs) {
      const p = runners[seat]
      if (!inputs.length || paused || ended || arriving() || leavingAt >= 0 || !p.lives || p.feedback.knocked() ||
          (arrival < 0 && (rescue.freeing || rescue.charging(time)))) {
        showMovement(p.lead.position, p.pos)
        groundShadow(p, time)
        if (arrival < 0) for (const note of notes) note.pose(time)
        if (arrival < 0 && !rescue.freeing && !rescue.charging(time)) rescue.showPatrols(false)
        return
      }
      const body = { ...p, pos: p.pos.clone() }
      let at = time
      let predictedBoosts = boosts
      if (arrival < 0) {
        rescue.beginPreview()
        for (const note of notes) note.beginPreview()
      }
      for (const input of inputs) {
        const last = body.pos.y
        body.safe -= 1 / 60
        at += 1 / 60
        motionStep(body, input, 1 / 60, at, false)
        if (body.grounded) body.diving = body.airUsed = false
        if (arrival >= 0) continue
        if (route.biome === 6 && rescue.waiting && body.safe <= 0 && metroHit(at, body.pos.x, body.pos.y)) break
        rescue.patrol(at, true)
        const contact = rescue.collide(body, seat, last, at, true)
        if (contact === 'bounce') rebound(body)
        else if (contact) break
        predictedBoosts = items.collect(body.pos.x, body.pos.y, predictedBoosts)
        const pull = predictedBoosts & magnet ? 1.1 : 0
        for (const note of notes) note.preview(at, body.pos, pull)
      }
      if (arrival < 0) rescue.showPatrols(true)
      showMovement(p.lead.position, p.pos, body.pos, Math.max(7, Math.abs(body.vx) + 2))
      groundShadow(p, at)
      if (arrival < 0) {
        shownRunner.addVectors(p.pos, p.lead.position)
        for (const note of notes) note.pose(at, p.pos, shownRunner)
      }
    },
    update(dt, input, guest) {
      if (paused || ended) return
      if (!pair) soloStep = dt
      time += dt
      if (arriving()) {
        const lesson = showingGear()
        if (lesson) lessonSounds(time - enteringAt - portalTime, dt, route.biome, sound)
        for (const p of runners) {
          const controls = p.seat ? guest : input
          // A portal buffers a tap for landing. A lesson must finish for
          // both players, without turning a held button into a surprise jump.
          if (lesson) {
            p.queued = 0
            p.keyHeld = !!controls?.jump
          } else if (controls?.jump) p.queued = 0.14
          if ((controls?.x ?? 0) < 0.1) p.waitForRelease = false
        }
      } else if (arrival >= 0) {
        if (leavingAt < 0) {
          advance(runners[0], input, dt)
          if (guest) advance(runners[1], guest, dt)
          if (runners.every((p) => p.pos.x >= meadowExit && p.grounded)) leavingAt = time
        } else if (leaving() >= 1) {
          if (level < levelCount) return finish(reset(true))
          ended = 'Finish!'
          save(true)
        }
      } else if (rescue.freeing) {
        for (const p of runners) {
          p.pos.x = T.MathUtils.damp(p.pos.x, 42.42 - p.seat * 0.55, 6, dt)
          p.pos.y = Math.max(1.62, p.pos.y + (p.vy - 9 * dt) * dt)
          p.vy = p.pos.y > 1.62 ? p.vy - 18 * dt : 0
          p.yaw = T.MathUtils.damp(p.yaw, 0.68, 6, dt)
        }
        if (rescue.parade(time)) {
          if (route.act === 1) return finish(reset(true))
          finish(enterMeadow([input.x >= 0.1, (guest?.x ?? 0) >= 0.1]))
          save()
        }
      } else if (rescue.charging(time - dt)) {
        rescue.cues(time, time - dt)
        for (const p of runners) {
          if (p.pos.x >= 38.2) {
            p.pos.x = T.MathUtils.damp(p.pos.x, 38.77 + p.seat * 0.45, 6, dt)
            p.pos.y = Math.max(1.62, p.pos.y + (p.vy - 9 * dt) * dt)
            p.vy -= 18 * dt
            if (p.pos.y === 1.62) {
              p.grounded = true
              p.vy = 0
              checkpoint(p, route.flags[2].x)
            }
            p.yaw = 0.57
            p.vx = p.stride = p.queued = 0
            p.safe = 1
          }
        }
      } else {
        rescue.patrol(time)
        advance(runners[0], input, dt)
        if (guest && !ended && !rescue.freeing) advance(runners[1], guest, dt)
        if (rescue.waiting) {
          updateGate()
          if (runners.every(p => p.reachedGate && !(route.biome === 4 && p.airUsed)))
            rescue.startAttack(time)
        }
        if (!rescue.charging(time) && !rescue.freeing) rescue.follow(runners, dt, time)
        if (
          !ended && !rescue.caged() && !rescue.freeing && !rescue.health &&
          (rescue.opened ? runners.every(together) :
            runners.every((p) => p.pos.x >= finishX && p.grounded && !p.feedback.knocked()))
        ) {
          rescue.release(time)
          for (const p of runners) p.stride = 0
        }
      }
      if (saving && me.lives) save()
      scenery()
      if (!pair) {
        cameraX = T.MathUtils.damp(cameraX, clamp(me.pos.x + 1.53, 1.65, 41), 8, dt)
        if (arrival < 0) land.scroll(cameraX)
      }
      runners.forEach(pose)
    },
    pack: () => [
      time,
      runners[0].lives,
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
        p.yaw,
        p.size,
        +p.left,
        +p.right,
      ]),
      ...notes.map((n) => +n.available),
      ...rescue.pack(boosts),
      runners[1]?.lives ?? runners[0].lives,
      +runners[0].airUsed, +(runners[1]?.airUsed ?? false),
      enteringAt, leavingAt,
      ...history,
      arrival,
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
        finish(build(data[meta], data[meta + 1]))
        cameraX = 2
      }
      freed = data[meta + 2]
      const entering = awaitingRoute || changed || arrival !== data[meta - 1]
      if (entering) {
        awaitingRoute = false
        history = data.slice(meta - levelCount, meta - 1)
        arrival = data[meta - 1]
      }
      const previousTime = changed ? 0 : time
      time = data[k++]
      runners[0].lives = clamp(data[k++], 0, maxLives)
      const extra = meta - levelCount - 5
      if (pair) runners[1].lives = clamp(data[extra], 0, maxLives)
      enteringAt = data[extra + 3]
      leavingAt = data[extra + 4]
      if (data[k] > score) sound(670, 1190, 0.15)
      score = data[k++]
      paused = !!data[k++]
      ended = ['Try again', '', 'Finish!'][data[k++] + 1] ?? ''
      record = clamp(Math.floor(data[k++]), 0, campaignDistance)
      for (const p of runners) {
        const lastY = p.pos.y
        p.pos.x = data[k++]
        p.pos.y = data[k++]
        // Replay the short burst once per charge on the guest too. The
        // existing position and charge fields also distinguish a dive from a glide.
        const used = !!data[extra + 1 + p.seat]
        const elapsed = Math.max(0, time - previousTime)
        p.dash = !used || route.biome !== 5 ? 0 :
          !p.airUsed ? 0.31 : Math.max(0, p.dash - elapsed)
        p.diving = used && route.biome === 4 && !entering &&
          (p.diving || (elapsed > 0 && lastY - p.pos.y > 4 * elapsed))
        p.airUsed = used
        p.safe = data[k++]
        if (p.grounded && !data[k]) {
          const vent =
            arrival >= 0
              ? -1
              : route.vents.findIndex(
                  ([x, y]) => Math.abs(x - p.pos.x) < 0.78 && Math.abs(y - p.pos.y) < 0.83,
                )
          if (vent >= 0) land.launch(vent, time)
          if (p === me) sound(350, vent >= 0 ? 1560 : 890, 0.19)
        }
        p.grounded = !!data[k++]
        p.stride = data[k++]
        p.yaw = data[k++]
        if (Math.abs(p.yaw) > 0.06) p.facing = Math.sign(p.yaw)
        p.size = data[k++]
        p.left = !!data[k++]
        p.right = !!data[k++]
      }
      boosts = rescue.apply(data, k + notes.length, time, previousTime)
      for (const item of notes) {
        const available = !!data[k++]
        if (available === item.available) continue
        if (available || entering || !(boosts & magnet)) {
          item.reset(available)
          continue
        }
        // The room sends shared pickups. Infer the nearest collector only
        // for the guest's animation, leaving score and saves with the host.
        const distance = ({ pos }: Runner) => Math.hypot(pos.x - item.x, pos.y + 0.65 - item.y)
        const nearest = runners.reduce((a, b) => (distance(a) <= distance(b) ? a : b))
        item.collect(time, distance(nearest) < 2.6 ? nearest.pos : undefined)
      }
      if (entering) finish(showMeadow(arrival))
      k = data.length - runners.length * 2
      for (const p of runners) p.feedback.react(data[k++], data[k++])
      if (rescue.waiting) updateGate()
      runners.forEach(pose)
      scenery()
      cameraX = T.MathUtils.damp(cameraX, clamp(me.pos.x + 1.53, 1.65, 41), 8, 0.04)
      if (arrival < 0) land.scroll(cameraX)
    },
  }
}
