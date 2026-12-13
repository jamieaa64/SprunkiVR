import { commands } from '../characters/actions/clips.mjs'
export { commands, groups } from '../characters/actions/clips.mjs'

const oneJump = commands.find((c) => c.name === 'jump once').id
const words = new Map()
for (const { id, name, aliases } of commands)
  for (const phrase of [name, ...aliases]) words.set(phrase, id)
const longest = Math.max(...Array.from(words.keys(), (phrase) => phrase.split(' ').length))
export const maxMoves = 8
export function validMoves(moves) {
  return (
    Array.isArray(moves) &&
    moves.length > 0 &&
    moves.length <= maxMoves &&
    moves.every((i) => Number.isInteger(i) && i >= 0 && i < commands.length)
  )
}

// Resolve the longest phrase first so "bounce a ball" is one trick. Ignore
// names and filler, and bound both the work and the length of a routine.
export function routine(text) {
  const tokens =
    text
      .slice(0, 120)
      .toLowerCase()
      .match(/[a-z]+|[0-9]+/g) ?? []
  const result = []
  for (let i = 0; i < tokens.length && result.length < maxMoves;) {
    let n = Math.min(longest, tokens.length - i),
      id
    while (n && (id = words.get(tokens.slice(i, i + n).join(' '))) === undefined) n--
    i += n || 1
    if (id === undefined) continue
    let count = 1
    const modifier = tokens[i]
    if (modifier === 'twice' || modifier === 'thrice') {
      count = modifier === 'twice' ? 2 : 3
      i++
    } else if (tokens[i + 1] === 'times' || /^[2-8]$/.test(modifier)) {
      const repetitions = [
        'zero',
        'one',
        'two',
        'three',
        'four',
        'five',
        'six',
        'seven',
        'eight',
      ].indexOf(modifier)
      count = Math.max(1, Math.min(maxMoves, repetitions > 0 ? repetitions : Number(modifier) || 1))
      i += tokens[i + 1] === 'times' ? 2 : 1
    }
    // A bare jump performs a whole routine. Respect explicit counts literally.
    if (count > 1 && commands[id].name === 'jump') id = oneJump
    for (let j = 0; j < count && result.length < maxMoves; j++) result.push(id)
  }
  return result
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
