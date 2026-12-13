import './simon.css'
import * as T from 'three'
import { missedWords } from './missed.mjs'
import { commands, routine, validMoves } from './commands.mjs'
import { bathroomLine, flushTime, tapTime } from './simon-bathroom'
import { type Star } from './simon-actor'
import { showStage } from './simon-stage'
import { names, opposite, showControls } from './simon-controls'
import type { Game, Parts } from './common'

type Act = { moves: number[]; time: number; soundIndex: number; stopWater?: () => void }
const empty = (): Act => ({ moves: [], time: 0, soundIndex: 0 })

// Short cues are triggered as the simulation crosses each beat. Replacing a
// routine, closing the game or muting also cancels all future notes.
type Tune = [number, number, number, number][]
const loo: Tune = [
  [0.4, 240, 480, 0.22],
  [2.42, 220, 96, 0.08],
  [flushTime, 340, 110, 0.3],
  [3.17, 170, 440, 0.14],
  [3.38, 225, 515, 0.14],
  [6.91, 620, 810, 0.16],
  [7.07, 810, 1240, 0.22],
]
const tunes: Record<string, Tune> = {
  poo: loo,
  wee: loo,
  'wash hands': [
    [2.41, 620, 810, 0.16],
    [2.57, 810, 1240, 0.22],
  ],
  'brush teeth': Array.from({ length: 9 }, (_, i) => [0.35 + i * 0.22, 465, 227, 0.077]),
  fart: [
    [0.43, 127, 54, 0.35],
    [0.56, 108, 59, 0.27],
    [0.82, 92, 47, 0.25],
  ],
  burp: [
    [0.52, 117, 184, 0.24],
    [0.68, 164, 61, 0.39],
  ],
  dog: [
    [0.48, 254, 115, 0.22],
    [0.78, 248, 123, 0.2],
    [1.68, 281, 116, 0.26],
  ],
  cat: [
    [0.43, 377, 623, 0.34],
    [0.67, 625, 249, 0.49],
    [1.54, 496, 255, 0.55],
  ],
  bunny: [0.17, 0.95, 1.73].map((t) => [t, 260, 646, 0.23]),
  elephant: [
    [0.48, 168, 530, 0.67],
    [1.06, 530, 241, 0.66],
  ],
  chicken: [0.42, 0.64, 0.86, 1.44, 1.66, 1.88].map((t) => [t, 585, 297, 0.12]),
  monkey: [0.29, 0.64, 1.09, 1.46, 1.84].map((t) => [t, 242, 471, 0.24]),
  birthday: [
    [0.16, 294, 294, 0.22],
    [0.48, 369, 369, 0.22],
    [0.8, 440, 440, 0.22],
    [1.12, 588, 588, 0.46],
    [2.14, 680, 135, 0.2],
    [2.46, 880, 1174, 0.39],
  ],
  bubbles: Array.from({ length: 6 }, (_, i) => [1.56 + 0.25 * i, 453 + i * 65, 987 + i * 78, 0.1]),
  balloon: [
    [0.36, 162, 345, 0.55],
    [1.12, 248, 574, 0.5],
    [1.87, 340, 1060, 0.82],
  ],
  peekaboo: [
    [0.93, 386, 825, 0.15],
    [2.15, 411, 911, 0.18],
  ],
  football: [
    [0.74, 175, 70, 0.14],
    [1.6, 215, 98, 0.13],
    [2.18, 180, 96, 0.13],
  ],
  superhero: [
    [0.48, 196, 392, 0.18],
    [0.68, 294, 588, 0.18],
    [0.86, 392, 784, 0.44],
  ],
  train: [
    [0.32, 411, 468, 0.31],
    [0.66, 411, 468, 0.61],
    [1.76, 411, 468, 0.49],
  ],
  car: [
    [0.31, 84, 236, 0.83],
    [1.22, 125, 320, 0.78],
    [2.03, 431, 451, 0.2],
    [2.26, 431, 451, 0.2],
  ],
  teddy: [
    [0.6, 392, 330, 0.42],
    [1.27, 330, 262, 0.63],
  ],
  rocket: [
    [0.05, 80, 680, 0.42],
    [1.9, 360, 80, 0.32],
  ],
  rainbow: [262, 294, 330, 349, 392, 440, 494, 523].map((hz, i) => [0.12 + i * 0.16, hz, hz, 0.22]),
  jump: [
    [0.13, 320, 960, 0.22],
    [0.96, 194, 105, 0.09],
  ],
  pop: [
    [0, 360, 830, 0.32],
    [0.395, 690, 60, 0.105],
    [1.38, 180, 550, 0.29],
    [1.71, 660, 990, 0.14],
  ],
  vanish: [
    [0.24, 910, 200, 0.38],
    [1.42, 240, 990, 0.31],
  ],
  sing: [262, 330, 392, 523, 494, 392, 330, 262].map((hz, i) => [0.08 + 0.33 * i, hz, hz * 1.018, 0.31]),
  dance: [262, 392, 330, 523, 392, 523, 494, 392].map((hz, i) => [0.34 * i, hz, hz / 2, 0.16]),
  clap: [0.23, 0.69, 1.15, 1.61].map((t) => [t, 780, 130, 0.054]),
  run: Array.from({ length: 10 }, (_, i) => [0.18 + i * 0.19, 170, 75, 0.07]),
  roar: [
    [0.32, 121, 54, 0.95],
    [1.3, 109, 42, 0.58],
  ],
  bounce: [
    [0.33, 245, 650, 0.18],
    [0.78, 227, 577, 0.15],
    [1.29, 215, 503, 0.13],
  ],
  sneeze: [
    [0.18, 270, 620, 0.58],
    [0.82, 912, 98, 0.16],
  ],
  laugh: [0.38, 0.68, 0.95, 1.31, 1.63].map((t) => [t, 536, 297, 0.16]),
  robot: [
    [0.21, 444, 444, 0.24],
    [0.82, 666, 666, 0.19],
    [1.2, 700, 333, 0.4],
    [2, 444, 444, 0.15],
  ],
  sleep: [
    [0.36, 150, 118, 0.78],
    [1.56, 116, 206, 0.98],
  ],
  'bounce ball': [0.58, 1.16, 1.74, 2.3].map((t) => [t, 202, 78, 0.12]),
}
const bell: Tune = [[0.02, 488, 685, 0.115]]

