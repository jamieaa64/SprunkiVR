// Array positions are the on-wire vocabulary. Append new actions at the end.
// Aliases and typed words stay on the device.
export const groups = [
  'Move',
  'Tricks',
  'Showtime',
  'Feelings',
  'Magic',
  'Play',
  'Silly',
  'Encore',
  'Every day',
  'Animals',
  'Party',
  'Pretend',
  'Look',
]
export const toiletDuration = 7.5
export const washDuration = 3
/** @type {[string, number, string][]} */
const actions = [
  ['run', 2.1, 'sprint|race|jog|dash|running|go fast|zoom'],
  ['walk', 2.5, 'march|stroll|walking|tiptoe|wander'],
  ['jump', 1.16, 'leap|hop|jumping|jump up|high jump'],
  ['bounce', 2.1, 'bouncing|boing|bunny hop|pogo'],
  ['skip', 2.3, 'skipping|prance|gallop'],
  ['slide', 2, 'skate|glide|sliding|side step|shuffle'],
  ['spin', 1.7, 'twirl|rotate|turn|turn around|spinning|pirouette'],
  ['flip', 1.55, 'backflip|back flip|somersault|front flip|frontflip|flipping'],
  ['roll', 1.86, 'tumble|barrel roll|cartwheel|rolling'],
  ['duck', 1.62, 'crouch|squat|hide|squish|squash|bend down'],
  ['stretch', 2.05, 'reach|stretching|yoga|tall'],
  ['bow', 2, 'curtsy|take a bow|thank you|thanks'],
  ['wave', 2, 'hello|hi|bye|goodbye|waving|greet|hey'],
  ['clap', 1.85, 'applaud|applause|clapping|clap hands|clap your hands'],
  ['dance', 2.95, 'boogie|groove|dancing|disco|ballet|party'],
  ['sing', 2.82, 'song|singing|music|play a tune|hum|beatbox'],
  ['shake', 1.75, 'wiggle|wobble|shaking|jiggle|shake it'],
  ['robot', 2.65, 'robot dance|do the robot|beep|be a robot'],
  ['laugh', 2.1, 'giggle|haha|lol|laughing|chuckle|funny'],
  ['cry', 2.25, 'sad|crying|sob|weep|tears|unhappy'],
  ['sleep', 2.9, 'snooze|nap|sleeping|snore|go to bed|tired|go to sleep'],
  ['sneeze', 1.92, 'achoo|atchoo|sneezing|cough'],
  ['kiss', 2, 'love|hug|heart|blow a kiss|kisses|kissing'],
  ['cheer', 2.1, 'yay|hooray|celebrate|happy|smile|win|hurray'],
  ['pop', 2.08, 'explode|burst|boom|kaboom|blow up|popcorn|popping|explosion'],
  ['fly', 2.7, 'flying|soar|take off|flap|superman'],
  ['shrink', 2.1, 'tiny|small|smaller|little|mini|shrink down'],
  ['grow', 2.35, 'big|huge|bigger|giant|grow up|enlarge'],
  ['vanish', 2.13, 'disappear|invisible|teleport|magic|poof'],
  ['freeze', 2.55, 'ice|frozen|statue|turn to ice|cold'],
  ['swim', 2.4, 'swimming|dive|splash|paddle'],
  ['float', 2.72, 'levitate|hover|floating|ghost'],
  ['stomp', 2, 'stamp|angry|mad|rage|stomping'],
  ['dizzy', 2.36, 'confused|see stars|faint|wobbly'],
  ['nod', 1.56, 'yes|agree|nodding|ok|okay'],
  ['stop', 0.5, 'cancel|reset|rest|normal|wake up|return|stand|stand still'],
  ['sit', 2.35, 'sit down|sitting|take a seat'],
  ['eat', 2.45, 'hungry|snack|eat a cookie|munch|bite|cookie|eating'],
  ['roar', 2.35, 'dinosaur|t rex|monster|growl|scream|shout|lion'],
  ['dab', 1.75, 'pose|dabbing|strike a pose'],
  ['rain', 2.65, 'rainy|raining|shower|make it rain'],
  ['bounce ball', 2.35, 'basketball|dribble|play ball|ball|bounce a ball'],
  ['shrug', 1.75, 'dunno|i don t know|unsure|shrug your shoulders'],
  ['blink', 1.72, 'bat your eyes|close your eyes|blinking'],
  ['fall', 2.19, 'fall over|fall down|trip|lie down|play dead|fainting|flop'],
  ['juggle', 3.15, 'juggling|juggle balls|juggle the balls|circus'],
  ['rainbow', 2.64, 'make a rainbow|colours|colors|colour|color|unicorn'],
  ['rocket', 2.35, 'blast off|rocket ship|rocketship|launch|go to space|jetpack'],
  [
    'poo',
    toiletDuration,
    'poop|poo poo|poopoo|pooing|pooping|number two|number 2|do a poo|poo and wee|wee and poo',
  ],
  [
    'wee',
    toiletDuration,
    'pee|wee wee|weewee|pee pee|peepee|weeing|peeing|number one|number 1|loo|potty|toilet|bathroom|flush|flush the toilet',
  ],
  [
    'wash hands',
    washDuration,
    'wash|soap|wash your hands|wash my hands|wash his hands|wash her hands|hand wash',
  ],
  ['brush teeth', 2.8, 'brush|toothbrush|brush your teeth|brush my teeth|clean teeth|clean your teeth'],
  ['fart', 1.95, 'trump|toot|parp|bottom burp|break wind|farting'],
  ['burp', 2.1, 'belch|burping|hiccup|hiccups'],
  ['cat', 2.6, 'meow|miaow|kitten|kitty|purr|pussycat'],
  ['dog', 2.6, 'woof|bark|puppy|doggy|doggie|wag your tail'],
  ['bunny', 2.6, 'rabbit|hop like a bunny|hop like a rabbit|bunny rabbit'],
  ['elephant', 2.9, 'trumpet|stomp like an elephant'],
  ['chicken', 2.55, 'hen|cluck|chicken dance|flap like a chicken'],
  ['monkey', 2.6, 'ape|gorilla|swing like a monkey'],
  ['ice cream', 2.55, 'icecream|eat ice cream|lick|lick ice cream|eat an ice cream'],
  ['pizza', 2.6, 'eat pizza|eat a pizza|eat some pizza'],
  ['drink', 2.5, 'sip|water|milk|juice|thirsty|drink water|drink some water|drink milk|drink juice'],
  [
    'birthday',
    3.4,
    'cake|birthday cake|happy birthday|candles|blow out the candles|blow out candles|make a wish',
  ],
  ['bubbles', 3.25, 'bubble|blow bubbles|blow a bubble|pop bubbles|soap bubbles'],
  ['balloon', 2.96, 'balloons|blow up a balloon|blow up balloon|blow a balloon'],
  ['peekaboo', 2.86, 'peek a boo|boo|hide and seek|play peekaboo'],
  ['football', 2.65, 'kick|kick the ball|kick a ball|soccer|play football|goal'],
  ['superhero', 2.74, 'super hero|hero|cape|fly like a superhero'],
  ['train', 2.9, 'choo choo|chug|choo|choochoo|steam train'],
  ['car', 2.8, 'drive|drive a car|vroom|race car|beep beep'],
  ['teddy', 2.7, 'bear|teddy bear|cuddle|hug teddy|hug a teddy|hug a teddy bear|cuddle a teddy'],
  ['look', 2.85, 'look around|looking|see|watch|look about|search|look at me'],
  ['look up', 1.96, 'look upwards|look at the sky'],
  ['look down', 1.96, 'look downwards|look at the floor'],
  ['look left', 1.96, 'look to the left|look to your left'],
  ['look right', 1.96, 'look to the right|look to your right'],
  ['look behind', 2.32, 'look back|look behind you|look over your shoulder'],
]
export const commands = actions.map(([name, duration, other], id) => ({
  id,
  name,
  duration,
  aliases: other.split('|'),
  group: groups[Math.floor(id / 6)],
}))
const words = new Map()
for (const { id, name, aliases } of commands)
  for (const phrase of [name, ...aliases]) words.set(phrase, id)
