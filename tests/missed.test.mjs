import { test } from 'node:test'
import assert from 'node:assert/strict'
import { missedWords, sessionLog } from '../src/arcade/missed.mjs'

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

test('failed attempts keep repeats across reloads, cap the trail and clear both views', () => {
  const storage = device()
  const first = missedWords(storage)
  for (let i = 0; i < 500; i++) first.add('swang')
  first.add('Simon says skate!')
  first.add('sprunkidev')
  const next = missedWords(storage)
  assert.equal(next.recent().length, 500)
  assert.deepEqual(next.recent().slice(0, 3), ['skate', 'swang', 'swang'])
  assert.deepEqual(next.list(), [
    ['swang', 500],
    ['skate', 1],
  ])
  next.clear()
  assert.deepEqual(first.list(), [])
  assert.deepEqual(first.recent(), [])
})
test('migrate previous counts without guessing an order for historical attempts', () => {
  const storage = device()
  storage().setItem('sprunkivr.simon.missed.1', JSON.stringify([['sail', 3]]))
  const log = missedWords(storage)
  assert.deepEqual(log.recent(), [])
  log.add('sail')
  assert.deepEqual(log.list(), [['sail', 4]])
  assert.deepEqual(missedWords(storage).recent(), ['sail'])
})
test('submitted commands are opt-in, bounded, clearable and never restored', () => {
  const log = sessionLog()
  log.add('jump', 'exact', 'jump')
  assert.deepEqual(log.entries, [])
  log.recording = true
  for (const word of ['<b>', 'sprunkidev', 'test@example.org', 'a.test', '010223', 'go 1234'])
    log.add(word, 'miss', '')
  assert.deepEqual(log.entries, [])
  log.add('Jump 3 times!', 'exact', 'jump once')
  assert.deepEqual(log.entries, [['Jump 3 times!', 'jump once']])
  for (let i = 0; i < 203; i++) log.add('guitar', 'miss', '')
  log.recording = false
  log.add('after', 'miss', '')
  assert.equal(log.entries.length, 200)
  assert.deepEqual(log.entries[0], ['guitar', 'Miss'])
  assert.deepEqual(sessionLog().entries, [])
  log.clear()
  assert.deepEqual(log.entries, [])
})
