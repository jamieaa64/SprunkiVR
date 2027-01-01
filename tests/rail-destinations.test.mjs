import test from 'node:test'
import assert from 'node:assert/strict'
import { stationPicker } from '../src/arcade/rail-destinations.ts'
import { network } from '../src/arcade/valley.mjs'
import { destinations } from '../src/social/rail-wire.mjs'

test('every destination is reachable once through its railway type, with no travel while browsing', () => {
  const lines = network()
  const board = stationPicker(lines, () => false)
  const trips = []
  const keys = () => board.controls(false, 'valley', 3).map(([key]) => key)
  const choose = key => board.choose(key, false, 'valley', assert.fail, id => trips.push(id))
  const types = keys().filter(key => key.startsWith('type-'))
  assert.deepEqual(types, ['type-trains', 'type-underground', 'type-metro', 'type-skyrail'])
  for (const type of types) {
    choose(type)
    for (const route of keys().filter(key => key.startsWith('tab-'))) {
      const line = route.slice(4)
      choose(route)
      const stops = board.controls(false, 'valley', 3).filter(([key]) => key.startsWith(line))
      assert.deepEqual(stops.map(([, label]) => label), lines[line].line.stations)
      assert.deepEqual(stops.filter(([, , here]) => here).map(([key]) => key), line === 'valley' ? ['valley3'] : [])
      for (const [key] of stops) choose(key)
    }
  }
  assert.deepEqual(trips.sort(), [...destinations].sort())
})

test('a locked category offers the correct depot and no station shortcuts', () => {
  const board = stationPicker(network(), id => id !== 'valley')
  const depot = []
  const choose = key => board.choose(key, false, 'valley', line => depot.push(line), assert.fail)
  choose('type-underground')
  const controls = board.controls(false, 'valley', 0)
  assert.deepEqual(controls.slice(4).map(([key]) => key), ['tab-underground', 'tab-newyork', 'routeDepot', 'back'])
  assert.equal(choose('newyork1'), false)
  choose('routeDepot')
  choose('tab-newyork')
  assert.deepEqual(depot, ['underground', 'newyork'])
})

test('VR backtracks one level at a time and skips single-route lists', () => {
  const board = stationPicker(network(), () => false)
  board.open('seaside')
  const choose = key => board.choose(key, true, 'seaside', assert.fail, assert.fail)
  const keys = () => board.controls(true, 'seaside', 0).map(([key]) => key)
  choose('type-trains')
  const routes = ['tab-valley', 'tab-distance', 'tab-seaside', 'back']
  assert.deepEqual(keys(), routes)
  choose('tab-distance')
  assert.equal(keys()[1], 'distance1')
  choose('back')
  assert.deepEqual(keys(), routes)
  choose('back')
  choose('type-skyrail')
  assert.equal(keys()[1], 'skyrail1')
  choose('back')
  assert.equal(keys()[0], 'type-trains')
  assert.equal(choose('back'), false)
})
