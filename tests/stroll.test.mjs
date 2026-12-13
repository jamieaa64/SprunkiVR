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
