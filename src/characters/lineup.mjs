// The saved flags belong to the player. Parental permissions belong to the browser.
export const packFlags = { sprunki: 1, dino: 2, 'oc-deluxe': 4 }
export const castGames = ['hop', 'blaster', 'city', 'bakery', 'rail']
// Jump always opens with the original cast. Old OC-only choices fall back
// to that cast without rewriting the profile or changing other games.
export function gamePacks(mask, game) {
  return game === 'hop' ? (mask & (packFlags.sprunki | packFlags.dino)) || packFlags.sprunki : mask
}
export function selectedPacks(album, available, game) {
  const saved = album.games?.[game]?.mix ?? album.mix ?? (album.pack === 'dino' ? 2 : available)
  return gamePacks(saved & available || packFlags.sprunki, game)
}

export const castOffset = (album, game) => album.games?.[game]?.offset ?? album.offset ?? 0

// Keep the 19 gameplay slots and boss stable for game logic and co-op.
// Only the lookup of a slot's real model, audio and rewards changes.
export function lineup(mask, offset = 0) {
  const keys = Object.keys(packFlags).filter((key) => mask & packFlags[key])
  if (!keys.length) throw Error('No playable pack')
  const slots = Array.from({ length: 19 }, (_, i) => {
    const pack = keys[i % keys.length]
    const count = pack === 'oc-deluxe' ? 44 : 19
    const index = (Math.floor(i / keys.length) + offset) % count
    return { pack, index: index >= 19 ? index + 1 : index }
  })
  slots.push({ pack: keys[0], index: 19 })
  return slots
}
