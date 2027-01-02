import * as T from 'three'
import { cageTop, cageX, captureBeat, portalX, prison, prisoner, runaway } from './hop-cage'
import { bossAttack, chargeTime } from './hop-attack'
import { bossHearts, bossMotion, patrolMotion, type course } from './hop-course.mjs'
import { crest } from './hop-guardians'
import { shadow } from '../meadow'
import { motionTrail } from './hop-motion'
import { idleWork } from './idle-work'
import { ball, bake, clamp, group, vec, type Parts } from './common'

export const finishX = 42.7
const portalY = 2.81
const flightTime = 1.12
const gather = 0.8
const spacing = 0.53

export function gateway(world: T.Group, x = portalX, y = portalY, color = '#24bdaa') {
  const gate = group(world, x, y, -0.56)
  gate.name = x === portalX ? 'Boss portal' : 'Travel portal'
  const frame = group(gate)
  function ring(radius: number, tube: number, color: string, z: number) {
    const torus = new T.Mesh(
      new T.TorusGeometry(radius, tube, 8, 42),
      new T.MeshStandardMaterial({ color }),
    )
    torus.position.z = z
    return torus
  }
  frame.add(ring(1.09, 0.18, '#573581', 0), ring(1.12, 0.096, '#ffcd57', 0.138))
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    ball(frame, '#fff6bf', 1.11 * Math.cos(a), 1.11 * Math.sin(a), 0.24, 0.052)
  }
  bake(frame)
  const glow = new T.Mesh(
    new T.CircleGeometry(0.97, 48),
    new T.MeshBasicMaterial({ color: '#47608a' }),
  )
  gate.add(glow)
  const lock = group(gate, 0, 0, 0.24)
  lock.add(ring(0.28, 0.075, '#ffcb62', 0))
  ball(lock, '#ffcb62', 0, -0.32, 0.09, 0.47, 0.38, 0.15)
  ball(lock, '#522958', 0, -0.32, 0.25, 0.081, 0.14, 0.045)
  bake(lock)
  const spiral = group(gate, 0, 0, 0.08)
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 14; i++) {
      const a = (j * 2 * Math.PI) / 3 + i * 0.129
      const r = 0.12 + i * 0.058
      ball(
        spiral,
        i % 3 ? '#99ffee' : '#fffab9',
        Math.cos(a) * r,
        Math.sin(a) * r,
        0,
        0.023 + 0.005 * i,
      )
    }
  }
  bake(spiral)
  return (time: number, open: boolean, scale = 1, shake = 0) => {
    gate.visible = scale > 0
    gate.scale.setScalar(scale)
    gate.position.x = x + shake
    glow.material.color.set(open ? color : '#433c70')
    lock.visible = !open
    spiral.visible = open
    spiral.rotation.z = -time * 1.72
  }
}

type Runner = { pos: T.Vector3; vx: number; vy: number; safe: number; facing: number }

