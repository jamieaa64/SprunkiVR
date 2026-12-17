import test from 'node:test'
import assert from 'node:assert/strict'
import { town, index } from '../src/arcade/town.mjs'
import { fleet } from '../src/arcade/railway.mjs'
import { packTown, unpackTown } from '../src/social/saves.mjs'

test('upgrade and flatten a live railway without destroying the train or charging twice', () => {
  const city = town()
  const train = city.units[0]
  const start = city.money
  for (const x of [2, 3, 4]) assert.ok(city.paint(index(x, 9), 'bridge'))
  assert.equal(city.units[0], train)
  assert.equal(city.money, start - 15)
  assert.equal(city.paint(train.at, 'bridge'), false)
  assert.equal(city.money, start - 15)
  for (const [x, level] of [
    [1.5, 0],
    [2, 0.145],
    [2.5, 0.29],
    [3, 0.29],
    [4, 0.145],
    [4.5, 0],
  ])
    assert.equal(city.heightAt(x, 9), level)
  assert.ok(city.paint(train.at, 'track'))
  assert.equal(city.money, start - 15)
  assert.ok(city.paint(train.at, 'beam'))
  assert.equal(city.money, start - 18)
  assert.equal(city.paint(index(4, 4), 'tunnel'), false)
  assert.equal(city.cells[index(4, 4)].type, 'home')
})

test('all designs and rail upgrades survive compact saves and old trains default to steam', () => {
  for (const [id] of fleet) {
    const city = town()
    assert.ok(city.paint(index(4, 3), 'beam'))
    assert.ok(city.paint(index(4, 3), 'train', id))
    const packed = packTown(city.save())
    assert.equal(packed[2][0].length, 2)
    const restored = town(unpackTown(packed))
    assert.equal(restored.units[0].style, 'steam')
    assert.equal(restored.units.at(-1).style, id)
    assert.deepEqual(restored.save(), city.save())
    packed[2].push([packed[2][0][0], city.units[0].at, 99])
    assert.equal(unpackTown(packed).units.length, 3)
  }
})

test('stopping, doors and backing around bends keep every car on the same path', () => {
  const city = town()
  const v = city.units[0]
  const positions = () =>
    [
      v,
      ...v.history.map((at, i) => ({
        ...v,
        at,
        to: v.history[i - 1] ?? v.at,
      })),
    ].map((part) => city.travel(part))
  city.step(0.01)
  city.step(0.05)
  const start = positions()
  assert.equal(start.length, 3)
  v.stopped = true
  city.step(0.04)
  v.stopped = false
  v.doors = true
  city.step(0.04)
  assert.deepEqual(positions(), start)
  v.doors = false
  v.backward = true
  let last = start
  for (let n = 0; n < 300; n++) {
    city.step(0.01)
    const current = positions()
    assert.equal(current.length, 3)
    current.forEach(({ x, z }, i) => assert.ok(Math.hypot(x - last[i].x, z - last[i].z) < 0.014))
    last = current
  }
  assert.ok(last[0].z < 7)
  v.backward = false
  for (let n = 0; n < 300; n++) city.step(0.01)
  positions().forEach(({ x, z }, i) => assert.ok(Math.hypot(x - start[i].x, z - start[i].z) < 1e-8))
})

test('points choose the next junction relative to travel and then return to automatic', () => {
  for (const [choice, z] of [
    ['left', 8],
    ['right', 10],
    ['straight', 9],
  ]) {
    const city = town()
    const v = city.units[0]
    for (const side of [8, 10]) assert.ok(city.paint(index(4, side), 'track'))
    v.signal = choice
    for (let i = 0; i < 105; i++) city.step(1 / 60)
    assert.equal(v.at, index(4, 9))
    assert.equal(v.to, index(z === 9 ? 5 : 4, z))
    assert.equal(v.signal, '')
  }
})
