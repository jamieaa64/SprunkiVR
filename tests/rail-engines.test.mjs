import assert from 'node:assert/strict'
import test from 'node:test'
import { fleet } from '../src/arcade/railway.mjs'
import { handling, perMph, stopDistance } from '../src/arcade/rail-engines.mjs'
import { service, span } from '../src/arcade/valley.mjs'

function ready(style) {
  const train = service(0, style)
  train.action('doors')
  for (let i = 0; i < 120; i++) train.update(0.05)
  train.action('doors')
  for (let i = 0; i < 20; i++) train.update(0.05)
  assert.equal(train.stage, 'ready')
  return train
}

test('all eight engines have distinct performance and the advertised braking distance', () => {
  const specifications = new Set()
  for (const [id] of fleet) {
    const engine = handling(id)
    const train = ready(id)
    train.update(0.05, -1)
    assert.equal(train.speed, 0.05 * engine.pull)
    for (let i = 0; i < 500; i++) train.update(0.05, -1)
    assert.equal(train.mph, engine.mph)
    specifications.add(train.mph)
    const top = train.speed
    train.update(0.05)
    assert.equal(train.speed, top - 0.05 * engine.coast)
    const start = train.distance
    const stop = stopDistance(train.speed, engine.brake)
    for (let i = 0; i < 1500 && train.speed; i++) train.update(0.01, 1)
    assert.equal(train.speed, 0)
    assert.ok(Math.abs(train.distance - start - stop) < 0.1, id)
  }
  assert.equal(specifications.size, fleet.length)
})

test('every engine can make a full return service, obey the boards and maintain wheel travel through stops', () => {
  for (const [id] of fleet) for (const dt of [0.05, 1 / 90]) {
    const train = service(0, id)
    train.action('pilot')
    for (let t = 0; t < 1000 && train.leg < 8; t += dt) {
      const before = train.travel
      train.update(dt)
      assert.ok(train.speed <= Math.min(handling(id).mph, train.limit) * perMph + 0.001, id)
      assert.ok(train.travel >= before && train.travel - before < 1, id)
    }
    assert.equal(train.leg, 8, id)
    assert.equal(train.money, 760, id)
    assert.ok(Math.abs(train.travel - span * 8) < 0.001)
  }
})

test('a change at speed preserves momentum and a missed stop still lets the driver reverse to dock', () => {
  const train = ready('mono')
  for (let i = 0; i < 260; i++) train.update(0.05, -1)
  const top = train.speed
  train.setEngine('wood')
  train.update(0.05, -1)
  assert.ok(train.speed < top && train.speed > top - 0.1)
  let warning = false
  for (let i = 0; i < 2000 && train.speed; i++) {
    if (train.braking === 'Stop') warning = true
    train.update(0.05, -1)
  }
  assert.ok(warning && train.dock && train.travel > span)
  const over = train.travel
  train.action('dock')
  train.update(0.05)
  assert.ok(train.travel < over)
  for (let i = 0; i < 300; i++) train.update(0.05)
  assert.equal(train.leg, 1)
  assert.ok(Math.abs(train.travel - span) < 0.001)
})
