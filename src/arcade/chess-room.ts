import type { Link, Message } from '../social/link'
import type { Chess } from 'chess.js'

type Choice = { from: string; to: string; promotion?: string }

// The host commits both colours. Each device animates the same legal move
// with its own camera and parental settings. Wait for both landings before
// accepting another move so slower devices never skip a capture.
export function chessRoom(room: Link, board: () => Chess, apply: (m: Choice) => void, restart: () => void, clocks = { w: 0, b: 0 }) {
  const host = room.role === 'host'
  const color = host ? 'w' : 'b'
  let turn = 0, settled = true, local = true, pending = false
  const ready = () => local && settled
  function commit(m: Choice) {
    if (host) room.send({ type: 'chess', kind: 'move', turn, elapsed: Math.round(clocks[board().turn()] * 1000), from: m.from, to: m.to, promotion: m.promotion ?? '' })
    turn++
    local = settled = pending = false
    apply(m)
  }
  function reset() {
    if (host) room.send({ type: 'chess', kind: 'restart', turn })
    turn++
    pending = false
    local = true
    settled = !host
    restart()
    if (!host) landed()
  }
  function landed() {
    local = true
    room.send({ type: 'chess', kind: 'settled', turn })
  }
  return {
    landed, reset,
    get running() { return ready() && !pending },
    get canReset() { return host && ready() },
    get waiting() { return !ready() || pending || board().turn() !== color },
    play(m: Choice) {
      if (this.waiting) return
      if (host) commit(m)
      else {
        pending = true
        room.send({ type: 'chess', kind: 'request', turn, from: m.from, to: m.to, promotion: m.promotion ?? '' })
      }
    },
    receive(m: Message, busy: boolean) {
      if (m.type !== 'chess' || m.turn !== turn) return
      if (m.kind === 'settled') {
        settled = true
        return
      }
      if (busy || !ready()) return
      if (!host && m.kind === 'restart') return reset()
      if (m.kind !== (host ? 'request' : 'move')) return
      if (host ? board().turn() !== 'b' : (board().turn() === 'b') !== pending) return
      const legal = board().moves({ verbose: true }).find(move =>
        move.from === m.from && move.to === m.to && (move.promotion ?? '') === m.promotion)
      if (legal) {
        if (!host) clocks[board().turn()] = Number(m.elapsed) / 1000
        commit(legal)
      }
    },
  }
}
