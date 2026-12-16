import { commands, gallery, groups } from '../characters/actions/clips.mjs'
export { commands, gallery, groups }

// The Quest grid has two rows of three. Balance each topic across its pages
// so a seventh animation doesn't need a whole screen to itself.
export const galleryPages = groups.flatMap((group) => {
  const entries = gallery.filter((c) => c.group === group)
  const count = Math.ceil(entries.length / 6)
  const size = Math.ceil(entries.length / count)
  return Array.from({ length: count }, (_, i) => ({
    label: count === 1 ? group : group + ' · ' + (i + 1) + '/' + count,
    entries: entries.slice(i * size, (i + 1) * size),
  }))
})

const oneJump = commands.find((c) => c.name === 'jump once').id
const words = new Map()
for (const { id, name, aliases } of commands)
  for (const phrase of [name, ...aliases]) words.set(phrase.toLowerCase(), id)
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

// Only try a close match when the normal parser found no action. Compare
// whole phrases so an unrelated sentence cannot trigger a stray near word.
const related = new Map(commands.flatMap((c) => c.related.map((term) => [term, c.id])))
function oneEdit(a, b) {
  if (a.length > b.length) return oneEdit(b, a)
  if (a.length < 4 || b.length - a.length > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1)
  if (a.slice(i + 1) === b.slice(i + 1)) return true
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
}
function closest(phrase) {
  if (related.has(phrase)) return related.get(phrase)
  let best
  for (const [word, id] of words) {
    if (!oneEdit(phrase, word)) continue
    if (best !== undefined && best !== id) return // ambiguous
    best = id
  }
  return best
}

export function matchRoutine(text, assist = false) {
  const moves = routine(text)
  if (moves.length) return { moves, kind: 'exact' }
  if (assist && text.length <= 120 && /^[a-z ,!?.'-]+$/i.test(text)) {
    const phrase = text
      .toLowerCase()
      .replace(/[^a-z]+/g, ' ')
      .trim()
      .replace(/^(simon says |oren |pinki |please )+/, '')
    const id = closest(phrase)
    if (id !== undefined) return { moves: [id], kind: 'close' }
  }
  return { moves, kind: 'miss' }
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
