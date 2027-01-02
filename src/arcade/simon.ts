import './simon.css'
import * as T from 'three'
import { missedWords, sessionLog } from './missed.mjs'
import { commands, matchRoutine, validMoves } from './commands.mjs'
import { nurrs } from '../characters/actions/greeting'
import {
  clips,
  golf,
  jacks,
  chess,
  party,
  unicornVisit,
  heartbeats,
  lapTimes,
  quakeLevel,
  quakeLeap,
  roarAt,
  roarLength,
  sighAt,
} from '../characters/actions/clips.mjs'
import { bathroomLine } from '../characters/actions/bathroom'
import { type Star } from '../characters/actions'
import { showStage } from './simon-stage'
import { names, opposite, showControls } from './simon-controls'
import type { Game, Parts } from './common'

type Act = { moves: number[]; time: number }
const empty = (): Act => ({ moves: [], time: 0 })

function reaction(action: string, time: number) {
  if (action === 'moonwalk') return time < 1 ? 'Watch the feet!' : 'Slide back…'
  if (action === 'jumping jacks') return time < jacks.start
    ? 'Ready?'
    : String(Math.min(jacks.count, 1 + Math.floor((time - jacks.start) / jacks.step))) + '!'
  if (action === 'play') return time < 2 ? 'Wind it up!' : time < 4.8 ? 'Beep boop!' : 'Catch!'
  if (action === 'play chess') return time < chess.place ? 'Your move…' : 'Checkmate!'
  if (action === 'Macarena') return time < 2 ? 'Join in!' : time < party.treat ? 'Go Drupal!' : 'A macaroon!'
  if (action === 'unicorn') {
    if (time < unicornVisit.land) return 'A unicorn!'
    return time < unicornVisit.turn ? 'So soft!' : 'Bye, unicorn!'
  }
  if (action === 'Watch TV') return time < 1.6 ? 'TV time!' : 'More popcorn?'
  if (action === 'go to the cinema') return time < 1.6 ? 'Lights down…' : 'Pass the popcorn!'
  if (action === 'Christmas TV') return time < 1.6 ? 'A Christmas special!' : 'Let it snow!'
  if (action === 'play golf') {
    if (time < golf.hit) return 'Line it up…'
    if (time < golf.land) return 'Fore!'
    return time < golf.drop ? 'Go on…' : 'Hole in one!'
  }
  if (action === 'Earthquake') {
    const level = quakeLevel(time)
    if (time >= quakeLeap) return 'Back up!'
    if (level === 1) return '1 … Did you feel it?'
    if (level === 2) return '2 … A rumble!'
    return level === 9 ? '9 … Whoa!' : 'Richter ' + level
  }
  if (action === 'Volcano') return time < 2.6 ? 'Rumble…' : 'Lift-off!'
  if (action === 'Late') return time < 1.32 ? 'Oh no!' : time < 3.94 ? 'Wait for me!' : 'Too late!'
  if (action === 'Steam engine') return time < 1.74 ? 'Toot toot!' : 'Chuff chuff!'
  if (action === 'Passenger train') return 'Next stop, Brighton!'
  if (action === 'Monorail') return 'Above the city!'
  if (action === 'Ramen') {
    const p = time / clips.get(action)!.duration
    return p < 0.36 ? 'Ramen!' : p < sighAt ? 'Slurrrp!' : 'Aaah!'
  }
  if (action === 'Tube') return time < 1.53 ? 'Mind the gap!' : 'All aboard!'
  if (action === 'Gummy Bear') return time < 3.64 ? 'Gummy bears!' : 'Jelly dance!'
  if (action === 'decorate') {
    if (time < 1.3) return 'Decorate!'
    if (time < 4.9) return 'Baubles!'
    if (time < 6.2) return 'Star on top!'
    return 'Merry Christmas!'
  }
  if (action === 'wrap presents') {
    if (time < 2.3) return 'Wrap presents!'
    if (time < 3.4) return 'Tie a bow!'
    if (time < 6.3) return 'One more!'
    return 'All wrapped!'
  }
  if (action === 'energetic') {
    if (time < lapTimes[1]) return 'Ready, set, GO!'
    if (time < lapTimes[3]) return 'Faster!'
    if (time < 6.17) return 'Sooo dizzy!'
    return time < 7.24 ? 'Flop!' : 'Again?'
  }
  if (action === 'love') {
    if (time < heartbeats[0]) return 'Love!'
    if (time < heartbeats[3]) return 'Ba-dum!'
    return time < 5.24 ? 'BA-DOOM!' : 'Awww!'
  }
  if (action === 't-rex') {
    if (time < 1.42) return 'T-rex time!'
    if (time < 2.97) return 'Hello, little Rex!'
    if (time < roarAt) return 'Deep breath…'
    if (time < roarAt + roarLength) return 'ROOOAR!'
    return time < 6.35 ? 'Wait for me!' : 'Oops!'
  }
  if (action === 'throw') {
    if (time < 1.28) return 'Ready?'
    return time < 2.88 ? 'Up it goes!' : 'Caught it!'
  }
  if (action === 'give') return time < 2.2 ? 'Guess what?' : 'For you!'
  if (action === 'subscribe') {
    if (time < 3.57) return 'Movie time!'
    return time < 4.55 ? 'Click!' : 'Thumbs up!'
  }
  if (action === 'star') {
    if (time < 2.1) return 'Hop on!'
    return time < 4 ? 'Whoooosh!' : 'Back again!'
  }
  if (action === 'butt') {
    if (time < 1.23) return 'Turn around!'
    return time < 3.48 ? 'Wiggle, wiggle!' : 'Cheeky!'
  }
  if (action === 'tongue') {
    if (time < nurrs[0].at) return 'Silly face!'
    if (time < nurrs[1].at) return 'Nurr!'
    if (time < nurrs[2].at) return 'Nurr nurr!'
    return time < 3.29 ? 'Nurr nurr nurrr!' : 'Hee hee!'
  }
  if (action === 'punch') {
    if (time < 1.26) return 'Wind it up!'
    return time < 2.1 ? 'POW!' : 'Nice punch!'
  }
  if (action === 'headbutt') {
    if (time < 1.76) return 'Here it comes!'
    return time < 2.41 ? 'Boing!' : 'Look at it go!'
  }
  if (action === 'fight') {
    if (time < 1) return 'Gloves up!'
    if (time < 2.15) return 'One, two!'
    if (time < 3) return 'Duck!'
    if (time < 3.75) return 'Whoosh!'
    return 'Champion!'
  }
  if (action === 'boo') {
    if (time < 1.7) return 'BOO!'
    if (time < 4.4) return 'Where are you?'
    return 'There you are!'
  }
  if (action === 'die') {
    if (time < 2.35) return 'Oh no!'
    if (time < 4.8) return 'An angel!'
    if (time < 6.88) return 'Come back!'
    return 'Hooray!'
  }
  if (action === 'pop') {
    if (time >= 4.99) return 'Back again!'
    if (time >= 3.36) return 'POP!'
    if (time >= 2.69) return 'Uh-oh…'
    if (time >= 1.12) return 'Bigger!'
  }
  if ((action === 'burp' || action === 'fart') && time > 1.05) return 'Excuse me!'
  return bathroomLine(action, time)
}

