// The saved flags belong to the player. Parental permissions belong to the browser.
export const packFlags = { sprunki: 1, dino: 2, 'oc-deluxe': 4 }
export function selectedPacks(album, available) {
  const saved = album.mix || packFlags[album.pack]
  return saved & available || packFlags.sprunki
}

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
