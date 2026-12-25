import assert from 'node:assert/strict'
import test from 'node:test'
import { walkingSwipe } from '../src/arcade/rail-swipe.mjs'

test('walking ignores tap jitter and keeps an out-and-back swipe distinct from a tap', () => {
  const gesture = walkingSwipe()
  const move = (x, y) => gesture.move(x, y, 390, 844)
  for (let i = 0; i < 6; i++) {
    assert.equal(move(2, 3), undefined)
    assert.equal(move(-2, -3), undefined)
  }
  assert.equal(move(6, 0), undefined)
  const forward = move(2, 0)
  assert.ok(forward.yaw > 0)
  assert.equal(move(-8, 0).yaw, -forward.yaw)
  assert.ok(move(1, 0).yaw > 0)
  gesture.reset()
  assert.equal(move(1, 0), undefined)
})

test('swipes follow the finger, independent of phone orientation and event frequency', () => {
  const gesture = walkingSwipe()
  const portrait = gesture.move(84, -42, 390, 844)
  assert.ok(portrait.yaw > 0 && portrait.pitch < 0)
  gesture.reset()
  const landscape = gesture.move(42, -21, 844, 390)
  assert.equal(landscape.yaw * 2, portrait.yaw)
  assert.equal(landscape.pitch * 2, portrait.pitch)
  assert.ok(gesture.move(-10, 15, 844, 390).pitch > 0)
})
