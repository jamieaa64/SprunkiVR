import test from 'node:test'
import assert from 'node:assert/strict'
import { travelRequests } from '../src/arcade/rail-travel.ts'
import { coachAt, longCoaches, nearRider, onPlatform, walkable, spacing } from '../src/arcade/rail-walk.mjs'
import { validMessage } from '../src/social/protocol.mjs'

test('meeting a moving rider uses a clear aisle in their actual coach', () => {
  for (const cars of [1, 2, 3, longCoaches.length]) {
    for (let coach = 0; coach < cars; coach++) {
      for (const local of [-2, -1.59, -0.2, 0, 0.48, 2.8, 3.68]) {
        const target = { x: 0, z: coach * spacing + local }
        const spot = nearRider(target, cars)
        assert.equal(coachAt(spot.z), coach)
        assert.equal(spot.x, 0)
        assert.ok(walkable(spot.x, spot.z, false, false, false, cars))
        assert.ok(Math.abs(spot.z - target.z) > 0.5)
      }
    }
  }
  for (const target of [{ x: 1, z: 0 }, { x: 8, z: 6 }, { x: 0, z: 2 * spacing }, { x: NaN, z: 1 }])
    assert.equal(nearRider(target, 2), undefined)
  const platform = nearRider({ x: 3.95, z: -1.55 }, 3)
  assert.ok(onPlatform(platform) && walkable(platform.x, platform.z, false))
})

test('only the invited player can approve the current transfer on the same leg', () => {
  const moves = [], packets = []
  let leg = 'valley/1'
  const host = travelRequests({ send(m) { packets.push(m) } }, false, 'E', key => key,
    () => true, () => leg, key => moves.push(key), () => {})
  host.propose('metro2', true)
  const [id] = packets.at(-1).data
  host.receive([id, 'metro2', 'yes'])
  assert.ok(host.asking)
  host.answer(false)
  host.propose('metro2')
  const [current] = packets.at(-1).data
  host.receive([id, 'metro2', 'yes'])
  host.receive([current, 'metro1', 'yes'])
  assert.ok(host.active)
  leg = 'valley/2'
  host.receive([current, 'metro2', 'yes'])
  assert.equal(host.active, false)
  host.propose('lift')
  const [last] = packets.at(-1).data
  host.receive([last, 'lift', 'yes'])
  host.receive([last, 'lift', 'yes'])
  assert.deepEqual(moves, ['lift'])
})

test('Rail travel messages carry only known destinations, roles and request numbers', () => {
  const packet = data => ({ type: 'rail', kind: 'travel', data })
  for (const [role, verb] of [['host', 'ask'], ['guest', 'yes']]) {
    const valid = packet([12, 'skyrail4', verb])
    assert.ok(validMessage(valid, role))
    assert.ok(!validMessage(valid, role === 'host' ? 'guest' : 'host'))
    for (const data of [[-1, 'lift', verb], [1, 'metro5', verb], [2, 'lift', verb, 1], [2, 'lift', 'extra']])
      assert.ok(!validMessage(packet(data), role))
  }
  assert.ok(validMessage({ type: 'rail', kind: 'action', data: [true, 3, 'waiting', 'meet'] }, 'guest'))
})

test('ignoring a trip cancels it and late replies do nothing', t => {
  let now = 100, moves = 0
  t.mock.method(performance, 'now', () => now)
  const sent = []
  const host = travelRequests({ send(m) { sent.push(m.data) } }, false, 'E', key => key,
    () => true, () => 'valley/1', () => moves++, () => {})
  host.propose('lift')
  const [id] = sent[0]
  now += 20001
  host.tick()
  assert.deepEqual(sent.at(-1), [id, 'lift', 'cancel'])
  host.receive([id, 'lift', 'yes'])
  assert.equal(moves, 0)
  assert.equal(host.active, false)
})

test('Stay here sends only the proposer on their way and cancellation leaves both in place', () => {
  for (const fromGuest of [true, false]) {
    const splits = [], sent = [], moves = []
    const player = guest => travelRequests({ send(m) { sent.push(m) } }, guest, guest ? 'J' : 'E',
      key => key, () => true, () => 'seaside/3', key => moves.push(key), () => {},
      (key, mover) => splits.push([guest, key, mover]), key => key === 'distance4')
    const host = player(false), visitor = player(true)
    function relay(toGuest) {
      const packet = sent.shift()
      assert.ok(validMessage(packet, toGuest ? 'host' : 'guest'))
      ;(toGuest ? visitor : host).receive(packet.data)
    }
    for (const cancel of [true, false]) {
      host.propose('distance4', fromGuest)
      relay(true)
      const guestReplies = cancel === fromGuest
      ;(guestReplies ? visitor : host).answer(false)
      if (guestReplies) relay(false)
      relay(true)
      assert.ok(!host.active && !visitor.active)
      assert.deepEqual(moves, [])
      assert.deepEqual(splits, cancel ? [] : [[false, 'distance4', fromGuest], [true, 'distance4', fromGuest]])
    }
  }
})
