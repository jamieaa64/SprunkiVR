import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { standardAtlas, starter, selectLine, drawTrack, removePoint, project, price, budget, branch } from '../src/arcade/rail-atlas.mjs'
import { breadth, tread, capWidth, gauge, banks } from '../src/arcade/rail-dimensions.mjs'
import { riverBands } from '../src/arcade/rail-rivers.mjs'
import { driveRoute, readRoute, vehicles } from '../src/arcade/rail-route.mjs'
import { mainline } from '../src/arcade/rail-mainline.mjs'
import { career } from '../src/arcade/rail-career.mjs'
import { seatLayout, seatKeys, spacing, seatExists, coachAt, passengerX, teakPose, balconyDoor, walk } from '../src/arcade/rail-walk.mjs'
import { network, metres } from '../src/arcade/valley.mjs'

const read = file => readRoute(JSON.stringify(file))
const reopen = file => project(JSON.stringify(file))

test('standard gauge is measured inside the rail heads and all paired seats retain wire keys', () => {
  assert.equal(gauge, 1.435)
  assert.ok(Math.abs((2 * tread - capWidth) * breadth - gauge) < 1e-9)
  assert.ok((banks[1] - banks[0]) * breadth > .46)
  for (const style of ['express', 'local', 'pacific', 'electric', 'steam', 'swift']) {
    const seats = seatLayout(style)
    assert.ok(seats.length <= seatKeys.length)
    for (const z of new Set(seats.map(s => s.z))) {
      const row = seats.filter(s => s.z === z)
      assert.equal(row.filter(s => s.x > 0).length, 2)
      assert.equal(row.filter(s => s.x < 0).length, 2)
    }
  }
})

test('one graph serves all existing stops, including the two Valley alternatives', () => {
  const f = reopen(standardAtlas())
  const lines = Object.values(network()).map(trip => trip.line)
  assert.equal(f.atlas.lines.length, lines.length + 1)
  assert.equal(f.nodes.filter(n => n.station === 'Sprunki Central').length, 1)
  for (const line of lines) {
    const i = f.atlas.lines.findIndex(l => l.name === line.name)
    const run = read(selectLine(f, i))
    assert.equal(run.first.id, 'central')
    assert.deepEqual(run.stops.map(s => s.name), line.calls.slice(0, 5).map(k => line.stations[k]))
    assert.ok(Math.abs(run.length / (line.span * metres * 4) - 1) < .015)
    assert.ok(run.path.some(t => t.dz))
  }
  assert.equal(read(selectLine(f, 1)).stops[2].name, 'Millbrook')
  const run = read(selectLine(f, 2))
  assert.equal(run.style, 'pacific')
  assert.equal(run.journey.cars, 5)
  assert.ok(run.path.some(t => t.structure === 'bridge'))
  assert.ok(run.path.some(t => t.structure === 'tunnel'))
  const coast = read(selectLine(f, 3))
  assert.equal(coast.path.filter(t => t.structure === 'bridge').length, 3)
})

test('Auto serves all intermediate stations on both gradients and reverses at the terminus', () => {
  const f = standardAtlas()
  for (const [i, line] of f.atlas.lines.entries()) {
    const run = read(selectLine(f, i)), train = driveRoute(run)
    for (const dir of [1, -1]) {
      if (dir < 0) train.action('reverse')
      train.action('ride')
      const visited = new Set()
      for (let j = 0; j < 60000 && train.pilot; j++) {
        train.update(.05)
        if (train.dwell > 0) visited.add(train.distance)
      }
      assert.equal(train.pilot, false, line.name)
      assert.equal(train.distance, dir > 0 ? run.length : 0, line.name)
      assert.equal(train.speed, 0)
      assert.equal(visited.size, run.stops.length - 2)
    }
  }
})

test('split a shared track, draw a branch, join, then remove an extension without losing either trunk', () => {
  const f = standardAtlas(), { lines } = f.atlas
  const point = f.nodes[1].at.map(v => v / 2)
  drawTrack(f, point, -1)
  assert.deepEqual(lines[0].tracks.slice(0, 2), lines[1].tracks.slice(0, 2))
  assert.equal(reopen(f).journey.tracks.length, 25)
  assert.throws(() => removePoint(f, 1), /shared/)
  branch(f, 'central', [100, 100])
  drawTrack(f, null, 0, 'express_1')
  assert.equal(read(reopen(f)).final.id, 'express_1')
  removePoint(f, 2)
  assert.equal(read(reopen(f)).path.length, 1)
  assert.ok(f.nodes.some(n => n.id === 'express_1'))
  lines[1].tracks[0] = 'broken'
  assert.throws(() => reopen(f), /Unknown track/)
})

test('budget changes with distance, grade, stations and structures and cannot alter a source run', () => {
  const f = starter(), initial = price(f)
  drawTrack(f, [1000, 0, 20], 0)
  assert.equal(price(f), initial + 2101 + 400)
  f.nodes[2].station = 'Summit'
  f.tracks[1].structure = 'tunnel'
  assert.ok(price(f) > initial + 9000)
  assert.ok(price(f) < budget)
  f.atlas.mode = 'budget'
  assert.equal(reopen(f).atlas.mode, 'budget')
  drawTrack(f, [2900, 0, 100], 1)
  f.tracks[2].structure = 'tunnel'
  drawTrack(f, [4800, 0, 100], 2)
  assert.throws(() => reopen(f), /Over budget/)
  const text = readFileSync(new URL('../docs/example.rail.json', import.meta.url), 'utf8')
  const imported = project(text)
  assert.equal(read(imported).offset, 0)
  assert.equal(readRoute(text).offset, 120)
  assert.deepEqual(imported.tracks, JSON.parse(text).tracks)
})

