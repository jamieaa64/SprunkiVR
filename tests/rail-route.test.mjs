import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { driveRoute, readRoute, routeBytes } from '../src/arcade/rail-route.mjs'

const example = readFileSync(new URL('../docs/example.rail.json', import.meta.url), 'utf8')

test('the sample starts 40 m before the bridge and finishes 10 m higher', () => {
  const route = readRoute(example)
  assert.equal(route.offset, 120)
  assert.equal(route.sample(159).edge.structure, undefined)
  assert.equal(route.sample(160).edge.structure, 'bridge')
  assert.equal(route.sample(route.length).y, 10)
  assert.equal(route.sample(route.length).z, -500)
  for (const edge of route.path) {
    const a = route.sample(edge.end - .001), b = route.sample(edge.end + .001)
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < .003)
  }
})

test('autopilot, taking control, braking, reversal and end protection use the same path', () => {
  const route = readRoute(example)
  const train = driveRoute(route)
  const seconds = n => { for (let i = 0; i < 60 * n; i++) train.update(1 / 60) }
  seconds(2)
  assert.ok(train.distance > route.offset)
  train.action('reverse')
  assert.equal(train.direction, 1)
  train.action('brake')
  seconds(8)
  assert.equal(train.speed, 0)
  assert.equal(train.pilot, false)
  train.action('ride')
  seconds(55)
  assert.equal(train.distance, route.length)
  assert.equal(train.speed, 0)
  train.action('reverse')
  assert.equal(train.destination(), 'Meadow')
  seconds(3)
  assert.equal(train.speed, 0)
  train.action('go')
  seconds(60)
  assert.equal(train.distance, 0)
  assert.equal(train.speed, 0)
})

test('reject damaged, oversized or incompatible files before rendering', () => {
  assert.throws(() => readRoute(' '.repeat(routeBytes + 1)), /MiB/)
  assert.throws(() => readRoute('{"cash":0}'), /rail-route/)
  for (const change of [
    f => f.version = '2', f => f.nodes.push(f.nodes[0]), f => f.nodes[0].at[0] = '0',
    f => f.nodes[1].at = f.nodes[0].at, f => f.tracks[0].to = 'missing',
    f => f.tracks[0].structure = 'ferry', f => f.journey.tracks.reverse(),
    f => f.journey.index = 4, f => f.journey.fraction = -1, f => f.journey.cars = 300,
  ]) {
    const f = JSON.parse(example)
    change(f)
    assert.throws(() => readRoute(JSON.stringify(f)))
  }
})
