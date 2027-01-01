import test from 'node:test'
import assert from 'node:assert/strict'
import { coastLength, inlet, milepost, shore, step, waterline } from '../src/arcade/rail-shore.mjs'
import { seasideLine, outingX } from '../src/arcade/valley.mjs'

test('seaside has broad beaches, passages inland and rocky headlands with a gap for the sea view', () => {
  const beach = shore(302)
  assert.ok(beach.edge - beach.foot > 34 && beach.cliff < 1)
  for (const s of [780, 2890]) assert.ok(shore(s).foot > 85)
  for (const s of [1418, 1560, 2130, 3970]) {
    const { edge, cliff, rock, foot } = shore(s)
    assert.ok(rock > .8 && cliff > 11 && edge - foot < 7)
  }
  assert.ok(shore(1495).cliff < 1)
})

test('inlets pass below complete bridge tiles, clear of all station approaches', () => {
  const bridges = []
  for (let start = 0; start < coastLength; start += 60) {
    const mid = start + 30
    if (inlet(mid)) {
      bridges.push(mid)
      assert.ok(shore(mid).edge < -6)
      assert.ok(Math.abs(mid - Math.round(mid / seasideLine.span) * seasideLine.span) > 100)
    }
    for (let s = start + step; s < start + 60; s += step) {
      assert.equal(inlet(s), inlet(mid))
      const { foot, edge } = shore(s)
      assert.ok(edge > foot)
      if (!inlet(mid)) assert.ok(foot > 10)
    }
  }
  assert.equal(bridges.length, 3)
})

test('breakers track the baked shoreline through bends, return journeys and origin changes', () => {
  const period = seasideLine.calls.length * seasideLine.span
  assert.equal(period, coastLength * 2)
  const track = s => outingX(seasideLine, s)
  for (let s = -720; s < period + 720; s += step) {
    const start = Math.floor(s / 60) * 60
    const offset = track(start) + (track(start + 60) - track(start)) * (s - start) / 60
    const shoreX = waterline(s)
    assert.ok(Math.abs(shoreX - offset - shore(milepost(-s)).edge) < 1e-6)
    assert.ok(Math.abs(shoreX - waterline(s + period)) < 1e-6)
    const sample = Math.round((shoreX + 32) * 1.4)
    assert.ok(sample >= 0 && sample <= 255)
  }
})
