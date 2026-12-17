import * as T from 'three'
import { bossAttack, chargeTime } from './hop-attack'
import { shadow } from '../meadow'
import { ball, bake, clamp, group, note, vec, type Parts } from './common'

export const finishX = 42.7
const portalY = 2.81
const flightTime = 1.12
const gather = 0.8
const spacing = 0.53
const bossHealth = 3

function gateway(world: T.Group) {
  const gate = group(world, 43, portalY, -0.56)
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
  const glow = new T.Mesh(new T.CircleGeometry(0.97, 48), new T.MeshBasicMaterial({ color: '#47608a' }))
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
      ball(spiral, i % 3 ? '#99ffee' : '#fffab9', Math.cos(a) * r, Math.sin(a) * r, 0, 0.023 + 0.005 * i)
    }
  }
  bake(spiral)
  return (time: number, open: boolean) => {
    glow.material.color.set(open ? '#24bdaa' : '#433c70')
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
) {
  let islands: number[][] = [],
    tempos: number[][] = []
  const attack = pack.key === 'sprunki' ? bossAttack(world, pack) : null
  let charge = -1
  const charging = (time: number) => !!attack && charge >= 0 && time - charge < chargeTime
  function startAttack(time: number) {
    if (!attack || charge >= 0) return
    charge = time
    sound(285, 720, 0.33)
  }
  function cues(time: number, previous: number) {
    if (!attack || charge < 0) return
    for (const beat of [1, 1.37, 1.85, 2.14, 2.82]) {
      if (previous < charge + beat && time >= charge + beat)
        sound(beat < 2 ? 660 : 190, beat < 2 ? 280 : beat === 2.14 ? 85 : 690, beat < 2 ? 0.12 : 0.38)
    }
  }
  const portal = gateway(world)
  const gems = group(world)
  const lights = [-1, 0, 1].map((s) => {
    ball(gems, '#3a2145', s * 0.27, 0, 0, 0.128)
    return ball(gems, '#ff606b', s * 0.27, 0, 0.056, 0.1)
  })
  const mobs: ReturnType<typeof makeMob>[] = []
  // Keep at most one rig per character, even after many new routes.
  const cache = new Map<number, ReturnType<typeof makeMob>>()
  function arrange(terrain: number[][], patrols: Map<number, number>, speeds: number[][]) {
    tempos = speeds
    islands = terrain
    for (const m of mobs) m.root.visible = m.shade.visible = false
    mobs.length = 0
    islands.forEach(([a, b, y], home) => {
      const boss = home === islands.length - 1
      const index = boss ? pack.bossIndex : patrols.get(home)
      if (index === undefined) return
      const lo = boss ? 39.78 : a + 0.63,
        hi = boss ? 41.45 : b - 0.56
      const m = cache.get(index) ?? makeMob(index, home, lo, hi, y)
      cache.set(index, m)
      Object.assign(m, { home, lo, hi, y })
      mobs.push(m)
    })
    reset()
  }
  function makeMob(index: number, home: number, lo: number, hi: number, y: number) {
    const boss = index === pack.bossIndex
    const rig = pack.performer(index, true)
    const root = group(world, (lo + hi) / 2, y, 0)
    root.add(rig.root)
    if (boss && attack) root.add(attack.black)
    const freed = boss ? note(world, '#ffdb48', 0, 0, 0, 1) : pack.figure(index)
    root.add(freed)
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
      rig,
      freed,
      shade,
      boss,
      lo,
      hi,
      y,
      owner: -1,
      hit: -10,
      start: vec(),
      trail: root.position.clone(),
    }
    return mob
  }
  let health = bossHealth,
    escape = -1
  const count = () => mobs.reduce((n, m) => n + Number(m.owner >= 0), 0)
  function reset() {
    health = bossHealth
    escape = charge = -1
    for (const m of mobs) {
      m.owner = -1
      m.vx = m.vy = m.flight = 0
      m.island = m.home
      m.start.set(0, 0, 0)
      m.root.rotation.set(0, 0, 0)
      m.hit = -10
    }
    patrol(0)
    pose(0)
  }
  function patrol(time: number) {
    mobs.forEach((m, i) => {
      if (m.owner >= 0 || time - m.hit < 0.81) return
      if (m.boss && attack && (charge < 0 || charging(time))) {
        m.trail.set((m.lo + m.hi) / 2, m.y, 0)
        return
      }
      const walking = m.boss
        ? time - (attack ? charge + chargeTime : 0) - (bossHealth - health) * 0.81
        : time
      const a = m.boss ? walking * 1.06 + i * 2.7 : walking * tempos[i][0] + tempos[i][1]
      m.trail.set(T.MathUtils.lerp(m.lo, m.hi, 0.5 + 0.5 * Math.sin(a)), m.y, 0)
    })
  }
  function collide(p: Runner, seat: number, last: number, time: number) {
    for (const m of mobs) {
      if (m.owner >= 0 || time - m.hit < 0.43) continue
      if (m.boss && attack && (charge < 0 || charging(time))) continue
      const top = m.y + (m.boss ? 1.32 : 0.84)
      if (
        Math.abs(m.trail.x - p.pos.x) > (m.boss ? 0.61 : 0.46) ||
        p.pos.y > top ||
        p.pos.y < m.y - 0.48
      )
        continue
      if (p.vy < 0 && last >= top - 0.2) {
        m.hit = time
        p.pos.y = top
        p.vy = m.boss ? 7.5 : 6.8
        if (!m.boss || --health === 0) {
          m.owner = seat
          m.flight = 0.38
          m.landing = m.trail.x
          m.vy = 9 * m.flight
          sound(360, 1090, 0.24)
        } else sound(160, 410, 0.2)
        return 'bounce'
      }
      if (p.safe <= 0) return { knockback: p.pos.x < m.trail.x ? -1 : 1 }
    }
  }
  // Each rescued friend runs to the edge of its own platform, then commits
  // to a complete jump. A turn or fall by the hero cannot redirect it in air.
  function follow(runners: Runner[], dt: number, time: number) {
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
      const direction = heroX > right + 0.36 ? 1 : heroX < left - 0.36 ? -1 : 0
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
        m.flight = 0.55 + (i % 4) * 0.045
        m.landing = direction > 0 ? next[0] + 0.54 : next[1] - 0.54
        m.vx = (m.landing - pos.x) / m.flight
        m.vy = (next[2] - pos.y) / m.flight + 9 * m.flight
      }
    }
  }
  function release(time: number) {
    escape = time
    for (const m of mobs) m.start.copy(m.root.position)
    sound(520, 1700, 0.65)
  }
  function parade(time: number, dt: number) {
    const age = time - escape
    for (let i = 0; i < count(); i++) {
      const chime = gather + i * spacing + flightTime * 0.69
      if (age >= chime && age - dt < chime) sound(510 + 74 * i, 900 + 104 * i, 0.28)
    }
    return age > gather + count() * spacing + flightTime + 0.34
  }
  function pose(time: number) {
    let order = 0
    const ageOfCharge = charge < 0 ? -1 : time - charge
    const bossX = mobs[mobs.length - 1].trail.x
    const savedCount = count()
    attack?.pose(ageOfCharge, savedCount, bossX)
    portal(time, health === 0)
    for (const [i, m] of mobs.entries()) {
      const { root, rig, boss, freed, shade } = m
      const saved = m.owner >= 0
      const age = time - m.hit
      const u =
        saved && escape >= 0 ? clamp((time - escape - gather - spacing * order) / flightTime, 0, 1) : 0
      if (saved) {
        if (rig.root.visible) book.collect(pack.cards[m.index].pack, pack.cards[m.index].index, true)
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
        gems.visible = !saved && (!attack || ageOfCharge >= chargeTime)
        gems.position.set(m.trail.x, m.y + 1.82, 0)
        lights.forEach((g, k) => (g.visible = k < health))
      }
      if (!root.visible) continue
      const beat = Math.sin(time * 8 + i)
      const scale = boss ? 2.16 : 1.35
      const shrink = T.MathUtils.smoothstep(age, 0.01, 0.32)
      let size = saved ? T.MathUtils.lerp(scale, 0.68, shrink) : scale
      root.position.copy(m.trail)
      if (!saved) {
        root.rotation.y =
          boss && attack?.black.visible ? -0.33 + 0.08 * beat : 0.43 * Math.cos(time * 1.2 + i)
        if (age < 0.36) size *= 1 - 0.25 * Math.sin((age * Math.PI) / 0.36)
      } else {
        root.position.y += boss ? 0.35 + 0.11 * beat : 0.058 * Math.abs(Math.sin(14 * time + i))
        root.rotation.y = 0.31 * Math.sin(i + time * 3)
        if (escape >= 0) {
          // Settle into a queue even if the last followers are still in midair.
          const settle = T.MathUtils.smoothstep(time - escape, 0, gather)
          const waitingX = 41.88 - 0.51 * (order - 1)
          root.position.set(waitingX, 1.77 + 0.073 * beat, 0.32)
          root.position.lerp(m.start, 1 - settle)
          root.position.x += (43 - waitingX) * u
          root.position.y += (portalY - root.position.y) * u + Math.sin(Math.PI * u) * 1.05
          root.position.z += (0.16 - root.position.z) * u
          size = (0.74 + 0.38 * Math.sin(Math.PI * u)) * (1 - T.MathUtils.smoothstep(u, 0.78, 1))
        }
      }
      // Both bosses leave as a golden note.
      rig.root.visible = !saved && !(boss && attack?.black.visible)
      freed.visible = saved
      if (boss && attack) size *= attack.scale(ageOfCharge)
      root.scale.setScalar(size)
      root.rotation.z = 0.096 * beat + u * 0.24
      if (saved && attack && charging(time))
        attack.dive(root, m.trail, ageOfCharge, order - 1, savedCount, bossX)
      if (rig.root.visible) rig.animate(time, 0.39 + 0.24 * beat, false, undefined, -0.14)
    }
  }

  // A negative level removes a voice, while zero keeps a distant performer
  // looping silently so walking back never waits for another download.
  const levels = Array<number>(40).fill(-1)
  function nearby(listener: T.Vector3) {
    levels.fill(-1)
    for (const m of mobs) {
      if (!m.root.visible || m.owner >= 0) continue
      const distance = m.root.position.distanceTo(listener)
      // Even from the rear co-op spawn the first patrol can be 10.7 m away.
      // Let it introduce its part clearly, then fade out just past that island.
      const approach = 1 - 0.42 * T.MathUtils.smoothstep(distance, 0.65, 10.7)
      levels[m.index + 20] = approach * (1 - T.MathUtils.smoothstep(distance, 10.7, 11.6))
    }
    return levels
  }
  return {
    nearby,
    arrange,
    charging,
    get waiting() {
      return !!attack && charge < 0
    },
    startAttack,
    cues,
    patrol,
    collide,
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
      return mobs.length
    },
    pack: () => [
      health,
      escape,
      ...mobs.flatMap((m) => [m.owner, m.hit, ...m.trail.toArray(), ...m.start.toArray()]),
      charge,
    ],
    apply(data: number[], k: number, time: number, previous: number) {
      const wasFreeing = escape >= 0
      health = clamp(data[k++], 0, bossHealth)
      escape = data[k++]
      for (const m of mobs) {
        m.owner = data[k++]
        const hit = data[k++]
        if (hit > m.hit && time >= previous) {
          if (m.owner >= 0) sound(360, 1090, 0.24)
          else sound(160, 410, 0.2)
        }
        m.hit = hit
        m.trail.fromArray(data, k)
        m.start.fromArray(data, k + 3)
        k += 6
      }
      charge = data[k]
      cues(time, previous)
      if (escape >= 0) {
        if (!wasFreeing) sound(520, 1700, 0.65)
        parade(time, time - previous)
      }
    },
  }
}
