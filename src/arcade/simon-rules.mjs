import catalog from '../characters/actions/catalog.json' with { type: 'json' }

// Production clients only need the count for packet validation. The relay
// and development builds read it directly from the same catalogue.
const commandCount =
  typeof __SIMON_COMMAND_COUNT__ === 'undefined' ? catalog.length : __SIMON_COMMAND_COUNT__

export const maxMoves = 8
export function validMoves(moves) {
  return (
    Array.isArray(moves) &&
    moves.length > 0 &&
    moves.length <= maxMoves &&
    moves.every((i) => Number.isInteger(i) && i >= 0 && i < commandCount)
  )
}

export const sequence = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
]
export function konami() {
  const recent = []
  return (key) => {
    if (!key) {
      recent.length = 0
      return false
    }
    recent.push(key.length === 1 ? key.toLowerCase() : key)
    if (recent.length > sequence.length) recent.shift()
    return recent.length === sequence.length && recent.every((k, i) => sequence[i] === k)
  }
}
