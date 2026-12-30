// Numbers refer to the supplied Deluxe project, not the order of other mods.
// The two visual notes per slot describe the actual idle and idle2 costumes.
const costumes = [
  [
    'Casi',
    'Three reels sit behind a square metal frame. A cyan knob tops the machine.',
    'The frame hangs at an angle. A red glow fills the reels and wires trail from the casing.',
  ],
  [
    'Clock',
    'A bright blue rim frames a black clock face and two white hands.',
    'The hands are gone. A tangle of angular white strokes crosses the face.',
  ],
  [
    'Rose',
    'A lavender angel with a tilted halo, a long fringe over one eye and a pointed collar.',
    'The halo slips across her face. The fringe disappears and a dark shadow falls over her brow.',
  ],
  [
    'Roiy',
    'Two green bars light up a dark screen above a striped red body.',
    'A white 1 and four pairs of tiny eyes appear on the screen. The two pink bands have torn hems above a notch in the red body.',
  ],
  [
    'Lily',
    'A pair of eyes peers through a lilac microwave door beside a keypad.',
    'The keypad gives way to a lilac glow. Irregular teeth line the red cavity and an eye watches from the timer.',
  ],
  [
    'Dorn',
    'A sleepy door with hinges on one side and a brass knob on the other.',
    'A crack opens above wide grey eyes with pale rings.',
  ],
  [
    'Wagi',
    'A tall blue hat and a long hooked arm give Wagi an uneven outline.',
    'One eye glows red. The 3D version leaves the cheek clear.',
  ],
  [
    'Beep',
    'A navy face under a thick headset, with small diamond pupils and a crooked grin.',
    'The headset stays on. Red diamonds sit in black sockets above a bar across the body.',
  ],
  [
    'Aque',
    'A striped drinking straw, little ice cubes and a bright aqua silhouette.',
    'Dark eyes appear in the side fins and the lower edges start to drip.',
  ],
  [
    'Hat Man',
    'The wide brim of a cream hat tilts over a pale face with smiling eyes.',
    'Heavy shadows cover the eyes and the hat tips towards a dark trail down the chin.',
  ],
  [
    'LOL',
    'Red lenses and a tall black top hat stand out against bright yellow.',
    'The lenses turn dark at the top and the smile becomes a frown.',
  ],
  [
    'Red :D',
    'A red baseball cap with a long peak, half-closed eyes and a small smile.',
    'The cap darkens. One pupil narrows above an uneven row of teeth.',
  ],
  [
    'Pine',
    'A pinecone hangs from branching antlers. A folded scarf wraps around the neck.',
    'One antler crosses a damaged eye and the pinecone loses its pattern.',
  ],
  [
    'Paper Guy',
    'Pinned white notes cover one eye and part of a pointed ear.',
    'The one remaining eye peeks out beneath a tilted note with a gold pin.',
  ],
  [
    'Creamy',
    'A tilted wafer cone rests on a scoop of pale yellow cream.',
    'The lids sag over red eyes and a drop of cream pulls down the middle of the mouth.',
  ],
  [
    'Kiki and Bodua',
    'Two performers share one tile. The purple half has pointed hair and the yellow half has drooping locks.',
    'The two faces turn inward, with a toothy grin on one side and a grimace on the other.',
  ],
  [
    '8 Bit',
    'A pixel face smiles inside a cyan square with four corner fins.',
    'One eye becomes a white block, the other a cross. The smile breaks into pixels.',
  ],
  [
    'Bailey',
    'A golden anglerfish with a head lamp, swimming goggles and a duck float.',
    'Blue water fills the cracked goggles. The float collapses and the lamp goes dim.',
  ],
  [
    'Tele',
    'A red telephone handset curves over the head. The rotary dial sits on the chest.',
    'The dial shifts to one eye and loose coils hang beside the other.',
  ],
  [
    'Black?',
    'In daylight Black? wears the top hat and white bow tie from Sprunki Jump. Deluxe supplies only one costume for this slot.',
    'The original Deluxe costume has a slanted hat, slit pupils and an arrow-tipped tail.',
  ],
  [
    'Leafen',
    'A large green leaf with a pale vein partly covers the left eye.',
    'The leaf and round face give way to a single glowing orange eye on a crooked stem.',
  ],
  [
    'Moch',
    'A mint mouse with round ears, cheek tufts and a pink bead on a brown collar.',
    'The face is missing inside a jagged rim. The collar and pink bead remain.',
  ],
  [
    'Nom',
    'Four cream stripes swirl across a round red face.',
    'Bites interrupt the swirl on the left, leaving one pale staring eye.',
  ],
  [
    'Panic',
    'A red emergency light with a metal base and a worried expression.',
    'Both eyes light up around tiny pupils and the mouth opens.',
  ],
  [
    'Banchi',
    'A little palm tree sprouts above a stacked burger body. Two weighted bars flank the face.',
    'Strings hold the bars and head like a puppet. The eyes turn into dark rings.',
  ],
  [
    'Green',
    'Curled antennae, pointed cheeks, bright eye reflections and a gold star.',
    'The entire figure becomes a black silhouette with a fine pale rim.',
  ],
  [
    'Neon',
    'A grey outline follows the head and body. Zigzag wires frame two ring-shaped eyes.',
    'The eye rings go blank and the smile turns down.',
  ],
  [
    'Scissor',
    'Two scissor handles loop below long silver blades on either side of the head.',
    'The edges turn red and a dark cut breaks the stem.',
  ],
  [
    'Real',
    'A green brim curves over a white face with grey cheeks. A propeller tops the striped cap.',
    'The loops slump below the cap and the face falls into shadow.',
  ],
  [
    'Jama',
    'A violet bear with two vertical white lights on a black visor.',
    'One half of the head is missing, leaving a single light and a broken stem.',
  ],
  [
    'Semi Hemi',
    'One body is divided into cyan and pink halves. Purple locks curve outwards on both sides.',
    'The left locks sweep up and the right locks droop. A small frown sits on the pink cheek.',
  ],
  [
    'Stop Slow and Go',
    'Three coloured lights sit inside a traffic signal with orange side fins.',
    'The top of the casing breaks and the lenses crack under a dangling wire.',
  ],
  [
    'Blue and Dark Blue',
    'The face fades from cyan to deep blue above a navy stem. One lens is a much lighter blue.',
    'The two eyes become red and pink, with a dark circular opening below.',
  ],
  [
    'Lushy',
    'Wide green wings sweep out from red ears and a pair of gold bells.',
    'The wings droop and the pale eyes develop red vertical pupils.',
  ],
  [
    'Berry',
    'A green sensor band crosses the forehead, with an antenna and a square side module.',
    'Shadow darkens the band and the display turns white above a nervous frown.',
  ],
  [
    'Am Cold',
    'An icy blue face with four sharp points and two prominent fangs.',
    'The tips are chipped and one dark eye has a glowing red ring.',
  ],
  [
    'Purple',
    'Four violet paddles with white markings frame a dark head and two bright purple eyes.',
    'The paddles dim and the wide eyes sink behind heavy lids.',
  ],
  [
    'Anne',
    'A turquoise pirate with a black hat, eye patch and fan-shaped fins.',
    'The remaining eye goes pale and a tightly crossed band covers the mouth.',
  ],
  [
    'Exit',
    'Two gold poles support a white exit sign. Its eyes sit just above the lettering.',
    'The poles break and the bent sign hangs askew with a torn edge.',
  ],
  [
    'Blue / Black (Rebel)',
    'A white crescent curves across the lower half of a blue head.',
    'Small pupils stare over a dark grin. The white crescent unravels down the body.',
  ],
  [
    'Garden',
    'Two leaves grow above a green face framed by long flaps and a small flower.',
    'The supplied second costume is a placeholder covering the face. The 3D preview keeps the leaf silhouette.',
  ],
  [
    'Ballsy',
    'Black pentagons cover a football head. A little tongue sticks out below the eyes.',
    'Red marks cross the ball and the eyes peer from under lowered brows.',
  ],
  [
    'Tuna',
    'A sand-coloured cat with triangular ears, cheek tufts and a small pointed mouth.',
    'Dark patches cover one ear and eye. The cheek fur hangs in uneven clumps.',
  ],
  [
    'Bluey',
    'A blue peaked cap with a gold badge and a matching bow tie.',
    'The eyes and smile turn black beneath a ragged cap.',
  ],
  [
    'Zane',
    'A cyan-edged monitor with slanted white eyes and a diagonal streak of light.',
    'The display turns red and two round outlines replace the angled eyes.',
  ],
]

