import { character, relationships } from './characters/catalog.mjs'
import { greetings, meetingOffset } from './characters/actions/social.mjs'

import { motion, moving, flight, bump, launch, spring } from './physics.mjs'

// All positions are on the meadow in metres. Only one conversation per actor.
export const bounds = { left: -2.74, right: 2.74, back: -5.65, front: -3.62 }
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const couples = relationships
  .filter((r) => r.type === 'partner')
  .map(({ from, to }) => [character(from).name, character(to).name])
const friends = relationships
  .filter((r) => r.greeting === 'high five')
  .map(({ from, to }) => [character(from).name, character(to).name])
/** @param {string[]} names */
export function stroll(names, random = Math.random) {
  const actors = names.map((name, i) => ({
    name,
    active: i < 3,
    held: false,
    motion: motion(),
    landing: spring(),
    x: [1.55, -1.55, -2.05][i] ?? 0,
    z: i === 0 ? -4.6 : -4.3,
    goal: { x: 0, z: 0 },
    face: 0,
    step: 0,
    speed: 0,
    pause: 0,
    meeting: null,
    talking: false,
    kiss: 0,
    gesture: '',
    progress: 0,
  }))
  let soon = 2.5,
    romantic = 5,
    friendly = 0,
    visitor = 0,
    rounds = 0
  function walk(a) {
    a.goal = { x: (random() - 0.5) * 5.25, z: bounds.back + 0.08 + random() * 1.86 }
    if (distance(a, a.goal) < 0.65) a.goal.x = a.x > 0 ? -1.4 : 1.4
  }
  actors.forEach(walk)
  function leave(a) {
    a.gesture = ''
    a.progress = 0
    if (!a.meeting) return
    for (const who of a.meeting.pair) {
      who.meeting = null
      who.talking = false
      who.kiss = 0
      who.gesture = ''
      who.progress = 0
      who.pause = 0
      walk(who)
    }
  }
  /** @param {import('./physics.mjs').Velocity} [velocity] */
  function drop(i, x, z, height = 0, velocity) {
    const a = actors[i]
    leave(a)
    a.active = true
    a.x = clamp(x, bounds.left, bounds.right)
    a.z = clamp(z, bounds.back, bounds.front)
    launch(a.motion, height, velocity)
    a.landing.reset()
    a.pause = 0.72
    a.face = 0
    walk(a)
  }
  function meet(a, b, love) {
    const x = clamp((a.x + b.x) / 2, -2.21, 2.21)
    const pair = a.x > b.x ? [b, a] : [a, b]
    const highFive = friends.some(
      ([one, two]) => (a.name === one && b.name === two) || (b.name === one && a.name === two),
    )
    const z = highFive ? bounds.front - 0.12 : clamp((a.z + b.z) / 2, -4.72, -3.96)
    if (highFive) friendly = 20 + random() * 8
    const meeting = { pair, love, highFive, greeting: greetings[rounds % greetings.length], elapsed: 0 }
    pair.forEach((who, i) => {
      who.meeting = meeting
      who.pause = 0
      who.goal = { x: x + (i ? 1 : -1) * meetingOffset, z }
    })
  }
  function startMeeting() {
    const free = actors.filter((a) => a.active && !a.held && !a.meeting && !moving(a.motion))
    const band = free.filter((a) => actors.indexOf(a) >= 3)
    if (!band.length) return false
    if (romantic <= 0)
      for (const [one, two] of couples) {
        const a = band.find((a) => a.name === one),
          b = band.find((b) => b.name === two)
        if (a && b) {
          meet(a, b, true)
          romantic = 20 + random() * 12
          return true
        }
      }
    // Give the best friends a chance to find each other even in a full meadow.
    if (friendly <= 0)
      for (const [one, two] of friends) {
        const a = band.find((a) => a.name === one)
        const b = band.find((b) => b.name === two)
        if (a && b) {
          meet(a, b, false)
          return true
        }
      }
    const hosts = free.filter((a) => a === actors[0] || a === actors[1])
    const guest = band[Math.floor(random() * band.length)]
    if (band.length > 1 && rounds % 4 === 3) {
      meet(guest, band[(band.indexOf(guest) + 1) % band.length], false)
    } else if (hosts.length) meet(guest, hosts[visitor++ % hosts.length], false)
    else return false
    rounds++
    return true
  }
  function stride(a, dt, d, pet) {
    if (d > 0.001 && a.speed > 0) {
      const dx = (a.goal.x - a.x) / d,
        dz = (a.goal.z - a.z) / d
      const step = Math.min(d, dt * a.speed)
      a.x += dx * step
      a.z += dz * step
      a.step += step * 18
      a.face = dx * (pet ? 1.15 : 0.79)
    }
  }
  // Guests integrate motion, leaving random goals and encounters to the host.
  function follow(dt) {
    for (const a of actors) {
      if (!a.active || a.held) continue
      if (moving(a.motion)) {
        const impact = flight(a.motion, a, dt, bounds)
        if (impact > 0.85) a.landing.kick(-Math.min(5, impact))
      } else stride(a, dt, distance(a, a.goal), a === actors[2])
    }
  }
  function tick(dt) {
    soon -= dt
    romantic -= dt
    friendly -= dt
    if (soon <= 0) soon = startMeeting() ? 4.5 + random() * 2 : 0.6
    for (const a of actors) {
      if (!a.active || a.held) continue
      if (moving(a.motion)) {
        const impact = flight(a.motion, a, dt, bounds)
        if (impact > 0.85) a.landing.kick(-Math.min(5, impact))
        a.speed = 0
        continue
      }
      const m = a.meeting
      if (m && m.pair[0] === a && m.pair.every((b) => distance(b, b.goal) < 0.025)) {
        m.elapsed += dt
        const t = m.elapsed
        m.pair.forEach((b, i) => {
          if (!m.love && actors.indexOf(b) >= 3) {
            b.gesture = m.highFive ? 'high five' : m.greeting
            b.progress = clamp(t / 2.68, 0, 1)
          }
          b.talking = !m.love && !m.highFive && Math.floor(t / 0.67) % 2 === i
          b.kiss = m.love ? Math.max(0, Math.min(1, (t - 0.25) * 2, (2.3 - t) * 2)) : 0
        })
        if (t > (m.love ? 2.4 : 2.68)) leave(a)
      }
      const pet = a === actors[2]
      if (pet) {
        const e = actors[1]
        a.goal.x = e.x + (e.x > 2 || (a.x < e.x && e.x > -2) ? -0.48 : 0.48)
        a.goal.z = clamp(e.z + 0.25, bounds.back, bounds.front)
      }
      a.pause = Math.max(0, a.pause - dt)
      const d = distance(a, a.goal)
      a.speed = a.pause ? 0 : Math.min(d / Math.max(0.001, dt), pet ? 0.89 : a.meeting ? 0.64 : 0.33)
      stride(a, dt, d, pet)
      if (d < 0.025) {
        a.speed = 0
        if (a.meeting)
          a.face =
            (a.meeting.pair[0] === a ? 1 : -1) *
            (a.meeting.love ? 1.57 : a.meeting.highFive ? 0.68 : 1.16)
        else if (!pet && !a.pause) {
          a.face = 0
          walk(a)
          a.pause = 0.75 + random() * 1.1
        }
      }
    }
    // Separate passing walkers. Partners have their own fixed meeting spots.
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i]
      if (!a.active) continue
      for (let j = i + 1; j < actors.length; j++) {
        const b = actors[j]
        if (!b.active || (a.meeting && b.meeting)) continue
        if (Math.abs(a.motion.height - b.motion.height) > 0.47) continue
        const d = distance(a, b)
        if (d >= 0.42) continue
        if (!a.meeting && !b.meeting && !a.held && !b.held) bump(a, b, d)
        const push = Math.min(dt * 0.52, (0.42 - d) * 0.5)
        const x = d > 0.001 ? (a.x - b.x) / d : 1,
          z = d > 0.001 ? (a.z - b.z) / d : 0
        for (const c of [a, b])
          if (!c.meeting && !c.held) {
            const f = c === a ? push : -push
            c.x = clamp(c.x + x * f, bounds.left, bounds.right)
            c.z = clamp(c.z + z * f, bounds.back, bounds.front)
          }
      }
    }
  }
  return { actors, leave, drop, tick, follow }
}
