import { test } from 'node:test'
import assert from 'node:assert/strict'
import { town, neighbors, index, rows, cols } from '../src/arcade/town.mjs'
import { nightPhrase, phrase, schedule, ticker, joinPhrases } from '../src/mix.mjs'

test('Phase 2 joins both takes and queues new voices on the 140 BPM grid', () => {
  assert.equal(phrase, 4.8)
  const first = schedule({ epoch: null, cues: [] }, [0, -1], 1, nightPhrase)
  const next = schedule(first, [0, 1], 6, nightPhrase)
  assert.equal(next.cues[1], first.epoch + (16 * 60) / 140)
  assert.deepEqual(ticker(nightPhrase, nightPhrase), { loop: 2, beat: 0, left: 6.9 })
  const joined = joinPhrases(new Float32Array([1]), new Float32Array([0.5]), 44100, nightPhrase)
  assert.equal(joined.length, 604800)
  assert.equal(joined[joined.length / 2], 0.5)
})

test('A plot starts vacant, attracts a builder, completes, and provides room for arrivals', () => {
  const city = town()
  const plot = index(3, 3)
  assert.ok(city.paint(plot, 'home'))
  assert.equal(city.paint(plot, 'road'), false)
  assert.equal(city.cells[plot].progress, 0)
  city.step(0.02)
  assert.ok(city.workers.some((w) => w.work && w.goal === plot))
  for (let i = 0; i < 600; i++) city.step(0.02)
  assert.equal(city.cells[plot].progress, 1)
  assert.equal(city.people, 5)
  const saved = JSON.parse(JSON.stringify(city.save()))
  const restored = town(saved)
  assert.deepEqual(restored.save(), saved)
  assert.equal(town({ version: 1, plots: [null] }).cells.length, 9 * cols * rows)
  assert.ok(city.paint(plot, 'erase'))
  assert.ok(city.paint(plot, 'park'))
})

test('Trains take continuous bends, cars reverse, and neither leaves its route', () => {
  const city = town()
  const seen = [new Set(), new Set()]
  const points = city.units.map((v) => city.travel(v))
  for (let i = 0; i < 1700; i++) {
    city.step(0.02)
    city.units.forEach((v, j) => {
      const next = city.travel(v),
        last = points[j]
      assert.ok(Math.hypot(last.x - next.x, last.z - next.z) < 0.03)
      assert.ok(neighbors(v.at).includes(v.to))
      assert.equal(city.cells[v.at].type, v.kind)
      assert.equal(city.cells[v.to].type, v.kind)
      points[j] = next
      seen[j].add(v.at)
    })
  }
  assert.equal(seen[0].size, 36)
  assert.equal(seen[1].size, 9)
})

test('New lines are independent and vehicles wait when a connection is cut', () => {
  const city = town()
  const a = index(4, 3),
    b = index(5, 3)
  assert.equal(city.paint(a, 'train'), false)
  assert.ok(city.paint(a, 'track'))
  assert.ok(city.paint(a, 'train'))
  assert.ok(city.paint(b, 'track'))
  assert.equal(city.paint(b, 'car'), false)
  city.step(0.05)
  const train = city.units.at(-1)
  assert.equal(train.to, b)
  city.paint(b, 'erase')
  city.step(0.05)
  assert.equal(train.to, a)
  city.paint(a, 'erase')
  assert.equal(city.units.length, 2)
})
