import test from 'node:test'
import assert from 'node:assert/strict'
import { depot } from '../src/arcade/rail-depot.mjs'
import { network, skyX, skyrailLine } from '../src/arcade/valley.mjs'
import { passageLength, passageStep, passageX, passengerLevel, spacing, landing, level, onSteps, rear, stairX, startWalk, walk, walkable } from '../src/arcade/rail-walk.mjs'

test('Echo serves all five stations and shares fares with the parked Valley train', () => {
  const { valley, underground: tube } = network(50)
  valley.action('doors')
  for (let i = 0; i < 150; i++) valley.update(0.05)
  assert.equal(valley.stage, 'boarded')
  assert.equal(tube.stage, 'waiting')
  assert.equal(tube.money, 70)
  tube.action('pilot')
  const calls = [], limits = new Set()
  for (let i = 0; i < 16000 && tube.leg < 8; i++) {
    const before = tube.leg
    tube.update(0.05)
    assert.equal(tube.split, false)
    assert.equal(tube.junction, false)
    limits.add(tube.limit)
    if (tube.leg !== before) calls.push(tube.line.stations[tube.station])
  }
  assert.deepEqual(calls, ['Museum', 'Old Town', 'Deep End', 'Crystal Caverns',
    'Deep End', 'Old Town', 'Museum', 'Sprunki Central'])
  assert.deepEqual([...limits], [25, 35])
  assert.equal(tube.terminus, 4)
  assert.equal(valley.money, 830)
  assert.equal(tube.spend(250), true)
  assert.equal(valley.money, 580)
  for (let i = 0; i < 200; i++) valley.update(0.05, 0, false)
  assert.equal(valley.money, 580)
  assert.equal(valley.stage, 'boarded')
  assert.equal(valley.automatic, false)
  assert.equal(valley.door, 1)
})

test('only Central has a passage, at the first coach above and last coach below', () => {
  for (const below of [false, true]) {
    const z = below ? rear : 0
    const p = startWalk(z)
    walk(p, 8, 0, false)
    assert.ok(p.x <= 6.12)
    assert.equal(walkable(6.8, rear - z, false, true, below), false)
    walk(p, stairX - p.x, 0, false, true, below)
    assert.ok(Math.abs(p.x - stairX) < 0.01)
    assert.equal(onSteps(p), false)
    walk(p, 0, below ? -4 : 4, false, true, below)
    assert.equal(onSteps(p), true)
    walk(p, 8, 0, false, true, below)
    assert.ok(p.x <= 10)
    walk(p, -8, 0, false, true, below)
    assert.ok(p.x >= 7.4)
  }
  assert.equal(level(landing), 0)
  assert.equal(level(rear / 2), 0.5)
  assert.equal(level(rear - landing), 1)
})

test('the guest mirrors the host wallet across lines, including purchases and repeated frames', () => {
  const host = network(700)
  const guest = network()
  for (const line of ['valley', 'underground']) {
    const train = host[line], copy = guest[line]
    const before = train.frame()
    train.action('pilot')
    copy.follow(before)
    const cash = train.money
    assert.equal(copy.money, cash)
    for (let i = 0; i < 4000 && train.leg < 1; i++) {
      train.update(0.05)
      if (i % 2 === 0) copy.follow(train.frame())
    }
    const after = train.frame()
    copy.follow(after)
    assert.equal(copy.leg, 1)
    assert.equal(copy.station, train.station)
    assert.equal(copy.money, cash + 95)
    copy.follow(before)
    copy.follow(after)
    assert.equal(copy.money, cash + 95)
    assert.equal(copy.automatic, true)
  }
  assert.equal(host.valley.money, 890)
  assert.equal(guest.valley.money, 890)
  assert.ok(host.underground.spend(250))
  guest.underground.follow(host.underground.frame())
  assert.equal(guest.valley.money, 640)
})

