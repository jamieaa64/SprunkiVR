import test from 'node:test'
import assert from 'node:assert/strict'
import { career, careerOrder, driverRank, validCareer, validRun } from '../src/arcade/rail-career.mjs'
import { perMph } from '../src/arcade/rail-engines.mjs'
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

test('acceleration and top speed have independent prices, levels and effects', () => {
  const { run, train } = start(200)
  const base = run.engine
  const price = run.price(2)
  assert.ok(run.buy(0, train))
  const quicker = run.engine
  assert.ok(quicker.pull > base.pull)
  assert.equal(quicker.mph, base.mph)
  assert.equal(run.price(2), price)
  const acceleration = run.price(0)
  assert.ok(run.buy(2, train))
  assert.equal(run.engine.pull, quicker.pull)
  assert.equal(run.engine.mph, base.mph + 5)
  assert.equal(run.price(0), acceleration)
})

test('a goal tracks one purchase on the right train even while parked', () => {
  const { train, run } = start(2000)
  const part = [8, 0, 0], trainGoal = [5, -1, 0]
  assert.equal(run.goalPrice(trainGoal), 700)
  assert.equal(run.goalPrice([5, 0, 0]), 0)
  assert.ok(run.select(5, train))
  assert.equal(run.goalPrice(trainGoal), 0)
  assert.equal(run.goalPrice(part), 45)
  assert.ok(run.buy(0, train))
  assert.equal(run.goalPrice(part), 45)
  assert.ok(run.select(8, train))
  assert.ok(run.buy(0, train))
  assert.equal(run.goalPrice(part), 0)
  assert.equal(run.goalPrice([8, 0, 1]), 90)
})

