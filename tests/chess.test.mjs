import assert from 'node:assert/strict'
import test from 'node:test'
import { ai } from 'js-chess-engine'
import { animation, match, promotions, reply } from '../src/arcade/chess-rules.mjs'

test('a legal computer reply and undo restore the whole turn', () => {
  const game = match()
  const initial = game.board.fen()
  assert.throws(() => game.play('e5'))
  game.play('e4')
  const { move } = ai(game.board.fen(), { level: 1, ttSizeMB: 4 })
  const [from, to] = Object.entries(move)[0]
  const answer = reply(game.board, { from: from.toLowerCase(), to: to.toLowerCase() })
  assert.equal(answer.to.toUpperCase(), to)
  assert.equal(answer.from.toUpperCase(), from)
  game.play(answer)
  game.undo(true)
  assert.equal(game.board.fen(), initial)
  game.play('d4')
  game.play(reply(game.board, { from: 'd1', to: 'd8' }))
  game.undo(false)
  assert.equal(game.board.turn(), 'b')
  game.undo(true)
  assert.equal(game.board.fen(), initial)
})

test('castling moves the corresponding rook and en passant finds the displaced pawn', () => {
  const castle = match('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  assert.deepEqual(animation(castle.play('O-O')).rook, ['h1', 'f1'])
  assert.deepEqual(animation(castle.play('O-O-O')).rook, ['a8', 'd8'])
  const game = match()
  for (const san of ['e4', 'a6', 'e5', 'd5']) game.play(san)
  assert.equal(animation(game.play('exd6')).victim, 'd5')
  assert.equal(game.board.get('d5'), undefined)
  game.undo(false)
  assert.equal(game.board.get('d5').type, 'p')
})

test('promotion choices and checkmate stop the match until undo', () => {
  for (const promotion of promotions) {
    const game = match('7k/P7/8/8/8/8/8/K7 w - - 0 1')
    game.play({ from: 'a7', to: 'a8', promotion })
    assert.equal(game.board.get('a8').type, promotion)
  }
  const game = match()
  for (const san of ['f3', 'e5', 'g4', 'Qh4#']) game.play(san)
  assert.match(game.result, /Checkmate.*Black/)
  assert.equal(game.play('a3'), undefined)
  game.undo(true)
  assert.equal(game.result, '')
  assert.equal(game.last.san, 'e5')
})

test('stalemate, material, move count and repetition end play', () => {
  assert.match(match('k7/8/1QK5/8/8/8/8/8 b - - 0 1').result, /Stalemate/)
  assert.match(match('k7/8/2K5/8/8/8/8/8 b - - 0 1').result, /Insufficient/)
  assert.match(match('k7/8/2K5/8/8/8/8/4R3 b - - 100 51').result, /50 moves/)
  const game = match()
  for (let i = 0; i < 2; i++)
    for (const san of ['Nf3', 'Nf6', 'Ng1', 'Ng8']) game.play(san)
  assert.match(game.result, /Repetition/)
})
