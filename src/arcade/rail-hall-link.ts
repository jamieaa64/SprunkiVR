import { angle } from './rail-crew'
import { hallStep } from './rail-hall.mjs'
import { vec, type Parts } from './common'
import type { Message } from '../social/link'

export type HallLink = ReturnType<typeof hallLink>
export type HallSnapshot = { food: number[][]; crew: number[][]; credit: number }
export type Request = ['serve'] | ['order', number, number, number] |
  ['lift', number, number] | ['release', number, number, number[]]

// Keep the hall separate from the train pose. Leaving a shop must return
// each player to their own platform position, even during a solo shift.
export function hallLink(room: Parts['room']) {
  const guest = room.role === 'guest'
  const other = vec(), hand = vec(), last = vec()
  let station = -1, reset = 0, next = 0, seq = 0, ack = 0, sent = false
  let heading = 0, walking = 0, there = false, shift = false, lastShift = false
  let pending: HallSnapshot | undefined
  const send = (kind: string, data: unknown[]) => room.send({ type: 'rail', kind, data })
  return {
    guest, other, hand,
    get heading() { return heading },
    get there() { return there },
    get shift() { return shift },
    get station() { return station },
    get serial() { return -(seq + 1) },
    get sharing() { return there || shift },
    reset(id: number) {
      if (station === id) return
      if (sent) send(guest ? 'hallInput' : 'hallState', guest ? [station] :
        [station, ack, [], Array.from({ length: 6 }, () => []), [[], []], 0])
      station = id
      sent = there = shift = false
      pending = undefined
      next = reset = 0
    },
    approach(code: number, p: { x: number; z: number }) {
      reset = code
      last.set(p.x, 0, p.z)
      next = 0
    },
    action(...args: Request) {
      if (guest && station >= 0) {
        pending = undefined
        send('hallAction', [station, ++seq, ...args])
      }
    },
    receive(m: Message, apply: (args: Request, id: number) => void) {
      const data = m.data as unknown[]
      if (station !== data[0]) return
      if (guest) {
        const [, confirmed, pose, food, crew, credit] = data as [number, number, number[], number[][], number[][], number]
        shift = pose.length === 1
        there = pose.length === 3
        if (there) {
          other.set(pose[0], 0, pose[1])
          heading = pose[2]
        }
        // Preserve the local hand during a round trip, including a fast
        // press and release between two host frames.
        pending = confirmed >= seq ? { food, crew, credit } : undefined
        return
      }
      if (m.kind === 'hallAction') {
        const request = data[1] as number
        if (request <= ack) return
        ack = request
        if (data[2] === 'serve' ? shift : there) apply(data.slice(2) as Request, -ack)
        next = 0
        return
      }
      if (data.length === 1) {
        there = shift = false
        return
      }
      const [, code, dx, dz, yaw, offset, working] = data as [number, number, number, number, number, number[], boolean]
      const large = station % 2 === 0
      if (code || !(there || shift)) {
        other.set(code === 3 ? -1.64 : code === 4 ? 1.64 : 0.86, 0, large && code <= 1 ? 10.8 : 4.25)
        walking = 0.36
      }
      const d = Math.hypot(dx, dz)
      const step = d ? Math.min(1, walking / d) : 0
      walking = Math.max(0, walking - d * step)
      const p = { x: other.x, z: other.z }
      hallStep(p, dx * step, dz * step, large)
      other.set(p.x, 0, p.z)
      heading = yaw
      shift = working
      there = !working
      if (offset.length) {
        hand.fromArray(offset).add(other)
        hand.y += 1.55
      } else hand.set(other.x + 0.45 * Math.sin(yaw), 1.1, other.z - 0.45 * Math.cos(yaw))
    },
    read() {
      const result = pending
      pending = undefined
      return result
    },
    update(dt: number, present: boolean, working: boolean, p: { x: number; z: number }, yaw: number,
      offset: () => number[], snapshot: () => HallSnapshot) {
      walking = Math.min(1, walking + dt * 2.5)
      const active = present || working || (!guest && (there || shift))
      if (station < 0 || (!active && !sent)) return
      next -= dt
      // A player can redeem a treat on the first frame back from a shift.
      // Publish this transition before allowing the next counter command.
      if (next > 0 && active && sent && working === lastShift) return
      lastShift = working
      next = 1 / 20
      sent = active
      if (guest) {
        if (!active) return send('hallInput', [station])
        const dx = p.x - last.x, dz = p.z - last.z
        const k = 1 / Math.max(1, Math.hypot(dx, dz))
        send('hallInput', [station, reset, dx * k, dz * k, angle(yaw), offset(), working])
        last.x += dx * k
        last.z += dz * k
        reset = 0
      } else {
        const { food, crew, credit } = snapshot()
        send('hallState', [station, ack, present ? [p.x, p.z, angle(yaw)] : working ? [1] : [], food, crew, credit])
      }
    },
  }
}
