import { samplesFor, timbres } from './arcade/rail-timbres.mjs'
import { band, cast, soundURL } from './characters/catalog.mjs'
import { greetings, cityGestures } from './characters/actions/social.mjs'

// Each target owns its picker entry, release assets and game guide. Vite
// removes guides from hosted and standalone builds. Node can validate them.
const describe = typeof __LOCAL_DEV__ === 'undefined' || __LOCAL_DEV__
const heroes = /** @type {const} */ (['E', 'J'])
const stars = /** @type {const} */ (['oren', 'pinki'])

export const targets = /** @type {const} */ ({
  all: {
    name: 'SprunkiVR',
    covers: [],
    music: { day: true, night: true, boss: true },
    tiles: true,
    guide: describe && {
      title: 'Full launcher',
      kind: 'Game library',
      intro: 'Open the game picker to choose a game, manage profiles or set parental controls.',
      detail: 'Arcade modules load on selection. The itch.io version is single-player.',
      source: 'main.ts',
      test: 'startup',
    },
  },
  vanilla: {
    name: 'Vanilla Phase 1',
    covers: [],
    music: { day: true, night: true, boss: true },
    tiles: true,
    pack: 'sprunki',
    guide: describe && {
      kind: 'Music stage',
      art: 'portraits',
      visitors: true,
      animations: greetings,
      intro:
        'Arrange up to seven performers on the pads to make a mix. Drop others on the meadow to see them meet.',
      detail:
        'Enable Phase 2 in Parental Controls. Place Mr Black on a pad for Phase 2 or drag him to the meadow for Phase 1. Returning to Games saves your mix.',
      source: 'performer.ts',
      test: 'browser',
    },
  },
  dino: {
    name: 'Dinosaur Jam',
    covers: ['dino'],
    pack: 'dino',
    guide: describe && {
      kind: 'Music stage',
      visitors: true,
      intro: 'Build a dinosaur band and switch between calls, instruments and a blend of both.',
      detail:
        'The music worker generates two stems per performer. With Phase 2 enabled, move Meteor to a pad for night or the meadow for day.',
      source: 'dino-audio.mjs',
      test: 'dino',
    },
  },
  simon: {
    name: 'Simon Says',
    subtitle: 'Type a trick',
    players: stars,
    covers: ['simon', ...stars],
    pack: 'sprunki',
    guide: describe && {
      kind: 'Command game',
      animations: 'catalogue',
      intro: 'Direct Oren or Pinki with short phrases. Join moves with “then” to play a routine.',
      detail:
        'Try “wave then dance”. The gallery lists exact synonyms separately from optional close matches. Only move IDs travel between players.',
      source: 'arcade/simon.ts',
      test: 'simon',
    },
  },
  blaster: {
    name: 'Sprunki Blaster',
    subtitle: 'Phase 2 • 5 waves',
    players: heroes,
    covers: ['blaster', ...heroes],
    music: { day: true, night: true },
    pack: 'equipped',
    guide: describe && {
      kind: 'Arcade',
      intro: 'Play as E or J, choose a lineup and tag the incoming cast across five waves.',
      detail:
        'Requires Phase 2 permission. Check saved XP, unlocks and best scores with each pack. Local co-op uses the host’s cast.',
      source: 'arcade/blaster.ts',
      test: 'blaster',
    },
  },
  hop: {
    name: 'Sprunki Jump',
    subtitle: 'Platformer • 14 acts',
    players: heroes,
    covers: ['hop', ...heroes],
    music: { day: true, night: true },
    pack: 'equipped',
    guide: describe && {
      kind: 'Platformer',
      intro:
        'Jump on performers to rescue them and build a backing track. Break the cage to hear them celebrate.',
      detail:
        'Requires Phase 2 permission. In a room both runners must finish. Solo runs save at blue flags. Take the high path for a shield.',
      source: 'arcade/hop.ts',
      test: 'rescue',
    },
  },
  city: {
    name: 'Sprunki City',
    subtitle: 'Build & ride',
    covers: ['city'],
    pack: 'equipped',
    guide: describe && {
      kind: 'Town builder',
      visitors: true,
      animations: Object.values(cityGestures),
      intro: 'Plan a town, place homes and jobs, meet residents and visit their rooms.',
      detail:
        'Tap Help wanted in a bakery or pizzeria to make a treat or cook a pizza. The City save includes land, money, building progress and home choices.',
      source: 'arcade/city.ts',
      test: 'city',
    },
  },
  rail: {
    name: 'Sprunki Rail',
    players: heroes,
    covers: ['rail', ...heroes],
    music: { day: true },
    pack: 'equipped',
    guide: describe && {
      kind: 'Train simulator',
      animations: [...greetings, 'talk'],
      intro: 'Ride the Valley Line to Starfish Bay or head underground at Sprunki Central for Crystal Caverns.',
      detail:
        'Choose J or E. Ride solo or share the train with a friend. Tap the robot on the dashboard to call a driver. Tap a station on the map to hop off. Select the cab door to drive, close the doors and push the lever forward. Open the line map to choose Pine Hollow or Millbrook.',
      source: 'arcade/rail.ts',
      test: 'rail',
    },
  },
  chess: {
    name: 'Sprunki Chess',
    players: heroes,
    covers: ['chess', ...heroes],
    pack: 'sprunki',
    guide: describe && {
      kind: 'Board game',
      visitors: true,
      intro: 'Command an army as E or J against the computer or a friend on one board or in a private room.',
      detail: 'Lift a piece and aim at a blue marker. Watch the duel when you capture a rival.',
      source: 'arcade/chess.ts',
      test: 'chess',
    },
  },
  bakery: {
    name: 'Bakery',
    covers: [],
    pack: 'equipped',
    guide: describe && {
      kind: 'Inside City · Standalone',
      symbol: '🧁',
      parent: 'city',
      intro: 'Cut shapes, draw icing and add toppings. Send the finished pastry to the baker.',
      detail:
        'Inside City the shop remembers three cupcake or biscuit designs and serves customers. The standalone counter skips the town economy and returns to its own title screen.',
      source: 'arcade/bakery-game.ts',
      test: 'bakery',
    },
  },
})

