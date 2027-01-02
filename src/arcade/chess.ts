import * as T from 'three'
import type { Move, PieceSymbol, Square } from 'chess.js'
import { floor, vec, type Button, type Game, type Player, type Parts } from './common'
import { loadingBudget } from './idle-work'
import { match, levels, promotions, reply, roles } from './chess-rules.mjs'
import { musician } from '../characters/catalog.mjs'
import { cast, chessSet, courtyard, place, squareAt, symbols } from './chess-set'
import { effects, hints } from './chess-motion'
import { chessRoom } from './chess-room'
import { capturedPieces } from './chess-captures'
import { commanders } from './chess-commanders'
import { spectators } from './chess-life'
import type { cityZoom } from './city-zoom'
export { cityZoom } from './city-zoom'
export { cityMotion } from './city-xr'
import './chess.css'

const portraits = new Image()
portraits.src = './sprunkis.webp'

export function chessButton(el: HTMLButtonElement, id: string, label: string, redraw: () => void) {
  el.textContent = label
  const names: Record<string, string> = { settings: 'Chess settings', undo: 'Undo', close: 'Close settings' }
  const title = id === 'difficulty' ? 'Difficulty · ' + label : names[id] ?? label
  if (promotions.includes(id)) {
    const role = id as PieceSymbol
    const actor = musician(cast[role])
    const slot = actor.number - 1
    const picture = document.createElement('canvas')
    picture.width = 158
    picture.height = 104
    const ctx = picture.getContext('2d')!
    ctx.font = '60px serif'
    ctx.fillStyle = '#352353'
    ctx.fillText(symbols[role], 94, 79)
    el.replaceChildren(picture)
    const paint = () => {
      ctx.drawImage(portraits, slot % 5 * 256, Math.floor(slot / 5) * 256, 256, 256, 0, 0, 104, 104)
    }
    if (portraits.naturalWidth) paint()
    else portraits.addEventListener('load', () => { paint(); redraw() }, { once: true })
    el.setAttribute('aria-label', actor.name + ' · ' + title)
    return
  }
  el.title = title
  el.setAttribute('aria-label', title)
}

// Build only the opening position. Leave input, the AI and the visible
// scene alone until both players have confirmed this request.
export async function prepareChess(room: Parts['room'], who: Player, current: () => boolean) {
  if (who !== 'E' && who !== 'J') throw Error('Missing hero')
  const world = new T.Group()
  const guest = room.live && room.role === 'guest'
  const { due, pause } = loadingBudget()
  courtyard(world, guest)
  await pause()
  if (!current()) return
  const game = match()
  const set = chessSet(world)
  for (const piece of game.board.board().flat()) {
    if (!piece) continue
    set.take(piece.type, piece.color)
    if (due()) await pause()
    if (!current()) return
  }
  await pause()
  if (!current()) return
  const captains = commanders(world, guest ? who === 'E' ? 'J' : 'E' : who)
  await pause()
  if (current()) return { world, guest, game, set, captains }
}

export type ChessStart = NonNullable<Awaited<ReturnType<typeof prepareChess>>>

