// Stable IDs are shared by the picker, build tool and release history.
export const targets = {
  all: {
    name: 'SprunkiVR',
    covers: ['dino', 'simon', 'oren', 'pinki', 'blaster', 'hop', 'city', 'E', 'J'],
    music: true,
    tiles: true,
  },
  vanilla: { name: 'Vanilla Phase 1', covers: [], music: true, tiles: true },
  dino: { name: 'Dinosaur Jam', covers: ['dino'] },
  simon: { name: 'Simon Says', covers: ['simon', 'oren', 'pinki'] },
  blaster: { name: 'Sprunki Blaster', covers: ['blaster', 'E', 'J'], music: true },
  hop: { name: 'Meadow Hop', covers: ['hop', 'E', 'J'], music: true },
  city: { name: 'Sprunki City', covers: ['city'] },
  bakery: { name: 'Bakery', covers: [] },
}

export function includesAsset(id, file) {
  const target = targets[id]
  if (file.startsWith('covers/'))
    return target.covers.some((name) => file === 'covers/' + name + '.webp')
  if (/^(band|phase2)\/\d+-[01]\.wav$/.test(file)) return !!target.music
  if (/^(band|phase2)\/\d+-[abc]\.svg$/.test(file)) return !!target.tiles
  return (
    file === 'band/available' ||
    file === 'phase2/15-0.svg' ||
    /^(dinosaurs|sprunkis)(-night)?\.webp$/.test(file)
  )
}
