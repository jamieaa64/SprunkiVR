import { test } from 'node:test'
import assert from 'node:assert/strict'
import { home, place, toggle, slots, joinPhrases, phrase } from '../src/mix.mjs'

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