// Derive both takes from the same catalogue and URL rules as the player.
// Jump and Blaster use both phases of the regular cast.
export function recordings(id) {
  const { music } = targets[id]
  if (!music) return []
  const files = []
  for (const night of [false, true]) {
    if (!(night ? music.night : music.day)) continue
    for (const person of night && music.boss ? band : cast) {
      for (const take of [0, 1]) files.push(soundURL(person.id, take, night).slice(2))
    }
  }
  if (id === 'hop') files.push('rail/roll.wav', 'rail/joint.wav')
  if (id === 'rail' || id === 'all')
    for (const effect of new Set(Object.values(timbres).flatMap(samplesFor))) files.push('rail/' + effect + '.wav')
  return files
}

export function includesAsset(id, file) {
  const target = targets[id]
  if (file.startsWith('oc-deluxe/'))
    return id === 'all' && /^oc-deluxe\/(?:[1-9]|1\d|2[1-9]|3\d|4[0-5])\.webp$/.test(file)
  if (file === 'covers/oc-deluxe.webp') return id === 'all'
  if (file.startsWith('covers/'))
    return (id === 'all' ? Object.values(targets) : [target]).some((game) =>
      game.covers.some((name) => file === 'covers/' + name + '.webp'),
    )
  if (file.endsWith('.wav')) return recordings(id).includes(file)
  if (/^(band|phase2)\/\d+-[abc]\.svg$/.test(file)) return !!target.tiles
  return (
    ((id === 'all' || id === 'rail' || id === 'hop') && file === 'licences/rail.txt') ||
    ((id === 'all' || id === 'chess') && /^licences\/(js-chess-engine|chess)\.txt$/.test(file)) ||
    (id === 'all' && file === 'licences/cheetah.txt') ||
    file === 'licences/three.txt' ||
    file === 'licences/fredoka.txt' ||
    file === 'band/available' ||
    file === 'phase2/15-0.svg' ||
    /^(dinosaurs|sprunkis)(-night)?\.webp$/.test(file)
  )
}
