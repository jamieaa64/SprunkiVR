import assert from 'node:assert/strict'
import test from 'node:test'
import { routes } from '../src/arcade/rail-timetable.mjs'
import { network, valleyLine, skyrailLine } from '../src/arcade/valley.mjs'
import { sectionAt, skylineTerrain, valleyTerrain } from '../src/arcade/rail-landscape.mjs'
import { arrivalSeconds, contextAction, moveToStation, platformView, pullIn } from '../src/arcade/rail-navigation.mjs'

test('the selected train keeps moving until it stops for boarding', () => {
  let previous = pullIn(arrivalSeconds)
  assert.equal(previous.shift, 20)
  for (let ticks = 1; ticks <= 270; ticks++) {
    const current = pullIn(arrivalSeconds - ticks / 60)
    assert.ok(current.shift <= previous.shift && current.speed <= previous.speed)
    assert.ok(Math.abs(previous.shift - current.shift - (previous.speed + current.speed) / 120) < 1e-8)
    assert.equal(current.travel + current.shift, 20)
    previous = current
  }
  assert.ok(pullIn(0.5).speed > 0)
  assert.deepEqual(pullIn(0), { shift: 0, speed: 0, travel: 20, effort: 0 })
  assert.deepEqual(previous, pullIn(0))
})

function legAt(line, leg, alternate = false) {
  function station(n) {
    const id = line.calls[n % line.calls.length]
    return alternate && id === line.branch ? id + 1 : id
  }
  return { line, leg, station: station(leg), next: station(leg + 1) }
}

test('both sides of each station keep their scenery through arrival and return', () => {
  for (const line of routes) {
    for (let leg = 0; leg < line.calls.length; leg++) {
      const before = legAt(line, leg)
      const after = legAt(line, leg + 1)
      for (let offset = -200; offset < 200; offset += 10) {
        assert.deepEqual(sectionAt(before, line.span + offset), sectionAt(after, offset),
          line.name + ' leg ' + leg + ' offset ' + offset)
      }
    }
  }
})

test('Starfish Bay is one continuous beach between its two viaducts', () => {
  for (let s = -240; s <= 200; s += 20) {
    const kind = s < -220 ? 7 : s < 120 ? 5 : s < 200 ? 6 : 1
    assert.equal(valleyTerrain(sectionAt(legAt(valleyLine, 3), 600 + s)), kind)
    assert.equal(valleyTerrain(sectionAt(legAt(valleyLine, 4), s)), kind)
  }
})

test('the lake crossing stays behind Crystal Lake and ahead of Sky Gardens', () => {
  assert.equal(sectionAt(legAt(skyrailLine, 1), 540).sector, 2)
  assert.equal(sectionAt(legAt(skyrailLine, 3), -140).sector, 2)
  assert.equal(sectionAt(legAt(skyrailLine, 3), 140).sector, 3)
})

test('Valley remembers the chosen platform, both bridge types and the fork', () => {
  for (const leg of [1, 5]) for (const alternate of [false, true]) {
    const before = legAt(valleyLine, leg, alternate)
    const after = legAt(valleyLine, leg + 1, alternate)
    for (let s = -200; s <= 200; s += 20)
      assert.equal(valleyTerrain(sectionAt(before, valleyLine.span + s)), valleyTerrain(sectionAt(after, s)))
    assert.equal(valleyTerrain(sectionAt(before, 140)), 6)
    assert.equal(valleyTerrain(sectionAt(before, 300)), 8)
    assert.equal(valleyTerrain(sectionAt(after, -20)), alternate ? 3 : 2)
    assert.equal(valleyTerrain(sectionAt(after, 180)), 7)
  }
})

test('station travel leaves the train on auto and follows the right platform', () => {
  const { valley, metro } = network()
  const platform = network().valley
  assert.ok(moveToStation(valley, valley, 2, true))
  assert.ok(valley.automatic)
  assert.equal(platformView(valley, undefined, platform).focus.station, 2)
  assert.equal(valley.station, 0)
  assert.ok(moveToStation(valley, metro, 1, false))
  assert.equal(metro.station, 1)
  assert.equal(platformView(metro, { platform: { station: 1, distance: 28 } }, platform).shift, 28)
  assert.equal(platformView(metro, { platform: { next: 1, distance: 28 } }, platform).shift, 28 - metro.line.span)
  assert.equal(platformView(metro, { platform: { station: 2, next: 3 } }, platform).shift, Infinity)
})

test('interaction follows the current location and driver role', () => {
  const trip = { dock: false, stage: 'running' }
  assert.equal(contextAction('walk', true, false, false, trip), 'transfer')
  assert.equal(contextAction('walk', false, false, true, trip), 'board')
  assert.equal(contextAction('seat', false, true, true, trip), 'stand')
  assert.equal(contextAction('drive', false, true, false, trip), 'horn')
  assert.equal(contextAction('drive', false, true, false, { ...trip, dock: true }), 'dock')
})

test('Skyline crosses open water only on the bridge and ramps back down before both stations', () => {
  for (let leg = 0; leg < skyrailLine.calls.length; leg++) {
    const trip = legAt(skyrailLine, leg)
    const blocks = Array.from({ length: 20 }, (_, k) => skylineTerrain(sectionAt(trip, 10 + 20 * k)))
    assert.equal(blocks[0], trip.station)
    assert.equal(blocks.at(-1), trip.next)
    if (leg === 2 || leg === 5)
      assert.deepEqual(blocks.slice(3, 17), [5,6,7,8,9,9,9,9,9,9,8,7,6,5])
    else assert.ok(blocks.every(id => id < 5))
  }
})
