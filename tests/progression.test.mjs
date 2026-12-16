import test from 'node:test'
import assert from 'node:assert/strict'
import { course } from '../src/arcade/hop-course.mjs'
import { rollOrb, runProgress, xpGoal } from '../src/arcade/blaster-xp.mjs'
import { validMessage } from '../src/social/protocol.mjs'

test('each seeded Hop campaign can be repeated, with all nineteen rescues and safe jumps', () => {
  assert.deepEqual(course(17, 2), course(17, 2))
  assert.notDeepEqual(course(17, 1).islands, course(18, 1).islands)
  for (let seed = 1; seed < 1000000; seed += 271) {
    const cast = new Set()
    for (const level of [1, 2, 3, 4]) {
      const { islands, patrols, flags, night } = course(seed, level)
      assert.equal(night, level === 2)
      assert.equal(islands.length, 9)
      assert.equal(flags.length, 3)
      assert.equal(patrols.size, 6)
      assert.equal(new Set(patrols.values()).size, 6)
      for (const [i, id] of patrols) {
        assert.ok(id >= 0 && id < 19 && (cast.size === 19 || !cast.has(id)))
        assert.ok(i > 0 && i < 8)
        cast.add(id)
      }
      for (const { x, y } of flags)
        assert.ok(islands.some(([a, b, h]) => y === h && x > a + 0.25 && x < b - 0.3))
      for (let i = 1; i < islands.length; i++) {
        const [a, b, h] = islands[i]
        const [, prev, top] = islands[i - 1]
        // Include the 0.84 m patrol so the player can clear it on descent.
        const rise = h - top + (patrols.has(i) ? 0.84 : 0)
        const flight = (8.55 + Math.sqrt(8.55 ** 2 - 36 * rise)) / 18
        assert.ok(b - a >= 2.09)
        assert.ok(a > prev + 0.8 && a - prev + 1 < 4.45 * flight)
      }
    }
    assert.equal(cast.size, 19)
  }
})

test('XP rolls, overflow and one upgrade point per level match a fresh run', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(xpGoal), [100, 150, 225, 337, 506])
  assert.deepEqual(
    [0.7, 0.2, 0.03].map((x) => rollOrb(false, x)),
    [1, 2, 3],
  )
  assert.equal(rollOrb(true, 0.08), 3)
  const run = runProgress()
  assert.equal(run.spend('heart'), false)
  run.collect(2)
  run.collect(3)
  assert.equal(run.level, 2)
  assert.equal(run.xp, 25)
  assert.equal(run.spend('chord'), true)
  assert.equal(run.spend('tempo'), false)
  run.collect(3)
  run.collect(2)
  assert.equal(run.spend('tempo'), true)
  assert.equal(run.goal, 225)
  assert.equal(run.xp, 0)
  const peer = runProgress()
  peer.apply(run.pack(), 0)
  assert.deepEqual(peer.pack(), run.pack())
  assert.deepEqual(runProgress().pack(), [1, 0, 0, 0, 0, 0])
})

test('co-op only accepts valid XP, drops, upgrade budgets and known choices', () => {
  const data = Array(235).fill(0)
  Object.assign(data, { 1: 1, 2: 3, 3: 1, 4: 5, 196: 1, 197: 2, 202: 1 })
  const valid = () => validMessage({ type: 'arcade', kind: 'frame', data }, 'host')
  assert.ok(valid())
  for (const [index, bad] of [
    [197, 8],
    [198, 150],
    [199, 2],
    [200, -1],
    [202, 2],
    [203, 4],
    [205, 10],
  ]) {
    const previous = data[index]
    data[index] = bad
    assert.equal(valid(), false)
    data[index] = previous
  }
  data[4] = 1
  data[201] = 1
  data[2] = 4
  assert.ok(valid())
  // The last two drops of a clear can arrive after the last opponent leaves.
  const final = [...data]
  Object.assign(final, { 1: 30, 3: 5, 4: 2, 197: 4, 198: 0, 202: 30 })
  assert.ok(validMessage({ type: 'arcade', kind: 'frame', data: final }, 'host'))
  final[3] = 4
  assert.equal(validMessage({ type: 'arcade', kind: 'frame', data: final }, 'host'), false)
  for (const key of ['heart', 'tempo', 'chord', 'buy', 'anything']) {
    assert.equal(
      validMessage({ type: 'arcade', kind: 'action', data: key }, 'guest'),
      ['heart', 'tempo', 'chord'].includes(key),
    )
  }
})
