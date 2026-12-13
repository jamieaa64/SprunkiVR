import * as T from 'three'
import { black, cast, createSprunki } from '../characters'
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
export function rescueParty(world: T.Group, { actor, sound }: Pick<Parts, 'actor' | 'sound'>) {
  const portal = gateway(world)
  const gems = group(world)
  const lights = [-1, 0, 1].map((s) => {
    ball(gems, '#3a2145', s * 0.27, 0, 0, 0.128)
    return ball(gems, '#ff606b', s * 0.27, 0, 0.056, 0.1)
  })
  const mobs: ReturnType<typeof makeMob>[] = []
  function spawn(index: number, lo: number, hi: number, y: number) {
    mobs.push(makeMob(index, lo, hi, y))
  }
  function makeMob(index: number, lo: number, hi: number, y: number) {
    const boss = index === cast.length
    const rig = createSprunki(boss ? black.id : cast[index].id, 2)
    const root = group(world, (lo + hi) / 2, y, 0)
    root.add(rig.root)
    const freed = boss ? note(world, '#ffdb48', 0, 0, 0, 1) : actor(index)
    root.add(freed)
    const shade = shadow(world, 0, y + 0.015, 0, boss ? 1.28 : 0.84, 0.48)
    const mob = {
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
    escape = -1
    for (const m of mobs) {
      m.owner = -1
      m.hit = -10
    }
    patrol(0)
    pose(0)
  }
  function patrol(time: number) {
    mobs.forEach((m, i) => {
      if (m.owner >= 0 || time - m.hit < 0.81) return
      const walking = m.boss ? time - (bossHealth - health) * 0.81 : time
      const a = walking * (m.boss ? 1.06 : 0.74 + i * 0.07) + i * 2.7
      m.trail.set(T.MathUtils.lerp(m.lo, m.hi, 0.5 + 0.5 * Math.sin(a)), m.y, 0)
    })
  }
  function collide(p: Runner, seat: number, last: number, time: number) {
    for (const m of mobs) {
      if (m.owner >= 0 || time - m.hit < 0.43) continue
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
          sound(360, 1090, 0.24)
        } else sound(160, 410, 0.2)
        return 'bounce'
      }
      if (p.safe <= 0) return 'lost'
    }
  }
  function follow(runners: Runner[], dt: number) {
    // Each follower trails the previous one, so jumps propagate along the line.
    runners.forEach((runner, seat) => {
      let ahead = runner.pos
      const distance = 0.49 - 0.046 * Math.abs(runner.vx)
      for (const m of mobs) {
        if (m.owner !== seat) continue
        const x = ahead.x - runner.facing * distance
        const z = runner.pos.z + (seat ? -0.28 : 0.28)
        if (Math.abs(m.trail.x - x) > 5) m.trail.set(x, ahead.y, z)
        m.trail.x = T.MathUtils.damp(m.trail.x, x, 13, dt)
        m.trail.y = T.MathUtils.damp(m.trail.y, ahead.y, 10, dt)
        m.trail.z = z
        ahead = m.trail
      }
    })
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
    portal(time, health === 0)
    for (const [i, m] of mobs.entries()) {
      const { root, rig, boss, freed, shade } = m
      const saved = m.owner >= 0
      const age = time - m.hit
      const u =
        saved && escape >= 0 ? clamp((time - escape - gather - spacing * order) / flightTime, 0, 1) : 0
      if (saved) order++
      root.visible = u < 1
      shade.visible = !saved
      if (boss) {
        gems.visible = !saved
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
        shade.position.x = m.trail.x
        root.rotation.y = 0.43 * Math.cos(time * 1.2 + i)
        if (age < 0.36) size *= 1 - 0.25 * Math.sin((age * Math.PI) / 0.36)
      } else {
        root.position.y += 0.1 + 0.14 * Math.abs(beat)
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
      // Mr Black has no daytime form, so he leaves as a golden note.
      rig.root.visible = u < 0.58
      freed.visible = !rig.root.visible
      root.scale.setScalar(size)
      root.rotation.z = 0.096 * beat + u * 0.24
      if (rig.root.visible) rig.animate(time, 0.39 + 0.24 * beat, false, undefined, -0.14)
    }
  }

  return {
    spawn,
    reset,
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
      if (escape >= 0) {
        if (!wasFreeing) sound(520, 1700, 0.65)
        parade(time, time - previous)
      }
    },
  }
}
