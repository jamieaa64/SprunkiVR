import assert from 'node:assert/strict'
import test from 'node:test'
import { guestDoors, guestWalk, platformEdge, walk } from '../src/arcade/rail-walk.mjs'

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

test('guest door panels respond immediately and coast through delayed snapshots', () => {
  for (const [stage, transition, from] of [['waiting', 'opening', 0], ['ready', 'reopening', 0], ['boarded', 'closing', 1]]) {
    const panel = guestDoors()
    panel.request(stage)
    let last = from
    for (let frame = 0; frame < 50; frame++) {
      const shown = panel.update(1 / 60, frame < 30 ? stage : transition, from)
      const step = (shown - last) * (from ? -1 : 1)
      assert.ok(step >= 0 && step < 0.024)
      if (frame < 30) assert.ok(step > 0 && shown < 1 && shown > 0)
      last = shown
    }
    assert.equal(panel.update(0.1, from ? 'ready' : 'boarded', 1 - from), 1 - from)
  }
})

test('unaccepted door taps ease back, and changing service clears the preview', () => {
  const panel = guestDoors()
  panel.request('waiting')
  for (let i = 0; i < 10; i++) panel.update(0.1, 'waiting', 0)
  assert.equal(panel.update(0.05, 'waiting', 0), 0.84)
  for (let i = 0; i < 20; i++) panel.update(0.05, 'waiting', 0)
  assert.equal(panel.update(0.05, 'waiting', 0), 0)
  panel.request('boarded')
  panel.reset()
  assert.equal(panel.update(0.01, 'boarded', 1), 1)
  panel.request('running')
  assert.equal(panel.update(0.01, 'running', 1), 1)
})
