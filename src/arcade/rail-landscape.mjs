import { fork, merge } from './valley.mjs'

// A station resets distance to zero. Tiles still in sight on either side
// must keep the same neighbours, including the selected Valley platform.
export function sectionAt({ line, leg, station, next }, s) {
  const { calls, span, splits } = line
  const offset = Math.floor(s / span)
  const index = (leg + offset + calls.length) % calls.length
  const local = s - offset * span
  const from = offset === 0 ? station : offset === 1 ? next : calls[index]
  const to = offset === -1 ? station : offset === 0 ? next : calls[(index + 1) % calls.length]
  return { local, district: local < span / 2 ? from : to, sector: Math.min(from, to), split: splits.includes(index) }
}

// The channel crosses the whole district between two quays. Neither
// Crystal Lake station nor its approach from Cloud Tower is open water.
export function skylineTerrain({ local, sector, district }) {
  const bank = Math.min(local, 400 - local)
  if (sector === 2 && bank >= 60) return bank < 140 ? 5 + Math.floor((bank - 60) / 20) : 9
  return district
}

export function valleyTerrain({ local, district, split }) {
  // The short bank beyond the Starfish Bay viaduct is already inland.
  if (district === 5 && split && local >= 200 && local < fork) return 1
  if (split && local >= fork && local < merge) return 8
  if (split && local >= 120 && local < 200) return 6
  if (!split && local >= 180 && local < 380) return 7
  if (local >= 100 && local < 500 && district === 0) return 1
  return district
}
