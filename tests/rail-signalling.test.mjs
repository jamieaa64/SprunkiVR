import test from 'node:test'
import assert from 'node:assert/strict'
import { handling, perMph, stopDistance } from '../src/arcade/rail-engines.mjs'
import { fork, network, service } from '../src/arcade/valley.mjs'
import { approach, branchAspect, cabAspect, movePoints } from '../src/arcade/rail-signalling.mjs'

test('every line clears only with closed doors and gives caution before the 25 mph restriction', () => {
  for (const trip of Object.values(network())) {
    assert.equal(cabAspect(trip), 'red')
    trip.action('doors')
    for (let i = 0; i < 60; i++) trip.update(0.1)
    assert.equal(trip.stage, 'boarded')
    trip.action('doors')
    assert.equal(cabAspect(trip), 'red')
    for (let i = 0; i < 8; i++) trip.update(0.1)
    assert.equal(cabAspect(trip), 'green')
    trip.action('doors')
    assert.equal(cabAspect(trip), 'red')
    trip.action('pilot')
    const guest = service(0, 'express', trip.line)
    let warned = false
    for (let i = 0; i < 5000 && trip.leg === 0; i++) {
      trip.update(0.05)
      guest.follow(trip.frame())
      assert.equal(cabAspect(guest), cabAspect(trip))
      if (trip.stage !== 'running') continue
      const warning = trip.distance >= trip.line.span - approach(trip.line.span)
      if (warning && !warned) {
        assert.equal(trip.limit, trip.line.limit)
        warned = true
      }
      assert.equal(cabAspect(trip), warning ? 'amber' : 'green')
    }
    assert.ok(warned)
    assert.equal(trip.leg, 1)
    assert.equal(cabAspect(trip), 'red')
  }
})

test('route trains can slow from full speed after the warning with time to react', () => {
  for (const [line, design] of [['valley', 'express'], ['distance', 'pacific'], ['distance', 'swift'], ['seaside', 'coast']]) {
    const { mph, brake } = handling(design)
    const speed = mph * perMph
    const distance = speed * 1.25 + stopDistance(speed, brake) - stopDistance(25 * perMph, brake)
    assert.ok(approach(network()[line].line.span) - 100 >= distance)
  }
})

test('both routes stay red while the points move, including a reversal mid-throw', () => {
  const trip = service()
  const lamps = position => [-1, 1].map(side => branchAspect(position, trip.route, side))
  assert.deepEqual(lamps(-1), ['green', 'red'])
  trip.action('village')
  let position = movePoints(-1, trip, 0.18)
  assert.ok(position > -1 && position < 0)
  assert.deepEqual(lamps(position), ['red', 'red'])
  trip.action('tunnel')
  position = movePoints(position, trip, 0.2)
  assert.equal(position, -1)
  assert.deepEqual(lamps(position), ['green', 'red'])
  trip.action('village')
  for (let i = 0; i < 45; i++) position = movePoints(position, trip, 0.01)
  assert.deepEqual(lamps(position), ['red', 'green'])
})

test('a late host frame seats both turnouts immediately and the guest follows the locked path', () => {
  const host = service(), guest = service()
  host.action('village')
  host.action('pilot')
  for (let i = 0; i < 1200 && host.distance < fork; i++) host.update(0.05)
  assert.ok(host.distance >= fork)
  host.action('tunnel')
  guest.follow(host.frame())
  assert.equal(movePoints(-1, guest, 0), 1)
  assert.equal(branchAspect(guest.route, guest.route, -1), 'red')
})
