// Scratch slot order. The colour is the first fill of each Phase 1 ready icon.
export const cast = [
  ['oren', 'Oren', 'Orange (Oren)', '#ff6f00', 'Kick'],
  ['raddy', 'Raddy', 'Red (Raddy)', '#ff0000', 'Snare'],
  ['clukr', 'Clukr', 'Silver (Clukr)', '#babebf', 'Cymbal'],
  ['fun-bot', 'Fun Bot', 'Fun Bot', '#babebf', 'Breakbeat'],
  ['vineria', 'Vineria', 'Green (Vineria)', '#00ff15', 'Shaker'],
  ['gray', 'Gray', 'Gray (Gray)', '#808080', 'Bass'],
  ['brud', 'Brud', 'Brown (brud)', '#804400', 'Percussion'],
  ['garnold', 'Garnold', 'Gold (Garnold)', '#ffc633', 'Arpeggio'],
  ['owakcx', 'OWAKCX', 'Lime (OWAKCX)', '#a5ff00', 'Wind-up'],
  ['sky', 'Sky', 'Sky blue (Sky)', '#4df6ff', 'Music box'],
  ['mr-sun', 'Mr. Sun', 'Mr. Sun', '#ffe900', 'Piano'],
  ['durple', 'Durple', 'Purple (Durple)', '#b100ff', 'Trumpet'],
  ['mr-tree', 'Mr. Tree', 'Mr. Tree', '#804400', 'Organ'],
  ['simon', 'Simon', 'Yellow (Simon)', '#ffe900', 'Square wave'],
  ['tunner', 'Tunner', 'Tan (Tunner)', '#e6be8a', 'Whistle'],
  ['computer', 'Computer', 'Mr. Fun Computer', '#babebf', 'Robot voice'],
  ['wenda', 'Wenda', 'White (Wenda)', '#ffffff', 'Chant'],
  ['pinki', 'Pinki', 'Pink (Pinki)', '#ff80ee', 'High choir'],
  ['jevin', 'Jevin', 'Blue (Jevin)', '#0b00ff', 'Low choir'],
].map(([id, name, target, color, part], index) => ({ id, name, target, color, part, number: index + 1 }))

export const black = {
  id: 'black',
  name: 'Mr Black',
  target: 'Black?',
  color: '#1c1826',
  part: 'Phase switch',
  number: 20,
}
export const synthCast = [
  { ...cast[0], name: 'Boom' },
  { ...cast[5], name: 'Dusk' },
  { ...cast[13], name: 'Pip' },
]

// IDs are permanent. Labels may change without breaking saves or relationships.
export const band = [...cast, black]
export const visitors = [
  { id: 'j', name: 'J' },
  { id: 'e', name: 'E' },
  { id: 'little-rex', name: 'T-rex' },
]
export const characters = [...band, ...visitors]
export const relationships = [
  { from: 'oren', type: 'partner', to: 'pinki' },
  { from: 'oren', type: 'friend', to: 'simon', greeting: 'high five' },
  { from: 'pinki', type: 'friend', to: 'vineria' },
  { from: 'tunner', type: 'friend', to: 'jevin' },
  { from: 'clukr', type: 'collaborator', to: 'garnold' },
  { from: 'clukr', type: 'creator', to: 'fun-bot' },
  { from: 'garnold', type: 'creator', to: 'fun-bot' },
  { from: 'clukr', type: 'creator', to: 'computer' },
  { from: 'garnold', type: 'creator', to: 'computer' },
  { from: 'little-rex', type: 'follows', to: 'e' },
]
/** @param {string} id */
export function character(id) {
  const entry = characters.find((c) => c.id === id)
  if (!entry) throw RangeError('Unknown character: ' + id)
  return entry
}
/** @param {string} id */
export function musician(id) {
  const entry = band.find((c) => c.id === id)
  if (!entry) throw RangeError('Unknown musician: ' + id)
  return entry
}

/** @param {string} id @param {'a'|'b'|'c'} state */
export function iconURL(id, state = 'a') {
  if (!['a', 'b', 'c'].includes(state)) throw RangeError('Unknown tile state')
  const entry = musician(id)
  return (entry === black ? './phase2/' : './band/') + (entry.number - 1) + '-' + state + '.svg'
}

/** @param {string} id @param {number} take @param {boolean} night */
export function soundURL(id, take, night = false) {
  const entry = musician(id)
  if (entry === black && !night) throw RangeError('Mr Black only sings in Phase 2')
  if (take !== 0 && take !== 1) throw RangeError('Unknown take')
  return (night ? './phase2/' : './band/') + (entry.number - 1) + '-' + take + '.wav'
}
