import test from 'node:test'
import assert from 'node:assert/strict'
import { atDoor, coachAt, coaches, longCoaches, footplatePose, onPlatform, rear, seatExists, seatKeys, seatLayout, seatYaw, spacing, startWalk, walk, walkable } from '../src/arcade/rail-walk.mjs'
import { fleet } from '../src/arcade/rail-fleet.mjs'
import { career } from '../src/arcade/rail-career.mjs'
import { cast } from '../src/characters/catalog.mjs'
import { lineup } from '../src/characters/lineup.mjs'
import { branchX, conversations, distanceLine, seasideLine, outingX, fork, manifest, merge, metres, service, span, stations, valleyLine } from '../src/arcade/valley.mjs'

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

test('a short overshoot still allows docking and alighting before the next boarding', () => {
  const train = service()
  for (let leg = 1; leg <= 3; leg++) {
    depart(train)
    train.action('doors')
    assert.equal(train.stage, 'running')
    until(train, () => train.distance + train.speed ** 2 / (2 * 2.1) >= span + 8)
    train.action('brake')
    until(train, () => !train.speed)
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

test('selecting neutral coasts even after a latched Go tap', () => {
  const train = service()
  depart(train)
  train.update(0.05, -1)
  assert.ok(train.speed > 0)
  const before = train.speed
  train.update(0.05, 0)
  assert.ok(train.speed < before && train.speed > 0)
})

test('walking respects platform edges, furniture and the open thresholds even with large steps', () => {
  const p = startWalk()
  walk(p, -20, 0, false)
  assert.ok(onPlatform(p) && p.x < 1.55)
  walk(p, 0, 45, true)
  // The next coach's terminal blocks the strip along the platform edge.
  assert.ok(p.z > spacing - 2.4 && p.z < spacing - 2.3)
  walk(p, 1.25, 0, true)
  walk(p, 0, 45, true)
  assert.ok(p.z <= rear + 8.55 && p.z > rear + 8.45)
  walk(p, -20, 0, true)
  assert.ok(onPlatform(p))
  walk(p, 12, 0, true)
  assert.ok(p.x <= 4.65)
  assert.equal(walkable(3.45, rear + 6.3, true), false)
  walk(p, 0, -45, true)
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
  walk(p, 0, 40, false)
  assert.ok(p.z <= rear + 3.68 && p.z > rear + 3.6)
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

test('each coach opens onto the platform and both enclosed gangways work at speed', () => {
  const p = { x: 0, z: 0 }
  for (let i = 0; i < coaches.length; i++) {
    const z = i * spacing
    Object.assign(p, startWalk(z))
    walk(p, -5, 0, false)
    assert.ok(onPlatform(p))
    walk(p, -1.5, 0, true)
    assert.equal(coachAt(p.z), i)
    assert.ok(Math.abs(p.x) < 0.1)
    assert.equal(walkable(1, z + 0.5, true), false)
    if (i) {
      walk(p, 0, -spacing, false)
      assert.equal(coachAt(p.z), i - 1)
      assert.equal(walkable(0.5, z - spacing / 2, true), false)
    }
  }
  assert.equal(new Set(manifest(cast.slice(0, 19), () => 0, 6).flat()).size, 18)
})

test('the Valley Line calls at both branches on a round trip and locks in the chosen stop', () => {
  const trip = service()
  trip.action('pilot')
  const names = [stations[trip.station]]
  for (let i = 1; i <= 8; i++) {
    assert.equal(trip.terminus, i <= 4 ? 5 : 0)
    if (trip.junction) {
      const here = trip.station
      trip.action('village')
      assert.equal(stations[trip.next], 'Millbrook')
      trip.action('tunnel')
      assert.equal(stations[trip.next], 'Pine Hollow')
      assert.equal(trip.station, here)
      if (i === 6) trip.action('village')
    }
    const next = trip.next
    assert.equal(trip.forkAhead, 0)
    until(trip, () => (fork - trip.distance) * metres <= 151)
    assert.equal(trip.forkAhead, 0)
    until(trip, () => (fork - trip.distance) * metres <= 150)
    assert.equal(trip.forkAhead, [1, 2, 5, 6].includes(i) ? 150 : 0)
    until(trip, () => trip.distance >= fork)
    assert.equal(trip.forkAhead, 0)
    trip.action(trip.route < 0 ? 'village' : 'tunnel')
    assert.equal(trip.next, next)
    until(trip, () => trip.leg === i)
    assert.equal(trip.station, next)
    names.push(stations[trip.station])
  }
  assert.deepEqual(names, ['Sprunki Central', 'Valley Park', 'Pine Hollow', 'Highbridge',
    'Starfish Bay', 'Highbridge', 'Millbrook', 'Valley Park', 'Sprunki Central'])
  assert.equal(trip.money, 8 * 95)
})

test('full power carries the train through consecutive stations without collecting rewards', () => {
  const train = service(70, 'pacific', distanceLine)
  depart(train)
  const balance = train.money
  for (const leg of [1, 2, 3, 4, 5]) {
    until(train, () => train.leg === leg)
    assert.equal(train.stage, 'running')
    assert.equal(train.station, distanceLine.calls[leg])
    assert.equal(train.next, distanceLine.calls[leg + 1])
    assert.ok(train.speed > 25)
    assert.equal(train.power, 1)
    assert.equal(train.money, balance)
    assert.ok(Math.abs(train.travel - leg * distanceLine.span - train.distance) < 0.001)
  }
  train.action('pilot')
  until(train, () => train.leg === 6)
  assert.equal(train.speed, 0)
  assert.equal(train.stage, 'arrived')
})

test('every depot train can drive a passenger service on all three surface lines', () => {
  for (const line of [valleyLine, seasideLine, distanceLine]) {
    for (const [style] of fleet) {
      const train = service(0, style, line)
      train.action('pilot')
      for (let i = 0; i < 10000 && !train.station; i++) train.update(0.05)
      assert.equal(train.station, 1, style + ' on ' + line.name)
      assert.equal(train.speed, 0)
      assert.ok(train.money > 0, style + ' on ' + line.name)
    }
  }
})

test('Auto Dock stays available past the engine and expires only after the last saloon', () => {
  for (const style of ['express', 'pacific', 'swift', 'king']) {
    const train = service(0, style, distanceLine)
    const span = distanceLine.span
    const seek = offset => {
      const data = train.frame()
      data.splice(2, 3, span + offset, 17, 'running')
      train.follow(data)
    }
    seek(-105)
    assert.ok(train.dock)
    seek(train.tailClearance - .2)
    assert.ok(train.distance > span + (style === 'express' ? 45 : 65))
    assert.ok(train.dock)
    train.action('dock')
    assert.equal(train.stage, 'docking')
    until(train, () => train.stage === 'arrived')
    assert.equal(train.speed, 0)
    assert.equal(train.station, distanceLine.calls[1])
    seek(train.tailClearance - .2)
    train.update(.04)
    assert.equal(train.stage, 'running')
    assert.equal(train.dock, false)
    assert.equal(train.leg, 2)
  }
})

test('each row has seat targets facing along its cushions or across the aisle', () => {
  for (const [style, count] of [['express', 6], ['pacific', 8], ['swift', 8], ['king', 8], ['metro', 12], ['gotham', 8],
    ['tube', 16], ['coast', 11], ['rivet', 11]]) {
    const chairs = seatLayout(style)
    assert.equal(seatKeys.filter((_, i) => seatExists(style, false, i)).length, count)
    assert.equal(seatExists(style, false, chairs.length), false)
    assert.equal(seatExists(style, false, -1), false)
    for (const [i, seat] of chairs.entries()) {
      if (!seatExists(style, false, i)) continue
      assert.equal(seatKeys[i], 'seat' + i)
      const angle = seatYaw(style, seat)
      if (style === 'express') assert.equal(angle, seat.z < 0 ? 0 : Math.PI)
      if (['metro', 'tube', 'gotham'].includes(style)) assert.equal(angle, seat.x < 0 ? Math.PI / 2 : -Math.PI / 2)
    }
  }
  assert.equal(seatYaw('express', seatLayout('express')[2], true), 0)
})

test('a missed call expires those tickets and keeps through passengers aboard', () => {
  const run = career()
  run.tickets = [101, 202, 303, 401]
  run.miss(1)
  assert.deepEqual(run.tickets, [0, 202, 303, 0])
  assert.equal(run.fares + run.delivered + run.rewards, 0)
  run.settle(2, true)
  assert.equal(run.delivered, 1)
  assert.equal(run.fares, 10)
})

test('the engine and five long-distance coaches line up on straight platforms and have a continuous aisle', () => {
  for (const line of [distanceLine, seasideLine]) {
    for (let s = -80; s <= 80; s++) assert.equal(outingX(line, s), outingX(line, line.span + s))
    assert.notEqual(outingX(line, 212), 0)
  }
  const p = { x: 0, z: 0 }
  assert.equal(longCoaches.length, 6)
  walk(p, 0, 5 * spacing, false, false, false, longCoaches.length)
  assert.equal(coachAt(p.z), 5)
  assert.ok(!walkable(0, 6 * spacing, true, false, false, longCoaches.length))
  walk(p, 2, 0, true, false, false, longCoaches.length)
  assert.ok(onPlatform(p))
  assert.ok(!walkable(0, p.z, true, false, false, 3))
})

test('the Pacific side passage clears the bunker and returns to the gangway without a camera jump', () => {
  for (const x of [-0.25, 0, 0.25]) {
    let prior = footplatePose(x, -0.36)
    for (let i = -35; i <= 455; i++) {
      const z = i / 100, pose = footplatePose(x, z)
      if (z >= 0.6 && z <= 3.35) assert.ok(pose.x > 0.26 && pose.x < 0.76)
      assert.ok(Math.hypot(pose.x - prior.x, pose.rise - prior.rise) < 0.018)
      prior = pose
    }
    assert.equal(prior.x, x)
    assert.equal(prior.rise, 0)
  }
})
