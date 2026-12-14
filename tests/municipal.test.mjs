import assert from 'node:assert/strict'
import test from 'node:test'
import { town, index } from '../src/arcade/town.mjs'
import { day, prices } from '../src/arcade/districts.mjs'
import { packTown, unpackTown } from '../src/social/saves.mjs'
import { moving } from '../src/physics.mjs'

function play(city, seconds) {
  for (let i = 0; i < seconds * 60; i++) city.step(1 / 60)
}
test('jobs, local fun and beds limit growth and employed residents pay taxes', () => {
  const city = town()
  const start = city.money
  assert.equal(city.stats.income, 9)
  assert.ok(city.workers.slice(0, 3).every((w) => w.home >= 0 && w.job >= 0 && w.play >= 0))
  play(city, day + 0.1)
  assert.equal(city.money, start + 12)
  play(city, 12)
  assert.equal(city.people, 5)
  assert.equal(city.stats.need, 'Fun near homes')
  for (const w of city.workers.slice(0, 5)) {
    assert.equal(city.cells[w.home].type, 'home')
    assert.equal(city.cells[w.job].type, 'shop')
    assert.equal(city.cells[w.play].type, 'park')
  }
  city.paint(index(5, 4), 'erase')
  assert.equal(city.stats.income, 9)
  assert.equal(city.workers.filter((w) => w.job >= 0).length, 3)
  city.paint(index(9, 6), 'erase')
  const money = city.money
  play(city, day)
  assert.equal(city.money, money)
  assert.equal(city.stats.income, 0)
})

test('buy both expansions, improve houses near attractions, reach all residents and save', () => {
  const city = town()
  assert.equal(city.expand(), false)
  assert.equal(city.paint(index(0, 0), 'shop'), false)
  const before = city.money
  assert.ok(city.paint(index(5, 6), 'fountain'))
  assert.equal(city.money, before - prices.fountain)
  assert.equal(city.stats.upgrades.size, 0)
  play(city, 22)
  assert.ok(city.stats.upgrades.has(index(4, 6)))
  assert.equal(city.stats.beds, 9)
  assert.equal(city.people, 6)
  assert.equal(city.stats.income, 24)
  const price = city.sale.price
  const cash = city.money
  assert.ok(city.expand())
  assert.equal(city.money, cash - price)
  assert.ok(city.owned(index(2, 3)))
  assert.equal(city.owned(index(0, 0)), false)
  for (const [x, z, type] of [
    [6, 6, 'home'],
    [7, 6, 'shop'],
    [8, 4, 'shop'],
    [7, 4, 'wheel'],
    [6, 3, 'home'],
    [5, 3, 'shop'],
    [7, 3, 'shop'],
    [9, 3, 'shop'],
    [8, 3, 'home'],
    [9, 4, 'home'],
  ]) {
    play(city, 12)
    assert.ok(city.paint(index(x, z), type), city.reason)
  }
  play(city, 45)
  assert.equal(city.people, 19)
  assert.ok(city.expand())
  assert.equal(city.expand(), false)
  assert.ok(city.paint(index(0, 0), 'park'))
  const copy = town(unpackTown(packTown(city.save())))
  assert.equal(copy.money, city.money)
  assert.equal(copy.land, 2)
  assert.equal(copy.people, 19)
  assert.equal(copy.stats.income, city.stats.income)
  assert.equal(copy.cells[index(7, 4)].type, 'wheel')
  assert.equal(copy.cells[index(5, 6)].type, 'fountain')
  assert.equal(copy.payday, city.payday)
})

test('a distant attraction does not upgrade a home and removing one ends the bonus', () => {
  const city = town()
  const far = index(10, 3),
    near = index(3, 4),
    home = index(4, 4)
  city.paint(far, 'fountain')
  play(city, 13)
  assert.equal(city.stats.upgrades.has(home), false)
  city.paint(near, 'fountain')
  play(city, 13)
  assert.ok(city.stats.upgrades.has(home))
  city.paint(near, 'erase')
  assert.equal(city.stats.upgrades.has(home), false)
})
test('demolition cannot strand a town with no funds and no jobs', () => {
  const data = town().save()
  data.money = 0
  for (const c of data.plots) if (c.type === 'home' || c.type === 'shop') c.type = ''
  const city = town(data)
  assert.equal(city.paint(index(5, 4), 'train'), false)
  assert.equal(city.paint(index(5, 4), 'shop'), false)
  play(city, day + 0.1)
  assert.equal(city.money, prices.home + prices.shop)
  assert.ok(city.paint(index(5, 4), 'shop'))
  assert.ok(city.paint(index(4, 4), 'home'))
  assert.equal(city.money, 0)
  play(city, 20)
  assert.ok(city.stats.income > 0 && city.money > 0)
})
test('neighbours react to visits, arrivals and completed work without saving animation state', () => {
  const city = town()
  city.paint(index(5, 6), 'home')
  const seen = new Set()
  let greeted = false
  for (let i = 0; i < 1800; i++) {
    const before = city.people
    const done = city.step(1 / 60)
    if (city.people > before && city.workers[before].gesture === 'wave') greeted = true
    for (const w of city.workers) {
      assert.ok(w.progress >= 0 && w.progress <= 1)
      if (w.gesture === 'cheer' && done.length) seen.add('cheer')
      if (w.goal < 0 || w.walking) continue
      if (w.goal === w.play && w.gesture === 'dance') seen.add('dance')
      if (w.goal === w.job && w.gesture === 'clap') seen.add('clap')
      if (w.goal === w.home && w.gesture === 'wave') seen.add('wave')
    }
  }
  assert.ok(greeted)
  assert.deepEqual(seen, new Set(['wave', 'clap', 'dance', 'cheer']))
  for (let t = 0; t < 600 && !city.workers.some((w) => w.gesture); t++) city.step(1 / 60)
  const i = city.workers.findIndex((w) => w.gesture)
  assert.ok(town(city.save()).workers.every((w) => !w.gesture))
  assert.ok(i >= 0 && city.pick(i))
  assert.equal(city.workers[i].gesture, '')
})
test('a builder can be grabbed, thrown and land safely while the site is reassigned', () => {
  const city = town()
  const site = index(5, 6)
  city.paint(site, 'home')
  play(city, 2)
  const i = city.workers.findIndex((w) => w.goal === site && w.work)
  assert.ok(i >= 0)
  assert.ok(city.pick(i))
  const w = city.workers[i]
  city.hold(i, 10, 3, 1.5)
  play(city, 1)
  assert.equal(w.x, 10)
  assert.equal(w.motion.height, 1.5)
  assert.ok(city.workers.some((other) => other !== w && other.goal === site && other.work))
  city.drop(i, { vx: 6, vy: 4, vz: 0 })
  play(city, 0.25)
  assert.ok(w.x > 10 && w.motion.height > 1.5)
  play(city, 12)
  assert.equal(moving(w.motion), false)
  assert.equal(city.cells[site].progress, 1)
  assert.ok(w.goal >= 0 && !w.held && !w.work)
})
test('version one plots keep their full island after migration', () => {
  const save = town().save()
  const city = town({ version: 1, plots: save.plots, people: 6, units: save.units })
  assert.equal(city.land, 2)
  assert.equal(unpackTown(packTown(save).slice(0, 3)).land, 2)
})
