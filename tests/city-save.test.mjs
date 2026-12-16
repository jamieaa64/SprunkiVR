import assert from 'node:assert/strict'
import test from 'node:test'
import { town, area, index, types } from '../src/arcade/town.mjs'
import { packTown, unpackTown, profiles } from '../src/social/saves.mjs'

const legacy = 'sprunkivr.city.1'
function storage() {
  const cookies = new Map()
  const mirror = new Map()
  return {
    blocked: false,
    mirror,
    location: { protocol: 'https:' },
    get cookie() {
      return [...cookies.values()].join('; ')
    },
    set cookie(value) {
      if (!this.blocked) cookies.set(value.split('=')[0], value.split(';')[0])
    },
    defaultView: {
      localStorage: {
        getItem: (key) => mirror.get(key),
        setItem: (key, value) => mirror.set(key, value),
      },
    },
  }
}

test('new attractions and prize flags round-trip without renumbering existing plots', () => {
  const save = town().save()
  save.land = 8
  save.earned = 63
  for (const [i, type] of ['carousel', 'pond', 'observatory'].entries())
    save.plots[save.plots.length - 1 - i] = { type, progress: 0.85 }
  const packed = packTown(save)
  assert.equal(packed[4][3], 63)
  assert.deepEqual(unpackTown(packed), save)
  packed[4].pop()
  assert.deepEqual(unpackTown(packed), { ...save, earned: 0 })
  for (const invalid of [-1, 64, '63', 1.5, null]) {
    packed[4][3] = invalid
    assert.equal(unpackTown(packed).earned, 0)
  }
})

test('invalid dimensions, tile IDs, population and clocks are rejected without loading a town', () => {
  const [people, grid, units, budget, options] = packTown(town().save())
  for (const invalid of [
    null,
    [people, grid],
    [people, grid, null],
    [people, grid + grid, units, budget, options],
    [people, grid.repeat(10), units],
    [people, 'zz' + grid.slice(2), units],
    [people, '01' + grid.slice(2), units],
    [people, grid, units, { length: 4 }],
    [20, grid, units],
    ['3', grid, units],
    [people, grid, units, [1, -1, 0, 0]],
    [people, grid, units, [1, 0, 8000, 0]],
    [people, grid, units, [1, 0, 0, 5000]],
    [people, grid, units, [1e6, 0, 0, 0]],
  ])
    assert.equal(unpackTown(invalid), undefined)
})

test('discard invalid vehicle and bed references while retaining valid profile data', () => {
  const packed = packTown(town().save())
  const [kind, at] = packed[2][0]
  packed[2].push(
    null,
    ['__proto__', at],
    [{ toString: null }, at],
    [kind, -1],
    [kind, {}],
    [types.indexOf('road'), at],
    [kind, index(4, 4)],
    [kind, area],
  )
  packed[4] = ['yes', 'script', 'zz'.repeat(19), 7]
  const doc = storage()
  doc.cookie = 'sprunkivr_p0=' + encodeURIComponent(JSON.stringify({ name: 'Y', city: packed }))
  const book = profiles(doc)
  const city = book.city().load()
  assert.equal(book.current.name, 'Y')
  assert.equal(city.units.length, 2)
  assert.equal(city.info, 'Hover')
  assert.equal(city.mixed, false)
  assert.equal(city.earned, 7)
  assert.ok(city.homes.every((id) => id === -1))
})

test('slot one can recover a full city when profile cookies stop accepting writes', () => {
  const doc = storage()
  const book = profiles(doc)
  const city = book.city()
  assert.ok(city.save(town().save()))
  doc.blocked = true
  const full = town().save()
  full.land = 8
  full.earned = 37
  full.units = []
  full.plots = full.plots.map(() => ({ type: 'observatory', progress: 0.12345678901234567 }))
  assert.ok(city.save(full))
  assert.equal(book.available, false)
  assert.ok(doc.mirror.get(legacy).length > 65536)
  const restored = profiles(doc)
  assert.deepEqual(restored.city().load(), full)
  restored.select(1)
  assert.equal(restored.city().load(), undefined)
  assert.equal(restored.city().save(full), false)
  doc.blocked = false
  assert.deepEqual(profiles(doc).city().load(), full)
  // Drop just the original uncompressed mirror. The primary map is now separate.
  doc.mirror.delete(legacy)
  assert.deepEqual(profiles(doc).city().load(), unpackTown(packTown(full)))
})

test('malformed local mirrors are ignored and unavailable storage reports save failure', () => {
  const doc = storage()
  const save = town().save()
  for (const raw of [
    '{',
    JSON.stringify({ ...save, plots: [null] }),
    JSON.stringify({ ...save, version: 99 }),
    JSON.stringify({ ...save, unexpected: 'x'.repeat(100000) }),
  ]) {
    doc.mirror.set(legacy, raw)
    assert.equal(profiles(doc).city().load(), undefined)
    assert.equal(doc.cookie, '')
  }
  doc.blocked = true
  doc.defaultView.localStorage.setItem = () => {
    throw Error('quota')
  }
  assert.equal(profiles(doc).city().save(save), false)
})
