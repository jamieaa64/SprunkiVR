// One seed describes the whole campaign. Keep the number of collectibles
// and actors fixed so a guest can consume the same frame in every biome.
export const maxSeed = 999999
export const levelDistance = 43
export const themes = [
  { name: 'Meadow', sky: '#77d6ff', gap: 1.09, roughness: 0.42 },
  { name: 'Eclipse', sky: '#3d153c', gap: 1.29, roughness: 0.56 },
  { name: 'Crystal Caverns', sky: '#18306a', gap: 1.38, roughness: 0.74 },
  { name: 'Sunset Skies', sky: '#ffad84', gap: 1.53, roughness: 0.79 },
]
export const levelCount = themes.length
export const campaignDistance = levelDistance * levelCount
export const newSeed = () => 1 + Math.floor(Math.random() * maxSeed)

export function course(seed, level) {
  let state = seed
  function roll() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  // Deal the whole cast before any encore. The last five on level four
  // are friends from the first level, never duplicates within one level.
  const deck = Array.from({ length: 19 }, (_, i) => i)
  for (let i = 18; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const theme = themes[level - 1]
  state ^= Math.imul(level, 0x53a87e21)
  const pick = (n) => Math.floor(roll() * n)
  const round = (n) => Math.round(n * 100) / 100
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

  // Allocate the 33 metres between the opening ledge and boss approach.
  // Reserve room for the remaining islands before dealing each width.
  const rest = 3 + pick(3)
  const gaps = Array.from({ length: 7 }, () =>
    round(clamp(theme.gap + (roll() - 0.5) * 0.68, 0.87, 1.8)),
  )
  const shapes = [
    [0, 0.5, 0.28, 0.75, 1.3, 0.7, 1.23, 1.15],
    [0, 0.45, 0.94, 1.43, 0.86, 0.46, 0.87, 1.38],
    [0, 0.55, 1.14, 0.54, 0.08, 0.64, 1.26, 1.06],
    [0, 0.48, 0.18, 0.73, 0.32, 0.83, 1.47, 1.32],
  ]
  const shape = shapes[pick(shapes.length)]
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
    const desired = shape[i] + (roll() - 0.5) * theme.roughness
    const low = Math.max(i === 7 ? 0.88 : 0, top - 0.83)
    const h = round(clamp(desired, low, Math.max(low, Math.min(1.69, top + theme.roughness))))
    islands.push([left, i === 7 ? 37 : round(left + width), h])
  }
  islands.push([38.2, 44, 1.62])
  const flags = [3, 7, 8].map((i) => ({ x: islands[i][0] + (i === 8 ? 0.4 : 0.55), y: islands[i][2] }))
  const patrols = new Map()
  const tempos = []
  for (let tile = 1; tile <= 7; tile++) {
    if (tile === rest) continue
    const n = patrols.size
    patrols.set(tile, deck[((level - 1) * 6 + n) % deck.length])
    tempos.push([round(0.68 + 0.05 * level + roll() * 0.36), round(roll() * Math.PI * 2)])
  }
  const patterns = islands.map(() => pick(5))
  return { islands, flags, patrols, tempos, patterns, theme, level, night: level === 2 }
}
