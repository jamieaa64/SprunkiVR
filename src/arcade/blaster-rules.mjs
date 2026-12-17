// A bit per non-boss character keeps both collections in the Blaster save.
export const fullRoster = (1 << 19) - 1
export const starter = 1 << 3
export const radius = 24
export const waveSize = (wave) => 4 + wave * 2
export const totalTags = 50
export const gear = [
  {
    id: 'plasma',
    name: 'Plasma',
    detail: 'Single note',
    cost: 0,
    delay: 0.23,
    damage: 2,
    notes: 1,
    color: '#54f4ff',
  },
  {
    id: 'spread',
    name: 'Spread',
    detail: 'Three notes',
    cost: 1,
    delay: 0.43,
    damage: 2,
    notes: 3,
    color: '#ffae40',
  },
  {
    id: 'rapid',
    name: 'Rapid',
    detail: 'Quick bursts',
    cost: 1,
    delay: 0.092,
    damage: 1,
    notes: 1,
    color: '#b6ff56',
  },
  {
    id: 'chopper',
    name: 'Chopper',
    detail: 'Neon sweep',
    cost: 2,
    delay: 0.57,
    damage: 6,
    notes: 0,
    color: '#ff79ef',
  },
]
export const powers = {
  boots: 'Jet boots\n+20% speed',
  heart: 'Heart\n+1 life',
  tempo: 'Tempo\nFaster attacks',
  chord: 'Chord\n+1 note',
}
export function offers(level) {
  return [
    ['tempo', 'heart'],
    ['boots', 'chord'],
    ['chord', 'heart'],
    ['tempo', 'boots'],
  ][(level - 2) % 4]
}
export function price(i) {
  return i === 3 ? 0 : 10 + 5 * i
}
// The local cast exceeds 32 bits. Integer arithmetic stays exact through slot 44.
export function isFriend(kit, pack, index) {
  return Math.floor((kit[pack] ?? starter) / 2 ** index) % 2 === 1
}
export function readKit(value) {
  const bits = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0)
  const local = bits(value?.['oc-deluxe'], 2 ** 45 - 1)
  return {
    sprunki: bits(value?.sprunki, fullRoster) | starter,
    dino: bits(value?.dino, fullRoster) | starter,
    ...(local ? { 'oc-deluxe': isFriend(value, 'oc-deluxe', 3) ? local : local + starter } : {}),
    gear: bits(value?.gear, 15) | 1,
    progression: value?.progression === true,
  }
}
// Visit every eligible voice before repeating. A short lineup gets reinforcements
// as each previous body leaves the board, without overlapping copies of its loop.
export function lineup(mask) {
  const ids = []
  for (let i = 0; i < 19; i++) {
    const index = (7 * i) % 19
    if (mask & (1 << index)) ids.push(index)
  }
  return ids
}
export function vitality(wave, number) {
  // Units are half-hearts so two rapid notes equal one plasma hit.
  return (number + wave) % 6 === 0 ? 6 : (number + wave) % 3 === 0 ? 4 : 2
}
export function frameStatsOffset(slots) {
  return 204 + slots * 4
}
