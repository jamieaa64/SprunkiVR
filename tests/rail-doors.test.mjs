import test from 'node:test'
import assert from 'node:assert/strict'
import { service } from '../src/arcade/valley.mjs'
import { career } from '../src/arcade/rail-career.mjs'

function tick(train, seconds, axis = -1) {
  for (let i = 0; i < Math.round(seconds * 20); i++) train.update(0.05, axis)
}

function press(train, count) {
  for (let i = 0; i < count; i++) {
    train.action('doors')
    tick(train, 0.15)
  }
}

function depart(train) {
  train.action('doors')
  tick(train, 7)
  assert.equal(train.stage, 'boarded')
  assert.equal(train.speed, 0)
  assert.equal(train.platformOpen, true)
  train.action('doors')
  assert.equal(train.platformOpen, false)
  tick(train, 2)
  assert.equal(train.stage, 'running')
  assert.ok(train.speed > 0)
}

test('Running door animation cannot start a transfer or let either player off', () => {
  const train = service(), guest = service()
  const run = career()
  run.resetTrip(0)
  train.useCareer(run)
  depart(train)
  const saved = structuredClone(run.frame(train.money))
  press(train, 7)
  tick(train, 1)
  press(train, 7)
  assert.equal(train.door, 0)
  press(train, 1)
  assert.ok(train.door > 0 && train.door < 1)
  tick(train, 1)
  guest.follow(train.frame())
  for (const trip of [train, guest]) {
    assert.equal(trip.door, 1)
    assert.equal(trip.platformOpen, false)
    assert.equal(trip.stage, 'running')
  }
  const start = train.distance
  tick(train, 6)
  assert.ok(train.distance > start)
  assert.equal(train.door, 0)
  assert.deepEqual(run.frame(train.money), saved)
})

test('Closing, stopping and changing stations end the animation and reset taps', () => {
  const train = service()
  depart(train)
  press(train, 8)
  tick(train, 2)
  train.action('doors')
  tick(train, 1)
  assert.equal(train.door, 0)
  press(train, 8)
  tick(train, 5, 1)
  assert.equal(train.speed, 0)
  assert.equal(train.door, 0)
  for (let i = 0; i < 12; i++) train.action('doors')
  tick(train, 1)
  assert.equal(train.door, 0)
  press(train, 8)
  tick(train, 1)
  assert.equal(train.door, 1)
  assert.ok(train.visit(1, true))
  assert.equal(train.door, 0)
  depart(train)
  assert.equal(train.door, 0)
})
