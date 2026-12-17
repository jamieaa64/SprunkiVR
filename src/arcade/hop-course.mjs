import { terrain, solidsFor } from './hop-terrain.mjs'

// One seed describes the whole campaign. Keep the number of collectibles
// and actors fixed so a guest can consume the same frame in every biome.
export const maxSeed = 999999
export const levelDistance = 43
export const themes = [
  { name: 'Meadow', sky: '#77d6ff', dusk: '#ffcf9e' },
  { name: 'Eclipse', sky: '#60265e', dusk: '#3d153c' },
  { name: 'Fossil Falls', sky: '#8ae4db', dusk: '#ffac77' },
  { name: 'Crystal Caverns', sky: '#18306a', dusk: '#301965' },
  { name: 'Sunset Skies', sky: '#ffad84', dusk: '#cf83ae' },
  { name: 'Neon Circuit', sky: '#170c45', dusk: '#080e36' },
  { name: 'Robot Works', sky: '#a8e4ec', dusk: '#ffa779' },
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
  if (run?.[0] === 2) {
    const saved = run.slice(10, -1)
    return saved.concat(Array(levelCount - 1 - saved.length).fill(0))
  }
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

export function meadowGuests(
  seed,
  guardians,
  history,
  level,
  current,
  identify = (slot, biome) => slot,
) {
  const friends = []
  for (let act = 1; act <= level; act++) {
    const route = course(seed, act, guardians)
    const mask = act === level ? current : history[act - 1]
    let bit = 1
    for (const slot of route.patrols.values()) {
      if (mask & bit) friends.push(identify(slot, route.biome))
      bit <<= 1
    }
    if (route.act === 1 && mask & 64) friends.push(identify(route.guardian, route.biome))
  }
  return friends
}

// Store a checkpoint, never a live physics frame. Bits identify collected
// notes and rescued slots in the regenerated route, independent of the pack.
export function validRun(run) {
  if (
    !Array.isArray(run) ||
    ![10, 20, 10 + levelCount].includes(run.length) ||
    !run.every(Number.isInteger)
  )
    return false
  const [version, seed, level, flag, lives, score, freed, notes, friends, boosts] = run
  const priorNotes = score - notes.toString(2).replaceAll('0', '').length
  return (
    ((version === 1 && run.length === 10 && level <= 10) ||
      (version === 2 &&
        (run.length === 10 + levelCount || (run.length === 20 && level <= 10)) &&
        validHistory(rescueHistory(run), level, freed) &&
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
    sprunki: [4, 18, 11, 7, 10, 14, 3],
    dino: [3, 2, 1, 5, 0, 8, 12],
    'oc-deluxe': [4, 18, 11, 7, 10, 14, 3],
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

export function course(seed, level, guardians = [4, 18, 11, 7, 10, 14, 3]) {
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
    // Preserve the original deal in existing ten-act checkpoints.
    return world >= 0 && world < 5 && (i + 19 - ((world * 12) % 19)) % 19 < 6
  }
  for (let i = 0; i < deck.length; i++) {
    if (!reserved(deck[i], i)) continue
    const j = deck.findIndex((slot, j) => !reserved(slot, i) && !reserved(deck[i], j))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const biome = Math.floor((level - 1) / 2)
  if (biome >= 5) {
    const start = (biome * 12) % deck.length
    const i = deck.indexOf(guardians[biome])
    if ((i + 19 - start) % 19 < 6) {
      const j = (start + 12) % 19
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
  }
  const act = 2 - (level % 2)
  const world = themes[biome]
  const theme = { ...world, sky: act === 1 ? world.sky : world.dusk }
  state ^= Math.imul(level, 0x53a87e21)
  const pick = (n) => Math.floor(roll() * n)
  const round = (n) => Math.round(n * 100) / 100
  const { islands, links, rest, bridges, vents } = terrain(level, roll)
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
  // A clear launch beside the first shelf lets runners jump around its
  // solid edge. Subsequent shelves leave room to stomp patrols below.
  const [left, , floor] = islands[rest]
  const launchX = left + 0.68
  if (biome === 2) vents.push([launchX, floor])
  let x = left + 2.64
  const lift = biome === 2 ? 3.75 : biome === 3 ? 3.28 : 1.77
  let y = round(floor + lift)
  const high = [[x - 0.78, x + 0.78, y]]
  const length = biome === 4 ? 3 : 3 + pick(2)
  for (let i = 1; i < length; i++) {
    x += round((biome === 4 && i > 1 ? 4.52 : 2.73) + roll() * 0.26)
    const half = round(0.69 + roll() * 0.17)
    // Reserve the whole takeoff area so a roof cannot block a piston jump.
    if (biome === 6 && x + half > vents.at(-1)[0] - 0.98) break
    const below = islands.reduce(
      (h, [a, b, top]) => (a < x + half + 0.4 && b > x - half - 0.4 ? Math.max(h, top) : h),
      0,
    )
    const clearance = biome === 4 ? Math.max(floor, below) + 3.67 : below + 3.38
    y = round(Math.min(y + 1.67, 5.52, Math.max(clearance, y + roll() * 0.55 - 0.17)))
    high.push([x - half, x + half, y])
  }
  const solids = solidsFor({ islands, links, bridges, high, biome })
  const moves = ['walk', 'spring', 'rush', 'float']
  const kinds = ['walk', ...moves, moves[pick(moves.length)]]
  for (let i = kinds.length - 1; i > 1; i--) {
    const j = 1 + pick(i)
    ;[kinds[i], kinds[j]] = [kinds[j], kinds[i]]
  }
  const patterns = islands.map(() => pick(5))
  return {
    islands,
    links,
    solids,
    launchX,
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
      case 5:
        return [Math.tanh(3 * sweep), 0.32 * (1 - sweep ** 2)]
      case 6:
        return [sweep ** 3, 0.44 * hop ** 4]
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
    case 5:
      return [Math.sin(phase + 0.56 * Math.sin(phase * 2)), 0.24 * (1 + Math.sin(phase * 3))]
    case 6:
      return [Math.tanh(1.6 * sweep ** 3), 0.48 * Math.abs(Math.cos(phase)) ** 6]
    case 3:
      return [Math.sin(phase * 1.35) * Math.cos(phase * 0.48), hop * 0.23]
    default:
      return [Math.sin(phase + 0.55 * Math.sin(phase * 2)), 0.5 * hop]
  }
}
