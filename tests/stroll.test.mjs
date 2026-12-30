import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bounds, stroll } from '../src/stroll.mjs'
import { field, home, place, stageOnly, toggle } from '../src/mix.mjs'

test('the bank holds multiple silent performers and lets them return to the mix', () => {
  const visiting = place([field, 2, 3], 1, field)
  assert.deepEqual(visiting, [field, field, 3])
  assert.deepEqual(stageOnly(visiting), [home, home, 3])
  assert.deepEqual(place(visiting, 0, 3), [3, field, home])
  assert.deepEqual(toggle(visiting, 1), [field, home, 3])
})
test('visitors chat and disperse, with occasional kisses reserved for a couple', () => {
  let state = 27
  const sim = stroll(
    ['J', 'E', 'T-rex', 'Oren', 'Pinki', 'Gray', 'Simon'],
    () => (state = (state * 16807) % 2147483647) / 2147483647,
  )
  for (let i = 3; i < 7; i++) sim.drop(i, i - 5, -4.17)
  const kissed = new Set(),
    talked = new Set(),
    pairs = new Set()
  let timeTogether = 0
  for (let t = 0; t < 4500; t++) {
    sim.tick(0.04)
    for (const a of sim.actors) {
      assert.ok(a.x >= bounds.left && a.x <= bounds.right && a.z >= bounds.back && a.z <= bounds.front)
      if (a.talking) {
        talked.add(a.name)
        pairs.add(a.meeting)
      }
      if (a.kiss > 0) {
        kissed.add(a.name)
        timeTogether += 0.04
      }
    }
  }
  assert.deepEqual([...kissed].sort(), ['Oren', 'Pinki'])
  assert.ok(timeTogether > 1 && timeTogether < 40)
  assert.ok(talked.has('J') && talked.has('E') && !talked.has('T-rex'))
  const amongBand = [...pairs].filter((m) => m.pair.every((a) => !['J', 'E'].includes(a.name)))
  assert.ok(amongBand.length > 0 && amongBand.length < pairs.size / 2)
})
test('best friends high five together from either side and a grab cancels both hands', () => {
  for (const side of [-1, 1]) {
    const sim = stroll(['J', 'E', 'T-rex', 'Oren', 'Simon', 'Pinki'], () => 0.37)
    sim.drop(3, side * 1.03, -4.7)
    sim.drop(4, -side * 1.03, -4.12)
    sim.drop(5, 0, -5)
    const [oren, simon, pinki] = sim.actors.slice(3)
    for (let i = 0; i < 600 && oren.progress < 0.45; i++) sim.tick(1 / 60)
    assert.equal(oren.gesture, 'high five')
    assert.equal(simon.gesture, 'high five')
    assert.notEqual(pinki.gesture, 'high five')
    assert.ok(oren.progress > 0.44 && oren.progress === simon.progress)
    assert.equal(oren.kiss + simon.kiss, 0)
    assert.ok(!oren.talking && !simon.talking && oren.face * simon.face < 0)
    assert.ok(Math.abs(oren.z - simon.z) < 0.001)
    sim.leave(oren)
    for (const a of [oren, simon]) {
      assert.equal(a.gesture, '')
      assert.equal(a.progress, 0)
      assert.equal(a.meeting, null)
    }
  }
})
test('ordinary visits use all four silent gestures, then return to roaming', () => {
  const sim = stroll(['J', 'E', 'T-rex', 'Gray'], () => 0.47)
  sim.drop(3, 0, -4)
  const moves = new Set()
  for (let i = 0; i < 1800; i++) {
    sim.tick(0.04)
    const guest = sim.actors[3]
    if (guest.gesture) moves.add(guest.gesture)
    if (!guest.meeting) assert.equal(guest.gesture, '')
  }
  assert.deepEqual(moves, new Set(['wave', 'clap', 'dance', 'cheer']))
})
test('a grab interrupts both sides of a chat and a dropped dinosaur follows E', () => {
  const sim = stroll(['J', 'E', 'T-rex', 'Oren'], () => 0.2)
  sim.drop(3, 1.25, -4.26)
  for (let t = 0; t < 90; t++) sim.tick(0.04)
  const guest = sim.actors[3]
  assert.ok(guest.meeting)
  sim.leave(guest)
  guest.held = true
  assert.ok(sim.actors.every((a) => !a.meeting && !a.talking))
  const before = guest.x
  sim.drop(2, 2.6, -4.75)
  for (let t = 0; t < 300; t++) sim.tick(0.04)
  assert.equal(guest.x, before)
  const [, e, rex] = sim.actors
  assert.ok(Math.hypot(e.x - rex.x, e.z - rex.z) < 0.87)
})

test('visitor follows the shared path without choosing new goals or moving a held character', () => {
  const cast = stroll(['J', 'E', 'T-rex'], () => 0.5)
  const a = cast.actors[0]
  Object.assign(a, { x: 0, z: -4, goal: { x: 0.06, z: -4 }, speed: 0.6 })
  cast.follow(0.05)
  assert.equal(a.x, 0.03)
  a.held = true
  cast.follow(0.05)
  assert.equal(a.x, 0.03)
  a.held = false
  cast.follow(0.1)
  assert.equal(a.x, 0.06)
  assert.equal(a.step, 1.08)
  Object.assign(a.motion, { vx: 1, vy: 2 })
  cast.follow(0.05)
  assert.ok(a.motion.height > 0 && a.x > 0.06)
})
