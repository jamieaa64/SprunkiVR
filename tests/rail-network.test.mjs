import test from 'node:test'
import assert from 'node:assert/strict'
import { network } from '../src/arcade/valley.mjs'
import { landing, level, onSteps, rear, stairX, startWalk, walk, walkable } from '../src/arcade/rail-walk.mjs'

test('the Tube serves all five stations and shares fares with the parked Valley train', () => {
  const { valley, underground: tube } = network(50)
  valley.action('doors')
  for (let i = 0; i < 150; i++) valley.update(0.05)
  assert.equal(valley.stage, 'boarded')
  assert.equal(tube.stage, 'waiting')
  assert.equal(tube.money, 70)
  tube.action('pilot')
  const calls = [], limits = new Set()
  for (let i = 0; i < 16000 && tube.leg < 8; i++) {
    const before = tube.leg
    tube.update(0.05)
    assert.equal(tube.split, false)
    assert.equal(tube.junction, false)
    limits.add(tube.limit)
    if (tube.leg !== before) calls.push(tube.line.stations[tube.station])
  }
  assert.deepEqual(calls, ['Museum', 'Old Town', 'Deep End', 'Crystal Caverns',
    'Deep End', 'Old Town', 'Museum', 'Sprunki Central'])
  assert.deepEqual([...limits], [25, 35])
  assert.equal(tube.terminus, 4)
  assert.equal(valley.money, 830)
  assert.equal(tube.spend(250), true)
  assert.equal(valley.money, 580)
  for (let i = 0; i < 200; i++) valley.update(0.05, 0, false)
  assert.equal(valley.money, 580)
  assert.equal(valley.stage, 'boarded')
  assert.equal(valley.automatic, false)
  assert.equal(valley.door, 1)
})

test('only Central has a passage, at the first coach above and last coach below', () => {
  for (const below of [false, true]) {
    const z = below ? rear : 0
    const p = startWalk(z)
    walk(p, 8, 0, false)
    assert.ok(p.x <= 6.12)
    assert.equal(walkable(6.8, rear - z, false, true, below), false)
    walk(p, stairX - p.x, 0, false, true, below)
    assert.ok(Math.abs(p.x - stairX) < 0.01)
    assert.equal(onSteps(p), false)
    walk(p, 0, below ? -4 : 4, false, true, below)
    assert.equal(onSteps(p), true)
    walk(p, 8, 0, false, true, below)
    assert.ok(p.x <= 10)
    walk(p, -8, 0, false, true, below)
    assert.ok(p.x >= 7.4)
  }
  assert.equal(level(landing), 0)
  assert.equal(level(rear / 2), 0.5)
  assert.equal(level(rear - landing), 1)
})
