import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  motion,
  moving,
  launch,
  flight,
  releaseMotion,
  spring,
  reflectRim,
  bump,
} from '../src/physics.mjs'
import { bounds, stroll } from '../src/stroll.mjs'

test('a flick launches in the direction of the last movement and a pause cancels it', () => {
  const hand = releaseMotion()
  hand.sample(0, 0, 0, 0)
  hand.sample(0.002, 0, 0, 0.02)
  assert.equal(hand.velocity(0.02), undefined)
  hand.sample(0.22, 0.1, -0.12, 0.04)
  hand.sample(0.22, 0.1, -0.12, 0.04)
  const { vx, vy, vz } = hand.velocity(0.04)
  assert.ok(vx > 0 && vx <= 3.8 && vy > 0 && vz < 0)
  assert.equal(hand.velocity(0.3), undefined)
  hand.sample(12, 8, 5, 0.42)
  assert.equal(hand.velocity(0.42), undefined)
})

test('throws bounce from the lawn and edges then come to rest at different refresh rates', () => {
  const distances = []
  for (const hz of [30, 60, 72, 90, 120]) {
    const m = motion(),
      p = { x: 2.64, z: -3.7 }
    launch(m, 0.6, { vx: 3, vy: 1.2, vz: 2 })
    let impacts = 0
    for (let i = 0; i < 3 * hz; i++) {
      if (flight(m, p, 1 / hz, bounds) > 0.85) impacts++
      assert.ok(
        m.height >= 0 &&
          p.x >= bounds.left &&
          p.x <= bounds.right &&
          p.z >= bounds.back &&
          p.z <= bounds.front,
      )
    }
    assert.ok(impacts >= 2 && !moving(m))
    assert.ok(p.x < 2 && p.z < -4)
    distances.push(p.x)
  }
  assert.ok(Math.max(...distances) - Math.min(...distances) < 0.04)
})

test('tossed friends can bump a walker and return to normal social behaviour', () => {
  const sim = stroll(['J', 'E', 'T-rex', 'Oren', 'Pinki'], () => 0.42)
  sim.drop(0, 0, -4, 0, { vx: 2.4, vy: 0.72, vz: 0 })
  sim.drop(3, 0.423, -4)
  sim.tick(0.01)
  const [a, , , b] = sim.actors
  assert.ok(b.motion.vx > 1 && a.motion.vx < b.motion.vx)
  const speed = b.motion.vx
  bump(a, b, Math.abs(b.x - a.x))
  assert.equal(b.motion.vx, speed)
  sim.drop(4, -1, -4, 0.5)
  let talked = false
  for (let i = 0; i < 1200; i++) {
    sim.tick(1 / 60)
    talked ||= b.talking || b.kiss > 0
  }
  assert.ok(talked && !moving(a.motion) && !moving(b.motion))
})

test('the shared landing spring converges without dependence on frame rate', () => {
  const peak = []
  for (const hz of [30, 60, 90, 120]) {
    const s = spring()
    s.kick(-4)
    for (let n = 1; n <= hz * 2; n++) {
      const value = s.step(1 / hz)
      if (n === hz / 10) peak.push(value)
    }
    assert.equal(s.step(1 / hz), 0)
  }
  assert.ok(peak.every((p) => p < 0 && Math.abs(p - peak[0]) < 1e-6))
})

test('the circular rim reflects just the outward component of a note', () => {
  const p = { x: 5.1, z: 0 },
    dir = { x: 0.8, z: -0.6 }
  assert.ok(reflectRim(p, dir, 5))
  assert.ok(p.x < 5)
  assert.deepEqual(dir, { x: -0.8, z: -0.6 })
  assert.equal(reflectRim(p, dir, 5), false)
})