// Keep cross-version notes separate from what can be seen in Deluxe.
const fanon = 'https://sprunki-fanon.fandom.com/wiki/'
const real = 'https://incredibox-sprunki-oc-real.fandom.com/wiki/'
const connections = {
  3: [
    real + 'Rose',
    'Rose',
    'The OC Real profile describes the angel design and the pink blush. That version plays a snare. Deluxe labels the sample as a ride cymbal.',
  ],
  5: [
    real + 'Lily',
    'Lily',
    'The OC Real version uses the sound of a microwave. The little square mouth and the keypad both carry over here.',
  ],
  6: [
    real + 'Dorn',
    'Dorn',
    'In the OC Real story, Dorn joins Bit and Niglits in welcoming the next group of arrivals.',
    true,
  ],
  9: [
    fanon + 'Aqua_%28Skully.5%29',
    'Aqua',
    'The unused costumes include one named Aqua. The wiki lists Bella the dog as Aqua’s girlfriend. Aque may be a variant, so that link is specific to Aqua.',
  ],
  13: [
    real + 'Pine',
    'Pine',
    'The OC Real design also has vines running around the branches. Its profile describes an earlier version without them.',
  ],
  16: [
    real + 'Kiki_and_Bouba',
    'Kiki and Bouba',
    'The OC Real wiki calls the pair sisters. Kiki is cheerful and spiky, while Bouba is glum and rounded. The Deluxe sprite spells the second name “bodua”.',
  ],
  17: [
    real + 'Lore',
    'Bit',
    'OC Real calls its light blue character Bit. Bit, Dorn and Niglits welcome the newcomers in that story. Deluxe labels its pixel character “8 bit”.',
  ],
  18: [
    fanon + 'Bailey',
    'Bailey',
    'Bailey is chatty and fascinated by sea life. He is learning to swim and counts Aurelia and Parker among his friends.',
  ],
  19: [
    real + 'Tele',
    'Tele',
    'Tele and Lily arrive with the same early group in OC Real. Tele’s profile explicitly says that the two have no established relationship.',
    true,
  ],
  22: [
    fanon + 'Moch',
    'Moch',
    'Moch draws and plays kalimba under Mr. Tree. She calls Mard and Sky her best friends. They introduced her to Simon, who helped her find her sound.',
  ],
  34: [
    real + 'Lushy',
    'Lushy',
    'The OC Real cast includes Lushy among the bonus performers. In its story she joins Otis, Lighton, Wirey and others around a campfire.',
    true,
  ],
}
export function profile(number) {
  const [name, day, night] = costumes[number - 1]
  const [url, title, story, lore] = connections[number] ?? []
  return {
    name,
    day,
    night,
    story,
    title,
    url,
    lore: lore ? real + 'Lore' : null,
    wiki: url?.startsWith(fanon) ? 'Sprunki Fanon Wiki' : 'Sprunki OC Real Wiki',
  }
}
export const fanIndex = fanon + 'Normal_Characters'
