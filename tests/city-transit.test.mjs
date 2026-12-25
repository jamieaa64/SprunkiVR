import assert from 'node:assert/strict'
import test from 'node:test'
import { town, index } from '../src/arcade/town.mjs'
import { prices } from '../src/arcade/districts.mjs'
import { packTown, unpackTown } from '../src/social/saves.mjs'

const south = index(6, 8)
const north = index(8, 2)
const run = (city, seconds) => {
  for (let tick = 0; tick < Math.round(seconds * 60); tick++) city.step(1 / 60)
}

test('starter commuters form a line, board separate carriages and walk away at the next stop', () => {
  const city = town()
  const [train] = city.units
  const [first, second] = city.workers
  assert.equal(city.platformSide(south), 1)
  assert.equal(city.platformSide(north), 3)
  run(city, 3)
  assert.equal(city.queueSize(south), 2)
  assert.ok(first.queue === south && second.queue === south)
  assert.ok(!first.walking && !second.walking && first.x !== second.x)
  run(city, 1)
  assert.ok(train.dwell > 0)
  assert.equal(first.ride, train)
  assert.equal(first.seat, 1)
  assert.equal(city.queueSize(south), 1)
  assert.equal(second.ride, null)
  run(city, 1)
  assert.equal(second.ride, train)
  assert.equal(second.seat, 2)
  assert.equal(city.queueSize(south), 0)
  run(city, 2)
  assert.ok(first.x > second.x && first.x < city.travel(train).x)
  run(city, 12)
  assert.equal(train.at, index(8, 1))
  for (const rider of [first, second]) {
    assert.equal(rider.ride, null)
    assert.ok(Math.hypot(rider.x - 8, rider.z - 2) < 0.8)
    assert.ok(rider.goal >= 0 && rider.goal !== north)
  }
})

test('dragging onto a carriage leaves the driver free and rejects occupied or invalid seats', () => {
  const city = town()
  const [train, car] = city.units
  run(city, 0.2)
  assert.ok(city.pick(0) && city.settle(0, -1, train, 2))
  assert.ok(city.pick(1))
  for (const seat of [-1, 2, 3, 2.5]) assert.equal(city.settle(1, -1, train, seat), false)
  assert.equal(city.settle(1, -1, car, 1), false)
  assert.ok(city.settle(1, -1, train))
  assert.ok(city.pick(2) && city.settle(2, -1, train, 1))
  run(city, 0.8)
  assert.deepEqual(
    city.workers.slice(0, 3).map((w) => w.seat),
    [2, 0, 1],
  )
  assert.ok(city.pick(0))
  assert.equal(city.workers[0].ride, null)
  assert.equal(city.workers[1].ride, train)
  assert.ok(city.paint(train.at, 'erase'))
  assert.ok(city.workers.every((w) => !w.ride && w.seat === 0))
})

test('visitors reserve real seats, free them on pickup and leave on the next arrival', () => {
  const city = town()
  const [train, car] = city.units
  run(city, 0.2)
  assert.equal(city.boardVisitor(car, 0), undefined)
  const cab = city.boardVisitor(train, 0)
  const coach = city.boardVisitor(train, 1)
  assert.equal(city.boardVisitor(train, 1), undefined)
  assert.ok(city.pick(2))
  assert.equal(city.settle(2, -1, train, 0), false)
  coach.leave()
  assert.ok(city.settle(2, -1, train, 1))
  assert.equal(city.boardVisitor(train, 1), undefined)
  run(city, 3.2)
  assert.equal(cab.ride, null)
  assert.deepEqual(cab.exitSpot, { x: 6, z: 8.24 })
  assert.equal(coach.exitSpot, null)
  // Board during the stop. Waiting commuters must leave this seat alone.
  const next = city.boardVisitor(train, 2)
  const nextCab = city.boardVisitor(train, 0)
  run(city, 12.5)
  assert.equal(next.ride, train)
  assert.equal(nextCab.ride, train)
  assert.ok(city.workers.every((w) => w.ride !== train || w.seat === 1))
  run(city, 3)
  for (const passenger of [next, nextCab]) {
    assert.equal(passenger.ride, null)
    assert.equal(passenger.exitSpot.z, 1.76)
  }
  assert.notEqual(next.exitSpot.x, nextCab.exitSpot.x)
})

test('removing a coach or engine frees its visitor even without a station', () => {
  const city = town()
  const [train] = city.units
  run(city, 0.2)
  const cab = city.boardVisitor(train, 0)
  const coach = city.boardVisitor(train, 2)
  assert.ok(city.paint(train.history[1], 'erase'))
  assert.equal(coach.ride, null)
  assert.equal(coach.exitSpot, null)
  assert.equal(cab.ride, train)
  assert.ok(city.paint(train.at, 'erase'))
  assert.equal(cab.ride, null)
  assert.equal(city.boardVisitor(train, 0), undefined)
})

test('stations require a rail and close their queues on disconnection or demolition', () => {
  const city = town()
  const cash = city.money
  assert.equal(city.paint(index(7, 4), 'station'), false)
  assert.match(city.reason, /beside a rail/)
  assert.equal(city.money, cash)
  run(city, 1)
  assert.equal(city.queueSize(south), 2)
  assert.ok(city.paint(index(6, 9), 'erase'))
  assert.equal(city.platformSide(south), -1)
  assert.equal(city.queueSize(south), 0)
  assert.ok(city.workers.every((w) => w.queue !== south))
  assert.ok(city.paint(south, 'erase'))
  assert.ok(city.paint(index(6, 9), 'track'))
  assert.ok(city.paint(south, 'station'))
  assert.equal(city.money, cash - prices.station - prices.track)
  run(city, 15)
  assert.equal(city.cells[south].progress, 1)
  const saved = unpackTown(packTown(city.save()))
  assert.ok(saved)
  const copy = town(saved)
  assert.equal(copy.cells[south].type, 'station')
  assert.equal(copy.platformSide(south), 1)
  run(copy, 1)
  assert.ok(copy.queueSize(south) > 0)
  assert.ok(copy.paint(south, 'erase'))
  assert.equal(copy.queueSize(south), 0)
  assert.ok(copy.workers.every((w) => w.queue !== south))
})

test('a stranded engine does not call commuters away from their routines', () => {
  const city = town()
  assert.ok(city.paint(index(1, 9), 'erase'))
  assert.ok(city.paint(index(3, 9), 'erase'))
  run(city, 3)
  assert.ok(city.workers.every((w) => w.queue < 0 && !w.ride))
  assert.equal(city.platformSide(south), 1)
  assert.ok(city.paint(index(3, 9), 'track'))
  run(city, 8)
  assert.ok(city.workers.some((w) => w.queue >= 0 || w.ride))
})

test('the Jobs brush adds pizza workplaces without reclassifying older shops', () => {
  const city = town()
  const pizza = index(3, 6)
  assert.equal(city.cells[pizza].type, 'pizza')
  assert.ok(city.stats.roster.some((entry) => entry.job === pizza))
  assert.ok(city.paint(index(3, 3), 'shop'))
  assert.equal(city.cells[index(3, 3)].type, 'pizza')
  run(city, 12)
  assert.equal(city.stats.jobs, 12)
  const saved = city.save()
  saved.plots[pizza].type = 'shop'
  const loaded = town(unpackTown(packTown(saved)))
  assert.equal(loaded.cells[pizza].type, 'shop')
  assert.equal(loaded.cells[index(3, 3)].type, 'pizza')
})
