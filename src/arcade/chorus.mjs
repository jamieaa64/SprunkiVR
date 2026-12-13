import { phrase, home } from '../mix.mjs'

// An entrant gets at least one whole phrase, even if hit before the cue.
// After that its part drops out on a bar line. The Band owns the actual
// sample clock, including cold loads, and schedules each arrival once.
export function chorus() {
  const parts = new Map()
  const slots = Array(40).fill(home)
  return (foes, live, seconds) => {
    const bar = Math.floor(seconds / phrase + 1e-8)
    if (!live) {
      if (!parts.size) return
      parts.clear()
      slots.fill(home)
      return []
    }
    let changed = false
    const first = parts.size === 0
    for (const [i, foe] of foes.entries()) {
      if (!foe.root.visible || foe.life > 0) continue
      const id = i + (foe.changed ? 20 : 0)
      if (!parts.has(id)) {
        parts.set(id, bar + (first ? 1 : 2))
        slots[id] = 0
        changed = true
      }
    }
    for (const [id, end] of parts) {
      const foe = foes[id % 20]
      const zombie = id >= 20
      if (bar < end || (foe.root.visible && !foe.life && foe.changed === zombie)) continue
      parts.delete(id)
      slots[id] = home
      changed = true
    }
    return changed ? slots : undefined
  }
}