test('host unlocks update a guest depot without changing the preview or unlocking a loan', () => {
  const host = depot(), guest = depot()
  const trip = network(500).valley
  guest.cycle(1)
  guest.preview(1)
  assert.equal(guest.cost(), 100)
  host.cycle(-1)
  assert.ok(host.apply(trip))
  guest.follow(host.stock(), host.paint)
  assert.equal(guest.trainCost(), 0)
  assert.equal(guest.paintCost(), 100)
  assert.equal(guest.tint, 1)
  guest.begin()
  assert.equal(guest.tint, 0)
  assert.equal(guest.selected[0], 'steam')
  guest.inspect(5)
  assert.equal(guest.example[0], 'tube')
  assert.equal(guest.trainCost(), 0)
  host.unlock()
  guest.follow(host.stock(), host.paint)
  assert.equal(guest.unlocked, true)
  assert.equal(guest.cost(), 0)
})

test('City Metro runs both ways, respects its speed boards and shares the network wallet', () => {
  const { metro, valley, underground } = network(30)
  metro.action('pilot')
  const stops = [], limits = new Set()
  for (let i = 0; i < 18000 && metro.leg < 8; i++) {
    const leg = metro.leg
    metro.update(0.05)
    limits.add(metro.limit)
    if (metro.leg !== leg) {
      stops.push(metro.line.stations[metro.station])
      assert.equal(metro.bonus, 75)
    }
  }
  assert.deepEqual(stops, ['Music Square', 'Rainbow Towers', 'Harbour Bridge', 'Star Park',
    'Harbour Bridge', 'Rainbow Towers', 'Music Square', 'Sprunki Central'])
  assert.deepEqual([...limits], [25, 40])
  assert.equal(valley.money, 790)
  assert.equal(underground.money, 790)
})

test('station travel preserves the direction of the destination service and never farms fares', () => {
  const lines = network(80)
  for (const train of Object.values(lines)) {
    assert.equal(train.visit(-1), false)
    assert.equal(train.visit(train.line.end + 1), false)
    for (const id of [...train.line.stations.keys(), 0]) {
      const before = train.leg
      assert.equal(train.visit(id), true)
      assert.equal(train.station, id)
      if (!id && !before) continue
      assert.ok(train.leg > before)
      assert.equal(train.terminus, id === train.line.end ? 0 : train.line.end)
      assert.equal(train.stage, 'waiting')
      train.action('doors')
      for (let i = 0; i < 140; i++) train.update(0.05)
      assert.equal(train.stage, 'boarded')
      assert.equal(train.money, 80)
      assert.equal(train.visit(id), true)
      assert.equal(train.stage, 'boarded')
    }
    train.action('pilot')
    for (let i = 0; i < 100; i++) train.update(0.05)
    assert.equal(train.stage, 'running')
    assert.equal(train.visit(1), false)
  }
})

test('map travel leaves a live Auto train, including both forks, without paying unattended fares', () => {
  for (const [line, id] of [['valley', 2], ['valley', 3], ['underground', 4], ['metro', 0], ['skyrail', 3]]) {
    const train = network(150)[line], copy = network()[line]
    train.action('doors')
    for (let i = 0; i < 120; i++) train.update(0.05)
    train.action('doors')
    for (let i = 0; i < 150; i++) train.update(0.05, -1)
    assert.ok(train.speed > 0)
    assert.equal(train.leaveAt(99), false)
    const speed = train.speed, before = train.distance
    assert.ok(train.leaveAt(id))
    assert.equal(train.speed, speed)
    assert.equal(train.distance, before)
    assert.ok(train.detached && train.automatic)
    copy.follow(train.frame())
    assert.equal(copy.away, id)
    assert.equal(copy.offset, train.offset)
    let approached = false
    for (let i = 0; i < 20000 && train.away >= 0; i++) {
      train.update(0.05, 0, false)
      if (train.offset > 0 && train.offset < 15) approached = true
    }
    assert.ok(approached)
    assert.equal(train.away, -1)
    assert.equal(train.station, id)
    assert.equal(train.offset, 0)
    for (let i = 0; i < 360; i++) train.update(0.05, 0, false)
    assert.equal(train.stage, 'boarded')
    assert.equal(train.money, 170)
    copy.follow(train.frame())
    assert.equal(copy.away, -1)
  }
})

test('jump back aboard reconnects at the live position and restores normal fares', () => {
  const { valley } = network()
  valley.leaveAt(5)
  for (let i = 0; i < 340; i++) valley.update(0.05, 0, false)
  assert.ok(valley.distance > 0)
  const distance = valley.distance
  valley.rejoin()
  assert.equal(valley.detached, false)
  assert.equal(valley.distance, distance)
  assert.ok(valley.automatic)
  for (let i = 0; i < 2000 && !valley.leg; i++) valley.update(0.05)
  assert.equal(valley.money, 75)
})

