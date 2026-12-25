import * as T from 'three'
import type { Move, PieceSymbol, Square } from 'chess.js'
import { floor, vec, type Game, type Hero, type Parts } from './common'
import { match, promotions, reply, roles } from './chess-rules.mjs'
import { chessSet, courtyard, place, squareAt } from './chess-set'
import { effects, hints } from './chess-motion'
import './chess.css'

export function chess({ sound }: Parts, who: Hero): Game {
  const world = new T.Group()
  courtyard(world)
  const set = chessSet(world, who)
  const markers = hints(world), motion = effects(world, sound)
  const pieces = new Map<string, (typeof set.pool)[number]>()
  let game = match()
  let solo = true, time = 0
  let battle: ReturnType<typeof motion.start> | undefined
  let worker: Worker | undefined
  let thought = 0
  let selected = '', pressed = '', aim = '', cursor = 'e2'
  let keyboard = false, moves: Move[] = []
  let promotion = '', confirm = ''
  const hit = vec()
  // Aim partway up the figures when picking one up, and at the tile when placing.
  const pickup = new T.Plane(vec(0, 1, 0), -0.32)
  const waiting = () => solo && game.board.turn() === 'b' && !game.result
  const ready = () => !battle && !waiting() && !game.result && !promotion && !confirm

  function arrange() {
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
    keyboard = false
    select('')
  }
  function play(choice: { from: string; to: string; promotion?: string }) {
    const move = game.play(choice)
    if (!move) return
    cancel()
    markers.position()
    battle = motion.start(move, pieces)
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
      engine.postMessage(game.board.fen())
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
    if (code === 'ArrowRight') p.x++
    else if (code === 'ArrowLeft') p.x--
    else if (code === 'ArrowUp') p.z--
    else if (code === 'ArrowDown') p.z++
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
    help: 'White moves first. Drag a piece onto a blue ring or tap the piece and then a ring. On a keyboard use arrows and Space. Catch Oren in checkmate to win!',
    chessInput: { cancel, key },
    point(ray, down) {
      if (!ready()) return
      keyboard = false
      const plane = !selected || (pressed && pressed === selected && aim === selected) ? pickup : floor
      aim = ray.intersectPlane(plane, hit) ? squareAt(hit.x, hit.z) : ''
      if (down) press(aim)
    },
    release,
    controls() {
      if (promotion) return promotions.map(id => [id, roles[id as PieceSymbol]])
      if (confirm) return [['yes', 'Start over'], ['cancel', 'Keep playing']]
      if (battle) return []
      return [
        ['mode', solo ? 'Play a friend' : 'Play computer'],
        ...(game.last ? [['undo', 'Undo'] as [string, string]] : []),
        ['again', 'New game'],
      ]
    },
    action(id) {
      if (battle || pressed) return
      if (promotion && promotions.includes(id)) return play({ from: selected, to: promotion, promotion: id })
      if (id === 'cancel') return cancel()
      if (id === 'undo' && game.last) {
        stopComputer()
        cancel()
        game.undo(solo)
        arrange()
        return
      }
      if (id === 'mode' || id === 'again') {
        cancel()
        if (game.last && !game.result) {
          stopComputer()
          confirm = id
          return
        }
      } else if (id === 'yes' && confirm) id = confirm
      else return
      stopComputer()
      if (id === 'mode') solo = !solo
      game = match()
      cursor = 'e2'
      cancel()
      arrange()
    },
    status() {
      const last = game.last
      if (battle) return last.captured ? roles[last.piece as PieceSymbol] + ' attacks!' : last.san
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
      const turn = solo ? 'Your turn' : game.board.turn() === 'w' ? 'White to move' : 'Black to move'
      return check + turn + (keyboard ? ' · ' + cursor : last ? ' · ' + last.san : ' · Pick a piece')
    },
    update(dt) {
      time += dt
      if (battle) {
        if (battle.step(dt, time)) {
          battle = undefined
          arrange()
          if (game.board.inCheck()) sound(740, 988, 0.24)
        }
      } else if (waiting() && !confirm) {
        thought += dt
        if (!worker && thought > 0.38) think()
        else if (worker && thought > 3) answer()
      }
      const actor = pieces.get(selected)
      if (actor) actor.root.position.y = 0.17 + Math.sin(time * 6) * 0.04
      markers.aim(aim, keyboard, time, moves.some(m => m.to === aim))
    },
    camera(aspect, xr) {
      const pitch = 1.02, fov = 33
      const distance = Math.max(aspect > 1.85 && !xr ? 19.7 : 17.9, 15.65 / aspect + 2.35)
      // Fit the full board on unusually tall displays without hitting the far plane.
      const fit = Math.min(distance, 55)
      const look = vec(0, 0.24, 0.35)
      const zoom = !xr && battle ? battle.zoom : 0
      if (battle && zoom) look.lerp(battle.focus, zoom)
      const d = fit * (1 - 0.72 * zoom)
      const angle = pitch - 0.5 * zoom
      const eye = vec(0, d * Math.sin(angle), d * Math.cos(angle)).add(look)
      const half = Math.tan(T.MathUtils.degToRad(fov / 2)) * distance / fit
      return { eye, look, fov: 2 * T.MathUtils.radToDeg(Math.atan(half)) }
    },
    close() {
      stopComputer()
      markers.close()
      return []
    },
  }
}