test('the first extra carriage can earn the full train bonus without buying luxury', () => {
  const { train, run } = start(100)
  assert.ok(run.buy(3, train))
  run.resetTrip(2)
  assert.equal(run.count, 8)
  run.settle(3, true)
  assert.ok(run.rewards & 8)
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


test('the whole catalogue is available to save for and prices stay fixed across purchases', () => {
  const { run, train } = start(2500)
  assert.deepEqual(careerOrder.map(id => run.cost(id)), [0, 150, 250, 325, 400, 550, 700, 850, 1000, 1250, 1450, 1750, 750, 950, 820, 1600])
  assert.equal(run.forLine('underground'), undefined)
  assert.equal(run.select(4, train), true)
  assert.equal(train.money, 1250)
  assert.equal(run.line, 'skyrail')
  assert.equal(run.price(3), 150)
  assert.equal(run.cost(5), 700)
  assert.equal(run.select(5, train), true)
  assert.equal(run.price(3), 130)
  assert.equal(run.select(6, train), false)
  assert.equal(run.select(-1, train), false)
  assert.equal(run.select(5, train), false)
  assert.equal(train.money, 550)
  assert.equal(run.forLine('underground'), 5)
  assert.equal(run.select(8, train), true)
  assert.equal(train.money, 550)
  assert.equal(run.price(3), 100)
  assert.equal(run.forLine('skyrail'), 4)
})

test('Electric has its own permanent slot and leaves the starter intact', () => {
  const { run, train } = start(370)
  assert.equal(run.style, 8)
  assert.equal(run.engine.mph, 30)
  assert.ok(run.buy(0, train))
  assert.ok(run.select(9, train))
  assert.equal(train.money, 0)
  const restored = career(run.save(0))
  assert.equal(restored.style, 9)
  assert.equal(restored.engine.mph, 46)
  assert.equal(restored.levels[0], 0)
  assert.ok(restored.select(8, train))
  assert.equal(restored.levels[0], 1)
})

test('legacy upgrades stay with the Valley Local, including after reload and changing back', () => {
  const run = career([2000, 42, [1, 2, 3, 1, 1, 1, 1], 4, 2])
  const train = network(run.balance).valley
  assert.ok(run.select(6, train))
  assert.equal(run.paint, 0)
  assert.equal(run.horn, 0)
  assert.equal(run.stars, 1)
  assert.ok(run.buy(4, train))
  const save = run.save(train.money)
  const copy = career(save)
  assert.equal(copy.total, 42)
  assert.equal(copy.style, 6)
  assert.equal(copy.stars, 2)
  assert.ok(copy.select(8, train))
  assert.equal(copy.paint, 4)
  assert.equal(copy.horn, 2)
  assert.equal(copy.capacity, 8)
  assert.equal(copy.engine.mph, 45)
  assert.ok(copy.buy(4, train))
  assert.equal(copy.preview(6).stars, 2)
  assert.equal(save[6][0][1][4], 1)
  for (const bad of [[], [save[6][0], save[6][0]], [save[6][0].with(0, 9)], [save[6][0].with(3, -1)]])
    assert.equal(validCareer(save.with(6, bad)), false)
})

test('driver badges count actual deliveries and survive reload and train changes', () => {
  const { run, train } = start(900)
  assert.equal(driverRank(run.total).goal, 10)
  run.total = 9
  run.settle(1, false)
  assert.equal(driverRank(run.total).title, 'Trainee')
  run.settle(2, true)
  assert.equal(driverRank(run.total).title, 'Driver')
  assert.ok(run.select(5, train))
  assert.equal(driverRank(career(run.save(train.money)).total).goal, 50)
  assert.equal(driverRank(1000).title, 'Rail legend')
  assert.equal(driverRank(999999).goal, undefined)
})

test('each train has its own ceiling and the workshop previews actual handling', () => {
  const { train, run } = start(999999)
  for (const id of careerOrder) {
    if (id !== run.style) assert.ok(run.select(id, train))
    const forecast = run.preview(id)
    for (let i = 0; i < 3; i++) {
      const limit = run.limit(i)
      for (let n = 0; n < limit; n++) {
        const next = run.nextEngine(i)
        assert.ok(run.buy(i, train))
        assert.deepEqual(run.engine, next)
      }
      const balance = train.money
      assert.equal(run.price(i), 0)
      assert.equal(run.buy(i, train), false)
      assert.equal(train.money, balance)
      const save = run.save(balance)
      assert.ok(validCareer(save))
      assert.equal(validCareer(save.with(2, save[2].with(i, limit + 1))), false)
    }
    assert.equal(run.engine.mph, forecast.maxMph)
  }
  assert.equal(run.preview(8).mph, 45)
  assert.equal(run.preview(1).mph, 88)
  const copy = career(run.save(train.money))
  assert.ok(copy.select(1, train))
  assert.equal(copy.engine.mph, 88)
  assert.ok(copy.select(5, train))
  assert.equal(copy.levels[1], 7)
})

test('every upgraded train carries passengers on its own line and only sends valid host frames', () => {
  const run = career()
  run.unlock()
  const lines = network()
  const pose = [0, 0, 0, 'walk', false]
  for (const id of careerOrder) {
    if (run.style !== id) assert.ok(run.select(id, lines.valley))
    const trip = lines[run.line]
    trip.useCareer(run)
    trip.visit(0, true)
    assert.equal(run.cars, 3)
    assert.equal(run.capacity, [0, 2, 10, 11, 15].includes(id) ? 8 : 12)
    assert.equal(run.price(3), 0)
    const before = trip.money
    const route = run.line === 'valley' ? false : run.line === 'underground' ? true : run.line
    const frame = [route, 0, pose, pose, id, run.paint, true, 0, trip.frame(), [id, run.mask, 1], false, run.frame(before)]
    assert.ok(railMessage('frame', frame, true))
    const atSpeed = mph => frame.with(8, frame[8].with(3, mph * perMph))
    assert.ok(railMessage('frame', atSpeed(run.engine.mph), true))
    assert.equal(railMessage('frame', atSpeed(128), true), false)
    for (const line of ['valley', 'seaside', 'distance']) {
      assert.equal(run.forLine(line), id)
      assert.ok(railMessage('frame', frame.with(0, line === 'valley' ? false : line), true))
    }
    assert.equal(railMessage('frame', frame.with(0, route === true ? 'metro' : true), true), false)
    assert.equal(railMessage('frame', frame.with(9, [id, 256, 1]), true), false)
    const guest = career()
    guest.follow(frame[11])
    assert.deepEqual(guest.save(before), run.save(before))
    trip.action('pilot')
    for (let i = 0; i < 5000 && trip.money === before; i++) trip.update(0.05)
    assert.equal(trip.station, 1)
    assert.ok(trip.money > before)
  }
})
