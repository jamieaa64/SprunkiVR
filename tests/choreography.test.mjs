import { test } from 'node:test'
import assert from 'node:assert/strict'
import { costume, computerFrame } from '../src/characters/choreography.mjs'
import { phrase } from '../src/mix.mjs'

test('Oren lifts, strikes and releases at the seven kick onsets in each phrase', () => {
  for (const offset of [0, phrase]) {
    for (const hit of [0, 0.9, 1.5, 2.4, 3.3, 3.9, 4.5]) {
      const before = offset + hit - 0.05
      assert.equal(costume(0, before < 0 ? before + 2 * phrase : before), 2)
      assert.equal(costume(0, offset + hit), 3)
    }
    assert.deepEqual(
      [0, 0.1, 0.2, 0.3, 0.6, 0.7, 0.8].map((t) => costume(0, t + offset)),
      [3, 4, 5, 6, 0, 1, 2],
    )
  }
})
test('Gray rests, switches to low-note poses and squints in the second phrase', () => {
  const times = [0, 0.05, 1.2, 1.75, 1.8, 1.85, 2.1, 2.15, 2.4, 2.45, 3.6, 4.2, 4.5]
  assert.deepEqual(
    times.map((t) => costume(1, t)),
    [1, 2, 0, 0, 6, 7, 8, 9, 1, 2, 8, 6, 8],
  )
  assert.deepEqual(
    times.map((t) => costume(1, t + phrase)),
    [1, 2, 0, 0, 6, 7, 8, 9, 10, 11, 6, 6, 8],
  )
})
test('Simon has two different melodic endings and holds his resting smile during the gap', () => {
  const times = [0, 0.3, 0.6, 1, 1.05, 1.2, 2.1, 2.4, 3, 3.6, 4.2, 4.65]
  assert.deepEqual(
    times.map((t) => costume(2, t)),
    [1, 2, 0, 0, 1, 3, 4, 1, 0, 5, 1, 2],
  )
  assert.deepEqual(
    times.map((t) => costume(2, t + phrase)),
    [1, 2, 0, 0, 1, 3, 3, 4, 3, 1, 5, 5],
  )
})
test('moving or joining mid-cycle gives the same poses as continuous playback', () => {
  for (const original of [true, false]) {
    for (let i = 0; i < 3; i++) {
      for (let frame = 0; frame < 960; frame++) {
        const now = frame / 100
        assert.equal(costume(i, now + 2 * phrase * 100, original), costume(i, now, original))
      }
    }
  }
})

test('the computer changes its message and musical poses on the second phrase', () => {
  assert.deepEqual(
    [-1, 0, 1.95, 2.55, 3.6, 4.8, 5.7, 8.4, 9, 9.6].map(computerFrame),
    [0, 1, 7, 9, 12, 13, 15, 17, 18, 1],
  )
})
