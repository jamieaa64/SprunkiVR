import { test } from 'node:test'
import assert from 'node:assert/strict'
import { missedWords } from '../src/arcade/missed.mjs'

function device() {
  const data = new Map()
  return () => ({
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  })
}
test('missed words stay on one device, merge repeat attempts and survive a reload', () => {
  const storage = device()
  const first = missedWords(storage)
  first.add('Simon says SKATEBOARD!')
  first.add('play   guitar')
  first.add('skateboard')
  first.add('guiter')
  assert.deepEqual(first.list(), [
    ['skateboard', 2],
    ['guiter', 1],
    ['play guitar', 1],
  ])
  const reopened = missedWords(storage)
  assert.deepEqual(reopened.list(), first.list())
  assert.deepEqual(missedWords(device()).list(), [])
  reopened.clear()
  assert.deepEqual(first.list(), [])
})

test('skip empty input, contact information, markup and long submissions', () => {
  const local = missedWords(device())
  for (const value of [
    '',
    '  ',
    'ABC123',
    '+1234',
    'a@b.com',
    'hi.example',
    '<b>',
    'a'.repeat(49),
    'one two three four five six',
  ])
    local.add(value)
  assert.deepEqual(local.list(), [])
})

test('the most recent 100 distinct attempts fit even when browser storage is blocked', () => {
  const local = missedWords(() => {
    throw Error('disabled')
  })
  local.add('first')
  for (let i = 0; i < 100; i++)
    local.add('word' + String.fromCharCode(97 + Math.floor(i / 26), 97 + (i % 26)))
  assert.ok(local.temporary)
  assert.equal(local.list().length, 100)
  assert.ok(!local.list().some(([word]) => word === 'first'))
  local.clear()
  assert.deepEqual(local.list(), [])
})

test('malformed browser data does not break play or inject HTML', () => {
  const bad = missedWords(() => ({ getItem: () => '{', setItem: () => {} }))
  assert.deepEqual(bad.list(), [])
  const mixed = missedWords(() => ({
    getItem: () => JSON.stringify([['<img>', 1], ['abc', -1], null, ['valid', 2]]),
  }))
  assert.deepEqual(mixed.list(), [['valid', 2]])
})
