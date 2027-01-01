import test from 'node:test'
import assert from 'node:assert/strict'
import { trainPerformance } from '../src/arcade/train-comfort.ts'

// These defines normally come from Vite. Keep the stub in this test process.
globalThis.__ITCH__ = false
const { railGraphics } = await import('../src/arcade/rail-graphics.ts')

function storage(t, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
}

test('Rail uses separate display defaults and ignores malformed device preferences', t => {
  const data = new Map()
  storage(t, { getItem: key => data.get(key) ?? 'invalid', setItem: (key, value) => data.set(key, value) })
  const graphics = railGraphics()
  assert.equal(graphics.low(false), false)
  assert.equal(graphics.low(true), true)
  graphics.choose('vrHigh')
  assert.equal(railGraphics().low(true), false)
  graphics.choose('screenLow')
  const next = railGraphics()
  assert.equal(next.low(false), true)
  assert.equal(next.low(true), false)
})

test('denied storage keeps changes live for this Rail visit', t => {
  const denied = () => { throw new Error('Storage blocked') }
  storage(t, { getItem: denied, setItem: denied })
  const graphics = railGraphics()
  graphics.choose('vrHigh')
  assert.equal(graphics.low(true), false)
  assert.equal(railGraphics().low(true), true)
})

test('Rail adjusts edge detail only in VR and restores it on session end or game exit', () => {
  let session = null, detail = 0.32
  const performance = trainPerformance({
    getSession: () => session,
    getFoveation: () => detail,
    setFoveation: level => { detail = level },
  })
  const frame = low => performance.check(false, undefined, low)
  frame(true)
  assert.equal(detail, 0.32)
  session = { frameRate: 90 }
  frame(true)
  assert.equal(detail, 0.5)
  frame(false)
  assert.equal(detail, 0.32)
  frame(true)
  session = null
  frame(false)
  assert.equal(detail, 0.32)
  session = { frameRate: 90 }
  frame(true)
  performance.reset()
  assert.equal(detail, 0.32)
})
