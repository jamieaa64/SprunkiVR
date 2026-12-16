import assert from 'node:assert/strict'
import test from 'node:test'
import { town, index } from '../src/arcade/town.mjs'
import { packTown, unpackTown } from '../src/social/saves.mjs'

test('a finished pond adds local fun and a one-time prize, including after a reload', () => {
  const city = town()
  assert.equal(city.claim('award-pond'), 0)
  assert.equal(city.claim('award-missing'), 0)
  const site = index(5, 6)
  assert.ok(city.paint(site, 'pond'))
  assert.equal(city.claim('award-pond'), 0)
  for (let i = 0; i < 900; i++) city.step(1 / 60)
  assert.equal(city.stats.fun, 9)
  assert.ok(city.stats.upgrades.has(index(4, 6)))
  const before = city.money
  assert.equal(city.claim('award-pond'), 20)
  assert.equal(city.money, before + 20)
  const restored = town(unpackTown(packTown(city.save())))
  assert.equal(restored.money, city.money)
  assert.equal(restored.claim('award-pond'), 0)
  assert.ok(restored.paint(site, 'erase'))
  assert.equal(restored.stats.fun, 5)
  assert.equal(restored.awards()[0].claimed, true)
})
test('all six goals pay once and survive the compact save', () => {
  const saved = town().save()
  saved.land = 2
  saved.people = 19
  let i = 0
  for (const kind of [
    'pond',
    'wheel',
    'carousel',
    'observatory',
    ...Array(10).fill('home'),
    ...Array(7).fill('shop'),
  ]) {
    saved.plots[index(2 + (i % 5), 2 + Math.floor(i / 5))] = { type: kind, progress: 1 }
    i++
  }
  const city = town(saved)
  const before = city.money
  assert.equal(city.awards().length, 6)
  for (const g of city.awards()) {
    assert.equal(g.ready, true, g.title)
    assert.equal(city.claim(g.id), g.reward)
    assert.equal(city.claim(g.id), 0)
  }
  assert.equal(city.money, before + 530)
  const restored = town(unpackTown(packTown(city.save())))
  assert.equal(restored.save().earned, 63)
  assert.ok(restored.awards().every((g) => g.claimed && !g.ready))
})
test('erasing active construction releases workers and never brings back a cancelled site', () => {
  const city = town()
  const id = index(3, 6)
  assert.ok(city.paint(id, 'carousel'))
  city.step(1 / 60)
  assert.ok(city.paint(id, 'erase'))
  for (let i = 0; i < 800; i++) city.step(1 / 60)
  assert.equal(city.cells[id].type, '')
  assert.ok(!city.stats.places.has('carousel'))
})
