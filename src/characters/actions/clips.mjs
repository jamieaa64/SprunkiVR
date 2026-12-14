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
  'Stories',
  'Emotions & antics',
  'Action',
  'Spotlight',
]
export const toiletDuration = 7.5
export const washDuration = 3
export const tongueDuration = 4
export const energeticDuration = 7.8
export const loveDuration = 6.3
// The same clock drives the footsteps, double heartbeats and character poses.
export const lapTimes = [0.46, 1.95, 3.17, 4.16]
export const heartbeats = [0.74, 1.9, 2.94, 4]
export const rexDuration = 7.6
export const roarAt = 3.75
export const roarLength = 1.15
export const washStart = toiletDuration - washDuration
/** @type {[string, number, string][]} */
const actions = [
  ['run', 2.1, 'sprint|race|jog|dash|running|go fast|zoom'],
  ['walk', 2.5, 'march|stroll|walking|tiptoe|wander'],
  ['jump', 3.96, 'leap|hop|jumping|jump up|high jump'],
  ['bounce', 2.1, 'bouncing|boing|bunny hop|pogo'],
  ['skip', 2.3, 'skipping|prance|gallop'],
  ['slide', 2, 'skate|glide|sliding|side step|shuffle'],
  ['spin', 1.7, 'twirl|rotate|turn|turn around|spinning|pirouette'],
  ['flip', 1.55, 'backflip|back flip|somersault|front flip|frontflip|flipping'],
  ['roll', 1.86, 'tumble|barrel roll|cartwheel|rolling'],
  ['duck', 1.62, 'crouch|squat|hide|squish|squash|bend down'],
  ['stretch', 2.05, 'reach|stretching|yoga|tall'],
  ['bow', 2.8, 'curtsy|take a bow|thank you|thanks'],
  ['wave', 2.7, 'hello|hi|bye|goodbye|waving|greet|hey'],
  ['clap', 1.85, 'applaud|applause|clapping|clap hands|clap your hands'],
  ['dance', 2.95, 'boogie|groove|dancing|disco|ballet|party'],
  ['sing', 2.82, 'song|singing|music|play a tune|hum|beatbox'],
  ['shake', 1.75, 'wiggle|wobble|shaking|jiggle|shake it'],
  ['robot', 2.65, 'robot dance|do the robot|beep|be a robot'],
  ['laugh', 2.1, 'giggle|haha|lol|laughing|chuckle|funny'],
  ['cry', 3.2, 'crying|sob|weep|tears'],
  ['sleep', 2.9, 'snooze|nap|sleeping|snore|go to bed|tired|go to sleep'],
  ['sneeze', 3.4, 'achoo|atchoo|sneezing|cough'],
  ['kiss', 2, 'hug|blow a kiss|kisses|kissing'],
  ['cheer', 2.1, 'yay|hooray|celebrate|win|hurray'],
  ['pop', 5.6, 'explode|burst|boom|kaboom|blow up|popcorn|popping|explosion'],
  ['fly', 2.7, 'flying|soar|take off|flap|superman'],
  ['shrink', 3.15, 'tiny|small|smaller|little|mini|shrink down'],
  ['grow', 3.35, 'big|huge|bigger|giant|grow up|enlarge'],
  ['vanish', 2.13, 'disappear|invisible|teleport|magic|poof'],
  ['freeze', 2.55, 'ice|frozen|statue|turn to ice|cold'],
  ['swim', 2.4, 'swimming|dive|splash|paddle'],
  ['float', 2.72, 'levitate|hover|floating|ghost'],
  ['stomp', 2, 'stamp|stomping'],
  ['dizzy', 2.36, 'confused|see stars|faint|wobbly'],
  ['nod', 1.56, 'yes|agree|nodding|ok|okay'],
  ['stop', 0.5, 'cancel|reset|rest|normal|wake up|return|stand|stand still'],
  ['sit', 2.35, 'sit down|sitting|take a seat'],
  ['eat', 2.45, 'hungry|snack|eat a cookie|munch|bite|cookie|eating'],
  ['roar', 3.6, 'monster|growl|scream|shout|lion'],
  ['dab', 1.75, 'pose|dabbing|strike a pose'],
  ['rain', 2.65, 'rainy|raining|shower|make it rain'],
  ['bounce ball', 2.35, 'basketball|dribble|play ball|ball|bounce a ball'],
  ['shrug', 1.75, 'dunno|i don t know|unsure|shrug your shoulders'],
  ['blink', 1.72, 'bat your eyes|close your eyes|blinking'],
  ['fall', 3.45, 'fall over|fall down|trip|lie down|fainting|flop'],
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
  [
    'bubbles',
    5.8,
    'bubble|blow bubbles|blow bubble|blowing bubbles|make bubbles|blow a bubble|pop bubbles|soap bubbles',
  ],
  [
    'balloon',
    6.2,
    'balloons|pump up a balloon|pump a balloon|inflate a balloon|blow up a balloon|blow up balloon|blow a balloon',
  ],
  ['peekaboo', 2.86, 'peek a boo|hide and seek|play peekaboo'],
  ['football', 2.65, 'kick|kick the ball|kick a ball|soccer|play football|goal'],
  ['superhero', 2.74, 'super hero|hero|cape|fly like a superhero'],
  ['train', 2.9, 'choo choo|chug|choo|choochoo|steam train'],
  ['car', 2.8, 'drive|drive a car|vroom|race car|beep beep'],
  ['teddy', 2.7, 'bear|teddy bear|cuddle|hug teddy|hug a teddy|hug a teddy bear|cuddle a teddy'],
  [
    'look',
    4.15,
    'look around|look around you|look out|look at|looks|looking|see|watch|look about|search|look at me',
  ],
  ['look up', 1.96, 'look upwards|look at the sky'],
  ['look down', 1.96, 'look downwards|look at the floor'],
  ['look left', 1.96, 'look to the left|look to your left'],
  ['look right', 1.96, 'look to the right|look to your right'],
  ['look behind', 2.32, 'look back|look behind you|look over your shoulder'],
  ['die', 7.8, 'dead|dying|died|play dead|angel|heaven|go to heaven|be an angel|turn into an angel'],
  [
    'speak',
    3.85,
    'talk|say|talking|speaking|say hello|say hi|speak to me|talk to me|chat|say something',
  ],
  ['jump once', 1.32, 'one jump|hop once|jump one time|jump 1 time'],
  [
    'decorate',
    7.8,
    'decorate the tree|decorate a tree|decorate a christmas tree|decorate the christmas tree|decorate christmas tree|decorate for christmas|christmas tree|christmas|trim the tree|put up the tree|decorating|decorating a christmas tree|decorating the christmas tree|decorating christmas tree',
  ],
  [
    'wrap presents',
    7.6,
    // Match the whole phrase before its individual words, e.g. "wrap a Christmas gift".
    [
      'wrap',
      ...['present', 'gift', 'presents', 'gifts'].flatMap((noun) => {
        const article = noun.endsWith('s') ? 'some' : 'a'
        return [
          noun,
          'wrapping ' + noun,
          ...['', 'the ', article + ' '].flatMap((prefix) => [
            'wrap ' + prefix + noun,
            'wrap ' + prefix + 'christmas ' + noun,
          ]),
        ]
      }),
    ].join('|'),
  ],
  ['boo', 5.8, 'booo|boooo|jump scare|jumpscare|scare|scare me|startle|frighten'],
  ['angry', 4.4, 'mad|rage|furious|cross|grumpy|annoyed|anger'],
  ['sad', 4.6, 'unhappy|sadness|upset|gloomy|miserable|sad face'],
  ['happy', 4.2, 'smile|glad|happiness|joy|joyful|delighted|cheerful|happy face'],
  ['scared', 4.8, 'afraid|scary|frightened|terrified|worried|nervous|fear|spooked|shiver'],
  ['fight', 5, 'boxing|fighting|shadow boxing|shadowboxing|box'],
  [
    'pick nose',
    washStart + washDuration,
    'pick your nose|pick my nose|pick his nose|pick her nose|pick their nose|pick the nose|picking nose|picking your nose|picking my nose|nose picking|picknose',
  ],
  ['punch', 3, 'punching|jab|throw a punch|punches'],
  ['headbutt', 4, 'head butt|headbutting|head butting|headbutts|head butts|head the ball|header'],
  [
    'butt',
    4.5,
    [
      'bum',
      'bottom',
      ...['butt', 'bum', 'bottom'].flatMap((word) => [
        'stick your ' + word + ' out',
        'stick out your ' + word,
        ...['shake', 'wiggle'].flatMap((verb) =>
          ['', 'your ', 'my '].map((prefix) => verb + ' ' + prefix + word),
        ),
      ]),
    ].join('|'),
  ],
  [
    'tongue',
    tongueDuration,
    'stick your tongue out|stick out your tongue|poke your tongue out|poke out your tongue|stick tongue out|stick out tongue|tongue out|nurr nurr nurrr|ner ner ner',
  ],
  [
    'throw',
    4,
    'toss|throwing|throw ball|throw a ball|throw the ball|toss a ball|toss the ball|toss ball|catch|throw and catch|throw and catch a ball',
  ],
  [
    'give',
    4.6,
    [
      'giving',
      ...['present', 'gift', 'presents', 'gifts'].flatMap((noun) => {
        const article = noun.endsWith('s') ? 'some' : 'a'
        return ['', 'me ', 'you '].flatMap((who) =>
          ['', 'the ', article + ' ', article + ' christmas '].map(
            (what) => 'give ' + who + what + noun,
          ),
        )
      }),
    ].join('|'),
  ],
  [
    'subscribe',
    7,
    'do subscribe|subscribing|press subscribe|click subscribe|watch a video|watch video|like and subscribe',
  ],
  [
    'star',
    6.6,
    'ride a star|ride the star|shooting star|fly on a star|jump on a star|jump on the star|stars',
  ],
  ['t-rex', rexDuration, 't rex|trex|tyrannosaurus rex|tyrannosaurus|dinosaur|dino'],
  [
    'energetic',
    energeticDuration,
    'energy|full of energy|hyper|run in circles|run around in circles|run round in circles|run in a circle|run around in a circle|zoomies',
  ],
  ['love', loveDuration, 'heart|hearts|heartbeat|heart beat|in love|fall in love|i love you|love you'],
]
export const commands = actions.map(([name, duration, other], id) => ({
  id,
  name,
  duration,
  aliases: other.split('|'),
  group: groups[Math.floor(id / 6)],
}))

export const clips = new Map(commands.map((c) => [c.name, c]))
