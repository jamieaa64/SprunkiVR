import * as T from 'three'
import { field, home, place, toggle, slots } from '../mix.mjs'
import { meadowMoves } from '../characters/actions/social.mjs'
import { validMix } from './saves.mjs'
import type { Link, Message } from './link'
import type { Velocity } from '../physics.mjs'
import type { visitors } from '../visitors'

type Controls = {
  positions: () => number[]
  set: (positions: number[], elapsed?: number) => void
  local: () => number
  cancel: () => void
  root: (i: number) => T.Group
  enabled: () => boolean
  night: () => boolean
  phase: (on: boolean) => void
  elapsed: () => number
  shuffle: () => void
  clear: () => void
}
const vector = (a: unknown, length: number, limit = 25): a is number[] =>
  Array.isArray(a) && a.length === length && a.every((n) => Number.isFinite(n) && Math.abs(n) <= limit)

// The host commits every placement in arrival order. A take supersedes the
// previous hand. A release from a hand that has lost the object is ignored.
export function sharedStage(room: Link, walkers: ReturnType<typeof visitors>, controls: Controls) {
  const count = controls.positions().length
  const visitor = (i: number) => (i >= count ? i - count : i + 3)
  const guest = () => room.live && room.role === 'guest'
  let held = home,
    elapsed = 0,
    sinceWalk = 0,
    previous = '',
    remotePoint: number[] | undefined
  function reset(velocity?: Velocity) {
    if (held !== home) walkers.hold(visitor(held), false, velocity)
    held = home
    remotePoint = undefined
    previous = ''
  }
  function take(i: number) {
    if (!room.live) return
    const handoff = held === i
    if (handoff) reset()
    room.send({ type: 'take', i, handoff })
  }
  function point(i: number) {
    const p = controls.root(i)
    return [p.position.x, p.position.y - walkers.bank.position.y, p.position.z, p.scale.x]
  }
  function show() {
    if (held === home || !remotePoint) return
    const [x, y, z, s] = remotePoint
    const root = controls.root(held)
    root.position.set(x, walkers.bank.position.y + y, z)
    root.scale.setScalar(T.MathUtils.clamp(s, 0.28, 1.1))
    if (held >= count) {
      const a = walkers.actors[visitor(held)]
      a.x = T.MathUtils.clamp(x, -2.74, 2.74)
      a.z = T.MathUtils.clamp(z, -5.65, -3.62)
      a.motion.height = T.MathUtils.clamp(y, 0, 1.34)
    }
  }
  function frame(dt: number) {
    if (!room.live) return
    show()
    sinceWalk += dt
    elapsed += dt
    if (elapsed < 1 / 24) return
    elapsed = 0
    const i = controls.local()
    if (i !== home) room.send({ type: 'motion', i, p: point(i) })
    if (guest()) return
    const list = controls.positions()
    const signature = String(list) + controls.night()
    if (signature !== previous) {
      room.send({ type: 'mix', list, night: controls.night(), elapsed: controls.elapsed() })
      previous = signature
      sinceWalk = 0.125
    }
    if (sinceWalk < 0.125) return
    sinceWalk %= 0.125
    const actors = walkers.actors.flatMap((a, j) => {
      if (!a.active) return []
      const data = [j, a.x, a.z, a.motion.height, a.face, a.step, a.speed, +a.talking, a.kiss]
      if (a.gesture) data.push(meadowMoves.indexOf(a.gesture), a.progress)
      data.push(a.goal.x, a.goal.z, a.motion.vx, a.motion.vy, a.motion.vz)
      return [data]
    })
    room.send({ type: 'walkers', actors })
  }
  function receive(m: Message) {
    const list = controls.positions()
    if (guest()) {
      if (m.type === 'mix' && validMix(m.list, count)) {
        const next = m.list as number[]
        if ((next[count - 1] !== home || m.night) && !controls.enabled()) return
        controls.phase(m.night === true)
        controls.set(
          next,
          typeof m.elapsed === 'number' && m.elapsed >= 0 && m.elapsed < 86400 ? m.elapsed : 0,
        )
        return
      }
      if (m.type === 'walkers' && Array.isArray(m.actors)) {
        for (const data of m.actors) {
          if (!vector(data, 9, 2e6) && !vector(data, 11, 2e6) &&
              !vector(data, 14, 2e6) && !vector(data, 16, 2e6)) continue
          const [j, x, z, height, face, step, speed, talking, kiss] = data
          const a = walkers.actors[j]
          if (!a || a.held || (j >= 3 && list[j - 3] !== field)) continue
          Object.assign(a, { active: true, x, z, face, step, speed, talking: !!talking, kiss })
          const gesture = data.length === 11 || data.length === 16
          a.gesture = gesture ? meadowMoves[data[9]] : ''
          a.progress = gesture ? data[10] : 0
          const [gx, gz, vx, vy, vz] = data.length >= 14 ? data.slice(-5) : [x, z, 0, 0, 0]
          Object.assign(a.goal, { x: gx, z: gz })
          Object.assign(a.motion, { height, vx, vy, vz })
        }
        return
      }
    } else {
      if (m.type === 'clear') {
        controls.clear()
        return
      }
      if (m.type === 'shuffle') {
        controls.shuffle()
        return
      }
    }
    const i = m.i
    if (
      typeof i !== 'number' ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= count + 3 ||
      (i === count - 1 && !controls.enabled())
    )
      return
    if (m.type === 'take') {
      // If two hands reach for a free tile at once the host wins the tie.
      // A player who saw it being held can still take it from that hand.
      if (controls.local() === i) {
        if (!guest() && m.handoff !== true) return
        controls.cancel()
      }
      reset()
      held = i
      if (i >= count || list[i] === field) walkers.hold(visitor(i), true)
    } else if (!guest() && m.type === 'toggle' && i < count) {
      if (controls.local() === i) controls.cancel()
      controls.set(toggle(list, i))
    } else if (i === held) {
      if (m.type === 'motion' && vector(m.p, 4)) {
        remotePoint = m.p
        show()
      }
      if (m.type === 'release' || m.type === 'drop') {
        if (vector(m.p, 4)) {
          remotePoint = m.p
          show()
        }
        const velocity = vector(m.v, 3, 4) ? { vx: m.v[0], vy: m.v[1], vz: m.v[2] } : undefined
        reset(velocity)
        if (guest() || m.type === 'release' || i >= count) {
          controls.set(list)
          return
        }
        if (m.slot === null) {
          controls.set(toggle(list, i))
          return
        }
        const slot = m.slot
        if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < field || slot >= slots) return
        if (slot === field) {
          if (!vector(m.p, 4)) return
          walkers.marker.position.set(m.p[0], 0, m.p[2])
          walkers.drop(i, velocity)
        }
        controls.set(place(list, i, slot))
      }
    }
  }
  return {
    take,
    frame,
    receive,
    reset,
    guest,
    get held() {
      return held
    },
    drop(i: number, slot: number | null, velocity?: Velocity) {
      if (room.live)
        room.send({
          type: 'drop',
          i,
          slot,
          p: point(i),
          ...(velocity ? { v: [velocity.vx, velocity.vy, velocity.vz] } : {}),
        })
    },
    release(i: number) {
      if (room.live) room.send({ type: 'release', i })
    },
  }
}
