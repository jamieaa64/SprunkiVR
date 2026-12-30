import assert from 'node:assert/strict'
import test from 'node:test'
import { guestWalk, platformEdge, walk } from '../src/arcade/rail-walk.mjs'

test('guest camera walks on every frame between delayed Rail snapshots at the host speed', () => {
  for (const fps of [30, 60, 90]) {
    const camera = guestWalk()
    const host = { x: 4, z: 1 }
    let sent = 0, ack = 0
    // Echo delayed inputs in batches, including a direction change before
    // the first stop has made the round trip.
    const path = [1]
    for (let i = 1; i <= fps * 3; i++) {
      const dz = i <= fps ? 1 : i > 1.25 * fps && i <= 1.75 * fps ? -1 : 0
      path.push(path.at(-1) + dz * 1.75 / fps)
      const received = i / fps >= sent
      if (received) {
        ack = Math.max(0, i - Math.ceil(fps * 0.68))
        host.z = path[ack]
        sent += 1 / 12
      }
      camera.update(host, received, 1 / fps, 0, dz, false, false, false, false, 3, false, i, ack)
      assert.equal(host.z, path[ack])
      assert.ok(Math.abs(camera.position.z - path[i]) < 1e-6)
    }
    assert.deepEqual(camera.position, host)
  }
})

test('a held input repeated by the host during jitter does not move a stopped camera twice', () => {
  const camera = guestWalk()
  const update = (tick, received, ack, z, dz) =>
    camera.update({ x: 4, z }, received, 1 / 60, 0, dz, false, false, false, false, 3, false, tick, ack)
  for (let i = 1; i <= 30; i++) update(i, true, 0, 0, 1)
  const stopped = camera.position.z
  for (let i = 31; i <= 60; i++) {
    update(i, i === 31, 20, stopped, 0)
    assert.equal(camera.position.z, stopped)
  }
  update(61, true, 50, stopped, 0)
  assert.equal(camera.position.z, stopped)
  // A real discrepancy must still settle on the host's position.
  for (let i = 62; i < 100; i++) update(i, true, i - 10, stopped - 0.1, 0)
  assert.equal(camera.position.z, stopped - 0.1)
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
