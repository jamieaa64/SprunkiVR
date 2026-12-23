import assert from 'node:assert/strict'
import test from 'node:test'
import { career } from '../src/arcade/rail-career.mjs'
import { inspection } from '../src/arcade/rail-inspection.mjs'
import { service, metres } from '../src/arcade/valley.mjs'

function advance(trip, stage) {
  for (let i = 0; i < 6000 && trip.stage !== stage; i++) trip.update(0.05)
  assert.equal(trip.stage, stage)
}

test('only one walking inspector aboard the first coach can take the kit', () => {
  const duty = inspection()
  assert.ok(!duty.take(2, false, true, 0))
  assert.ok(!duty.take(2, true, true, 1))
  assert.ok(!duty.take(2, true, false, 0))
  assert.ok(duty.take(1, true, true, 0))
  assert.ok(!duty.take(2, true, true, 0))
  duty.release(2)
  assert.equal(duty.owner, 1)
  for (let i = 0; i < 260; i++) assert.ok(!duty.doors(2))
  assert.equal(duty.bell, 4)
  assert.ok(duty.doors(1))
  duty.release(1)
  assert.ok(duty.doors(2))
})

test('Auto waits for the inspector at both ends and runners wait for open doors', () => {
  for (const run of [undefined, career()]) {
    const trip = service()
    if (run) trip.useCareer(run)
    trip.action('pilot')
    trip.duty.take(1, true, true, 0)
    for (let i = 0; i < 100; i++) trip.update(0.05)
    assert.equal(trip.stage, 'waiting')
    trip.action('doors')
    advance(trip, 'boarded')
    for (let i = 0; i < 100; i++) trip.update(0.05)
    assert.equal(trip.stage, 'boarded')
    trip.action('doors')
    advance(trip, 'arrived')
    for (let i = 0; i < 100; i++) trip.update(0.05)
    assert.equal(trip.stage, 'arrived')
    assert.equal(trip.duty.runners, 0)
    trip.action('doors')
    assert.equal(trip.duty.runners, 0)
    advance(trip, 'leaving')
    assert.equal(trip.speed, 0)
    assert.equal(trip.door, 1)
    assert.equal(trip.duty.runners, 1)
    assert.ok(!trip.duty.punch(1, 0, 'leaving', 1.8))
    assert.ok(trip.duty.punch(1, 0, 'leaving', 0.8))
    advance(trip, 'boarding')
    assert.equal(trip.duty.runners, 0)
    assert.equal(trip.duty.checked, 0)
    trip.duty.release(1)
    advance(trip, 'running')
    assert.equal(trip.duty.runners, 0)
  }
})

test('punched tickets survive job swaps and transfers, replacement riders get fresh tickets', () => {
  const trip = service(), run = career()
  trip.useCareer(run)
  const duty = trip.duty
  trip.action('pilot')
  advance(trip, 'running')
  duty.take(2, true, true, 0)
  assert.ok(!duty.punch(1, 0, 'running', 0))
  assert.ok(!duty.punch(2, 0, 'boarding', 0))
  assert.ok(!duty.punch(2, 12, 'running', 0))
  assert.ok(duty.punch(2, 0, 'running', 0))
  assert.ok(duty.punch(2, 1, 'running', 0))
  duty.release(2)
  duty.take(1, true, true, 0)
  assert.ok(!duty.punch(1, 0, 'running', 0))
  advance(trip, 'arrived')
  trip.action('doors')
  advance(trip, 'leaving')
  assert.equal(duty.runners, 0)
  advance(trip, 'boarding')
  assert.equal(duty.checked, 2)
  advance(trip, 'boarded')
  assert.equal(duty.checked, 2)
  assert.ok(trip.visit(0, true))
  assert.equal(duty.owner, 0)
  assert.equal(duty.checked, 0)
})

test('ordinary brake prediction agrees with a manual stop after a carriage upgrade', () => {
  for (const trailer of [0, 1]) {
    const trip = service(500), run = career()
    if (trailer) run.buy(3, trip)
    trip.useCareer(run)
    trip.action('doors')
    advance(trip, 'boarded')
    trip.action('doors')
    advance(trip, 'ready')
    for (let i = 0; i < 20000 && (trip.guide ?? Infinity) > 2; i++) trip.update(1 / 90, -0.45)
    assert.ok(Math.abs(trip.stopMargin) <= 1.5)
    const start = trip.travel
    const remaining = (trip.line.span - trip.distance) * metres
    for (let i = 0; i < 2000 && trip.stage === 'running'; i++) trip.update(1 / 90, 0.5)
    assert.equal(trip.stage, 'arrived')
    assert.ok(Math.abs((trip.travel - start) * metres - remaining) < 2)
    assert.ok(run.rewards & 2)
  }
})