test('passenger volume is local, smooth and silent before releasing the loop', () => {
  assert.equal(passengerLevel(0), passengerLevel(0.5))
  assert.ok(passengerLevel(0.51) > 0.77)
  assert.ok(passengerLevel(0.8) > passengerLevel(1.5))
  assert.ok(passengerLevel(1.94) < 0.001)
  assert.equal(passengerLevel(2), 0)
  assert.equal(passengerLevel(2.2), -1)
})

test('Skyrail runs a complete return journey with straight platforms, curves and a shared wallet', () => {
  const { skyrail: train, valley } = network(30)
  const { span } = skyrailLine
  assert.equal(skyX(span / 2), 26)
  for (let i = -30; i <= 30; i++) {
    assert.equal(skyX(i), 0)
    assert.equal(skyX(span + i), 0)
  }
  for (let i = 0; i <= span; i++) {
    assert.equal(skyX(i - span), skyX(i))
    assert.equal(skyX(i + span), skyX(i))
    assert.ok(Math.abs(skyX(i + 1) - skyX(i)) < 0.26)
    assert.ok(Math.abs(skyX(i + 1) + skyX(i - 1) - 2 * skyX(i)) < 0.006)
  }
  train.action('pilot')
  const calls = [], limits = new Set()
  for (let i = 0; i < 18000 && train.leg < 8; i++) {
    const leg = train.leg
    train.update(0.05)
    limits.add(train.limit)
    assert.equal(train.split, false)
    if (leg !== train.leg) {
      calls.push(train.line.stations[train.station])
      assert.equal(train.bonus, 75)
    }
  }
  assert.deepEqual(calls, ['Neon Square', 'Sky Gardens', 'Crystal Lake', 'Cloud Tower',
    'Crystal Lake', 'Sky Gardens', 'Neon Square', 'Sprunki Central'])
  assert.deepEqual([...limits], [25, 50])
  assert.equal(valley.money, 790)
})

test('Scheduled trains have two connected coaches and no walk-through doors', () => {
  const p = { x: 0, z: -0.46 }
  walk(p, 0, 30, false, false, false, 2)
  assert.ok(p.z > spacing + 3.6 && p.z <= spacing + 3.68)
  walk(p, 0, spacing - p.z, false, false, false, 2)
  walk(p, 5, 0, false, false, false, 2)
  assert.ok(p.x > 0.65 && p.x <= 0.73)
  walk(p, -p.x, 0, false, false, false, 2)
  walk(p, 0, -30, false, false, false, 2)
  assert.ok(p.z >= -2.02 && p.z < -1.94)
})

test('Connecting concourses keep walkers clear of benches and funnel both exits through the doors', () => {
  const p = { x: passageX, z: 10.45 }
  passageStep(p, 0, 6 - p.z)
  passageStep(p, 10, 0)
  assert.ok(p.x > passageX + 1.47 && p.x <= passageX + 1.55)
  passageStep(p, -10, 0)
  assert.ok(p.x < passageX - 1.47 && p.x >= passageX - 1.55)
  passageStep(p, 0, -20)
  assert.ok(p.z >= 0.58 && p.z < 0.65)
  passageStep(p, passageX - p.x, 0)
  passageStep(p, 0, -2)
  assert.ok(p.z >= 0 && p.z < 0.2)
  passageStep(p, 0, 20)
  assert.ok(p.z > passageLength - 0.2 && p.z <= passageLength)
})

test('visitor motion is bounded and never changes the host wallet or triggers a stop', () => {
  const { valley } = network(42)
  const snapshot = valley.frame()
  snapshot[2] = 10
  snapshot[3] = 20
  snapshot[4] = 'running'
  valley.follow(snapshot)
  valley.coast(0.05)
  assert.equal(valley.frame()[2], 11)
  valley.coast(10)
  valley.coast(10)
  assert.equal(valley.frame()[2], 13)
  assert.equal(valley.travel, 3)
  assert.equal(valley.money, 42)
  valley.follow(snapshot)
  assert.deepEqual(valley.frame(), snapshot)
  valley.coast(0.05)
  assert.equal(valley.frame()[2], 11)
})