const longest = Math.max(...Array.from(words.keys(), (phrase) => phrase.split(' ').length))
export const maxMoves = 8
export function validMoves(moves) {
  return (
    Array.isArray(moves) &&
    moves.length > 0 &&
    moves.length <= maxMoves &&
    moves.every((i) => Number.isInteger(i) && i >= 0 && i < commands.length)
  )
}

// Resolve the longest phrase first so "bounce a ball" is one trick. Ignore
// names and filler, and bound both the work and the length of a routine.
export function routine(text) {
  const tokens =
    text
      .slice(0, 120)
      .toLowerCase()
      .match(/[a-z]+|[0-9]+/g) ?? []
  const result = []
  for (let i = 0; i < tokens.length && result.length < maxMoves;) {
    let n = Math.min(longest, tokens.length - i),
      id
    while (n && (id = words.get(tokens.slice(i, i + n).join(' '))) === undefined) n--
    i += n || 1
    if (id === undefined) continue
    let count = 1
    const modifier = tokens[i]
    if (modifier === 'twice' || modifier === 'thrice') {
      count = modifier === 'twice' ? 2 : 3
      i++
    } else if (tokens[i + 1] === 'times' || /^[2-8]$/.test(modifier)) {
      const repetitions = [
        'zero',
        'one',
        'two',
        'three',
        'four',
        'five',
        'six',
        'seven',
        'eight',
      ].indexOf(modifier)
      count = Math.max(1, Math.min(maxMoves, repetitions > 0 ? repetitions : Number(modifier) || 1))
      i += tokens[i + 1] === 'times' ? 2 : 1
    }
    for (let j = 0; j < count && result.length < maxMoves; j++) result.push(id)
  }
  return result
}

export const sequence = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
]
export function konami() {
  const recent = []
  return (key) => {
    if (!key) {
      recent.length = 0
      return false
    }
    recent.push(key.length === 1 ? key.toLowerCase() : key)
    if (recent.length > sequence.length) recent.shift()
    return recent.length === sequence.length && recent.every((k, i) => sequence[i] === k)
  }
}
