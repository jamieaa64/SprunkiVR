import assert from 'node:assert/strict'
import test from 'node:test'
import { callingAt, clock, connection, connectionStage, hasConnection, interchange, passengerService, routes, schedule, scheduledTransfers, serviceId, throughService, validRailClock } from '../src/arcade/rail-timetable.mjs'
import { meeting } from '../src/arcade/rail-meeting.mjs'
import { platformCall } from '../src/arcade/rail-voice.mjs'
import { network } from '../src/arcade/valley.mjs'

test('on every line the service arrives at rest, opens, closes and runs exactly one span', () => {
  for (const line of routes) {
    const { departure, period } = schedule(line, 0)
    const arrival = departure - 12
    const at = seconds => schedule(line, arrival + seconds)
    assert.equal(at(-1).status, 'Arriving')
    assert.equal(at(0).speed, 0)
    assert.equal(at(0).distance, 0)
    assert.equal(at(3).status, 'Alighting')
    assert.equal(at(7).status, 'Boarding')
    assert.equal(at(7).doors, 1)
    assert.equal(at(11).status, 'Closing')
    assert.equal(at(12).doors, 0)
    assert.equal(at(12).departure, departure + period)
    let previous = 0
    for (let tick = 0; tick < period * 20; tick++) {
      const { distance, speed, doors } = at(tick / 20)
      assert.ok(distance >= previous && distance <= line.span)
      if (speed > 0) assert.equal(doors, 0)
      assert.ok(distance - previous <= line.span / (period - 18) / 20 + 1e-8)
      previous = distance
    }
    assert.ok(line.span - previous < 0.01)
    assert.equal(at(period).cycle, at(0).cycle + 1)
  }
  assert.equal(clock(0), '08:00:00')
  assert.equal(clock(57599.99), '23:59:59')
  assert.equal(clock(57600), '00:00:00')
})

test('the first connection changes at Central, catches the Underground and gets off at Museum', () => {
  const first = time => scheduledTransfers(time).find(([line, , , stop]) => line === 0 && stop === 0)
  assert.equal(first(5), undefined)
  const [from, , start] = first(6)
  const link = connection(from, start)
  assert.equal(link.destination, 'Museum')
  assert.equal(link.departure, 25)
  assert.equal(link.arrival, 55)
  assert.equal(first(62), undefined)
  for (const [time, expected] of [[6, 'Changing'], [15, 'Waiting'], [20, 'Boarding'], [25, 'On board'], [55, 'Arrived']])
    assert.equal(connectionStage(from, start, time), expected)
  for (let i = 0; i < 4; i++) {
    for (const t of [0, 7.21, 19.01, 155, 758.9]) {
      const { to, departure, arrival } = connection(i, t)
      assert.notEqual(to, i)
      assert.ok(departure >= t + 16)
      assert.equal(schedule(routes[to], departure - 3).status, 'Boarding')
      assert.equal(schedule(routes[to], arrival).status, 'Arrived')
    }
  }
})

test('platform signs use the selected branch, both directions and the nearer platform', () => {
  const { valley, underground } = network()
  assert.equal(callingAt(valley).opposite, 1)
  valley.visit(1)
  valley.action('village')
  assert.equal(callingAt(valley).onward, 3)
  assert.equal(callingAt(valley).opposite, 0)
  valley.follow(valley.frame().with(2, 570))
  assert.deepEqual(callingAt(valley), { station: 3, z: -30, opposite: 1, onward: 4 })
  underground.visit(4)
  assert.equal(callingAt(underground).opposite, 3)
  assert.equal(callingAt(underground).onward, 3)
})

test('rail clock accepts only bounded timestamps and known connecting riders', () => {
  assert.ok(validRailClock([8200, [0, 18, 8100], [2, 0, 0]]))
  for (const bad of [null, [], [Infinity], [-1], [42, [0, 3, 43]], [123, [7, 0, 0]], [12, [0, 19, 0]],
    [200000, [0, 2, 0]], [1, [2, 2, 0], [2, 3, 1]], [45, [2, 1, 0, 'hello']], [2, [0, 1.2, 0]]])
    assert.equal(validRailClock(bad), false)
})

test('the platform voice is bounded, distinct per station and consistent at shared Central', () => {
  const sounds = new Set()
  for (const [id, line] of routes.entries()) {
    for (const stop of line.stations.keys()) {
      const { data, rate } = platformCall(id, stop)
      assert.equal(data.length, rate * 2)
      assert.ok(data.every(v => Math.abs(v) < 1))
      if (stop === 0) assert.deepEqual(data, platformCall(0, 0).data)
      else sounds.add(Array.from(data.slice(25000, 25200)).join(','))
    }
  }
  assert.equal(sounds.size, 29)
})

