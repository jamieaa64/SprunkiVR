import assert from 'node:assert/strict'
import test from 'node:test'
import { guestWalk, platformEdge, walk } from '../src/arcade/rail-walk.mjs'

test('guest camera walks on every frame between delayed Rail snapshots at the host speed', () => {
  for (const fps of [30, 60, 90]) {
    const camera = guestWalk()
    const host = { x: 4, z: 1 }
    let sent = 0
    for (let i = 0; i < fps; i++) {
      const received = i / fps >= sent
      if (received) {
        host.z = 1 + 1.75 * Math.max(0, sent - 0.2)
        sent += 1 / 12
      }
      const previous = host.z
      camera.update(host, received, 1 / fps, 0, 1)
      assert.equal(host.z, previous)
      assert.ok(Math.abs(camera.position.z - (1 + 1.75 * (i + 1) / fps)) < 1e-6)
    }
    // The last input is still travelling to the host when the stick lifts.
    const stopped = camera.position.z
    for (let i = 0; i < fps; i++) {
      if (i === Math.floor(0.18 * fps)) host.z = 2.72
      camera.update(host, true, 1 / fps, 0, 0)
      if (i < 0.15 * fps) assert.equal(camera.position.z, stopped)
    }
    assert.deepEqual(camera.position, host)
  }
})

test('guest camera respects walls, diagonal speed, lost frames and transfers', () => {
  const camera = guestWalk()
  const host = { x: platformEdge, z: 0 }
  camera.update(host, true, 1 / 60, -1, 0, false, false)
  assert.deepEqual(camera.position, host)
  const expected = { ...host }
  walk(expected, 1.75 / 60 / Math.SQRT2, 1.75 / 60 / Math.SQRT2, false)
  camera.update(host, true, 1 / 60, 1, 1)
  assert.deepEqual(camera.position, expected)
  for (let i = 0; i < 90; i++) {
    camera.update(host, false, 1 / 60, 1, 0)
    assert.ok(camera.position.x - host.x <= 1.75 * 0.35 + 1e-6)
  }
  assert.deepEqual(camera.position, host)
  camera.update({ x: 4, z: 10 }, true, 1 / 60, 0, 0)
  assert.deepEqual(camera.position, { x: 4, z: 10 })
  camera.reset()
  assert.equal(camera.position, undefined)
})
