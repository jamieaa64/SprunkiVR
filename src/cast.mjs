// Scratch slot order. The colour is the first fill of each Phase 1 ready icon.
export const cast = [
  ['Oren', 'Orange (Oren)', '#ff6f00', 'Kick'],
  ['Raddy', 'Red (Raddy)', '#ff0000', 'Snare'],
  ['Clukr', 'Silver (Clukr)', '#babebf', 'Cymbal'],
  ['Fun Bot', 'Fun Bot', '#babebf', 'Breakbeat'],
  ['Vineria', 'Green (Vineria)', '#00ff15', 'Shaker'],
  ['Gray', 'Gray (Gray)', '#808080', 'Bass'],
  ['Brud', 'Brown (brud)', '#804400', 'Percussion'],
  ['Garnold', 'Gold (Garnold)', '#ffc633', 'Arpeggio'],
  ['OWAKCX', 'Lime (OWAKCX)', '#a5ff00', 'Wind-up'],
  ['Sky', 'Sky blue (Sky)', '#4df6ff', 'Music box'],
  ['Mr. Sun', 'Mr. Sun', '#ffe900', 'Piano'],
  ['Durple', 'Purple (Durple)', '#b100ff', 'Trumpet'],
  ['Mr. Tree', 'Mr. Tree', '#804400', 'Organ'],
  ['Simon', 'Yellow (Simon)', '#ffe900', 'Square wave'],
  ['Tunner', 'Tan (Tunner)', '#e6be8a', 'Whistle'],
  ['Computer', 'Mr. Fun Computer', '#babebf', 'Robot voice'],
  ['Wenda', 'White (Wenda)', '#ffffff', 'Chant'],
  ['Pinki', 'Pink (Pinki)', '#ff80ee', 'High choir'],
  ['Jevin', 'Blue (Jevin)', '#0b00ff', 'Low choir'],
].map(([name, target, color, part], index) => ({ name, target, color, part, number: index + 1 }))

export const black = {
  name: 'Mr Black',
  target: 'Black?',
  color: '#1c1826',
  part: 'Phase 2',
  number: 20,
}
export const synthCast = [
  { ...cast[0], name: 'Boom' },
  { ...cast[5], name: 'Dusk' },
  { ...cast[13], name: 'Pip' },
]
