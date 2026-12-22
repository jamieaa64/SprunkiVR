import test from 'node:test'
import assert from 'node:assert/strict'
import { career, validCareer, validRun } from '../src/arcade/rail-career.mjs'
import { network } from '../src/arcade/valley.mjs'
import { spacing, walk } from '../src/arcade/rail-walk.mjs'
import { railMessage } from '../src/social/rail-wire.mjs'

function start(money = 0) {
  const train = network(money).valley
  const run = career()
  train.useCareer(run)
  const until = stage => {
    for (let i = 0; i < 3000 && train.stage !== stage; i++) train.update(0.05)
    assert.equal(train.stage, stage)
  }
  return { train, run, until }
}

test('a ticket pays once after alighting and through passengers keep their seats', () => {
  const { train, run, until } = start()
  assert.equal(run.cars, 1)
  assert.equal(run.capacity, 4)
  assert.equal(run.engine.mph, 30)
  const initial = run.tickets.slice()
  train.action('doors')
  until('boarded')
  train.action('doors')
  until('ready')
  train.action('doors')
  until('boarded')
  assert.equal(train.money, 0)
  train.action('pilot')
  until('arrived')
  assert.equal(train.money, 0)
  until('leaving')
  assert.deepEqual(run.tickets, initial)
  until('boarding')
  assert.equal(run.fares, 5)
  assert.equal(train.money, 20)
  assert.equal(run.total, 1)
  assert.deepEqual(run.tickets.slice(1, 3), initial.slice(1, 3))
  until('running')
  until('boarding')
  assert.equal(run.fares, 10)
  assert.equal(run.total, 2)
  assert.equal(train.money, 60)
  for (let i = 0; i < 6; i++) {
    until('running')
    until('boarding')
    assert.ok(validRun(run.frame(train.money)))
  }
  assert.equal(train.station, 0)
  assert.equal(train.money, 340)
})

test('walking cannot cross a missing gangway or board thin air', () => {
  for (const count of [1, 2, 3]) {
    const p = { x: 0, z: 0 }
    walk(p, 0, 35, true, false, false, count)
    assert.ok(Math.abs(p.z - (count - 1) * spacing - 3.68) < 0.07)
    if (count === 3) continue
    const outside = { x: 3, z: spacing * count }
    walk(outside, -3, 0, true, false, false, count)
    assert.ok(outside.x >= 1.48)
  }
})

test('upgrades charge once per level and real handling, weight and demand change', () => {
  const { train, run } = start(2000)
  const old = run.engine
  assert.ok(run.buy(3, train))
  assert.equal(train.money, 1900)
  assert.equal(run.capacity, 8)
  assert.ok(run.engine.pull < old.pull && run.engine.brake < old.brake)
  const count = run.count
  for (const i of [4, 0, 1, 2]) assert.ok(run.buy(i, train))
  assert.ok(run.count > count)
  assert.ok(run.engine.pull > old.pull && run.engine.brake > old.brake && run.engine.mph > old.mph)
  assert.ok(run.buy(3, train))
  const paid = train.money
  assert.equal(run.buy(3, train), false)
  assert.equal(train.money, paid)
  assert.ok(validCareer(run.save(paid)))
  assert.deepEqual(career(run.save(paid)).engine, run.engine)
  const broke = start(1)
  assert.equal(broke.run.buy(0, broke.train), false)
  assert.equal(broke.train.money, 1)
  assert.equal(broke.run.engine.pull, old.pull)
})

test('unattended travel and map visits never credit the host for a skipped stop', () => {
  const { run, train, until } = start()
  train.action('pilot')
  until('running')
  train.leaveAt(1)
  until('boarding')
  assert.equal(train.money, 0)
  assert.equal(run.total, 0)
  assert.equal(train.visit(5), true)
  assert.equal(train.money, 0)
  assert.equal(run.total, 0)
})

test('only a host sends a consistent career, validated upgrades, tickets and wallet', () => {
  const { run, train } = start(300)
  const pose = [0, 0, 0, 'walk', false]
  const data = [false, 0, pose, pose, 8, 0, true, 0, train.frame(), [8, 258, 1], false, run.frame(train.money)]
  assert.ok(railMessage('frame', data, true))
  assert.equal(railMessage('frame', data, false), false)
  assert.equal(railMessage('action', [false, 0, 'waiting', 'apply'], false), false)
  for (const bad of [data.with(0, 'metro'), data.with(4, 1), data.with(11, run.frame(400)),
    data.with(11, data[11].with(3, [101, 102])), data.with(11, data[11].with(3, [1801])),
    data.with(11, data[11].with(0, run.save(300).with(2, [0, 0, 0, 3, 0, 0, 0])))])
    assert.equal(railMessage('frame', bad, true), false)
})
