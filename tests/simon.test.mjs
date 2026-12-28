import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  commands,
  gallery,
  galleryPages,
  groups,
  konami,
  matchRoutine,
  maxMoves,
  routine,
  sequence,
} from '../src/arcade/commands.mjs'
import { validMessage, receiver } from '../src/social/protocol.mjs'
import {
  glide,
  golf,
  golfBall,
  moonFeet,
  quakeFall,
  quakeLeap,
  quakeLevel,
  quakeSteps,
} from '../src/characters/actions/clips.mjs'

test('each moonwalk step holds one toe still while the flat foot slides back', () => {
  for (let i = 0; i < glide.count; i++) {
    const side = i % 2 ? -1 : 1
    const sample = (u) => moonFeet(glide.start + (i + u) * glide.step)
    const a = sample(0.08)
    const b = sample(0.8)
    const toe = (feet, s) => s * feet.slide - feet.distance
    assert.equal(a.heel, side)
    assert.equal(b.heel, side)
    assert.ok(Math.abs(toe(a, side) - toe(b, side)) < 1e-9)
    assert.ok(toe(a, -side) - toe(b, -side) > 0.2)
    assert.ok(sample(1).heel * side < -0.99)
  }
})

const names = (text) => routine(text).map((i) => commands[i].name)
test('every gallery entry and alias selects exactly one move', () => {
  assert.equal(new Set(commands.map((c) => c.name)).size, commands.length)
  for (const cmd of commands) {
    assert.ok(groups.includes(cmd.group) && cmd.duration > 0 && cmd.duration <= 8)
    for (const phrase of [cmd.name, ...cmd.aliases]) assert.deepEqual(routine(phrase), [cmd.id], phrase)
  }
})
test('the gallery groups related moves alphabetically and fits each Quest page', () => {
  const alphabetical = (a, b) => a.localeCompare(b, 'en')
  assert.deepEqual(groups, [...groups].sort(alphabetical))
  for (const group of groups) {
    const names = gallery.filter((c) => c.group === group).map((c) => c.name)
    assert.deepEqual(names, [...names].sort(alphabetical))
  }
  for (const moves of [
    ['hop', 'jump', 'jump once'],
    ['bounce ball', 'catch', 'throw', 'football', 'play golf'],
    ['happy', 'smile', 'sad'],
  ]) {
    const topics = moves.map((name) => commands.find((c) => c.name === name).group)
    assert.equal(new Set(topics).size, 1)
  }
  assert.deepEqual([...gallery].sort((a, b) => a.id - b.id), commands)
  assert.deepEqual(galleryPages.flatMap((page) => page.entries), gallery)
  for (const { entries, label } of galleryPages) {
    assert.ok(entries.length > 0 && entries.length <= 6, label)
    assert.ok(entries.every((c) => c.group === entries[0].group), label)
  }
})
test('dance and play phrases preserve the astronaut, music and sports commands', () => {
  assert.deepEqual(names('moonwalk then walk on the moon'), ['moonwalk', 'Astronaut'])
  assert.deepEqual(names('do jumping jacks then star jumps'), ['jumping jacks', 'jumping jacks'])
  assert.deepEqual(names('play then play chess then play golf'), ['play', 'play chess', 'play golf'])
  assert.deepEqual(names('play the xylophone then play music'), ['play music', 'play music'])
  assert.equal(commands[123].name, 'play music')
  assert.deepEqual(names('play football and play hide and seek'), ['football', 'peekaboo'])
  assert.deepEqual(names('do the macarina then Macarena'), ['Macarena', 'Macarena'])
  assert.deepEqual(names('dance then do the moonwalk'), ['dance', 'moonwalk'])
})
test('a unicorn visits independently of the existing rainbow', () => {
  assert.deepEqual(names('Simon says unicorn then rainbow'), ['unicorn', 'rainbow'])
  assert.deepEqual(names('pet the unicorn and wave'), ['unicorn', 'wave'])
  assert.deepEqual(names('rainbow unicorn'), ['unicorn'])
  assert.deepEqual(names('make a rainbow'), ['rainbow'])
  assert.deepEqual(matchRoutine('unicron', true), { kind: 'close', moves: routine('unicorn') })
})
test('TV and cinema phrases take precedence over watch, Christmas and pop', () => {
  assert.deepEqual(names('watch TV then go to the cinema then Christmas TV'), [
    'Watch TV', 'go to the cinema', 'Christmas TV',
  ])
  assert.deepEqual(names('Simon says watch Christmas TV and eat popcorn'), ['Christmas TV'])
  assert.deepEqual(names('go to the cinema and eat popcorn'), ['go to the cinema'])
  assert.deepEqual(names('watch tv with popcorn then watch a movie'), ['Watch TV', 'go to the cinema'])
  assert.deepEqual(names('watch then Christmas then popcorn'), ['watch', 'decorate', 'pop'])
})
test('golf flies off the tee, bounces, rolls into the cup and leaves time to celebrate', () => {
  assert.deepEqual(names('Simon says play golf then wave'), ['play golf', 'wave'])
  assert.deepEqual(names('golf then play mini golf'), ['play golf', 'play golf'])
  assert.deepEqual(golfBall(0), golfBall(golf.hit))
  const peak = golfBall((golf.hit + golf.land) / 2)
  const landing = golfBall(golf.land)
  assert.ok(peak.y > 1 && peak.x < landing.x)
  assert.ok(golfBall((golf.land + golf.bounce) / 2).y > landing.y)
  assert.equal(golfBall(golf.rim).y, landing.y)
  assert.ok(golfBall(golf.rim).x > golfBall(golf.bounce).x)
  assert.ok(golfBall(golf.drop).y < landing.y - 0.09)
  assert.ok(golf.drop < golf.jump && golf.jump + 1 < commands.find(c => c.name === 'play golf').duration)
})
test('food, costumes and Tube rides keep compound commands together', () => {
  assert.deepEqual(names('eat ramen then drink milk then drink water'), ['Ramen', 'Milk', 'drink'])
  assert.deepEqual(names('eat a bag of gummy bears then hug a teddy bear'), ['Gummy Bear', 'teddy'])
  assert.deepEqual(names('eat candy floss then drink from a water bottle'), ['Candy floss', 'Bottle'])
  assert.deepEqual(names('take the tube then ride the underground then train'), ['Tube', 'Tube', 'train'])
  assert.deepEqual(names('be a chef then eat a burger then eat porridge'), ['Chef', 'Burgers', 'Porridge'])
  assert.deepEqual(names('see a butterfly then be a butterfly'), ['see', 'Butterfly'])
  assert.deepEqual(names('hop like a frog then be an astronaut'), ['Frog', 'Astronaut'])
})
test('rail journeys and the missed train are distinct moves', () => {
  assert.deepEqual(names('train then steam train then passenger train'), [
    'train',
    'Steam engine',
    'Passenger train',
  ])
  assert.deepEqual(names('take the tube then ride the monorail'), ['Tube', 'Monorail'])
  assert.deepEqual(names('catch the train then miss the train'), ['Passenger train', 'Late'])
  assert.deepEqual(names('Simon says run to get the train then Southern train'), [
    'Late',
    'Passenger train',
  ])
  assert.deepEqual(names('volcanic eruption then shake the ground'), ['Volcano', 'Earthquake'])
  for (const name of ['train', 'Tube', 'Passenger train', 'Steam engine', 'Late', 'Monorail'])
    assert.equal(commands.find((c) => c.name === name).group, 'Rail travel')
})
test('the meter reaches nine before the ground opens and the performer jumps back', () => {
  assert.deepEqual(quakeSteps.map(quakeLevel), [1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.equal(quakeLevel(0.85), 1)
  assert.equal(quakeLevel(1.25), 2)
  assert.ok(quakeSteps[8] < quakeFall && quakeFall < quakeLeap)
  assert.ok(quakeLeap < commands.find((c) => c.name === 'Earthquake').duration)
})
test('all 50 action verbs select distinct clips on both seats without close matching', () => {
  // https://cleverlittlebrains.com/50-essential-action-verbs-for-children/
  const words = [
    'jump run walk skip hop swim climb dance sing draw',
    'paint read write listen talk eat drink sleep build throw',
    'catch kick push pull hug laugh cry smile frown help',
    'share give take open close play look see watch make',
    'find hide seek ask answer start stop ride fly grow',
  ]
    .join(' ')
    .split(' ')
  assert.equal(new Set(words).size, 50)
  for (const word of words) {
    const input = 'Simon says ' + word + '!'
    assert.deepEqual(names(input), [word])
    for (const sender of ['host', 'guest'])
      assert.ok(validMessage({ type: 'says', moves: routine(input) }, sender))
  }
  assert.deepEqual(names('hop once then jump twice'), ['hop', 'jump once', 'jump once'])
  assert.deepEqual(names('look see watch then watch a video'), [
    'look',
    'see',
    'watch',
    'subscribe',
  ])
  assert.deepEqual(names('take a break then play hide and seek'), ['sit', 'peekaboo'])
  assert.deepEqual(names('hug a teddy then hug'), ['teddy', 'hug'])
})
test('Simon understands sequences, punctuation, repeats and the longest matching phrase', () => {
  assert.deepEqual(names('SIMON says: Oren, please jump twice, then pop!'), [
    'jump once',
    'jump once',
    'pop',
  ])
  assert.deepEqual(names('Pinki, do a back flip and clap your hands three times'), [
    'flip',
    'clap',
    'clap',
    'clap',
  ])
  assert.deepEqual(names('bounce a ball, then bounce'), ['bounce ball', 'bounce'])
  assert.deepEqual(names('hop 3 times then explode'), ['hop', 'hop', 'hop', 'pop'])
  assert.deepEqual(names('run 999999999 times'), Array(maxMoves).fill('run'))
  assert.deepEqual(routine('poppy overrun constructor __proto__'), [])
  assert.deepEqual(routine('x'.repeat(150) + ' jump'), [])
})
test('children can spell everyday words and longer phrases without shortcuts', () => {
  for (const words of ['random', 'surprise me', 'trick', 'anything', 'po', 'we', 'jummp', '💩'])
    assert.deepEqual(names(words), [])
  assert.deepEqual(names('Simon says do a poo, then brush your teeth'), ['poo', 'brush teeth'])
  assert.deepEqual(names('wee wee and wash your hands'), ['wee', 'wash hands'])
  assert.deepEqual(names('Please hop like a bunny then blow out the candles'), ['bunny', 'birthday'])
  assert.deepEqual(names('drink some water then eat ice cream'), ['drink', 'ice cream'])
  assert.deepEqual(names('blow up a balloon then pop bubbles'), ['balloon', 'bubbles'])
  assert.equal(commands[47].name, 'rocket')
  assert.equal(commands[71].name, 'teddy')
  assert.equal(commands[77].name, 'look behind')
  assert.deepEqual(names('jump, speak, die!'), ['jump', 'speak', 'die'])
  assert.deepEqual(names('say hello then blow a bubble then pump up a balloon'), [
    'speak',
    'bubbles',
    'balloon',
  ])
  assert.deepEqual(names('look around, look left then look up'), ['look', 'look left', 'look up'])
  assert.deepEqual(names('Simon says look!'), ['look'])
})
test('Christmas, boo and feelings have separate routines without stealing longer phrases', () => {
  assert.equal(commands[80].name, 'jump once')
  assert.deepEqual(names('Decorate a Christmas tree then wrap Christmas presents'), [
    'decorate',
    'wrap presents',
  ])
  assert.deepEqual(names('wrap a gift then decorate'), ['wrap presents', 'decorate'])
  assert.deepEqual(names('wrap a Christmas present then wrap gift'), ['wrap presents', 'wrap presents'])
  assert.deepEqual(names('Boo! Peek a boo!'), ['boo', 'peekaboo'])
  assert.deepEqual(names('be angry, sad, happy and scared'), ['angry', 'sad', 'happy', 'scared'])
  assert.deepEqual(names('happy birthday, stomp, cry and cheer'), ['birthday', 'stomp', 'cry', 'cheer'])
  assert.deepEqual(names('mad, unhappy, glad, frightened'), ['angry', 'sad', 'happy', 'scared'])
  assert.ok(
    validMessage(
      { type: 'says', moves: routine('decorate, wrap presents, boo, angry, sad, happy, scared') },
      'guest',
    ),
  )
})
test('fight and pick nose are separate, spellable moves on both multiplayer seats', () => {
  assert.equal(commands[87].name, 'scared')
  const moves = routine('Simon says FIGHT! Then pick your nose.')
  assert.deepEqual(moves, [88, 89])
  assert.deepEqual(names('Pick nose then fight twice'), ['pick nose', 'fight', 'fight'])
  assert.deepEqual(names('Pinki, try boxing then pick my nose'), ['fight', 'pick nose'])
  for (const word of ['figh', 'pick', 'nose', 'pick nos', 'fighter']) assert.deepEqual(names(word), [])
  for (const sender of ['host', 'guest']) assert.ok(validMessage({ type: 'says', moves }, sender))
})
test('punch has a single beat and headbutt works with or without a space', () => {
  const moves = routine('Simon says fight, punch twice then head butt!')
  assert.deepEqual(moves, [88, 90, 90, 91])
  assert.deepEqual(names('Punch then headbutt'), ['punch', 'headbutt'])
  assert.deepEqual(names('boxing, punching, head-butt, pick nose'), [
    'fight',
    'punch',
    'headbutt',
    'pick nose',
  ])
  assert.deepEqual(names('punc headbut head but'), [])
  for (const sender of ['host', 'guest']) assert.ok(validMessage({ type: 'says', moves }, sender))
})
test('taunts preserve the longer head butt and bottom burp phrases', () => {
  const moves = routine('Butt, tongue, head butt, bottom burp')
  assert.deepEqual(moves, [92, 93, 91, 52])
  assert.deepEqual(names('wiggle your bum then stick your tongue out'), ['butt', 'tongue'])
  assert.deepEqual(names('shake your bottom then nurr nurr nurrr'), ['butt', 'tongue'])
  assert.deepEqual(names('but tongu'), [])
  for (const sender of ['host', 'guest']) assert.ok(validMessage({ type: 'says', moves }, sender))
})
test('throw, give, subscribe and star work alone and in longer routines on both seats', () => {
  const moves = routine('Simon says throw a ball, give me a present, do subscribe then jump on a star!')
  assert.deepEqual(moves, [94, 95, 96, 97])
  assert.deepEqual(routine('throw give subscribe star'), moves)
  assert.deepEqual(names('wrap a gift then give a gift twice'), ['wrap presents', 'give', 'give'])
  assert.deepEqual(names('throw a punch then see stars'), ['punch', 'dizzy'])
  assert.deepEqual(names('thro giv subscrib sta'), [])
  for (const sender of ['host', 'guest']) assert.ok(validMessage({ type: 'says', moves }, sender))
})
test('T-rex dresses up while roar keeps its original solo move', () => {
  const moves = routine('T-rex')
  assert.deepEqual(moves, [98])
  for (const spelling of ['T rex', 'TREX', 'T. rex', 'tyrannosaurus rex', 'dinosaur', 'dino'])
    assert.deepEqual(routine(spelling), moves)
  assert.deepEqual(names('Simon says T-Rex twice, then roar!'), ['t-rex', 't-rex', 'roar'])
  assert.deepEqual(names('t re trx'), [])
  for (const sender of ['host', 'guest']) assert.ok(validMessage({ type: 'says', moves }, sender))
})
test('energetic and love have their own moves without replacing run, dizzy, fall or kiss', () => {
  const moves = routine('Simon says energetic then love')
  assert.deepEqual(moves, [99, 100])
  assert.deepEqual(routine('run around in circles then fall in love'), moves)
  assert.deepEqual(names('run dizzy fall over then blow a kiss'), ['run', 'dizzy', 'fall', 'kiss'])
  assert.deepEqual(names('I love you then heart beat twice'), ['love', 'love', 'love'])
  assert.deepEqual(names('energeti lov'), [])
  for (const sender of ['host', 'guest']) assert.ok(validMessage({ type: 'says', moves }, sender))
})
test('the main screen code handles a false start and forgets partial input on navigation', () => {
  const input = konami()
  for (const key of sequence.slice(0, -1)) assert.equal(input(key), false)
  assert.equal(input(''), false)
  assert.equal(input('a'), false)
  assert.equal(input('ArrowUp'), false)
  for (const k of sequence.slice(0, -1)) assert.equal(input(k), false)
  assert.equal(input('A'), true)
})
test('Simon Says accepts only bounded animation IDs and the host assigns the second star', () => {
  const play = { type: 'play', mode: 'simon', enabled: false, hero: 'pinki' }
  assert.ok(validMessage(play, 'host'))
  assert.ok(validMessage({ ...play, hero: 'oren' }, 'host'))
  assert.ok(!validMessage(play, 'guest'))
  for (const bad of [
    { mode: 'studio' },
    { hero: 'J' },
    { hero: 'simon' },
    { enabled: true },
    { pack: 'dino' },
  ])
    assert.ok(!validMessage({ ...play, ...bad }, 'host'))
  for (const sender of ['host', 'guest']) {
    const cue = { type: 'says', moves: routine('run, jump and pop') }
    assert.ok(validMessage(cue, sender))
    assert.ok(!validMessage({ ...cue, hero: 'oren' }, sender))
    assert.ok(!validMessage({ ...cue, text: 'jump' }, sender))
    for (const moves of [
      null,
      'hello',
      ['pop'],
      [],
      [-1],
      [1.5],
      [false],
      [commands.length],
      Array(9).fill(1),
      [{}],
    ])
      assert.ok(!validMessage({ ...cue, moves }, sender))
    const read = receiver(sender, () => 123)
    const packet = JSON.stringify({ type: 'says', moves: ['hello'] })
    assert.equal(read(packet), undefined)
    assert.equal(read(packet), undefined)
    assert.equal(read(packet), null)
  }
})

test('catalogue entries have stable IDs, descriptions, synonyms and distinct close matches', () => {
  for (const [index, cmd] of commands.entries()) {
    assert.equal(cmd.id, index)
    for (const field of ['description', 'purpose', 'action']) assert.ok(cmd[field].trim(), cmd.name)
    assert.deepEqual(cmd.synonyms, cmd.aliases)
    for (const word of [cmd.name, ...cmd.synonyms])
      assert.deepEqual(matchRoutine(word, true), { moves: [index], kind: 'exact' }, word)
    for (const word of cmd.related) {
      assert.deepEqual(matchRoutine(word), { moves: [], kind: 'miss' }, word)
      assert.deepEqual(matchRoutine(word, true), { moves: [index], kind: 'close' }, word)
    }
  }
})
test('optional close matching accepts only unambiguous whole commands', () => {
  for (const [word, cmd] of [
    ['Simon says jummp!', 'jump'],
    ['jupm', 'jump'],
    ['danc', 'dance'],
    ['baloon', 'balloon'],
    ['jumo', 'jump'],
    ['doze off', 'sleep'],
  ]) {
    assert.equal(matchRoutine(word).kind, 'miss')
    assert.deepEqual(matchRoutine(word, true), { moves: routine(cmd), kind: 'close' })
  }
  for (const word of [
    'po',
    'go',
    'jum',
    'clop',
    'stap',
    'skateboard',
    'try a jummp now',
    'jim@site.net',
    'x'.repeat(121),
  ]) {
    assert.deepEqual(matchRoutine(word, true), { moves: [], kind: 'miss' }, word)
  }
  assert.deepEqual(matchRoutine('jump twice then pop', true), { moves: [80, 80, 24], kind: 'exact' })
})
