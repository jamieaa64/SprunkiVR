import { Chess } from 'chess.js'

export const roles = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' }
export const levels = ['Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert']
export const promotions = ['q', 'r', 'b', 'n']

export function outcome(board) {
  if (board.isCheckmate()) return 'Checkmate · ' + (board.turn() === 'w' ? 'Black' : 'White') + ' wins!'
  if (board.isStalemate()) return 'Draw · Stalemate'
  if (board.isInsufficientMaterial()) return 'Draw · Insufficient material'
  if (board.isThreefoldRepetition()) return 'Draw · Repetition'
  if (board.isDrawByFiftyMoves()) return 'Draw · 50 moves'
  return ''
}

// The worker suggests a move. The same rules validate both sides, even if
// the engine is unavailable or suggests a move for a different position.
export function reply(board, suggestion) {
  const moves = board.moves({ verbose: true })
  const pick = moves.find(m => m.from === suggestion?.from && m.to === suggestion?.to &&
    (!m.promotion || m.promotion === 'q'))
  if (pick) return pick
  return moves.find(m => m.san.endsWith('#')) ?? moves.find(m => m.captured) ?? moves[0]
}

export function animation(move) {
  const rank = move.from[1]
  const victim = move.isEnPassant() ? move.to[0] + rank : move.captured ? move.to : undefined
  const rook = move.isKingsideCastle() ? ['h' + rank, 'f' + rank]
    : move.isQueensideCastle() ? ['a' + rank, 'd' + rank] : undefined
  return { victim, rook }
}

export function match(fen) {
  const board = new Chess(fen)
  const past = []
  let result = outcome(board)
  return {
    board,
    get result() { return result },
    get captures() { return past.filter(move => move.captured) },
    get last() { return past.at(-1) },
    play(choice) {
      if (result) return
      const move = board.move(choice)
      past.push(move)
      result = outcome(board)
      return move
    },
    undo(solo) {
      do {
        board.undo()
        past.pop()
      } while (solo && board.turn() === 'b' && past.length)
      result = outcome(board)
    },
  }
}