export function simon(scene: T.Scene, { room, book, sound, band }: Omit<Parts, 'pack'>) {
  const stage = showStage()
  const misses = missedWords()
  let me: Star = 'oren',
    dev = false,
    pair = false,
    clock = 0,
    unknown = 0
  const acts = { oren: empty(), pinki: empty() }
  function start(id: Star, moves: number[]) {
    acts[id].stopWater?.()
    acts[id] = { moves, time: 0, soundIndex: 0 }
    if (!dev) book.collect('sprunki', id === 'oren' ? 0 : 17)
  }
  function submit(text: string) {
    band.unlock()
    const moves = routine(text)
    if (!moves.length) {
      if (!dev) misses.add(text)
      unknown = 2.8
      controls.feedback('Try again! Check the spelling or use another word.')
      return false
    }
    unknown = 0
    controls.feedback(moves.map((i) => commands[i].name).join('  →  '))
    start(me, moves)
    if (pair) room.send({ type: 'says', moves })
    return true
  }
  const controls = showControls(
    scene,
    misses,
    submit,
    (id, who) => {
      me = who
      stage.arrange(me, false)
      start(me, [id])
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
    const previous = act.time
    act.time += dt
    const visit = action.name === 'poo' || action.name === 'wee'
    if (visit || action.name === 'wash hands') {
      const crosses = (t: number) => previous < t && act.time >= t
      if (visit && crosses(flushTime)) act.stopWater = band.water(true)
      if (crosses(tapTime(action.name))) act.stopWater = band.water(false)
    }
    const cues = tunes[action.name] ?? bell
    while (act.soundIndex < cues.length && act.time >= cues[act.soundIndex][0]) {
      const [, a, b, duration] = cues[act.soundIndex++]
      const pitch = id === 'pinki' ? 1.18 : 1
      sound(a * pitch, b * pitch, duration)
    }
    stage.act(id, clock, action.name, Math.min(1, act.time / action.duration))
    if (act.time >= action.duration + (controls.repeating ? 0.42 : 0)) {
      if (!controls.repeating) act.moves.shift()
      act.soundIndex = act.time = 0
    }
    return action
  }
  const game: Game = {
    title: 'Simon Says',
    world: stage.world,
    sky: '#79deff',
    help: 'Spell an action and press Enter or Go! Join actions with “then”. A new command replaces the current routine. In a room you each direct one character. Only recognised moves are shared.',
    controls: () => [],
    status: () => '',
    action() {},
    receive(m) {
      if (pair && m.type === 'says' && validMoves(m.moves)) start(opposite(me), m.moves as number[])
    },
    update(dt) {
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
      const polite = (action === 'burp' || action === 'fart') && time > 1.05
      const line = unknown
        ? 'Try again!'
        : polite
          ? 'Excuse me!'
          : action
            ? (bathroomLine(action, time) ?? names[who] + ', ' + action + '!')
            : 'Simon says…'
      stage.say(line, clock, !!action, pair ? (!action ? 0 : who === 'oren' ? -1 : 1) : 1)
    },
    camera(aspect, xr) {
      controls.xr(xr)
      return stage.camera(aspect, xr, dev)
    },
    panel: {
      press: controls.press,
      distance: controls.distance,
      stop() {
        acts.oren.stopWater?.()
        acts.pinki.stopWater?.()
        controls.stop()
      },
    },
  }
  return (who: Star, studio: boolean) => {
    dev = studio
    pair = !dev && room.live
    me = who
    unknown = clock = 0
    acts.oren = empty()
    acts.pinki = empty()
    stage.arrange(me, pair)
    controls.start(me, dev)
    if (!dev) book.collect('sprunki', 13)
    return game
  }
}