export function simon(scene: T.Scene, base: Omit<Parts, 'pack'>) {
  // Keep the spelling log for this tab, independent of the lifetime of the stage.
  const misses = missedWords()
  const session = sessionLog()
  document.addEventListener('sprunkivr:dev-off', () => {
    session.recording = session.recordingMisses = session.assist = false
    session.clear()
  })
  return (who: Star, studio: boolean) => createShow(scene, base, misses, session, who, studio)
}

function createShow(
  scene: T.Scene,
  { room, book, sound, band }: Omit<Parts, 'pack'>,
  misses: ReturnType<typeof missedWords>,
  session: ReturnType<typeof sessionLog>,
  who: Star,
  studio: boolean,
) {
  const stage = showStage({
    sound,
    water: (flush) => band.water(flush),
    greet: (pitch) => band.say('hello', pitch),
    tease: (pitch) => band.say('nurr', pitch),
    roar: (pitch) => band.say('roar', pitch),
    sigh: (pitch) => band.say('aaah', pitch),
  })
  const pair = !studio && room.live
  let me = who,
    clock = 0,
    unknown = 0
  const acts = { oren: empty(), pinki: empty() }
  function start(id: Star, moves: number[]) {
    stage.stop(id)
    acts[id] = { moves, time: 0 }
    if (!controls.expanded) book.collect('sprunki', id === 'oren' ? 0 : 17)
  }
  function submit(text: string) {
    band.unlock()
    const { moves, kind } = matchRoutine(text, session.assist)
    const result = moves.map((i) => commands[i].name).join('  →  ')
    if (!controls.expanded) {
      if (session.recordingMisses && kind === 'miss') misses.add(text)
      session.add(text, kind, result)
    }
    if (!moves.length) {
      unknown = 2.8
      controls.feedback('Try again! Check the spelling or use another word.')
      return false
    }
    unknown = 0
    controls.feedback((kind === 'close' ? 'Closest match · ' : '') + result)
    if (pair) room.send({ type: 'says', moves })
    else start(me, moves)
    return true
  }
  const controls = showControls(
    scene,
    misses,
    session,
    submit,
    (id, who) => {
      me = who
      stage.arrange(me, false)
      unknown = 0
      start(me, id === null ? [] : [id])
    },
    () => {
      unknown = 0
    },
  )
  function step(id: Star, dt: number) {
    const act = acts[id]
    const action = commands[act.moves[0]]
    if (!action) {
      stage.act(id, clock, '', 0)
      return undefined
    }
    act.time += dt
    stage.act(id, clock, action.name, act.time)
    if (act.time >= action.duration + (controls.repeating ? 0.42 : 0)) {
      if (!controls.repeating) act.moves.shift()
      act.time = 0
    }
    return action
  }
  const game: Game = {
    title: 'Simon Says',
    world: stage.world,
    sky: '#79deff',
    help: 'Type an action and press Enter or Go! Use Keyboard to show or hide the letter pads and Examples to try a move. Join actions with “then”. A new command replaces the current routine. In a room you each direct one character. Only recognised moves are shared. On touchscreens, type with the left and right pads. In VR, tap keys with either index finger and lift between letters. Pinch the top bar to move the keyboard. With controllers, aim and squeeze a grip to move it, or use the trigger to type.',
    controls: () => [],
    status: () => '',
    action() {},
    receive(m) {
      if (pair && m.type === 'says' && validMoves(m.moves)) start(opposite(me), m.moves as number[])
    },
    update(dt) {
      if (!pair) advance(dt)
    },
    camera(aspect, xr) {
      controls.xr(xr)
      return stage.camera(aspect, xr, controls.expanded, controls.splitKeys)
    },
    panel: {
      point: controls.point,
      fingers: controls.fingers,
      release: controls.release,
      distance: controls.distance,
      stop() {
        if (pair) room.match?.routine()
        stage.stop('oren')
        stage.stop('pinki')
        controls.stop()
      },
    },
  }
  function advance(dt: number) {
    clock += dt
    unknown = Math.max(0, unknown - dt)
    const local = step(me, dt)
    const other = pair ? step(opposite(me), dt) : undefined
    const oren = me === 'oren' ? local : other
    const pinki = me === 'pinki' ? local : other
    controls.announce(oren?.name ?? '', pinki?.name ?? '')
    const who = local ? me : opposite(me)
    const current = local ?? other
    const action = current?.name
    // A finished move resets its clock before the last pose leaves the stage.
    const time = acts[who].time || current?.duration || 0
    const line = unknown
      ? 'Try again!'
      : action
        ? (reaction(action, time) ?? names[who] + ', ' + action + '!')
        : 'Simon says…'
    stage.say(line, clock, !!action, pair ? (!action ? 0 : who === 'oren' ? -1 : 1) : 1)
  }
  // The sender and recipient start at the same verified command and advance
  // on the same ticks, even if their displays have different refresh rates.
  if (pair) room.match?.routine({
    step: () => advance(1 / 60),
    echo(value) {
      const message = JSON.parse(value)
      if (message.type === 'says' && validMoves(message.moves)) start(me, message.moves)
    },
  })
  stage.arrange(me, pair)
  controls.start(me, studio, !pair && document.body.classList.contains('dev-unlocked'))
  if (!controls.expanded) book.collect('sprunki', 13)
  return game
}
