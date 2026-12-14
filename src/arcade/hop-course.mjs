// The host sends one seed. Both players derive the same terrain, patrols
// and flags, including when joining a level already in progress.
export const maxSeed = 999999
export const levelDistance = 43
export const newSeed = () => 1 + Math.floor(Math.random() * maxSeed)
export function course(seed, level) {
  let state = seed
  function roll() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  // Deal two groups from the same shuffled pack, without repeating a rescue.
  const deck = Array.from({ length: 19 }, (_, i) => i)
  for (let i = 18; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const night = level === 2
  if (night) state ^= 0x53a87e21
  const vary = (center, range) => Math.round((center + (roll() * 2 - 1) * range) * 100) / 100
  // Keep the launch ledge and the arena predictable. Vary intervening
  // landing widths, gaps, and heights within the 8.55 m/s jump envelope.
  const ends =
    roll() < 0.5 ? [4, 8, 13.6, 18.3, 22.8, 27.8, 32.7, 37] : [4, 8.8, 13.3, 19, 22.6, 27, 32, 37]
  const tops =
    roll() < 0.5
      ? [0, 0.53, 0.42, 0.91, 0.76, 1.28, 1.55, 1.18]
      : [0, 0.5, 0.93, 0.67, 1.06, 1.44, 0.91, 1.23]
  const islands = [[-3, 4, 0]]
  for (let i = 1; i < 8; i++) {
    const left = islands[i - 1][1] + vary(night ? 1.36 : 1.11, night ? 0.27 : 0.24)
    const right =
      i === 7 ? 37 : Math.max(Math.ceil((left + 2.1) * 100) / 100, vary(ends[i], night ? 0.47 : 0.34))
    const h = vary(tops[i], night ? 0.25 : 0.18)
    islands.push([Math.round(left * 100) / 100, right, h])
  }
  islands.push([38.2, 44, 1.62])
  const flags = [3, 7, 8].map((i) => ({ x: islands[i][0] + (i === 8 ? 0.4 : 0.55), y: islands[i][2] }))
  const patrols = new Map([1, 2, 3, 5, 6, 7].map((tile, k) => [tile, deck[(level - 1) * 6 + k]]))
  return { islands, flags, patrols, night }
}
