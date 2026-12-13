// Stable order for the 19 stage slots, saved mixes and portrait sheet.
// Colours and voices are imagined. Each entry uses a real genus name.
function species(name, color, accent, belly, call, pitch, instrument, motif) {
  return { name, color, accent, belly, call, pitch, instrument, motif }
}

export const dinosaurs = [
  species('Tyrannosaurus', '#63c842', '#207156', '#ffde73', 'Roar', 71, 'Stomp', '0---0--00---0-0-'),
  species('Triceratops', '#4896ef', '#79eddb', '#ffebae', 'Bellow', 102, 'Drum', '--0---0---0---00'),
  species('Velociraptor', '#fc8540', '#6b398b', '#ffe8a4', 'Chirp', 498, 'Shaker', '-00--0-0-00--00-'),
  species(
    'Stegosaurus',
    '#1dbdab',
    '#ff5655',
    '#fcf49a',
    'Rumble',
    93,
    'Wood block',
    '0--2--1-0-2--1-2',
  ),
  species('Brachiosaurus', '#ae85f5', '#6848a9', '#ffd6d5', 'Hum', 110, 'Bass', '0---0-2-0--20--1'),
  species('Ankylosaurus', '#ffb426', '#975046', '#ffefa7', 'Grunt', 128, 'Tom', '0-0--2--0--3--21'),
  species(
    'Parasaurolophus',
    '#fa658b',
    '#ffbd40',
    '#fff0aa',
    'Trumpet',
    149,
    'Horn',
    '2---3-2---1-0---',
  ),
  species(
    'Spinosaurus',
    '#2187aa',
    '#ff884c',
    '#abf6f0',
    'Growl',
    84,
    'Plucked bass',
    '0--0-2-30--2----',
  ),
  species('Allosaurus', '#eb4844', '#742e61', '#ffdaa3', 'Roar', 117, 'Marimba', '0-1-2--4-3-1--2-'),
  species(
    'Pachycephalosaurus',
    '#8094ed',
    '#ffcb5a',
    '#e1faff',
    'Hoot',
    243,
    'Bells',
    '4-----3-2----1--',
  ),
  species('Diplodocus', '#47cec5', '#265d97', '#ffedbe', 'Hum', 164, 'Strings', '0-------2-------'),
  species('Carnotaurus', '#e3622c', '#8b3251', '#ffd48f', 'Snarl', 96, 'Reed', '--2---3-1--2--0-'),
  species('Dilophosaurus', '#84c639', '#ff527a', '#ffec92', 'Trill', 364, 'Flute', '4--3--2---4-3---'),
  species('Iguanodon', '#419e68', '#235770', '#fcde82', 'Honk', 185, 'Kalimba', '2---0-2--1---0--'),
  species('Styracosaurus', '#d974cf', '#7541b8', '#ffe9ba', 'Bellow', 142, 'Brass', '0--2---1--0-----'),
  species('Therizinosaurus', '#db7740', '#066b85', '#fff2c6', 'Warble', 259, 'Harp', '0-2-4-3--2--1---'),
  species('Kentrosaurus', '#9d8bd6', '#452978', '#ffd895', 'Grunt', 166, 'Claves', '0--0--2----0--2-'),
  species(
    'Corythosaurus',
    '#32c2ee',
    '#3654c7',
    '#ffefad',
    'Trumpet',
    204,
    'Chimes',
    '--4--3--2----1--',
  ),
  species('Oviraptor', '#ef78a9', '#8d387f', '#fff1dc', 'Chirp', 605, 'Whistle', '2-4---3-2---4-3-'),
]

export const soundModes = ['Calls', 'Music', 'Blend']

export const meteor = species(
  'Meteor',
  '#ff8758',
  '#fff8aa',
  '#665199',
  'Rumble',
  72,
  'Star bells',
  '0---3----2--4---',
)
