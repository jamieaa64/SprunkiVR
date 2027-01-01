import assert from 'node:assert/strict'
import { test } from 'node:test'
import { receiver, validMessage, maxPacket } from '../src/social/protocol.mjs'
import { passVelocity } from '../src/arcade/rail-hall.mjs'
import { flight, launch, motion } from '../src/physics.mjs'

const packet = (kind, data) => ({ type: 'rail', kind, data })
const input = data => packet('hallInput', data)
const request = (...args) => packet('hallAction', [0, 1, ...args])
const item = [12, 2, 1, 0.7, 0.28, 2.4, 0.55, 0.12, 0, 0]
const group = [item, [], [], [], [], []]
const crew = [[-3, 2, 0, 0.02, 0.5], []]
const state = (food = group, helpers = crew) => packet('hallState', [0, 9, [0.4, 10, 1], food, helpers, 1])

test('only the host publishes food, shift credits and helper poses', () => {
  const frame = state()
  assert.ok(validMessage(frame, 'host'))
  assert.ok(JSON.stringify(frame).length < maxPacket)
  assert.equal(validMessage(frame, 'guest'), false)
  assert.equal(validMessage({ ...frame, balance: 500 }, 'host'), false)
  const bad = [
    state([item, item, [], [], [], []]),
    state([item, [13, ...item.slice(1)], [], [], [], []]),
    state([item]), state(group, [[0, 0, 0, 0, NaN], []]),
    state([[0, ...item.slice(1)], [], [], [], [], []]),
    state([[1, 6, ...item.slice(2)], [], [], [], [], []]),
    state([[...item, 'recipe'], [], [], [], [], []]),
  ]
  for (const m of bad) assert.equal(validMessage(m, 'host'), false)
})

test('guests can reach, lift and release within bounds without sending a wallet, text or custom art', () => {
  const step = [7, 2, 0.12, 0.12, -0.81, [0.6, -0.1, 0.08], false]
  for (const m of [input(step), input([0]), request('serve'), request('order', 5, 2, 4),
    request('lift', 1, -3), request('release', 4, 12, [7.5, 0, -3])]) {
    assert.ok(validMessage(m, 'guest'))
    assert.equal(validMessage(m, 'host'), false)
  }
  for (const m of [input([14]), input([0, 1, 3, 4, 0, [], false]), input([...step, 'name']),
    request('serve', 1), request('order', 0, 0, 5), request('pay', 1), request('lift', 6, 2),
    request('lift', 0, 0), request('release', 1, 13, [0, 1, 2]),
    request('release', 1, 1, [1, 0, Infinity]), request('release', 1, 0, [9, 0, 0])])
    assert.equal(validMessage(m, 'guest'), false)
})

test('hall movement uses the motion budget while claims and throws count as button presses', () => {
  const read = receiver('guest', () => 0)
  for (let i = 0; i < 60; i++) assert.ok(read(JSON.stringify(input([0, 0, 0, 0, 0, [], false]))))
  const claim = JSON.stringify(request('lift', 1, 3))
  for (let i = 0; i < 32; i++) assert.ok(read(claim))
  assert.equal(read(claim), null)
})

test('longer passes meet a waiting player at chest height, short passes stay in hand', () => {
  const start = { x: 1, y: 1.32, z: 4 }
  assert.equal(passVelocity(start, { x: 1.5, z: 4 }), undefined)
  for (const d of [1.25, 3, 5]) {
    const body = motion(), p = { ...start }
    const v = passVelocity(p, { x: 1, z: 4 + d })
    launch(body, start.y, v)
    flight(body, p, d / v.vz)
    assert.ok(Math.abs(p.z - (4 + d)) < 0.001)
    assert.ok(Math.abs(body.height - 0.84) < 0.001)
  }
})