test('a Platform 2 seat stays with its train through both termini and leaves the personal service untouched', () => {
  for (const trip of Object.values(network(193))) {
    const { line } = trip
    const { departure, period } = schedule(line, 0)
    for (const stop of line.stations.keys()) {
      trip.visit(stop)
      const saved = trip.frame()
      const id = serviceId(trip, departure - 4)
      const ride = passengerService(trip, id, departure - 4)
      assert.equal(ride.train.station, stop)
      assert.equal(ride.train.next, callingAt(trip).opposite)
      for (let i = 0; i < line.calls.length; i++) {
        const t = departure + period * i
        ride.update(t - 3)
        const next = ride.train.next
        assert.equal(ride.train.stage, 'boarding')
        assert.equal(ride.train.door, 1)
        assert.equal(ride.train.speed, 0)
        for (const second of [t, t + 5, t + period - 12.001]) {
          ride.update(second)
          assert.equal(ride.train.door, 0)
          assert.equal(ride.train.stage, 'running')
          assert.equal(ride.platform.station, next)
          assert.equal(ride.platform.next, ride.train.station)
          assert.equal(ride.platform.distance + ride.train.distance, line.span)
          const current = schedule(line, second)
          assert.equal((current.cycle + ride.platform.leg + 1) % 2, id % 2)
        }
        ride.update(t + period - 12)
        assert.equal(ride.train.station, next)
        assert.equal(ride.train.speed, 0)
        assert.equal(ride.train.distance, 0)
      }
      assert.equal(ride.train.station, stop)
      assert.deepEqual(trip.frame(), saved)
    }
  }
})

test('only linked stops have reciprocal walking transfers and reachable departures', () => {
  assert.deepEqual(interchange(1, 1), [2, 1])
  assert.deepEqual(interchange(2, 1), [1, 1])
  const lines = Object.values(network())
  for (const [from, line] of routes.entries()) {
    for (const stop of line.stations.keys()) {
      if (!hasConnection(from, stop)) {
        assert.throws(() => interchange(from, stop))
        assert.ok(!validRailClock([66000, [from, 1, 66000, stop]]))
        continue
      }
      const { to, platform, departure, target, arrival } = connection(from, 43, stop)
      if (stop) assert.deepEqual(interchange(to, platform), [from, stop])
      assert.notEqual(from, to)
      assert.ok(departure >= 59)
      const trip = lines[to]
      trip.visit(platform)
      const ride = passengerService(trip, serviceId(trip, departure - 4), departure - 4)
      assert.equal(ride.train.next, target)
      ride.update(arrival)
      assert.equal(ride.train.station, target)
      assert.equal(connectionStage(from, 43, arrival, stop), 'Arrived')
    }
  }
  assert.equal(hasConnection(0, 4), false)
  assert.equal(hasConnection(2, 3), false)
  assert.deepEqual(interchange(0, 5), [5, 4])
  assert.ok(scheduledTransfers(66).some(([from, , start, stop]) => from === 0 && start === 66 && stop === 1))
  assert.ok(validRailClock([66000, [0, 1, 66000, 5]]))
  assert.ok(!validRailClock([66000, [1, 1, 66000, 5]]))
})

test('Non-stop trains clear the local and its platform throughout each timetable cycle', () => {
  for (const line of routes) {
    const { period } = schedule(line, 0)
    let last = throughService(line, 0)
    for (let tick = 1; tick <= period * 60; tick++) {
      const time = tick / 30
      const local = schedule(line, time)
      const run = throughService(line, time)
      const forward = (run.position - last.position + line.span) % line.span
      assert.ok(Math.abs(forward - run.speed / 30) < 1e-8)
      const gap = Math.abs(run.position - local.distance) % line.span
      assert.ok(Math.min(gap, line.span - gap) > 45)
      if (Math.abs(run.position) < 23) assert.ok(run.passing)
      if (run.passing) assert.ok(!local.stopped)
      assert.ok(Math.abs(throughService(line, run.at).position) < 1e-8)
      last = run
    }
  }
})

test('Platform friends stay between doors, take turns and turn to watch the through service', () => {
  for (const pair of [0, 1]) {
    const actions = new Set()
    for (let i = 0; i < 220; i++) {
      const a = meeting(i / 10, 4, pair, -1, 100)
      const b = meeting(i / 10, 4, pair, 1, 100)
      assert.ok(a.x >= 2.25 && b.x < 5.5 && b.x - a.x > 1.2)
      assert.ok(Math.abs(a.z) < 1 && Math.abs(b.z) < 1)
      actions.add(a.move + '/' + b.move)
      const wave = meeting(i / 10, 4, pair, 1, 0)
      assert.equal(wave.move, 'wave')
      assert.ok(Math.sin(wave.yaw) < 0)
    }
    for (const move of ['dance/clap', 'clap/dance', 'wave/happy', 'talk/wave']) assert.ok(actions.has(move))
  }
})
