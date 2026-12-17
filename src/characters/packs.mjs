import { castGames } from './lineup.mjs'
import { band } from './catalog.mjs'
import { dinosaurs, meteor } from './dinosaurs.mjs'

// Two parallel banks. Slots 0–18 are regulars, 19 is the gated phase switch.
// Never use the display name as a save key. The stable slot order is shared
// by the portraits, stage mixes, the album and multiplayer frames.
const stories = [
  [
    'Oren wears headphones and loves a good beat. Pinki is his partner and Simon is his best friend.',
    'A kick drum makes the low thump in a beat.',
    'Bass_drum',
  ],
  [
    'Raddy likes sport and needs his space. Count the spikes on his head.',
    'Wires under a snare drum make it buzz.',
    'Snare_drum',
  ],
  [
    'Clukr and Garnold built Fun Bot and Computer. He talks things over with Mr. Tree.',
    'A cymbal is a thin metal disc.',
    'Cymbal',
  ],
  [
    'Two inventors built this smiling robot. Watch the eyes change as the beat plays.',
    'A breakbeat repeats a section of drumming.',
    'Breakbeat',
  ],
  [
    'Vineria loves gardening and dancing. Her hair is a wig of vines.',
    'A shaker makes a sound when you move it.',
    'Percussion_instrument',
  ],
  [
    'Gray enjoys quiet time alone. A little smile from him is a rare sight.',
    'A bassline uses low notes to carry a tune.',
    'Bassline',
  ],
  [
    'Brud wears a bucket and snacks on moss. He knows his colours and numbers.',
    'Percussion can be struck, shaken or scraped.',
    'Percussion_instrument',
  ],
  [
    'This golden inventor and Clukr built two performers. Look for his blue visor.',
    'An arpeggio plays a chord one note at a time.',
    'Arpeggio',
  ],
  [
    'Loud surprises can startle OWAKCX. Give him a moment to settle in.',
    'Winding a spring stores energy for later.',
    'Mainspring',
  ],
  [
    'Sky collects teddy bears. Can you see why they remind him of himself?',
    'Tiny teeth on a metal comb play the tune.',
    'Music_box',
  ],
  [
    'Mr. Sun has a lot of friends. He heats up when something takes him by surprise.',
    'A piano key makes a hammer hit strings.',
    'Piano',
  ],
  [
    'Durple collects trumpets. He also likes helping friends sort out their worries.',
    'Buzzing your lips makes the trumpet sing.',
    'Trumpet',
  ],
  [
    'Mr. Tree gives good advice. Clukr often comes to him when he needs to talk.',
    'An organ can make music by blowing air into pipes.',
    'Organ_(music)',
  ],
  [
    'Simon likes meeting new people. He and Oren are best friends.',
    'A square wave switches between two levels.',
    'Square_wave',
  ],
  [
    'Tunner is the sheriff. He looks out for the others and is close to Jevin.',
    'You can change a whistle by moving your tongue.',
    'Whistling',
  ],
  [
    'Clukr and Garnold built this computer. Watch its screen as it sings.',
    'Speech synthesis gives a machine a voice.',
    'Speech_synthesis',
  ],
  [
    'Wenda likes teasing people. She and Gray used to be friends.',
    'A chant repeats words or sounds in rhythm.',
    'Chant',
  ],
  [
    'Pinki notices when someone feels left out. She loves Oren and is close to Vineria.',
    'A soprano sings the high part in a choir.',
    'Soprano',
  ],
  [
    'Jevin likes small things like bugs and rocks. He is friends with Tunner.',
    'A bass sings the low part in a choir.',
    'Bass_(voice_type)',
  ],
  [
    'His top hat and bow tie hide a secret. A pad reveals his mask. The meadow brings back daylight.',
    'Play the singers together to layer their loops.',
    'Loop_(music)',
  ],
]
const landmarks = [
  [
    'Two fingers per hand',
    'https://www.amnh.org/exhibitions/permanent/saurischian-dinosaurs/tyrannosaurus-rex',
    'T. rex had tiny arms, but its jaw was over a metre long. Some teeth were 15 cm long.',
  ],
  [
    'Three face horns',
    'https://www.nhm.ac.uk/discover/dino-directory/triceratops.html',
    'Behind its beak was a huge frill. It could stretch nearly a metre across.',
  ],
  [
    'Feathers and a curved toe claw',
    'https://www.nhm.ac.uk/discover/dino-directory/Velociraptor.html',
    'This feathered hunter was much smaller than the raptors you see in films.',
  ],
  [
    'Tall plates and tail spikes',
    'https://www.nhm.ac.uk/discover/dino-directory/stegosaurus.html',
    'Its plates grew in its skin. Its spiked tail helped keep hunters away.',
  ],
  [
    'Longer front legs',
    'https://www.nhm.ac.uk/discover/dino-directory/brachiosaurus.html',
    'High shoulders and a long neck helped this plant eater reach leaves high in the trees.',
  ],
  [
    'Armour and a tail club',
    'https://www.nhm.ac.uk/discover/dino-directory/ankylosaurus.html',
    'Bony plates covered this plant eater. It lived in what is now North America.',
  ],
  [
    'Long hollow crest',
    'https://www.nhm.ac.uk/discover/dino-directory/parasaurolophus.html',
    'This duck-billed dinosaur lived in North America. Its crest curved back over its neck.',
  ],
  [
    'Back sail and paddle tail',
    'https://www.nhm.ac.uk/discover/dino-directory/spinosaurus.html',
    'This giant hunter lived in Africa. Scientists think it spent some of its time in water.',
  ],
  [
    'Small horns above its eyes',
    'https://www.nhm.ac.uk/discover/dino-directory/Allosaurus.html',
    'Did the little horns help these hunters recognise each other? Scientists are still unsure.',
  ],
  [
    'Thick dome of bone',
    'https://www.nhm.ac.uk/discover/dino-directory/pachycephalosaurus',
    'This two-legged dinosaur had a beak for snipping plants. Bumps ringed its dome.',
  ],
  [
    'Long whip-like tail',
    'https://www.nhm.ac.uk/discover/dino-directory/diplodocus.html',
    'That long neck could reach both high and low leaves and stretch down for a drink.',
  ],
  [
    'Short snout and tiny arms',
    'https://www.nhm.ac.uk/discover/dino-directory/carnotaurus.html',
    'Two horns stuck out above its eyes. Can you spot the difference from Allosaurus?',
  ],
  [
    'Two thin head crests',
    'https://www.nhm.ac.uk/discover/dino-directory/dilophosaurus.html',
    'Its name means ‘two-crested lizard’. Its crests may have been covered in the same stuff as your nails.',
  ],
  [
    'A spike on each thumb',
    'https://www.nhm.ac.uk/discover/dino-directory/iguanodon.html',
    'It could probably walk on two legs or four. Look for the pointy thumbs on its hands.',
  ],
  [
    'Spiky frill and nose horn',
    'https://www.nhm.ac.uk/discover/dino-directory/styracosaurus.html',
    'This plant eater walked on all fours. Its long spikes may have helped keep it safe.',
  ],
  [
    'Three long claws per hand',
    'https://www.nhm.ac.uk/discover/dino-directory/Therizinosaurus.html',
    'Those huge claws belonged to a plant eater. It walked upright on two legs.',
  ],
  [
    'Plates and long spikes',
    'https://www.nhm.ac.uk/discover/dino-directory/kentrosaurus.html',
    'Fossils of this five-metre plant eater were found in Tanzania. Its name means ‘spiky lizard’.',
  ],
  [
    'Helmet-shaped crest',
    'https://www.nhm.ac.uk/discover/dino-directory/corythosaurus.html',
    'This plant eater grew to about ten metres long. Its name comes from a Greek helmet.',
  ],
  [
    'Curved toothless beak',
    'https://www.nhm.ac.uk/discover/dino-directory/oviraptor.html',
    'This dinosaur could crush hard things in its beak. It may have eaten shellfish.',
  ],
  [
    'Drop Meteor in the meadow for daylight',
    '',
    'Meteor has a fiery tail and a shy smile. Put it on a pad to wake the zombie dinosaurs.',
  ],
]
export const packNames = { sprunki: 'Sprunkis', dino: 'Dinosaurs' }
export const packLabels = { ...packNames, sprunki: packNames.sprunki + ' Vanilla' }
export const packs = {
  sprunki: band.map(({ id, name, part, color }, index) => {
    const [story, fact, page] = stories[index]
    return { id, name, part, color, index, story, fact, source: 'https://en.wikipedia.org/wiki/' + page }
  }),
  dino: [...dinosaurs, meteor].map(({ name, call, instrument, color }, index) => {
    const [fact, source, story] = landmarks[index]
    return {
      id: name.toLowerCase(),
      name,
      part: call + ' / ' + instrument,
      color,
      index,
      story,
      fact,
      source,
    }
  }),
}
export const spot = Object.fromEntries(packs.dino.map((c) => [c.name, c.fact]))
export const packId = (dino) => (dino ? 'dino' : 'sprunki')