test('the shared river has the same map position on crossing routes and on the way back', () => {
  const channels = [[[100, -180], [100, 0], [100, 180]]]
  assert.deepEqual(riverBands(channels, 80, 0, 1, 0), [[8, 32]])
  assert.deepEqual(riverBands(channels, 80, 0, -1, 0), [[-32, -8]])
  assert.deepEqual(riverBands(channels, 100, 0, 0, 1), [[-110, 110]])
  assert.deepEqual(riverBands(channels, 140, 0, 0, 1), [])
  const f = standardAtlas()
  const rivers = read(f).rivers
  assert.deepEqual(read(selectLine(f, 3)).rivers, rivers)
  f.atlas.rivers = [Array(33).fill([0, 1])]
  assert.throws(() => read(f), /rivers/)
  f.atlas.rivers = [[[1, 'bad']]]
  assert.throws(() => read(f), /rivers/)
})

test('the catalogue agrees with the schema and a plain reader can still follow the active journey', () => {
  const schema = JSON.parse(readFileSync(new URL('../docs/rail-route.schema.json', import.meta.url), 'utf8'))
  assert.deepEqual(schema.properties.atlas.properties.lines.items.properties.style.enum, vehicles)
  const f = standardAtlas()
  for (const [i, line] of f.atlas.lines.entries()) {
    const { atlas, ...plain } = selectLine(f, i)
    assert.equal(plain.name, line.name)
    assert.deepEqual(read(plain).stops, read(f).stops)
    assert.equal(read(plain).length, read(f).length)
  }
})

test('the Northport return follows the same hills, crossing and tunnel in Career and Free Play', () => {
  const { span } = network().distance.line
  assert.equal(mainline(1, 1350, 'edge').structure, 'bridge')
  assert.equal(mainline(2, 1500, 'edge').structure, 'tunnel')
  assert.ok(mainline(2, 1500, 'y') > 40)
  for (let leg = 0; leg < 4; leg++) {
    for (let s = 0; s <= span; s += 15) {
      const y = mainline(leg, s, 'y')
      assert.ok(Math.abs(mainline(7 - leg, span - s, 'y') - y) < 1e-8)
      assert.ok(Math.abs(mainline(7 - leg, span - s, 'x') + mainline(leg, s, 'x')) < 1e-8)
      assert.ok(Math.abs(y - mainline(leg, s - 15, 'y')) < 1)
      if (s <= 120 || s >= span - 120 || mainline(leg, s, 'edge').structure === 'bridge') assert.equal(y, 0)
    }
  }
  for (const saved of [undefined, [70, 19, [1,1,1,1,0,0,0], 0, 0, 10, [[8, [0,0,0,0,0,0,0], 0, 0]]]]) {
    const trip = network().distance
    if (saved) trip.useCareer(career(saved))
    trip.action('pilot')
    const stops = []
    for (let i = 0; i < 60000 && trip.leg < 8; i++) {
      trip.update(.05)
      if (trip.leg > stops.length) stops.push(trip.line.stations[trip.station])
    }
    assert.deepEqual(stops, ['Foxglove', 'River Vale', 'Cairn Moor', 'Northport',
      'Cairn Moor', 'River Vale', 'Foxglove', 'Sprunki Central'])
    assert.ok(trip.money > 70)
  }
})

test('Pacific seats, side corridor and the balcony follow the actual train length', () => {
  for (const coach of [1, 2, 4]) {
    const seats = seatLayout('pacific', false, coach)
    assert.equal(seats.length, coach === 4 ? 16 : 12)
    assert.equal(seatExists('pacific', false, 12, coach), coach === 4)
    for (const side of [-1, 1]) assert.ok(seats.some(s => s.x === passengerX('pacific', coach, side)))
  }
  const bay = { x: 0, z: spacing * 2 + 2.265 }
  assert.ok(teakPose(bay.x, bay.z, 6).x > .5)
  walk(bay, -.66, 0, false, false, false, 6, false, 0, true)
  assert.ok(teakPose(bay.x, bay.z, 6).x < -.3)
  walk(bay, 0, 2, false, false, false, 6, false, 0, true)
  assert.ok(bay.z < spacing * 2 + 2.5)
  for (const cars of [2, 3, 6]) {
    const p = { x: 0, z: 0 }, door = balconyDoor(), end = (cars - 1) * spacing
    const step = (x, z) => walk(p, x, z, false, false, false, cars, false, 0, true, door.open)
    step(0, end + 6)
    assert.ok(p.z > end + 3.6 && p.z <= end + 3.68)
    door.toggle(p.z, cars)
    step(0, 3)
    const deck = teakPose(p.x, p.z, cars)
    assert.ok(deck.z > end + 4.9 && deck.z < end + 5.3)
    assert.equal(coachAt(p.z), cars - 1)
    door.toggle(p.z, cars)
    assert.ok(door.open)
    step(2, 0)
    assert.ok(p.x > .6 && p.x < .7)
    step(Math.sin(Math.PI), -5)
    assert.ok(p.z < end)
    door.update(p.z, cars)
    assert.ok(!door.open)
  }
})
