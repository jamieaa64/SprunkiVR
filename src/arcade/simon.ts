import './simon.css'
import * as T from 'three'
import { commands, routine, validMoves } from './commands.mjs'
import { type Star } from './simon-actor'
import { showStage } from './simon-stage'
import { names, opposite, showControls } from './simon-controls'
import type { Game, Parts } from './common'

type Act = { moves: number[]; time: number; soundIndex: number }
const empty = (): Act => ({ moves: [], time: 0, soundIndex: 0 })

// Short cues are triggered as the simulation crosses each beat. Replacing a
// routine, closing the game or muting also cancels all future notes.
type Tune = [number, number, number, number][]
const tunes: Record<string, Tune> = {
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
  let me: Star = 'oren',
    dev = false,
    pair = false,
    clock = 0,
    unknown = 0
  const acts = { oren: empty(), pinki: empty() }
  function start(id: Star, moves: number[]) {
    acts[id] = { moves, time: 0, soundIndex: 0 }
    if (!dev) book.collect('sprunki', id === 'oren' ? 0 : 17)
  }
  function submit(text: string) {
    band.unlock()
    const random = /^(surprise( me)?|random|anything|something|surprise us|trick)[!. ]*$/i.test(
      text.trim(),
    )
    const moves = random ? [Math.floor(Math.random() * commands.length)] : routine(text)
    if (!moves.length) {
      unknown = 2.8
      acts[me] = { moves: routine('shrug'), time: 0, soundIndex: 0 }
      controls.feedback('Try “wave”, “spin twice” or “jump then pop”.')
      return
    }
    unknown = 0
    controls.feedback(moves.map((i) => commands[i].name).join('  →  '))
    start(me, moves)
    if (pair) room.send({ type: 'says', moves })
  }
  const controls = showControls(scene, submit, (id, who) => {
    me = who
    stage.arrange(me, false)
    start(me, [id])
  })
  function step(id: Star, dt: number) {
    const act = acts[id]
    const action = commands[act.moves[0]]
    if (!action) {
      stage.act(id, clock, '', 0)
      return ''
    }
    act.time += dt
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
    return action.name
  }
  const game: Game = {
    title: 'Simon Says',
    world: stage.world,
    sky: '#79deff',
    help: 'Tell your performer what to do. Try “run”, “jump twice then spin” or “pop”. A new command replaces the current routine. Surprise me picks a trick. In a room you each direct one character. Only recognised moves are shared.',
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
      const other = pair ? step(opposite(me), dt) : ''
      controls.announce(me === 'oren' ? local : other, me === 'pinki' ? local : other)
      const who = local ? me : opposite(me)
      const action = local || other
      const line = unknown ? 'Try “jump”!' : action ? names[who] + ', ' + action + '!' : 'Simon says…'
      stage.say(line, clock, !!action, pair ? (!action ? 0 : who === 'oren' ? -1 : 1) : 1)
    },
    camera(aspect, xr) {
      controls.xr(xr)
      return stage.camera(aspect, xr, dev)
    },
    panel: controls,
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