// Each rank applies to both heroes and both packs. Never spend cards.
export const ranks = [
  { at: 0, reward: 'First gig' },
  { at: 5, reward: 'Faster notes' },
  { at: 15, reward: 'Quick feet' },
  { at: 30, reward: 'Extra heart' },
  { at: 50, reward: 'Double bounce' },
]
export function level(xp) {
  return ranks.filter((r) => xp >= r.at).length
}
export function bonuses(rank) {
  return {
    delay: rank >= 2 ? 0.145 : 0.18,
    speed: rank >= 3 ? 4.1 : 3.3,
    lives: rank >= 4 ? 4 : 3,
    bounces: rank >= 5 ? 2 : 1,
  }
}
export function readAlbum(raw) {
  const games = {}
  for (const id of castGames) {
    const choice = raw?.games?.[id]
    if (!Number.isInteger(choice?.mix) || choice.mix < 1 || choice.mix > 7) continue
    const { mix, offset } = choice
    games[id] = { mix, offset: Number.isInteger(offset) && offset >= 0 && offset < 44 ? offset : 0 }
  }
  const bits = (n) => (Number.isInteger(n) && n >= 0 && n < 1 << 20 ? n : 0)
  return {
    pack: packId(raw?.pack === 'dino'),
    ...(Object.keys(games).length ? { games } : {}),
    ...(Number.isInteger(raw?.mix) && raw.mix >= 1 && raw.mix <= 7 ? { mix: raw.mix } : {}),
    ...(Number.isInteger(raw?.offset) && raw.offset > 0 && raw.offset < 44 ? { offset: raw.offset } : {}),
    xp: Number.isInteger(raw?.xp) && raw.xp >= 0 && raw.xp <= 999999 ? raw.xp : 0,
    sprunki: bits(raw?.sprunki),
    dino: bits(raw?.dino),
    sprunkiFoil: bits(raw?.sprunkiFoil) & bits(raw?.sprunki),
    dinoFoil: bits(raw?.dinoFoil) & bits(raw?.dino),
  }
}
export const isPack = (key) => key === 'dino' || key === 'sprunki'
export function cardStatus(album, key, index) {
  const mask = 1 << index
  return album[key + 'Foil'] & mask ? 2 : album[key] & mask ? 1 : 0
}
