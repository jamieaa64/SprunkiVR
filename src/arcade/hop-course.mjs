// One seed describes the whole campaign. Keep the number of collectibles
// and actors fixed so a guest can consume the same frame in every biome.
export const maxSeed = 999999
export const levelDistance = 43
export const themes = [
  { name: 'Meadow', sky: '#77d6ff', dusk: '#ffcf9e', gap: 1.04, roughness: 0.42 },
  { name: 'Eclipse', sky: '#60265e', dusk: '#3d153c', gap: 1.2, roughness: 0.55 },
  { name: 'Fossil Falls', sky: '#8ae4db', dusk: '#ffac77', gap: 1.28, roughness: 0.62 },
  { name: 'Crystal Caverns', sky: '#18306a', dusk: '#301965', gap: 1.35, roughness: 0.72 },
  { name: 'Sunset Skies', sky: '#ffad84', dusk: '#cf83ae', gap: 1.43, roughness: 0.77 },
]
export const levelCount = themes.length * 2
export const bossHearts = (level) => (level % 2 ? 2 : 3)
export const rescueLimit = (acts) => acts * 6 + Math.ceil(acts / 2)
export const magnet = 1,
  shield = 2,
  spent = 4
export const validBoosts = (bits) =>
  Number.isInteger(bits) && bits >= 0 && bits <= 7 && (!(bits & spent) || !!(bits & shield))

// One mask per completed act, in the same order as rescueParty.checkpoint.
// The seventh bit is a friend only in Act 1. Never bring Mr Black along.
export function validHistory(history, level, freed) {
  if (history.length !== levelCount - 1) return false
  let total = 0
  for (const [i, mask] of history.entries()) {
    const limit = i >= level - 1 ? 0 : i % 2 ? 63 : 127
    if (!Number.isInteger(mask) || mask < 0 || mask > limit) return false
    for (let bits = mask; bits; bits &= bits - 1) total++
  }
  return total === freed
}

export function rescueHistory(run) {
  if (run?.[0] === 2) return run.slice(10, -1)
  // Old checkpoints kept only a count. Reserve the freed guardians first,
  // then fill patrol slots in course order with the remaining rescues.
  const past = Array(levelCount - 1).fill(0)
  if (!run) return past
  let remaining = run[6]
  for (let i = 0; i < run[2] - 1 && remaining; i += 2) {
    past[i] = 64
    remaining--
  }
  for (let i = 0; remaining && i < run[2] - 1; i++) {
    const n = Math.min(6, remaining)
    past[i] |= (1 << n) - 1
    remaining -= n
  }
  return past
}

export function meadowGuests(seed, guardians, history, level, current) {
  const friends = []
  for (let act = 1; act <= level; act++) {
    const route = course(seed, act, guardians)
    const mask = act === level ? current : history[act - 1]
    let bit = 1
    for (const slot of route.patrols.values()) {
      if (mask & bit) friends.push(slot)
      bit <<= 1
    }
    if (route.act === 1 && mask & 64) friends.push(route.guardian)
  }
  return friends
}

// Store a checkpoint, never a live physics frame. Bits identify collected
// notes and rescued slots in the regenerated route, independent of the pack.
export function validRun(run) {
  if (
    !Array.isArray(run) ||
    ![10, 10 + levelCount].includes(run.length) ||
    !run.every(Number.isInteger)
  )
    return false
  const [version, seed, level, flag, lives, score, freed, notes, friends, boosts] = run
  const priorNotes = score - notes.toString(2).replaceAll('0', '').length
  return (
    ((version === 1 && run.length === 10) ||
      (version === 2 &&
        validHistory(run.slice(10, -1), level, freed) &&
        (run.at(-1) === 0 || (run.at(-1) === 1 && level % 2 === 0 && friends & 64)))) &&
    seed >= 1 &&
    seed <= maxSeed &&
    level >= 1 &&
    level <= levelCount &&
    flag >= 0 &&
    flag <= 3 &&
    lives >= 1 &&
    lives <= 10 &&
    priorNotes >= 0 &&
    priorNotes <= (level - 1) * 27 &&
    freed >= 0 &&
    freed <= rescueLimit(level - 1) &&
    notes >= 0 &&
    notes < 2 ** 27 &&
    friends >= 0 &&
    friends < 128 &&
    (!(friends & 64) || flag === 3) &&
    validBoosts(boosts)
  )
}

export const campaignDistance = levelDistance * levelCount
export const newSeed = () => 1 + Math.floor(Math.random() * maxSeed)

