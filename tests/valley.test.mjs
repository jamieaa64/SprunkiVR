import test from 'node:test'
import assert from 'node:assert/strict'
import { atDoor, onPlatform, startWalk, walk, walkable } from '../src/arcade/rail-walk.mjs'
import { cast } from '../src/characters/catalog.mjs'
import { lineup } from '../src/characters/lineup.mjs'
import { branchX, conversations, fork, manifest, merge, service, span } from '../src/arcade/valley.mjs'

function until(train, condition) {
  for (let i = 0; i < 12000; i++) {
    if (condition()) return
    train.update(0.025)
  }
  assert.fail('Train stalled at ' + train.distance + ' in ' + train.stage)
}
function depart(train) {
  train.action('doors')
  until(train, () => train.stage === 'boarding')
  train.action('doors')
  train.action('go')
  assert.equal(train.stage, 'boarding')
  until(train, () => train.stage === 'boarded')
  train.action('go')
  assert.equal(train.speed, 0)
  train.action('doors')
  train.action('go')
  assert.equal(train.stage, 'closing')
  until(train, () => train.stage === 'ready')
  assert.equal(train.door, 0)
  train.action('go')
}

test('passenger parties prefer existing friends, rotate without duplicates and honour mixed casts', () => {
  const parties = manifest(cast, () => 0)
  assert.equal(parties.length, 3)
  assert.equal(new Set(parties.flat()).size, 12)
  assert.deepEqual(parties[0].slice(0, 2).map(i => cast[i].id), ['oren', 'simon'])
  for (const mask of [3, 7]) {
    const mixed = lineup(mask, 0).slice(0, 19)
    for (const party of manifest(mixed, () => 0.5)) {
      assert.equal(new Set(party.map(i => mixed[i].pack)).size, mask === 3 ? 2 : 3)
      assert.ok(party.every(i => i < 19))
    }
  }
})

test('a dance gets a delayed clap from a nearby passenger in the same place', () => {
  const chat = conversations(() => 0.6)
  const actors = ['exit', 'seat', 'seat', 'seat'].map((place, i) =>
    ({ place, x: i === 3 ? 9 : i, z: 0, time: 0, move: '' }))
  chat(0.4, actors)
  assert.deepEqual(actors.map(a => a.move), ['', 'clap', 'dance', ''])
  assert.equal(actors[2].partner, actors[1])
  assert.equal(actors[1].partner, actors[2])
  assert.ok(actors[1].time > actors[2].time)
  chat(1.9, actors)
  assert.equal(actors[2].move, '')
  assert.equal(actors[1].move, 'clap')
})

test('the fork locks until the next platform and both routes join the same track', () => {
  const train = service()
  depart(train)
  train.action('village')
  until(train, () => train.distance > fork)
  train.action('tunnel')
  assert.equal(train.route, 1)
  for (const route of [1, -1]) {
    assert.equal(branchX(fork, route), 0)
    assert.equal(branchX(merge, route), 0)
    assert.equal(branchX((fork + merge) / 2, route), route * 10)
  }
})

test('a missed stop still allows docking and alighting before the next boarding', () => {
  const train = service()
  for (let leg = 1; leg <= 3; leg++) {
    depart(train)
    train.action('doors')
    assert.equal(train.stage, 'running')
    until(train, () => train.distance > span && !train.speed)
    assert.equal(train.dock, true)
    train.action('dock')
    until(train, () => train.stage === 'arrived')
    assert.equal(train.money, leg * 70)
    assert.equal(train.leg, leg)
    assert.equal(train.distance, 0)
    train.action('doors')
    until(train, () => train.stage === 'leaving')
    train.action('go')
    assert.equal(train.speed, 0)
    assert.equal(train.stage, 'leaving')
  }
})

