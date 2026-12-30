import test from 'node:test'
import assert from 'node:assert/strict'
import { frameStats } from '../dev/frame-stats.mjs'

test('Estimate missed display intervals from measured cadence and tolerate callback jitter', () => {
  assert.deepEqual(frameStats([16.6, 16.8, 33.3, 50], 1000 / 60), { worst: 50, missed: 3 })
  assert.deepEqual(frameStats([11.1, 11.2, 22.19], 1000 / 90), { worst: 22.2, missed: 1 })
  assert.deepEqual(frameStats([], 16.7), { worst: 0, missed: 0 })
  assert.throws(() => frameStats([17], 0))
})