// Pick by pack and original card index, since a mixed lineup can put a
// character in a different slot. Only use the equipped, permitted cast.
export function guardianSlots(cards) {
  const choices = {
    sprunki: [4, 18, 11, 7, 10],
    dino: [3, 2, 1, 5, 0],
    'oc-deluxe': [4, 18, 11, 7, 10],
  }
  const selected = []
  for (let i = 0; i < themes.length; i++) {
    const available = cards
      .slice(0, 19)
      .map((card, slot) => ({ ...card, slot }))
      .filter(
        ({ slot, pack, index }) =>
          !selected.includes(slot) && !(i < 2 && pack === 'dino' && index === 1),
      )
    const match =
      available.find((c) => i === 2 && c.pack === 'dino' && c.index === 1) ??
      available.find((c) => choices[c.pack][i] === c.index) ??
      available[0]
    selected.push(match.slot)
  }
  return selected
}

// All clients see the same moon phase from the shared simulation clock.
export function moonTimeLeft(time, index, act) {
  return (act === 1 ? 3.5 : 2.75) - ((time + index * 0.56) % 4.8)
}
export function moonBridge(time, index, act) {
  return moonTimeLeft(time, index, act) > 0
}

export function course(seed, level, guardians = [4, 18, 11, 7, 10]) {
  let state = seed
  function roll() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  // Deal the whole cast before any encore, without repeats in an act.
  const deck = Array.from({ length: 19 }, (_, i) => i)
  for (let i = 18; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  // Reserve each mini-boss outside its own six patrol slots. Do this
  // once for the whole deck so no friend gets skipped in the shuffle.
  const reserved = (slot, i) => {
    const world = guardians.indexOf(slot)
    return world >= 0 && (i + 19 - ((world * 12) % 19)) % 19 < 6
  }
  for (let i = 0; i < deck.length; i++) {
    if (!reserved(deck[i], i)) continue
    const j = deck.findIndex((slot, j) => !reserved(slot, i) && !reserved(deck[i], j))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const biome = Math.floor((level - 1) / 2)
  const act = 2 - (level % 2)
  const world = themes[biome]
  const theme = { ...world, sky: act === 1 ? world.sky : world.dusk }
  state ^= Math.imul(level, 0x53a87e21)
  const pick = (n) => Math.floor(roll() * n)
  const round = (n) => Math.round(n * 100) / 100
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

  // Allocate the 33 metres between the opening ledge and boss approach.
  // Reserve room for the remaining islands before dealing each width.
  const rest = 2 + pick(3)
  const gaps = Array.from({ length: 7 }, () =>
    round(clamp(theme.gap + (act - 1) * 0.1 + (roll() - 0.5) * 0.8, 0.87, 1.8)),
  )
  // Mix rolling hills with staircases and valleys. Change direction and
  // wavelength independently of gap and platform placement.
  const phase = roll() * Math.PI * 2
  const frequency = 0.72 + roll() * 1.85
  const contour = pick(3)
  let space = 33 - gaps.reduce((s, g) => s + g, 0)
  const islands = [[-3, 4, 0]]
  for (let i = 1; i <= 7; i++) {
    const [, end, top] = islands[i - 1]
    const left = round(end + gaps[i - 1])
    const remaining = 7 - i
    const mean = space / (remaining + 1)
    const width = round(
      clamp(
        mean + (roll() - 0.5) * 2.2,
        Math.max(2.35, space - remaining * 4.9),
        Math.min(4.9, space - remaining * 2.35),
      ),
    )
    space -= width
    // A running jump clears both the lip and a 0.84 m patrol on descent.
    const wave = Math.sin(phase + i * frequency)
    const target =
      contour === 0
        ? 0.83 + wave * 0.8
        : contour === 1
          ? top + Math.sign(wave) * 0.58
          : Math.abs(wave) * 1.63
    const desired = target + (roll() - 0.5) * theme.roughness
    const low = Math.max(i === 7 ? 0.88 : 0, i === rest ? top : top - 0.83)
    // Leave room for the cloud run above the valley. A normal running
    // jump on the low path must not catch a shelf above a patrol.
    const roof =
      i > rest && (biome === 0 || biome === 1 || biome === 4)
        ? Math.min(1.69, islands[rest][2] + 0.56)
        : 1.69
    const h = round(clamp(desired, low, Math.max(low, Math.min(roof, top + theme.roughness))))
    islands.push([left, i === 7 ? 37 : round(left + width), h])
  }
  islands.push([38.2, 44, 1.62])
  const flags = [3, 7, 8].map((i) => ({
    x: islands[i][0] + (i === 8 ? 0.4 : 0.55),
    y: islands[i][2],
  }))
  const patrols = new Map()
  const tempos = []
  for (let tile = 1; tile <= 7; tile++) {
    if (tile === rest) continue
    const n = patrols.size
    patrols.set(tile, deck[((level - 1) * 6 + n) % deck.length])
    tempos.push([round(0.68 + 0.05 * level + roll() * 0.36), round(roll() * Math.PI * 2)])
  }
  // The quiet island starts the upper route. The first ascent uses
  // a geyser in Fossil Falls and a double jump in the caverns.
  // Each thin shelf is one-way, so the main path is always available.
  const [left, right, floor] = islands[rest]
  let x = (left + right) / 2
  const lift = biome === 2 ? 3.75 : biome === 3 ? 3.18 : 1.8
  let y = floor + lift
  const high = [[x - 0.85, x + 0.85, y]]
  const length = biome === 4 ? 3 : 3 + pick(2)
  for (let i = 1; i < length; i++) {
    x += round((biome === 4 ? 4.14 : 2.8) + roll() * 0.65)
    const rise = i === 1 ? 0.72 : 0.9 * roll() - 0.42
    const clearance = Math.min(1.69, floor + 0.56) + 2.08
    const low = Math.max(lift + 0.9, clearance)
    y = round(biome === 4 ? floor + 2.65 : clamp(y + rise, low, Math.max(3.77, lift + 1.9)))
    const half = round(0.72 + roll() * 0.4)
    high.push([x - half, x + half, y])
  }
  const bridges =
    biome === 1 ? islands.slice(1, 8).map(([a], i) => [islands[i][1], a, islands[i][2]]) : []
  const vents =
    biome === 2
      ? [0, rest, 6].map((i) => {
          const [a, b, y] = islands[i]
          return [i ? (a + b) / 2 : 1.7, y]
        })
      : []
  const moves = ['walk', 'spring', 'rush', 'float']
  const kinds = ['walk', ...moves, moves[pick(moves.length)]]
  for (let i = kinds.length - 1; i > 1; i--) {
    const j = 1 + pick(i)
    ;[kinds[i], kinds[j]] = [kinds[j], kinds[i]]
  }
  const patterns = islands.map(() => pick(5))
  return {
    islands,
    flags,
    patrols,
    tempos,
    patterns,
    theme,
    level,
    biome,
    act,
    guardian: guardians[biome],
    night: biome === 1,
    high,
    bridges,
    vents,
    rest,
    kinds,
  }
}

// Every patrol comes back to the near edge at ground height. Leave that
// opening predictable, even for a runner without a power-up.
export function patrolMotion(kind, phase) {
  const t = (1 + Math.sin(phase)) / 2
  switch (kind) {
    case 'spring':
      return [t, 0.59 * Math.max(0, Math.cos(phase * 2)) ** 2]
    case 'rush':
      return [t * t * (3 - 2 * t), 0]
    case 'float':
      return [t, t * 0.55]
    default:
      return [t, 0]
  }
}

// Normalised lane position and jump height in metres. Pause the pattern
// between hits to give the runner a chance to land another bounce.
export function bossMotion(biome, act, time) {
  const phase = time * (act === 1 ? 1.45 : 1.78)
  const sweep = Math.sin(phase)
  const hop = Math.max(0, Math.sin(phase * 2))
  if (act === 1) {
    switch (biome) {
      case 0:
        return [sweep, hop * 0.3]
      case 1:
        return [sweep, 0.25 + Math.cos(phase) * 0.25]
      case 2:
        return [Math.tanh(2.5 * sweep), 0]
      case 3:
        return [Math.sin(phase + Math.sin(phase * 3) * 0.67), 0]
      default:
        return [sweep, 0.48 * hop ** 2]
    }
  }
  switch (biome) {
    case 0:
      return [sweep, 0]
    case 1:
      return [Math.sin(phase + 0.8 * Math.sin(phase)), hop * 0.37]
    case 2:
      return [Math.tanh(2 * sweep), 0.25 * sweep ** 8]
    case 3:
      return [Math.sin(phase * 1.35) * Math.cos(phase * 0.48), hop * 0.23]
    default:
      return [Math.sin(phase + 0.55 * Math.sin(phase * 2)), 0.5 * hop]
  }
}