test('early docking keeps the speed bonus, a precise manual stop adds a bonus once', () => {
  for (const short of [12, 0]) {
    const train = service()
    depart(train)
    until(train, () => train.speed >= 7)
    train.action('go')
    const speed = train.speed
    train.update(0.05)
    assert.ok(train.speed < speed && train.speed > 0)
    while (train.distance + train.speed ** 2 / 4.2 < span - short) {
      if ((train.speed < 6 && !train.power) || (train.speed >= 7 && train.power)) train.action('go')
      train.update(0.025)
    }
    train.action('brake')
    until(train, () => !train.speed)
    if (short) {
      assert.ok(train.distance < span && train.dock)
      train.action('dock')
      until(train, () => train.stage === 'arrived')
    }
    train.action('dock')
    assert.equal(train.money, short ? 95 : 195)
  }
})

test('letting go of the thumbstick coasts even after a latched Go tap', () => {
  const train = service()
  depart(train)
  train.update(0.05, -1)
  assert.ok(train.speed > 0)
  const before = train.speed
  train.update(0.05, 0)
  assert.ok(train.speed < before && train.speed > 0)
})

test('walking respects platform edges, furniture and the one open threshold even with large steps', () => {
  const p = startWalk()
  walk(p, -20, 0, false)
  assert.ok(onPlatform(p) && p.x < 1.55)
  walk(p, 0, 25, true)
  assert.ok(p.z <= 8.55 && p.z > 8.45)
  walk(p, -20, 0, true)
  assert.ok(onPlatform(p))
  walk(p, 12, 0, true)
  assert.ok(p.x <= 4.65)
  assert.equal(walkable(3.45, 6.3, true), false)
  walk(p, 0, -25, true)
  assert.ok(p.z >= -7.72 && p.z < -7.6)
  Object.assign(p, { x: 1.5, z: 0 })
  walk(p, -0.5, 0, true)
  assert.ok(atDoor(p))
  walk(p, 0, 3, true)
  assert.ok(p.z <= 0.39)
  walk(p, -1, 0, true)
  assert.ok(!atDoor(p) && !onPlatform(p))
  walk(p, 12, 0, false)
  assert.ok(p.x <= 0.73)
  walk(p, 3, 0, true)
  assert.ok(onPlatform(p))
})

test('the aisle stops at the cab, seats, side walls and rear of the carriage', () => {
  const p = { x: 0, z: 0 }
  walk(p, 0, -5, true)
  assert.ok(p.z >= -2.02 && p.z < -1.95)
  walk(p, 7, 0, true)
  assert.ok(p.x <= 0.25)
  walk(p, 0, 9, false)
  assert.ok(p.z <= 3.68 && p.z > 3.6)
  walk(p, -7, 0, false)
  assert.ok(p.x >= -0.25)
  assert.equal(walkable(-0.81, 0, true), false)
})

test('autopilot waits for a clear doorway, respects limits and shuttles without manual stop bonuses', () => {
  for (const dt of [0.05, 1 / 90]) {
    const train = service()
    train.action('doors')
    until(train, () => train.stage === 'boarded')
    train.action('pilot')
    for (let i = 0; i < 1000; i++) train.update(dt, 0, false)
    assert.equal(train.door, 1)
    assert.equal(train.distance, 0)
    for (let i = 0; i < 300 / dt && train.leg < 3; i++) {
      train.update(dt)
      assert.ok(train.mph <= train.limit)
      if (train.speed) assert.equal(train.door, 0)
    }
    assert.equal(train.leg, 3)
    assert.equal(train.money, 285)
  }
})

test('reopening at the platform never repeats boarding or pays again', () => {
  const train = service(18)
  train.action('doors')
  until(train, () => train.stage === 'boarded')
  train.action('doors')
  until(train, () => train.stage === 'ready')
  train.action('doors')
  until(train, () => train.stage === 'boarded')
  assert.equal(train.money, 38)
  assert.equal(train.door, 1)
  train.credit(1000000)
  assert.equal(train.money, 999999)
})
