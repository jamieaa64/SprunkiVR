import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attention } from '../src/arcade/rail-attention.mjs'
import { bins, cleanup, graceSeconds } from '../src/arcade/rail-cleanup.mjs'
import { hallStep } from '../src/arcade/rail-hall.mjs'
import { flight, launch, motion, throwVelocity } from '../src/physics.mjs'

test('a nearby face responds to a sustained look and waves once, then looks away', () => {
  const person = attention(2)
  const p = { x: 0, y: 0, z: -2 }
  const view = { origin: { x: 0, y: 1, z: 0 }, direction: { x: 0, y: 0, z: -1 } }
  const tick = () => person.watch(0.05, view, p)
  assert.equal(tick(), false)
  for (let i = 0; i < 7; i++) tick()
  assert.ok(person.wave > 0 && person.tilt < 0)
  assert.equal(person.yaw, 0)
  for (let i = 0; i < 40; i++) assert.ok(tick())
  assert.equal(person.wave, 0)
  view.direction = { x: 1, y: 0, z: 0 }
  assert.ok(tick())
  for (let i = 0; i < 15; i++) tick()
  assert.equal(tick(), false)
  p.z = -6
  for (let i = 0; i < 200; i++) assert.equal(tick(), false)
})

test('passing glances are staggered and do not trigger constant waves', () => {
  const a = attention(0), b = attention(1)
  const view = { origin: { x: 0, y: 1, z: 0 }, direction: { x: 0, y: 0, z: -1 } }
  const p = { x: 1.5, y: 0, z: 0 }
  for (let i = 0; i < 18; i++) {
    a.watch(0.1, view, p)
    assert.equal(b.watch(0.1, view, p), false)
  }
  assert.ok(a.watch(0.1, view, p))
  assert.equal(a.wave, 0)
  assert.equal(a.yaw, -Math.PI / 2)
})

function station() {
  const crew = cleanup()
  const visitors = bins.map(() => ({ position: {}, rotation: {} }))
  const items = bins.map(({ x }) => ({
    model: { position: { x: x / 2, y: 0.02, z: 6 } }, rest: 0, carried: false,
  }))
  const deposits = []
  function step() {
    visitors.forEach((v, i) => {
      Object.assign(v.position, { x: bins[i].x, y: 0, z: 4 })
      v.rotation.y = 0
    })
    crew.update(1 / 60, visitors, items, (item, bin) => deposits.push([items.indexOf(item), bins.indexOf(bin)]))
  }
  return { crew, items, step, deposits }
}

test('two helpers lift different treats, deliver them once and return to their walk', () => {
  const { crew, items, step, deposits } = station()
  for (const item of items) item.rest = graceSeconds - 0.1
  step()
  assert.ok(!crew.busy(0) && !crew.busy(1))
  for (const item of items) item.rest = graceSeconds
  for (let i = 0; i < 140; i++) step()
  assert.ok(items.every(item => item.carried && item.model.position.y >= 0.6))
  for (let i = 0; i < 500; i++) step()
  assert.deepEqual(deposits, [[0, 0], [1, 1]])
  assert.ok(!crew.busy(0) && !crew.busy(1))
})

test('taking back food while a helper approaches cancels the job', () => {
  const { crew, items, step, deposits } = station()
  items[0].rest = graceSeconds
  step()
  assert.ok(crew.busy(0) && !crew.busy(1))
  crew.cancel(items[0])
  items[0].rest = 0
  for (let i = 0; i < 300; i++) step()
  assert.deepEqual(deposits, [])
  assert.equal(crew.busy(0), false)
})

test('a bin blocks walking, and opening a still hand drops food without a kick', () => {
  const p = { x: bins[0].x, z: 3 }
  hallStep(p, 0, -2, true)
  assert.ok(p.z >= bins[0].z + 0.54)
  const body = motion()
  launch(body, 1.2, throwVelocity(undefined))
  flight(body, p, 0.1)
  assert.equal(p.x, bins[0].x)
  assert.ok(body.height < 1.2)
  launch(body, 1.2, throwVelocity({ vx: 1, vy: 0, vz: -1 }))
  flight(body, p, 0.1)
  assert.ok(body.height > 1.2 && p.x > bins[0].x && p.z < 2)
})
