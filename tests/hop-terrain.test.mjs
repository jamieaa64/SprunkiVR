import test from 'node:test'
import assert from 'node:assert/strict'
import { course } from '../src/arcade/hop-course.mjs'
import { halfWidth, heroHeight, moveRunner } from '../src/arcade/hop-terrain.mjs'

function runner(x, y, vy = 0) {
  return { pos: { x, y }, vx: 0, vy, grounded: vy === 0 }
}

for (const hz of [20, 60, 90]) {
  const dt = 1 / hz
  test('solid sides and undersides stop a missed jump at ' + hz + ' Hz', () => {
    for (let level = 1; level <= 10; level++) {
      const route = course(42, level)
      const [a, b, y] = route.high[0]
      const shelf = route.solids.find((s) => s.a === a && s.y === y)
      for (const dir of [1, -1]) {
        const edge = dir > 0 ? a - halfWidth : b + halfWidth
        const p = runner(edge - 0.01 * dir, y - 0.12, -1)
        p.vx = 4.45 * dir
        moveRunner(route, p, p.pos.x + p.vx * dt, dt, 0)
        assert.equal(p.pos.x, edge)
        assert.equal(p.vx, 0)
        assert.ok(!p.grounded && p.pos.y < y)
      }
      const x = (a + b) / 2
      const below = runner(x, shelf.bottom - heroHeight - 0.01, 12.3)
      moveRunner(route, below, x, dt, 0)
      assert.equal(below.pos.y, shelf.bottom - heroHeight)
      assert.equal(below.vy, 0)
      const above = runner(x, y + 0.01, -11)
      moveRunner(route, above, x, dt, 0)
      assert.equal(above.pos.y, y)
      assert.ok(above.grounded)
    }
  })

  test('Meadow hills support running in either direction at ' + hz + ' Hz', () => {
    for (const seed of [19, 42, 609991]) {
      for (const level of [1, 2]) {
        const route = course(seed, level)
        for (const l of route.links) {
          if (l.kind !== 'hill' && l.kind !== 'down') continue
          for (const dir of [-1, 1]) {
            const p = dir === 1 ? runner(l.x - 0.28, l.floor) : runner(l.end + 0.28, l.y)
            const goal = dir === 1 ? l.end + 0.28 : l.x - 0.28
            for (let i = 0; i < 2 * hz && dir * (goal - p.pos.x) > 0; i++) {
              moveRunner(route, p, p.pos.x + dir * dt * 4.45, dt, i * dt)
              assert.ok(p.grounded)
            }
            assert.ok(dir * (goal - p.pos.x) <= 0)
            assert.equal(p.pos.y, dir === 1 ? l.y : l.floor)
          }
        }
      }
    }
  })
}

test('a moon bridge supports the runner only while lit', () => {
  const route = course(42, 3)
  const [a, b, y] = route.bridges[0]
  const x = (a + b) / 2
  const p = runner(x, y)
  moveRunner(route, p, x, 0.05, 3.45)
  assert.ok(p.grounded)
  moveRunner(route, p, x, 0.05, 3.51)
  assert.ok(!p.grounded && p.pos.y < y)
})
