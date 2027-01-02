import test from 'node:test'
import assert from 'node:assert/strict'
import { careerOrder } from '../src/arcade/rail-career.mjs'
import { depot, paints } from '../src/arcade/rail-depot.mjs'
import { careerFleet, fleet } from '../src/arcade/rail-fleet.mjs'
import { service } from '../src/arcade/valley.mjs'

test('one list cycles through the entire fleet without changing the active train or paint', () => {
  const shop = depot()
  shop.begin(8)
  shop.preview(3)
  assert.equal(shop.count, fleet.length)
  for (const id of careerOrder) {
    assert.equal(shop.example, careerFleet[id])
    shop.cycle(1)
  }
  assert.equal(shop.candidate, 8)
  shop.cycle(-1)
  assert.equal(shop.example[1], 'King Sprunki')
  shop.inspect(fleet.length)
  assert.equal(shop.candidate, 15)
  assert.equal(shop.tint, 3)
  assert.equal(shop.selected[0], 'express')
  assert.equal(shop.paint, 0)
})

test('the free paint restores the engine’s own livery after a custom colour', () => {
  const shop = depot()
  for (const [bay, name] of [[10, 'Sprunkiman green'], [11, 'Skimmer blue'], [15, 'Royal purple']]) {
    shop.inspect(bay)
    shop.preview(2)
    assert.equal(shop.paintName(), 'Forest green')
    shop.preview(0)
    assert.equal(shop.paintName(), name)
    assert.equal(shop.cost(), 0)
  }
})

test('every saved train opens the same bay in both modes', () => {
  for (const [style, train] of fleet.entries()) {
    const bay = careerFleet.findIndex(([key]) => key === train[0])
    const shop = depot({ style })
    shop.begin()
    assert.equal(shop.candidate, bay)
    assert.equal(shop.example, train)
    assert.equal(shop.equipped, true)
    shop.begin(bay)
    assert.equal(shop.candidate, bay)
    assert.equal(shop.example, train)
  }
})

test('the original train stays High Speed and the new Electric is free to equip and reload', () => {
  const shop = depot({ style: 1, trains: 3, paint: 0, colours: 1 })
  const trip = service(0)
  assert.equal(shop.selected[1], 'High Speed')
  shop.inspect(9)
  assert.equal(shop.example[1], 'Electric')
  assert.equal(shop.cost(), 0)
  assert.ok(shop.apply(trip))
  assert.deepEqual(shop.stock(), [8, 65535, 1])
  const reload = depot({ ...shop.save(), paint: shop.paint })
  assert.equal(reload.selected[0], 'electric')
  reload.inspect(1)
  assert.equal(reload.example[0], 'express')
  assert.equal(reload.cost(), 0)
})

test('previews and declined purchases leave the active train and wallet alone', () => {
  const trip = service(249)
  const shop = depot()
  const original = shop.save()
  shop.cycle(-1)
  shop.preview(2)
  assert.equal(shop.example[0], 'steam')
  assert.equal(shop.selected[0], 'express')
  assert.equal(shop.paint, 0)
  assert.equal(shop.cost(), 250)
  assert.equal(shop.apply(trip), false)
  assert.deepEqual(shop.save(), original)
  assert.equal(trip.money, 249)
  shop.begin()
  assert.equal(shop.equipped, true)
  assert.equal(shop.cost(), 0)
  assert.equal(trip.spend(-1), false)
  assert.equal(trip.spend(0.5), false)
})

test('Free Play keeps Electric at 8 while Career has two distinct railcars', () => {
  const shop = depot({ style: 8, trains: 258 })
  shop.begin()
  assert.equal(shop.example[0], 'electric')
  shop.begin(8)
  assert.equal(shop.example[0], 'local')
  assert.equal(shop.count, fleet.length)
  shop.inspect(9)
  assert.equal(shop.example[0], 'electric')
  shop.begin()
  assert.equal(shop.example[0], 'electric')
})

test('purchases charge once and paint stays available across the fleet', () => {
  const trip = service(250)
  const shop = depot()
  shop.cycle(-1)
  shop.preview(2)
  assert.ok(shop.apply(trip))
  assert.equal(trip.money, 0)
  assert.ok(shop.apply(trip))
  const next = depot({ ...shop.save(), paint: shop.paint, balance: trip.money })
  assert.equal(next.selected[0], 'steam')
  assert.equal(next.paint, 2)
  next.cycle(1)
  assert.equal(next.example[0], 'express')
  assert.ok(next.apply(trip))
  next.cycle(1)
  next.preview(0)
  assert.ok(next.apply(trip))
  assert.equal(trip.money, 0)
})

test('honour previously earned colours and distinguish new balances from ownership', () => {
  const shop = depot({ balance: 250, paint: 2 })
  assert.equal(shop.paint, 2)
  assert.equal(shop.paintCost(1), 0)
  assert.equal(shop.paintCost(2), 0)
  assert.equal(shop.paintCost(3), 75)
  const fresh = depot({ ...depot().save(), balance: 1000, paint: 0 })
  assert.equal(fresh.paintCost(2), 250)
  fresh.preview(99)
  assert.equal(fresh.tint, 0)
})

test('unlock everything covers every design and paint, reset keeps all trains and only the starter paint', () => {
  const shop = depot()
  const ids = new Set()
  shop.unlock()
  for (const _ of fleet) {
    shop.cycle(-1)
    ids.add(shop.example[0])
    for (const i of paints.keys()) {
      shop.preview(i)
      assert.equal(shop.cost(), 0)
    }
  }
  assert.deepEqual(ids, new Set(fleet.map(([id]) => id)))
  const reset = depot()
  assert.equal(reset.unlocked, false)
  for (const _ of fleet) {
    reset.cycle(1)
    assert.equal(reset.trainCost(), 0)
  }
  assert.equal(reset.paintCost(1), 100)
})

test('visitors can spawn modern and steam trains but cannot equip unowned paint', () => {
  const shop = depot()
  const before = shop.save()
  shop.inspect(10)
  shop.preview(2)
  assert.equal(shop.spawn(), false)
  assert.deepEqual(shop.save(), before)
  shop.preview(0)
  for (const i of careerOrder) {
    shop.inspect(i)
    assert.ok(shop.spawn())
    assert.equal(shop.selected, careerFleet[i])
    assert.equal(shop.save().colours, before.colours)
  }
})
