import test from 'node:test'
import assert from 'node:assert/strict'
import { board, landing, left, matches, move, pair, settle, snapshot, tick, winner } from '../src/arcade/drop-rules.mjs'
import { validMessage } from '../src/social/protocol.mjs'

test('every stage starts stable, seeded pairs agree and the first drop teaches a match', () => {
  for (const level of [1, 2, 3]) {
    const b = board(241, level)
    assert.deepEqual(b, board(241, level))
    assert.deepEqual(matches(b.cells), [])
    const copy = b.cells.slice()
    settle(copy)
    assert.deepEqual(copy, b.cells)
  }
  const b = board(241)
  assert.equal(left(b), 6)
  move(b, 'drop')
  move(b, 'left')
  assert.equal(b.x, 2)
  tick(b, 0.2)
  assert.equal(b.state, 'burst')
  tick(b, 0.36)
  assert.equal(left(b), 4)
  assert.equal(b.score, 550)
})

test('wall kicks, vertical order and split landings stay inside the well', () => {
  const b = board(1)
  b.cells.fill(0)
  b.cells[6] = 4
  b.cells[5] = 6
  for (let i = 0; i < 4; i++) move(b, 'left')
  assert.deepEqual(landing(b), [[0, 2, 1], [1, 0, 1]])
  b.b = 3
  move(b, 'turn')
  assert.deepEqual(pair(b), [[0, 8, 1], [0, 9, 3]])
  move(b, 'turn')
  assert.equal(b.x, 1)
  move(b, 'turn')
  assert.deepEqual(landing(b), [[1, 1, 1], [1, 0, 3]])
  move(b, 'drop')
  tick(b, 0.2)
  assert.equal(b.cells[1], 3)
  assert.equal(b.cells[7], 1)
  assert.equal(b.cells[6], 4)
})

test('bent groups count, edge wrapping and diagonals do not', () => {
  assert.deepEqual(matches([0, 0, 0, 0, 2, 2, 2, 5]), [])
  assert.deepEqual(matches([3, 3, 0, 0, 0, 0, 0, 0, 3, 3]), [])
  assert.equal(matches([1, 1, 4, 0, 0, 0, 0, 0, 1]).length, 4)
})

test('a cascade wakes the final gold singer, with rain only for an opted-in rival', () => {
  for (const rain of [true, false]) {
    const rival = board(10)
    rival.rain = rain
    const b = board(10)
    b.cells.fill(0)
    b.cells.splice(0, 10, 2, 5, 2, 4, 1, 1, 0, 0, 0, 2)
    b.x = 4
    move(b, 'drop')
    tick(b, 0.2, rival)
    tick(b, 0.36, rival)
    assert.equal(b.chain, 2)
    assert.equal(rival.incoming, 0)
    tick(b, 0.36, rival)
    assert.equal(b.state, 'won')
    assert.equal(winner([b, rival]), 0)
    assert.equal(rival.incoming, Number(rain))
    const without = board(10)
    for (const other of [rival, without]) {
      move(other, 'drop')
      tick(other, 0.2)
      tick(other, 0.36)
    }
    assert.equal(rival.incoming, 0)
    assert.deepEqual(pair(rival), pair(without))
    assert.equal(rival.cells.filter(Boolean).length, without.cells.filter(Boolean).length + Number(rain))
  }
})

test('a blocked entry loses, fastest speed falls earlier and simultaneous losses tie', () => {
  const b = board(2), other = board(2)
  b.speed = 2
  tick(b, 0.6)
  tick(other, 0.6)
  assert.equal(b.y, other.y - 1)
  b.cells.fill(0)
  b.cells[50] = 5
  b.y = 9
  move(b, 'drop')
  tick(b, 0.2)
  assert.equal(b.state, 'lost')
  assert.equal(winner([b, other]), 1)
  assert.equal(winner([b, b]), 2)
})

test('room protocol keeps puzzle seeds private, bounds both boards and separates roles', () => {
  const play = { type: 'play', mode: 'drop', hero: 'E', enabled: false }
  assert.ok(validMessage(play, 'host'))
  assert.ok(!validMessage(play, 'guest'))
  assert.ok(!validMessage({ ...play, enabled: true }, 'host'))
  const action = { type: 'puzzle', action: 'turn' }
  assert.ok(validMessage(action, 'guest'))
  assert.ok(!validMessage(action, 'host'))
  assert.ok(!validMessage({ ...action, action: 'again' }, 'guest'))
  assert.ok(!validMessage({ ...action, seat: 0 }, 'guest'))
  const a = snapshot(board(42))
  assert.ok(!('seed' in a))
  const frame = { type: 'puzzle', ready: 3, winner: -1, boards: [a, a] }
  assert.ok(validMessage(frame, 'host'))
  assert.ok(!validMessage(frame, 'guest'))
  for (const bad of [{ x: 5 }, { turn: 1 }, { score: NaN }, { speed: 3 }, { cells: [1] },
    { cells: Array(60).fill(7) }, { state: 'ready' }, { incoming: 4 }, { seed: 2 }])
    assert.ok(!validMessage({ ...frame, boards: [a, { ...a, ...bad }] }, 'host'))
})

test('all three stages can be cleared with legal turns and drops', () => {
  // The tens digit counts turns. The units digit selects the pivot column.
  const solutions = [
    [1, 4, 0],
    [1, 1, 33, 14, 24, 2, 25, 3, 0, 2, 1, 10],
    [0, 0, 34, 15, 3, 2, 13, 2, 2, 14, 2, 15, 4, 0, 22, 0, 0, 1, 10, 23, 11, 31],
  ]
  for (const [i, moves] of solutions.entries()) {
    const b = board(1234, i + 1)
    for (const command of moves) {
      assert.equal(b.state, 'fall')
      for (let turn = 0; turn < Math.floor(command / 10); turn++) move(b, 'turn')
      const x = command % 10
      for (let step = 0; step < 3 && b.x !== x; step++) move(b, x < b.x ? 'left' : 'right')
      move(b, 'drop')
      tick(b, 0.2)
      while (b.state === 'burst') tick(b, 0.36)
    }
    assert.equal(b.state, 'won')
    assert.equal(left(b), 0)
  }
})