// One rig goes from patrolling, to travelling with its rescuer, to flying
// through the gate. Only the host makes collision and ownership decisions.
export function rescueParty(
  world: T.Group,
  { pack, sound, book }: Pick<Parts, 'pack' | 'sound' | 'book'>,
  awardCards = () => true,
) {
  let route: ReturnType<typeof course>
  let islands: number[][] = []
  const attack = bossAttack(world, pack)
  const crests = new Map<number, T.Group>()
  let charge = -1,
    trophy = false
  const charging = (time: number) => charge >= 0 && time - charge < chargeTime
  function startAttack(time: number) {
    if (!health || charge >= 0) return
    charge = time
    sound(285, 720, 0.33)
  }
  function cues(time: number, previous: number) {
    if (charge < 0) return
    for (const beat of [1, 1.37, 1.85, 2.14, 2.82]) {
      if (previous < charge + beat && time >= charge + beat)
        sound(
          beat < 2 ? 660 : 190,
          beat < 2 ? 280 : beat === 2.14 ? 85 : 690,
          beat < 2 ? 0.12 : 0.38,
        )
    }
  }
  const portal = gateway(world)
  const cage = prison(world)
  let rejected = -1, opened = -1
  const caged = () => route.act === 2 && charge >= 0 && escape < 0 && opened < 0
  const gone = (time: number) => !health && time - mobs[mobs.length - 1].hit >= runaway
  function tryCage(p: Runner, last: number, time: number) {
    if (health || !caged()) return false
    if (p.pos.x >= finishX && time - rejected > 0.55) {
      rejected = time
      sound(185, 68, 0.22)
    }
    if (!gone(time) || Math.abs(p.pos.x - cageX) > 0.75 ||
        p.vy >= 0 || last < cageTop || p.pos.y > cageTop) return false
    opened = time
    p.vy = 5.8
    for (const m of mobs) {
      if (m.owner < 0) continue
      m.island = islands.length - 1
      m.trail.set(cageX, 1.62, 0)
      m.vx = m.vy = m.flight = 0
    }
    sound(480, 1450, 0.29)
    return true
  }
  const gems = group(world)
  const lights = [-1, 0, 1].map((s) => {
    const socket = group(gems, s * 0.27)
    ball(socket, '#3a2145', 0, 0, 0, 0.128)
    const light = ball(socket, '#ff606b', 0, 0, 0.056, 0.1)
    return { socket, light }
  })
  const mobs: ReturnType<typeof makeMob>[] = []
  // Keep at most one rig per character, even after many new routes.
  const cache = new Map<string, ReturnType<typeof makeMob>>()
  const work = idleWork()
  let ahead = 0
  type Rigs = Map<string, ReturnType<typeof pack.performer>>
  function actor(next: ReturnType<typeof course>, home: number, cast: Parts['pack']) {
    return home === next.islands.length - 1
      ? next.act === 2 ? cast.bossIndex : next.guardian
      : next.patrols.get(home)
  }
  // Keep these detached until the exact act starts. An interrupted plan
  // never reparents a live patrol or changes who has been rescued.
  function* upcoming(next: ReturnType<typeof course>, cast: Parts['pack'], rigs: Rigs) {
    for (const home of next.islands.keys()) {
      const index = actor(next, home, cast)
      if (index === undefined || (index === cast.bossIndex && cast.key !== 'sprunki')) continue
      const id = cast.cards[index].id
      if (cache.get(id)?.rig || rigs.has(id)) continue
      rigs.set(id, cast.performer(index, true))
      yield
    }
  }
  function arrange(next: ReturnType<typeof course>, rescued = 0, cast = pack, rigs?: Rigs) {
    pack = cast
    work.cancel()
    ahead = 0
    attack.select(cast)
    route = next
    const { biome } = route
    islands = route.islands
    for (const art of crests.values()) art.visible = false
    for (const m of mobs) m.root.visible = m.shade.visible = false
    mobs.length = 0
    islands.forEach(([a, b, y], home) => {
      const boss = home === islands.length - 1
      const index = actor(route, home, cast)
      if (index === undefined) return
      const setback = ['block', 'jet', 'climb'].includes(route.links[home - 1].kind) ? 1.08 : 0.63
      const lo = boss ? 39.78 : a + setback,
        hi = boss ? 41.45 : b - 0.56
      const id = pack.cards[index].id
      const m = cache.get(id) ?? makeMob(index, home, lo, hi, y)
      cache.set(id, m)
      const ready = rigs?.get(id)
      if (ready && !m.rig) {
        m.rig = ready
        m.root.add(ready.root)
      }
      Object.assign(m, { index, home, lo, hi, y, boss })
      if (boss) {
        // Bake outside the rig. A previous portal exit can leave it at zero scale.
        if (!crests.has(biome)) crests.set(biome, crest(world, biome))
        m.root.add(crests.get(biome)!)
      }
      m.root.name = 'Jump patrol ' + mobs.length
      mobs.push(m)
    })
    reset(rescued)
  }
  function makeMob(index: number, home: number, lo: number, hi: number, y: number) {
    const boss = index === pack.bossIndex
    const root = group(world, (lo + hi) / 2, y, 0)
    if (boss) root.add(attack.black)
    const freed = group(root)
    freed.visible = false
    const shade = shadow(world, 0, y + 0.015, 0, boss ? 1.28 : 0.84, 0.48)
    const mob = {
      index,
      home,
      island: home,
      vx: 0,
      vy: 0,
      flight: 0,
      landing: 0,
      root,
      rig: undefined as ReturnType<typeof pack.performer> | undefined,
      freed,
      shade,
      boss,
      lo,
      hi,
      y,
      owner: -1,
      hit: -10,
      preview: { trail: vec(), hit: -10, owner: -1 },
      path: motionTrail(),
      start: vec(),
      trail: root.position.clone(),
    }
    return mob
  }
  function prepareEnemy(m: (typeof mobs)[number]) {
    if (m.rig || (m.index === pack.bossIndex && (pack.key !== 'sprunki' || !health))) return
    m.rig = pack.performer(m.index, true)
    m.root.add(m.rig.root)
  }
  function* opening() {
    for (const m of mobs) {
      if (m.owner >= 0) prepareFriend(m)
      else prepareEnemy(m)
      yield
    }
  }
  function prepareFriend(m: (typeof mobs)[number]) {
    if (m.index === pack.bossIndex || m.freed.children.length) return false
    m.freed.add(pack.figure(m.index))
    return true
  }
  // The whole course can be seen in XR. Keep every patrol visible, but
  // prepare its rescued form only as a runner approaches that island.
  function* prepare() {
    for (let i = 0; i < ahead; i++) {
      if (prepareFriend(mobs[i])) yield
    }
    if (ahead === mobs.length && health && !count()) {
      while (!count() && attack.addHelper()) yield
    }
  }
  function approach(x: number) {
    const previous = ahead
    while (ahead < mobs.length && mobs[ahead].lo <= x + 8) ahead++
    if (ahead > previous) work.schedule(prepare())
  }
  let health = 0,
    escape = -1
  const count = () => mobs.reduce((n, m) => n + Number(m.owner >= 0), 0)
  function reset(rescued: number) {
    trophy = !!(rescued & 64)
    health = rescued & 64 ? 0 : bossHearts(route.level)
    escape = charge = rejected = opened = -1
    for (const [i, m] of mobs.entries()) {
      m.owner = m.index !== pack.bossIndex && rescued & (1 << i) ? 0 : -1
      m.freed.visible = m.owner >= 0
      if (m.freed.visible) m.trail.set((m.lo + m.hi) / 2, m.y, 0)
      m.vx = m.vy = m.flight = 0
      m.island = m.home
      m.path.clear()
      m.start.set(0, 0, 0)
      m.root.rotation.set(0, 0, 0)
      m.hit = -10
    }
    patrol(0)
  }
  // Rebuild this scratch state from the confirmed patrols on each render.
  // Neither a predicted stomp nor a rollback can award a rescue or play a cue.
  let previewHealth = 0
  function beginPreview() {
    previewHealth = health
    for (const m of mobs) {
      m.preview.trail.copy(m.trail)
      m.preview.hit = m.hit
      m.preview.owner = m.owner
    }
  }
  function patrol(time: number, preview = false) {
    mobs.forEach((m, i) => {
      const state = preview ? m.preview : m
      const hearts = preview ? previewHealth : health
      const stun = route.act === 1 ? 0.55 : 0.44
      if (state.owner >= 0 || time - state.hit < stun || (m.boss && !hearts)) return
      if (m.boss && (charge < 0 || charging(time))) {
        state.trail.set((m.lo + m.hi) / 2, m.y, 0)
        return
      }
      if (m.boss) {
        const walking = time - (charge + chargeTime) - (bossHearts(route.level) - hearts) * stun
        const [lane, lift] = bossMotion(route.biome, route.act, walking)
        state.trail.set(T.MathUtils.lerp(m.lo, m.hi, 0.5 + lane * 0.5), m.y + lift, 0)
      } else {
        const [speed, phase] = route.tempos[i]
        const [lane, lift] = patrolMotion(route.kinds[i], time * speed + phase)
        state.trail.set(T.MathUtils.lerp(m.lo, m.hi, lane), m.y + lift, 0)
      }
    })
  }
  // One short percussive chirp at the instant a stomp rescues a friend.
  // Keep it out of movement prediction, which can replay the same contact.
  const stomp = () => sound(880, 145, 0.18)
  function collide(p: Runner, seat: number, last: number, time: number, preview = false) {
    for (const m of mobs) {
      const state = preview ? m.preview : m
      const hearts = preview ? previewHealth : health
      if (state.owner >= 0 || time - state.hit < 0.43) continue
      if (m.boss && (!hearts || charge < 0 || charging(time))) continue
      const top = state.trail.y + (m.boss ? 1.32 : 0.84)
      if (
        Math.abs(state.trail.x - p.pos.x) > (m.boss ? 0.61 : 0.46) ||
        p.pos.y > top ||
        p.pos.y < state.trail.y - 0.48
      )
        continue
      if (p.vy < 0 && last >= top - 0.2) {
        state.hit = time
        p.pos.y = top
        p.vy = m.boss ? 7.5 : 6.8
        if (preview) {
          if (!m.boss || --previewHealth === 0) state.owner = seat
          return 'bounce'
        }
        if (!m.boss || --health === 0) {
          if (m.index === pack.bossIndex) {
            // Defeat Mr Black without assigning a rescuer or spawning a follower.
            sound(330, 57, 0.52)
            return 'bounce'
          }
          stomp()
          state.owner = seat
          m.flight = 0.38
          m.landing = state.trail.x
          m.vy = 9 * m.flight
        } else sound(160, 410, 0.2)
        return 'bounce'
      }
      if (p.safe <= 0) return { knockback: p.pos.x < state.trail.x ? -1 : 1 }
    }
  }
  function showPatrols(preview: boolean) {
    for (const m of mobs) {
      if (m.owner >= 0 || (m.boss && !health)) continue
      const { trail } = preview ? m.preview : m
      m.root.position.copy(trail)
      m.shade.position.x = trail.x
      if (m.boss) gems.position.set(trail.x + (route.act === 1 ? 0.135 : 0), trail.y + 1.94, 0)
    }
  }
  // Each rescued friend runs to the edge of its own platform, then commits
  // to a complete jump. A turn or fall by the hero cannot redirect it in air.
  function follow(runners: Runner[], dt: number, time: number) {
    if (caged()) return
    for (const [i, m] of mobs.entries()) {
      if (m.owner < 0) continue
      const runner = runners[m.owner]
      const pos = m.trail
      const wave = Math.sin(time * (1.4 + i * 0.08) + i * 2.4)
      const lane = ((i % 3) - 1) * 0.39 + (m.owner ? -0.32 : 0.21)
      pos.z = T.MathUtils.damp(pos.z, lane + 0.09 * wave, 5, dt)
      if (m.flight > 0) {
        const step = Math.min(dt, m.flight)
        pos.x += m.vx * step
        pos.y += (m.vy - 9 * step) * step
        m.vy -= 18 * step
        m.flight -= step
        if (!m.flight) {
          pos.x = m.landing
          pos.y = islands[m.island][2]
          m.vy = 0
        }
        continue
      }
      const [left, right] = islands[m.island]
      const heroX = runner.pos.x
      const ahead = islands[m.island + 1]
      const behind = islands[m.island - 1]
      const direction =
        ahead && heroX > ahead[0] - 0.1 ? 1 : behind && heroX < behind[1] + 0.1 ? -1 : 0
      const next = islands[m.island + direction]
      const edge = direction === 1 ? right - 0.18 : left + 0.18
      const wandering = Math.abs(runner.vx) < 0.35
      const offset = wandering
        ? 1.1 * wave + ((i % 3) - 1) * 0.84
        : -runner.facing * (0.72 + 0.47 * i) + 0.13 * wave
      const target = direction && next ? edge : clamp(heroX + offset, left + 0.21, right - 0.21)
      const speed = 5.3 + 0.2 * (i % 4)
      m.vx = T.MathUtils.damp(m.vx, clamp((target - pos.x) * 9, -speed, speed), 18, dt)
      pos.x = clamp(pos.x + m.vx * dt, left + 0.1, right - 0.1)
      if (direction && next && Math.abs(pos.x - edge) < 0.18) {
        m.island += direction
        const link = route.links[Math.min(m.island, m.island - direction)]
        m.flight =
          Math.max(
            0.62,
            (link.end - link.x + 0.8) / 5.3,
            link.kind === 'block' ? 0.94 : 0,
            Math.abs(link.y - link.floor) > 1.7 ? 0.96 : 0,
          ) +
          (i % 4) * 0.035
        m.landing = direction > 0 ? next[0] + 0.54 : next[1] - 0.54
        m.vx = (m.landing - pos.x) / m.flight
        m.vy = (next[2] - pos.y) / m.flight + 9 * m.flight
      }
    }
  }
  function friendSize(boss: boolean, age: number) {
    return T.MathUtils.lerp(boss ? 2.16 : 1.35, 0.68, T.MathUtils.smoothstep(age, 0.01, 0.32))
  }
  // Play back the same timeline as the remote runner. Never feed the
  // displayed position into the next simulated jump or portal launch.
  function showFollowers(clock: number) {
    for (const [i, m] of mobs.entries()) {
      const sample = m.path.read(clock)
      if (!sample) continue
      const { pos } = sample
      m.root.position.copy(pos)
      m.root.scale.setScalar(friendSize(m.boss, clock - m.hit))
      m.root.position.y += 0.058 * Math.abs(Math.sin(14 * clock + i))
      m.root.rotation.y = 0.31 * Math.sin(i + clock * 3)
      m.root.rotation.z = 0.096 * Math.sin(clock * 8 + i)
      const floor = islands.find(([a, b]) => pos.x >= a && pos.x <= b)
      m.shade.visible = !!floor
      if (floor) m.shade.position.set(pos.x, floor[2] + 0.015, pos.z)
    }
  }
  function release(time: number) {
    escape = time
    for (const m of mobs) m.start.copy(m.trail)
    sound(520, 1700, 0.65)
  }
  function parade(time: number) {
    return departure(time) >= 1
  }
  // A missed patrol should cost a rescue, never the end of the story.
  // Temporary helpers share the dance but do not enter the score or album.
  const visiting = () => route.act === 2 && charge >= 0 && !count()
  const cageStart = vec(cageX, 1.62, 0)
  function progress(time: number, index: number) {
    return escape < 0 ? 0 : clamp((time - escape - gather - spacing * index) / flightTime, 0, 1)
  }
  function dance(root: T.Group, start: T.Vector3, time: number, beat: number, index: number, u: number) {
    // Settle into a queue even if the last followers are still in midair.
    const settle = T.MathUtils.smoothstep(time - escape, 0, gather)
    const waitingX = 41.88 - 0.51 * index
    root.position.set(waitingX + 0.09 * beat,
      1.68 + 0.28 * Math.abs(beat), 0.32)
    root.position.lerp(start, 1 - settle)
    root.position.x += (portalX - root.position.x) * u
    root.position.y += (portalY - root.position.y) * u + Math.sin(Math.PI * u) * 1.05
    root.position.z += (0.16 - root.position.z) * u
    return (0.74 + 0.38 * Math.sin(Math.PI * u)) * (1 - T.MathUtils.smoothstep(u, 0.78, 1))
  }
  function departure(time: number) {
    if (escape < 0) return 0
    const lastFlight = gather + Math.max(0, (visiting() ? attack.visitors.length : count()) - 1) * spacing + flightTime
    return T.MathUtils.smoothstep(time - escape - lastFlight, 0, 0.91)
  }
  function pose(time: number) {
    let order = 0
    const ageOfCharge = charge < 0 ? -1 : time - charge
    const bossX = mobs[mobs.length - 1].trail.x
    const savedCount = count()
    attack.pose(ageOfCharge, savedCount, bossX, route.act === 2, health)
    const trapped = caged() && ageOfCharge >= captureBeat
    if (visiting() && ageOfCharge >= captureBeat) {
      attack.visitors.forEach((helper, i) => {
        const { root, day, slot } = helper
        if (trapped) {
          if (!helper.night) {
            helper.night = pack.performer(slot, true)
            root.add(helper.night.root)
          }
          day.visible = false
          helper.night.root.visible = true
          helper.night.animate(time, 0.39 + 0.24 * Math.sin(time * 8 + i), false)
          prisoner(root, i, attack.visitors.length, ageOfCharge)
        } else {
          const beat = Math.sin(time * 8 + i)
          const u = progress(time, i)
          root.visible = u < 1
          root.rotation.set(0, 0.3 * beat, 0.32 * beat + u * 0.24)
          if (escape >= 0) root.scale.setScalar(dance(root, cageStart, time, beat, i, u))
          else {
            root.position.set(cageX - i * 0.51, 1.68 + 0.28 * Math.abs(beat), 0.32)
            root.scale.setScalar(0.74)
          }
        }
      })
    }
    const shake = Math.sin((time - rejected) * 57) *
      (1 - T.MathUtils.smoothstep(time - rejected, 0, 0.43)) * 0.13
    const portalScale = route.act === 1 ? 1 : health ? 0 :
      T.MathUtils.smoothstep(time - mobs[mobs.length - 1].hit, 0, 0.45)
    portal(time, !health && (!trapped || !gone(time)), portalScale, shake)
    cage(time, trapped ? ageOfCharge : -1, gone(time), -shake, opened)
    for (const [i, m] of mobs.entries()) {
      const { root, boss, freed, shade } = m
      const saved = m.owner >= 0
      const age = time - m.hit
      const defeated = m.index === pack.bossIndex && !health
      if (defeated) {
        if (!trophy) {
          trophy = true
          if (awardCards()) book.collect(pack.cards[m.index].pack, pack.cards[m.index].index, true)
        }
        gems.visible = shade.visible = false
        crests.get(route.biome)!.visible = false
        root.visible = age < runaway
        if (root.visible) {
          const t = T.MathUtils.smoothstep(age, 0, runaway)
          const hop = T.MathUtils.smoothstep(t, 0.6, 1)
          root.position.set(T.MathUtils.lerp(m.trail.x, portalX, t),
            T.MathUtils.lerp(m.trail.y, 1.62, t) + 0.14 * Math.abs(Math.sin(19 * age)) +
              hop * (portalY - 1.62) + Math.sin(Math.PI * hop) * 0.57, 0.46 - 0.91 * hop)
          root.rotation.set(0, 1.04, -0.19 + Math.sin(19 * age) * 0.15)
          root.scale.setScalar(2.16 * (1 - hop))
          m.rig?.animate(time, 0.8, false)
        }
        continue
      }
      const u = saved ? progress(time, order) : 0
      if (saved && escape < 0 && !charging(time) && !trapped) m.path.push(time, m.trail)
      else m.path.clear()
      if (saved) {
        prepareFriend(m)
        if (!freed.visible && !trapped && escape < 0 && awardCards())
          book.collect(pack.cards[m.index].pack, pack.cards[m.index].index, true)
        order++
      }
      root.visible = u < 1
      const floor = islands.find(([a, b]) => m.trail.x >= a && m.trail.x <= b)
      shade.visible = !saved || (escape < 0 && !!floor)
      if (shade.visible) {
        shade.position.set(m.trail.x, (floor?.[2] ?? m.y) + 0.015, m.trail.z)
        shade.scale.set(saved ? 0.45 : boss ? 1.28 : 0.84, saved ? 0.26 : 0.48, 1)
      }
      if (boss) {
        gems.visible = !saved && ageOfCharge >= chargeTime
        const art = crests.get(route.biome)!
        art.visible = !saved && ageOfCharge >= chargeTime
        art.rotation.z = time * (health === 1 ? 1.9 : 0.82)
        gems.position.set(m.trail.x, m.trail.y + 1.94, 0)
        lights.forEach(({ socket, light }, k) => {
          light.visible = k < health
          socket.visible = k < bossHearts(route.level)
        })
        if (route.act === 1) gems.position.x += 0.135
      }
      if (!root.visible) continue
      const beat = Math.sin(time * 8 + i)
      let size = saved ? friendSize(boss, age) : boss ? 2.16 : 1.35
      root.position.copy(m.trail)
      if (!saved) {
        root.rotation.y =
          boss && attack.black.visible ? -0.33 + 0.08 * beat : 0.43 * Math.cos(time * 1.2 + i)
        if (age < 0.36) size *= 1 - 0.25 * Math.sin((age * Math.PI) / 0.36)
      } else {
        root.position.y += 0.058 * Math.abs(Math.sin(14 * time + i))
        root.rotation.y = 0.31 * Math.sin(i + time * 3)
        if (escape >= 0) {
          size = dance(root, m.start, time, beat, order - 1, u)
        }
      }
      const prisonerNow = saved && trapped
      const enemy = prisonerNow || (!saved && !(boss && attack.black.visible))
      if (enemy && !m.rig) prepareEnemy(m)
      if (m.rig) m.rig.root.visible = enemy
      freed.visible = saved && !prisonerNow
      root.scale.setScalar(size)
      root.rotation.z = (escape >= 0 ? 0.32 : 0.096) * beat + u * 0.24
      if (prisonerNow) {
        shade.visible = false
        prisoner(root, order - 1, savedCount, ageOfCharge)
      } else if (saved && charging(time))
        attack.dive(root, m.trail, ageOfCharge, order - 1, savedCount, bossX, route.act === 2)
      if (m.rig?.root.visible) m.rig.animate(time, 0.39 + 0.24 * beat, false, undefined, -0.14)
    }
  }

  // Rescue ownership adds a backing track. Keep the same beat across
  // both phase changes, independent of where either runner is standing.
  const levels = Array<number>(40).fill(-1)
  function music(time: number) {
    levels.fill(-1)
    const offset = caged() && time - charge >= captureBeat ? 20 : 0
    for (const m of mobs) {
      if (m.owner >= 0 && m.root.visible) levels[m.index + offset] = 0.74
    }
    if (visiting() && time - charge >= captureBeat) {
      for (const { slot, root } of attack.visitors) if (root.visible) levels[slot + offset] = 0.74
    }
    return levels
  }
  return {
    music,
    tryCage,
    caged,
    get opened() { return opened >= 0 },
    departure,
    arrange,
    upcoming,
    approach,
    opening,
    cancel: work.cancel,
    charging,
    get waiting() {
      return health > 0 && charge < 0
    },
    startAttack,
    cues,
    patrol,
    collide,
    beginPreview,
    showPatrols,
    showFollowers,
    follow,
    release,
    parade,
    pose,
    count,
    get health() {
      return health
    },
    get freeing() {
      return escape >= 0
    },
    get total() {
      return route.act === 1 ? 7 : 6
    },
    // The seventh bit records an open portal in either act.
    checkpoint: () =>
      mobs.reduce((bits, m, i) => (m.owner < 0 ? bits : bits | (1 << i)), health ? 0 : 64),
    pack: (boosts: number) => [
      health,
      escape,
      ...mobs.flatMap((m) => [m.owner, m.hit, ...m.trail.toArray(), ...m.start.toArray()]),
      boosts,
      charge,
      rejected,
      opened,
    ],
    apply(data: number[], k: number, time: number, previous: number) {
      const wasFreeing = escape >= 0
      health = clamp(data[k++], 0, bossHearts(route.level))
      escape = data[k++]
      for (const m of mobs) {
        m.owner = data[k++]
        const hit = data[k++]
        if (hit > m.hit && time >= previous) {
          if (m.owner >= 0) stomp()
          else sound(160, 410, 0.2)
        }
        m.hit = hit
        m.trail.fromArray(data, k)
        m.start.fromArray(data, k + 3)
        k += 6
      }
      const boosts = data[k++]
      charge = data[k++]
      rejected = data[k++]
      opened = data[k]
      cues(time, previous)
      if (escape >= 0 && !wasFreeing) sound(520, 1700, 0.65)
      return boosts
    },
  }
}
