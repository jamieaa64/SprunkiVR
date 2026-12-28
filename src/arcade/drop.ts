import type { Button, Game, Parts } from './common'
import { board, finished, left, move, snapshot, tick, winner } from './drop-rules.mjs'
import { dropStage } from './drop-stage'
import './drop.css'

const keys: Record<string, string> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'turn', KeyW: 'turn', ArrowDown: 'drop', KeyS: 'drop', Space: 'drop',
  KeyP: 'pause',
}
const pace = ['Slow', 'Normal', 'Fast']
const play: Button[] = [['left', '← Left'], ['turn', '↻ Turn'], ['right', 'Right →'], ['drop', 'Drop ↓']]

export function drop({ pack, room, sound }: Parts): Game {
  const race = room.live
  const seat = race && room.role === 'guest' ? 1 : 0
  const stage = dropStage(pack, race)
  let boards: ReturnType<typeof board>[] = []
  let ready = 0, won = -1, paused = false, time = 0
  let stick = '', lastPacket = '', lastScore = 0
  const mine = () => boards[seat]
  const complete = () => race ? boards.every(finished) : finished(mine())
  function reset(level = 1) {
    const seed = Math.floor(Math.random() * 4294967296)
    boards = [0, 1].map(i => ({
      ...board(seed, level),
      speed: boards[i]?.speed ?? 1,
      rain: boards[i]?.rain ?? false,
      score: level > 1 ? boards[i].score : 0,
    }))
    ready = 0
    won = -1
    paused = false
    lastScore = mine().score
  }
  reset()
  function controls(): Button[] {
    const b = mine()
    if (complete()) {
      if (seat) return []
      return !race && b.state === 'won' && b.level < 3
        ? [['next', 'Next stage']] : [['again', race ? 'Rematch' : 'Play again']]
    }
    if (ready !== 3) {
      if (ready & (1 << seat)) return [['ready', 'Change choices']]
      const choices: Button[] = [['speed', 'Speed · ' + pace[b.speed]]]
      if (race) choices.push(['weather', b.rain ? 'Rain' : 'Umbrella'])
      choices.push(['ready', race ? 'Ready' : 'Start'])
      return choices
    }
    if (finished(b)) return []
    if (paused) return [['pause', 'Resume'], ['again', 'New game']]
    if (!race) return [...play, ['pause', 'Pause']]
    return won >= 0 ? [...play, ['finish', 'Finish']] : play
  }
  function status() {
    const b = mine()
    const score = b.score + ' pts'
    if (won >= 0) return (won === 2 ? 'Draw' : won === seat ? 'You win!' : 'Rival wins') + ' · ' + score
    if (!race && finished(b)) {
      const result = b.state === 'lost' ? 'Stack full' : b.level === 3 ? 'All awake!' : 'Stage clear!'
      return result + ' · ' + score
    }
    if (ready !== 3) {
      if (ready & (1 << seat)) return 'Waiting for rival'
      if (race) return b.rain ? 'Rain · Rival chains add singers' : 'Umbrella · Block rain'
      return 'Match 4 to clear gold rings'
    }
    if (paused) return 'Paused'
    if (b.incoming) return 'Rain ×' + b.incoming + ' · ' + score
    if (b.chain > 1) return 'Chain ×' + b.chain + ' · ' + score
    return score + ' · ' + left(b) + ' left' + (race ? ' · Rival ' + left(boards[1 - seat]) : '')
  }
  function apply(key: string, player: number) {
    const b = boards[player]
    if (complete()) {
      if (player === 0 && key === 'again') reset()
      if (!race && key === 'next' && b.level < 3 && b.state === 'won') reset(b.level + 1)
    } else if (ready !== 3) {
      if (key === 'ready') ready = race ? ready ^ (1 << player) : 3
      else if (!(ready & (1 << player))) {
        if (key === 'speed') b.speed = (b.speed + 1) % pace.length
        if (key === 'weather' && race) b.rain = !b.rain
      }
    } else if (key === 'pause' && !race) paused = !paused
    else if (key === 'again' && paused) reset()
    else if (race && won >= 0 && key === 'finish' && !finished(b)) b.state = 'lost'
    else if (!paused) move(b, key)
  }
  function action(key: string) {
    if (!controls().some(([id]) => id === key)) return
    if (seat) room.send({ type: 'puzzle', action: key })
    else apply(key, 0)
    if (key === 'drop') sound(250, 90, 0.1)
    else sound(490, key === 'turn' ? 740 : 550, 0.06)
  }
  return {
    world: stage.world,
    camera: stage.camera,
    title: 'Sprunki Drop',
    sky: '#151641',
    help: 'Join 4 of the same Sprunki across or down. Bends count! Wake every gold ring before the top fills. Left and Right move, Up turns and Space drops. In a race, Rain lets rival chains drop extra singers on you. Umbrella blocks them.',
    controls, status, action,
    key(code, repeat) {
      const key = keys[code]
      if (!key) return false
      if (!repeat) action(key)
      return true
    },
    receive(m) {
      if (!race || m.type !== 'puzzle') return
      if (seat) {
        const views = m.boards as ReturnType<typeof snapshot>[]
        boards.forEach((b, i) => Object.assign(b, views[i]))
        ready = m.ready as number
        won = m.winner as number
      } else apply(m.action as string, 1)
    },
    update(dt, input) {
      time += dt
      const held = input.fire || input.z > 0.6 ? 'drop' : input.z < -0.6 ? 'turn'
        : input.x > 0.6 ? 'right' : input.x < -0.6 ? 'left' : ''
      if (held && stick !== held) action(held)
      stick = held
      if (!seat && ready === 3 && !paused) {
        for (let i = 0; i < (race ? 2 : 1); i++) {
          if (!finished(boards[i])) tick(boards[i], dt, race ? boards[1 - i] : undefined)
        }
        if (race && won < 0) won = winner(boards)
      }
      if (race && !seat) {
        // Both transports are reliable and ordered. Only send changes.
        const frame = { type: 'puzzle', ready, boards: boards.map(snapshot), winner: won }
        const packet = JSON.stringify(frame)
        if (packet !== lastPacket) {
          lastPacket = packet
          room.send(frame)
        }
      }
      if (mine().score > lastScore) sound(660, mine().state === 'won' ? 1760 : 990, 0.24)
      lastScore = mine().score
      stage.draw(mine(), race ? boards[1 - seat] : undefined, dt, time)
    },
  }
}
