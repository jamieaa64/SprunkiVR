import { counterStock, gateX, hallLines, hallStep, shiftsEnabled } from '../src/arcade/rail-hall.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { index, town } from '../src/arcade/town.mjs'
import { excursion } from '../src/arcade/rail-excursion.mjs'
import { hasShops, spacing, stairX, walk, walkable } from '../src/arcade/rail-walk.mjs'
import { cavernLine, metroLine, skyrailLine, valleyLine } from '../src/arcade/valley.mjs'

test('City excursions use connected trains in save order without changing the town', () => {
  const saved = town().save()
  saved.units[0].style = 'tube'
  saved.units.push({ kind: 'track', at: index(6, 1), style: 'electric' })
  const original = structuredClone(saved)
  const { model, trains } = excursion(saved, 'sprunki', 'wood')
  assert.deepEqual(trains.map(t => t.style), ['tube', 'electric'])
  assert.equal(trains[0], model.units[0])
  trains[1].stopped = true
  for (let i = 0; i < 160; i++) model.step(0.05)
  assert.notEqual(trains[0].at, original.units[0].at)
  assert.deepEqual(saved, original)
})

test('A loan train needs two linked tiles but no money or permanent train purchase', () => {
  const saved = town().save()
  saved.units = []
  saved.money = 0
  const { trains, model } = excursion(saved, 'sprunki', 'mono')
  assert.equal(trains[0].style, 'mono')
  assert.equal(model.save().money, 0)
  assert.deepEqual(saved.units, [])
  for (const [i, plot] of saved.plots.entries())
    if (plot.type === 'track' && i !== index(1, 1)) plot.type = ''
  saved.units.push({ kind: 'track', at: index(1, 1) })
  assert.equal(excursion(saved, 'sprunki', 'steam'), undefined)
  assert.ok(excursion(undefined, 'sprunki', 'steam').trains.length)
})

test('Ticket hall entrances stop both players at busy stations while the stairs and aisle stay open', () => {
  for (const line of [valleyLine, cavernLine, metroLine, skyrailLine]) {
    assert.ok(hasShops(line, 0) && hasShops(line, line.end))
    assert.equal(hasShops(line, 1), false)
    assert.equal(hasShops(line, 2), false)
  }
  for (const below of [false, true]) {
    const player = { x: 3, z: spacing }
    walk(player, 6, 0, false, true, below, 1, true)
    assert.ok(player.x > 5.45 && player.x <= 5.57)
    assert.equal(walkable(stairX, spacing, false, true, below, 1, true), true)
    assert.equal(walkable(5.5, spacing, false, false, below, 1, false), true)
    walk(player, 0, 6, false, true, below, 1, true)
    assert.ok(player.z > spacing + 5.9)
  }
})

test('each walkable Central passage reaches its line and the ticket booths and counters block walking', () => {
  for (const [i, x] of gateX.entries()) {
    const p = { x, z: 5 }
    assert.equal(hallStep(p, 0, -10, true), hallLines[i])
    assert.ok(p.z > -4)
  }
  for (const large of [true, false]) {
    const p = { x: 0, z: 6 }
    hallStep(p, 20, 0, large)
    assert.ok(p.x < (large ? 8.7 : 4.1))
    p.x = 0
    hallStep(p, 0, -20, large)
    assert.ok(p.z >= 1.5)
  }
})

test('shops keep three recent recipes each and never charge a wallet for staff credit', () => {
  const stock = counterStock()
  assert.ok(!stock.buy(() => false))
  for (let i = 0; i < 5; i++) stock.serve('bakery', i)
  stock.serve('pizza', 'pesto')
  assert.deepEqual(stock.recipes.bakery, [4, 3, 2])
  assert.deepEqual(stock.recipes.pizza, ['pesto'])
  for (let n = 0; n < 6; n++) assert.ok(stock.buy(() => false))
  assert.ok(!stock.buy(() => false))
  assert.ok(stock.buy(amount => amount === 2))
  assert.equal(shiftsEnabled(true, false), false)
  assert.equal(shiftsEnabled(true, true), true)
  assert.equal(shiftsEnabled(false, false), true)
})
