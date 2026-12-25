import type { Vector3 } from 'three'
import type { Move } from 'chess.js'
import { place, type chessSet } from './chess-set'

type Actor = ReturnType<ReturnType<typeof chessSet>['take']>

// Chatter belongs to the current positions, not to pooled actors. Rebuild
// neighbours on landing, and interrupt a conversation as soon as a piece moves.
export function spectators(pieces: Map<string, Actor>) {
  let pairs: [Actor, Actor][] = []
  let started = 0, next = 0
  let danger: string | undefined
  let targetSquare: Vector3 | undefined, capture = false
  function settle(time: number, checked?: string, last?: Move) {
    started = time
    danger = checked
    pairs = []
    for (const [square, actor] of pieces) {
      const right = pieces.get(String.fromCharCode(square.charCodeAt(0) + 1) + square[1])
      if (right?.color === actor.color) pairs.push([actor, right])
    }
    targetSquare = last && place(last.to)
    capture = !!last?.captured
    next += 3
  }
  function update(time: number, selected: string, battle?: { actors: Set<Actor | undefined>; focus: Vector3 }) {
    const pause = time - started
    const beat = Math.floor(pause / 4.6)
    const phase = pause - beat * 4.6
    const pair = !battle && pairs.length ? pairs[(next + beat * 5) % pairs.length] : undefined
    const target = battle?.focus ?? (pause < 1.2 ? targetSquare : undefined)
    for (const [square, actor] of pieces) {
      if (battle?.actors.has(actor)) continue
      let look = 0, chat = 0, surprise = 0
      const side = actor.color === 'w' ? -1 : 1
      if (target) {
        const dx = target.x - actor.root.position.x
        const dz = target.z - actor.root.position.z
        const distance = Math.hypot(dx, dz)
        if (distance > 0.1 && distance < 2.5) {
          const age = pause - distance * 0.086
          const strength = battle ? 0.8 : Math.max(0, 1 - Math.max(0, age))
          look = Math.atan2(side * dx, side * dz) * 0.4 * strength
          if (!battle && age > 0 && age < 0.52)
            surprise = Math.sin(age * Math.PI / 0.52) * (capture ? 1 : 0.42)
        }
      } else if (pair?.includes(actor)) {
        const left = pair[0] === actor
        const local = phase - (left ? 1.2 : 1.61)
        if (local > 0 && local < 2.2) {
          chat = Math.sin(local * Math.PI / 2.2)
          look = side * (left ? 1 : -1) * chat * 1.32
        }
      }
      if (selected === square) actor.pose(time, 0.33)
      else actor.idle(time, pause, look, chat, surprise, danger === square)
    }
  }
  return { settle, update }
}
