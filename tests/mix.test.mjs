import { test } from 'node:test'
import assert from 'node:assert/strict'
import { home, place, toggle, slots, joinPhrases, phrase, schedule, ticker } from '../src/mix.mjs'

test('all seven positions accept a drop and only one performer per pad', () => {
  for (let i = 0; i < slots; i++) {
    const placed = place([home, home, home], 1, i)
    assert.deepEqual(placed, [home, i, home])
    assert.deepEqual(place(placed, 2, i), [home, home, i])
  }
})
test('swap, exit and tap-to-place keep the other voices intact', () => {
  assert.deepEqual(place([1, 2, 3], 0, 2), [2, 1, 3])
  assert.deepEqual(place([1, 2, home], 0, home), [home, 2, home])
  assert.deepEqual(toggle([home, 3, home], 0), [2, 3, home])
  assert.deepEqual(toggle([2, 3, home], 0), [home, 3, home])
})
test('two phrases share the Scratch clock with padded or overlong samples', () => {
  assert.equal(phrase, 4.8)
  for (const hz of [44100, 48000]) {
    const n = Math.round(4.8 * hz)
    const loop = joinPhrases(new Float32Array(n + 200).fill(1), Float32Array.of(0.5), hz)
    assert.equal(loop.length, 2 * n)
    assert.equal(loop[0], 1)
    assert.equal(loop[n - 1], 0)
    assert.equal(loop[n], 0.5)
    assert.equal(loop[n + 1], 0)
  }
})

test('full stage rejects an eighth tap but permits a direct replacement', () => {
  const full = [0, 1, 2, 3, 4, 5, 6, home]
  assert.deepEqual(toggle(full, 7), full)
  assert.deepEqual(place(full, 7, 5), [0, 1, 2, 3, 4, home, 6, 5])
})

test('first entry starts immediately, later entries wait and moves keep their cues', () => {
  const initial = { epoch: null, cues: [] }
  const first = schedule(initial, [3, home, home], 10)
  assert.ok(first.epoch >= 10 && first.epoch < 10.05)
  assert.equal(first.cues[0], first.epoch)
  const queued = schedule(first, [3, 4, home], 11)
  assert.equal(queued.cues[1], first.epoch + phrase)
  const swapped = schedule(queued, [4, 3, home], 12)
  assert.deepEqual(swapped, queued)
  const cancel = schedule(swapped, [4, home, home], 13)
  assert.equal(cancel.cues[1], null)
  const next = schedule(cancel, [4, home, 2], first.epoch + phrase)
  assert.equal(next.cues[2], first.epoch + phrase * 2)
  const empty = schedule(next, [home, home, home], 16)
  assert.deepEqual(empty, initial)
  const restart = schedule(empty, [home, 1, 3], 17)
  assert.ok(restart.epoch < 17.05)
  assert.deepEqual(restart.cues, [null, restart.epoch, restart.epoch])
})

test('the countdown resets every 16 beats and alternates the two phrases', () => {
  assert.deepEqual(ticker(0), { loop: 1, left: 4.8, beat: 0 })
  assert.deepEqual(ticker(4.79), { loop: 1, left: 0.1, beat: 15 })
  assert.deepEqual(ticker(4.8), { loop: 2, left: 4.8, beat: 0 })
  assert.deepEqual(ticker(5.1), { loop: 2, left: 4.5, beat: 1 })
  assert.deepEqual(ticker(9.6), ticker(0))
})