export function chess(
  { sound, room }: Parts, view: ReturnType<typeof cityZoom>, phaseAllowed: boolean, start: ChessStart,
): Game {
  const { world, guest, set, captains } = start
  const captured = capturedPieces(world, phaseAllowed)
  const firstSquare = guest ? 'e7' : 'e2'
  view.homeAngle(guest ? Math.PI : 0)
  let settings = false, cameraPad = false
  view.showPad(cameraPad)
  const markers = hints(world), motion = effects(world, sound)
  const pieces = new Map<string, (typeof set.pool)[number]>()
  const life = spectators(pieces)
  let game = start.game
  let level = 1, choosing = false, portrait = false
  let pan = false
  const anchor = vec(), delta = vec()
  const clocks = { w: 0, b: 0 }
  let lastTick = performance.now()
  const online = room.live ? chessRoom(room, () => game.board, applyMove, restart, clocks) : undefined
  let solo = !online, time = 0
  let battle: ReturnType<typeof motion.start> | undefined
  let worker: Worker | undefined
  let thought = 0
  let selected = '', pressed = '', aim = '', cursor = firstSquare
  let keyboard = false, moves: Move[] = []
  let promotion = '', confirm = ''
  const hit = vec()
  // Aim partway up the figures when picking one up, and at the tile when placing.
  const pickup = new T.Plane(vec(0, 1, 0), -0.32)
  const waiting = () => solo && game.board.turn() === 'b' && !game.result
  const ready = () => !battle && !online?.waiting && !settings && !waiting() && !game.result && !promotion && !confirm && !choosing

  function arrange(landed = false) {
    pieces.clear()
    for (const actor of set.pool) actor.root.visible = false
    let danger
    const check = game.board.inCheck()
    for (const piece of game.board.board().flat()) {
      if (!piece) continue
      const { color, type, square } = piece
      const actor = set.take(type, color)
      actor.root.position.copy(place(square))
      pieces.set(square, actor)
      if (check && color === game.board.turn() && type === 'k') danger = square
    }
    captured.arrange(game.captures, time, landed ? game.last : undefined)
    life.settle(time, danger, landed ? game.last : undefined)
    markers.position(game.last, danger)
  }
  arrange()

  function select(square: string) {
    const old = pieces.get(selected)
    if (old) old.root.position.y = 0
    selected = square
    moves = square ? game.board.moves({ square: square as Square, verbose: true }) : []
    markers.select(pieces.get(square), moves, square)
    if (square) sound(494, 659, 0.08)
  }
  function cancel() {
    pressed = aim = promotion = confirm = ''
    pan = keyboard = choosing = settings = false
    select('')
  }
  function play(choice: { from: string; to: string; promotion?: string }) {
    if (!online) return applyMove(choice)
    cancel()
    online.play(choice)
  }
  function restart() {
    stopComputer()
    cancel()
    clocks.w = clocks.b = 0
    lastTick = performance.now()
    game = match()
    captains.order(undefined, time)
    cursor = firstSquare
    arrange()
  }
  function applyMove(choice: { from: string; to: string; promotion?: string }) {
    const move = game.play(choice)
    if (!move) return
    cancel()
    markers.position()
    captains.order(move.color, time, !!move.captured)
    battle = motion.start(move, pieces, view.yaw)
  }
  function stopComputer() {
    worker?.terminate()
    worker = undefined
    thought = 0
  }
  function answer(suggestion?: { from: string; to: string }) {
    stopComputer()
    play(reply(game.board, suggestion))
  }
  function think() {
    thought = 0
    try {
      const engine = new Worker(new URL('./chess-worker.ts', import.meta.url), { type: 'module' })
      worker = engine
      engine.onmessage = e => { if (worker === engine) answer(e.data) }
      engine.onerror = () => { if (worker === engine) answer() }
      engine.postMessage({ fen: game.board.fen(), level })
    } catch {
      answer()
    }
  }
  function press(square: string) {
    if (!ready()) return
    pressed = aim = square
    if (!square) return cancel()
    if (pieces.get(square)?.color === game.board.turn()) {
      if (selected === square) return cancel()
      select(square)
    }
  }
  function release() {
    if (pan) {
      pan = false
      return
    }
    if (!pressed || !ready()) return
    const start = pressed
    pressed = ''
    if (start === selected && aim === selected) return
    const move = moves.find(m => m.to === aim)
    if (!move) return cancel()
    if (move.promotion) promotion = aim
    else play(move)
  }
  function key(code: string) {
    if (code === 'Escape') return cancel()
    if (!ready() || pressed) return
    const p = place(cursor)
    const step = Math.cos(view.yaw) < 0 ? -1 : 1
    if (code === 'ArrowRight') p.x += step
    else if (code === 'ArrowLeft') p.x -= step
    else if (code === 'ArrowUp') p.z -= step
    else if (code === 'ArrowDown') p.z += step
    else if (code === 'Space' || code === 'Enter') {
      keyboard = true
      press(cursor)
      release()
      return
    } else return
    keyboard = true
    aim = cursor = squareAt(p.x, p.z) || cursor
  }

  return {
    world, title: 'Sprunki Chess', sky: '#94ddff',
    help: 'White moves first. Drag a piece onto a blue ring or tap the piece and then a ring. On a keyboard use arrows and Space. Checkmate Oren to win! Drag empty ground or use WASD to pan. Scroll to tilt, Shift-scroll to turn, Ctrl-scroll or pinch to zoom. Release the controls to ease back to the starting view. Use the cog for difficulty, camera buttons, pass and play or a new game. To play online, connect through Players first. The host plays White. In VR use the sticks or grip the table.',
    chessInput: { cancel, key },
    receive(m) {
      online?.receive(m, !!battle || (!!game.result && m.kind !== 'restart'))
    },
    point(ray, down) {
      if (settings) {
        if (down) cancel()
        return
      }
      if (battle || confirm || promotion || choosing) return
      keyboard = false
      if (pan) {
        if (ray.intersectPlane(floor, hit)) view.dragTo(delta.subVectors(anchor, hit))
        return
      }
      const plane = !selected || (pressed && pressed === selected && aim === selected) ? pickup : floor
      aim = ray.intersectPlane(plane, hit) ? squareAt(hit.x, hit.z) : ''
      if (!down) return
      const active = ready() && (pieces.get(aim)?.color === game.board.turn() || moves.some(m => m.to === aim))
      if (active) press(aim)
      else {
        cancel()
        pan = !!ray.intersectPlane(floor, anchor)
      }
    },
    release,
    controls() {
      if (choosing) return [...levels.map((name, i): Button => ['level' + (i + 1), name, i + 1 === level]), ['close', '×']]
      if (promotion) return promotions.map(id => [id, roles[id as PieceSymbol]])
      if (confirm) return [['yes', 'Start over'], ['cancel', 'Keep playing']]
      if (battle) return []
      if (settings) {
        const options: Button[] = []
        if (!online || online.canReset) options.push(['again', 'New game'])
        if (solo) options.push(['difficulty', levels[level - 1]])
        if (!online) options.push(['mode', solo ? 'Pass & play' : 'Computer'])
        options.push(['camera', 'Camera buttons', cameraPad], ['close', '×'])
        return options
      }
      return game.last && !online ? [['undo', '↶'], ['settings', '⚙']] : [['settings', '⚙']]
    },
    action(id) {
      if (battle || pressed || pan) return
      if (id === 'settings') {
        stopComputer()
        cancel()
        settings = true
        return
      }
      if (id === 'camera' && settings) {
        cameraPad = !cameraPad
        view.showPad(cameraPad)
        return
      }
      if (id === 'close') return cancel()
      if (id === 'difficulty' && solo) {
        stopComputer()
        cancel()
        choosing = true
        return
      }
      if (choosing && /^level[1-5]$/.test(id)) {
        level = Number(id.slice(-1))
        choosing = false
        return
      }
      if (promotion && promotions.includes(id)) return play({ from: selected, to: promotion, promotion: id })
      if (id === 'cancel') return cancel()
      if (id === 'undo' && !online && game.last) {
        stopComputer()
        cancel()
        game.undo(solo)
        arrange()
        return
      }
      if (online && (id === 'mode' || !online.canReset)) return
      if (id === 'mode' || id === 'again') {
        cancel()
        if (game.last && !game.result) {
          stopComputer()
          confirm = id
          return
        }
      } else if (id === 'yes' && confirm) id = confirm
      else return
      if (id === 'mode') solo = !solo
      if (online) online.reset()
      else restart()
    },
    status() {
      const last = game.last
      if (battle) return last.captured ? roles[last.piece as PieceSymbol] + ' attacks!' : last.san
      if (settings) return 'Settings'
      if (choosing) return 'Difficulty'
      if (confirm) return 'Restart this match?'
      if (promotion) return 'Promote your pawn'
      if (game.result) return game.result
      const check = game.board.inCheck() ? 'Check! ' : ''
      if (waiting()) return check + 'Thinking…'
      if (selected) {
        const actor = pieces.get(selected)!
        const label = actor.name === 'fun-bot' ? 'Fun Bot' : actor.name[0].toUpperCase() + actor.name.slice(1)
        return label + ' · ' + roles[actor.type] + (moves.length ? ' ' + (aim || selected) : ' · Blocked')
      }
      let turn = 'Your turn'
      if (online?.waiting) turn = 'Waiting'
      else if (!online && !solo) turn = game.board.turn() === 'w' ? 'White to move' : 'Black to move'
      const side = online ? (guest ? 'Black' : 'White') : ''
      const detail = keyboard ? cursor : last?.san ?? side
      return check + turn + (detail ? ' · ' + detail : '')
    },
    update(dt, input) {
      time += dt
      if (input.x || input.z) view.travel(input.x * dt * 5, input.z * dt * 5)
      view.settle(dt, pan || !!pressed)
      const now = performance.now()
      const turn = game.result || battle || (online && !online.running) ? undefined : game.board.turn()
      if (turn && (online || !(settings || confirm || choosing))) clocks[turn] += (now - lastTick) / 1000
      lastTick = now
      const check = game.board.inCheck()
      // Keep the full turn description available to screen readers.
      document.body.toggleAttribute('data-chess-turn', !!online && !check && !selected && !battle &&
        !settings && !confirm && !promotion && !game.result)
      captains.update(time, portrait, clocks, turn, check ? game.board.turn() : undefined)
      life.update(time, selected, battle)
      if (battle) {
        if (battle.step(dt, time)) {
          battle = undefined
          arrange(true)
          online?.landed()
          if (game.board.inCheck()) sound(740, 988, 0.24)
        }
      } else if (waiting() && !settings && !confirm && !choosing) {
        thought += dt
        if (!worker && thought > 0.38) think()
        else if (worker && thought > 3 * level) answer()
      }
      captured.update(time, portrait)
      const actor = pieces.get(selected)
      if (actor) actor.root.position.y = 0.17 + Math.sin(time * 6) * 0.04
      markers.aim(aim, keyboard, time, moves.some(m => m.to === aim))
    },
    camera(aspect, xr) {
      portrait = aspect < 1.24
      const pitch = 1.02, fov = 33
      const distance = Math.max(aspect > 1.85 && !xr ? 19.7 : 17.9, 15.65 / aspect + 2.35)
      // Fit the full board on unusually tall displays without hitting the far plane.
      const fit = Math.min(distance, 48)
      const look = vec()
      const eye = vec(0, fit * Math.sin(pitch), fit * Math.cos(pitch))
      view.frame(eye, look)
      const offset = vec(0.35 * Math.sin(view.yaw), 0.24, 0.35 * Math.cos(view.yaw))
      eye.add(offset)
      look.add(offset)
      if (battle && !xr && battle.zoom) {
        const { yaw, focus, zoom } = battle
        const d = fit * 0.28
        const radius = d * Math.cos(0.52)
        const close = vec(radius * Math.sin(yaw), d * Math.sin(0.52), radius * Math.cos(yaw))
        eye.lerp(close.add(focus), zoom)
        look.lerp(focus, zoom)
      }
      const half = Math.tan(T.MathUtils.degToRad(fov / 2)) * distance / fit
      return { eye, look, fov: 2 * T.MathUtils.radToDeg(Math.atan(half)) }
    },
    close() {
      document.body.removeAttribute('data-chess-turn')
      stopComputer()
      markers.close()
      return []
    },
  }
}
