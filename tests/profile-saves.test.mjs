import assert from 'node:assert/strict'
import test from 'node:test'
import { cast } from '../src/characters/catalog.mjs'
import { town } from '../src/arcade/town.mjs'
import { packTown, profiles } from '../src/social/saves.mjs'

function browser() {
  const jar = new Map()
  const writes = []
  const local = new Map()
  return {
    jar,
    writes,
    local,
    blocked: '',
    location: { protocol: 'https:' },
    get cookie() {
      return [...jar].map(([name, value]) => name + '=' + value).join('; ')
    },
    set cookie(value) {
      const [name, data] = value.split(';')[0].split('=')
      writes.push(name)
      if (name === this.blocked || value.length > 4096) return
      if (value.includes('Max-Age=0')) jar.delete(name)
      else jar.set(name, data)
    },
    defaultView: {
      localStorage: {
        get length() {
          return local.size
        },
        key: (i) => [...local.keys()][i],
        getItem: (key) => local.get(key) ?? null,
        setItem: (key, value) => local.set(key, value),
        removeItem: (key) => local.delete(key),
      },
    },
  }
}

function legacy(i) {
  const city = town().save()
  Object.assign(city, {
    people: 19,
    money: 999999 - i,
    land: 8,
    clock: 7.999,
    arrival: 4.999,
    mixed: true,
  })
  city.plots = city.plots.map(() => ({ type: 'track', progress: 0 }))
  city.units = Array.from({ length: 12 }, (_, n) => ({
    kind: 'track',
    at: city.plots.length - n - 1,
  }))
  const mask = (1 << 20) - 1
  return {
    album: {
      pack: 'dino',
      xp: 999999,
      sprunki: mask,
      dino: mask,
      sprunkiFoil: mask,
      dinoFoil: mask,
    },
    gold: 999999,
    name: 'XYZ'[i],
    mix: cast.map((_, n) => (n === 2 ? i : -1)),
    dinoMix: cast.map((_, n) => (n === 8 ? i : -1)),
    sound: 'Blend',
    hop: 86,
    kit: { sprunki: 9, dino: 8, gear: 3, progression: true },
    blaster: 30,
    muted: true,
    trayNames: false,
    cityNames: true,
    city: packTown(city),
  }
}
const encode = (data) => encodeURIComponent(JSON.stringify(data))
const read = (doc, key) => JSON.parse(decodeURIComponent(doc.jar.get(key)))

test('migrating three full web profiles keeps the whole save header small and reloads every game', (t) => {
  const doc = browser()
  for (let i = 0; i < 3; i++) doc.jar.set('sprunkivr_p' + i, encode(legacy(i)))
  doc.jar.set('sprunkivr_slot', '2')
  const before = doc.cookie.length
  const first = profiles(doc)
  assert.ok(first.available)
  assert.equal(first.active, 2)
  t.diagnostic(
    'Three full profiles, Cookie header value in bytes, ' + before + ' → ' + doc.cookie.length,
  )
  assert.ok(doc.cookie.length < 4096)
  doc.writes.length = 0
  const next = profiles(doc)
  assert.deepEqual(doc.writes, [])
  for (const [i, { town, ...profile }] of next.list.entries()) {
    const key = 'sprunkivr_p' + i
    assert.deepEqual({ ...profile, city: packTown(town) }, legacy(i))
    assert.deepEqual(Object.keys(read(doc, key)).sort(), [
      'album',
      'muted',
      'name',
      'trayNames',
      'v',
    ])
    assert.equal(read(doc, key).album.xp, undefined)
    assert.equal(read(doc, key + '_city').city, 'local')
    for (const game of ['vanilla', 'dino', 'hop', 'blaster', 'city'])
      assert.ok(doc.jar.has(key + '_' + game))
  }
  doc.jar.set('sprunkivr_p2_hop', '%QQ')
  assert.deepEqual(profiles(doc).current, { ...next.current, hop: 0 })
  doc.local.set('sprunkivr.itch.city.example', 'keep')
  doc.jar.set('unrelated', 'keep')
  assert.ok(next.clearGameData())
  assert.deepEqual([...doc.jar], [['unrelated', 'keep']])
  assert.deepEqual([...doc.local], [['sprunkivr.itch.city.example', 'keep']])
})

test('an interrupted upgrade keeps the original and retries without rolling back newer scores', () => {
  for (const blocked of ['sprunkivr_p0_city', 'sprunkivr_p0']) {
    const doc = browser()
    const original = encode(legacy(0))
    doc.jar.set('sprunkivr_p0', original)
    doc.blocked = blocked
    const book = profiles(doc)
    assert.equal(book.available, false)
    book.best('hop', 123)
    book.mute(false)
    assert.equal(doc.jar.get('sprunkivr_p0'), original)
    doc.blocked = ''
    const recovered = profiles(doc)
    assert.equal(recovered.current.hop, 123)
    assert.deepEqual(packTown(recovered.current.town), legacy(0).city)
    assert.equal(read(doc, 'sprunkivr_p0').v, 2)
    assert.ok(doc.cookie.length < original.length)
  }
})

test('saving a game only touches its own cookie and a stale tab cannot undo another game', () => {
  const doc = browser()
  const a = profiles(doc)
  const b = profiles(doc)
  a.best('hop', 50)
  b.earnGold()
  b.mix(legacy(1).mix)
  a.sound('Blend')
  b.mute(true)
  assert.deepEqual(doc.writes, [
    'sprunkivr_p0_hop',
    'sprunkivr_p0_blaster',
    'sprunkivr_p0_vanilla',
    'sprunkivr_p0_dino',
    'sprunkivr_p0',
  ])
  const saved = profiles(doc).current
  assert.equal(saved.hop, 50)
  assert.equal(saved.gold, 1)
  assert.equal(saved.muted, true)
  assert.equal(saved.sound, 'Blend')
  assert.deepEqual(saved.mix, legacy(1).mix)
})

test('a legacy itch library migrates entirely inside its own storage namespace', () => {
  const doc = browser()
  doc.local.set('sprunkivr.itch.all.sprunkivr_p0', JSON.stringify(legacy(0)))
  profiles(doc, 'all').best('hop', 100)
  const profile = profiles(doc, 'all').current
  assert.equal(profile.hop, 100)
  assert.equal(profile.album.xp, 999999)
  assert.deepEqual(packTown(profile.town), legacy(0).city)
  assert.equal(profiles(doc, 'hop').current.hop, 0)
  assert.equal(doc.cookie, '')
  assert.ok([...doc.local.keys()].every((key) => key.startsWith('sprunkivr.itch.all.')))
})

test('a tab without the stored map cannot replace another port’s large town with a fresh autosave', () => {
  const doc = browser()
  doc.jar.set('sprunkivr_p1', encode(legacy(1)))
  profiles(doc).select(1)
  const other = browser()
  for (const [key, data] of doc.jar) other.jar.set(key, data)
  const book = profiles(other)
  assert.equal(book.city().save(town().save()), false)
  book.toggleNames('cityNames')
  book.best('hop', 100)
  assert.deepEqual(other.writes, ['sprunkivr_p1_hop'])
  assert.deepEqual(packTown(profiles(doc).city().load()), legacy(1).city)
})

test('an empty legacy profile upgrades without allocating five unused game cookies', () => {
  const doc = browser()
  const { town, ...defaults } = profiles(doc).current
  doc.jar.set('sprunkivr_p0', encode(defaults))
  const before = doc.cookie.length
  const book = profiles(doc)
  assert.deepEqual(doc.writes, ['sprunkivr_p0'])
  assert.ok(doc.cookie.length < before / 2)
  book.best('hop', 12)
  assert.deepEqual([...doc.jar.keys()], ['sprunkivr_p0', 'sprunkivr_p0_hop'])
  assert.equal(profiles(doc).current.hop, 12)
})

test('Hop checkpoints survive best scores, full profiles and reload in web and standalone saves', () => {
  for (const target of ['', 'hop']) {
    const doc = browser()
    if (!target) for (let i = 0; i < 3; i++) doc.jar.set('sprunkivr_p' + i, encode(legacy(i)))
    const book = profiles(doc, target)
    const run = (i) => [
      2,
      999999 - i,
      10,
      3,
      10,
      270,
      59,
      2 ** 27 - 1,
      127,
      7,
      127,
      63,
      127,
      63,
      127,
      63,
      127,
      63,
      127,
      1,
    ]
    for (let i = 0; i < 3; i++) {
      book.select(i)
      assert.ok(book.saveHop(run(i)))
      book.best('hop', 429)
    }
    assert.ok(doc.cookie.length < 4096)
    const loaded = profiles(doc, target)
    for (const [i, profile] of loaded.list.entries()) {
      assert.deepEqual(profile.run, run(i))
      assert.equal(profile.hop, 429)
    }
    assert.ok(loaded.saveHop(null))
    assert.equal(profiles(doc, target).current.run, undefined)
    assert.deepEqual(profiles(doc, target).list[1].run, run(1))
    assert.ok(loaded.clearGameData())
    assert.ok(profiles(doc, target).list.every((profile) => !profile.run))
  }
})

test('Hop rejects invalid checkpoints independently of the record and reports denied writes', () => {
  const doc = browser()
  const run = [1, 7, 5, 1, 6, 22, 17, 3, 3, 1]
  const meadow = [2, 7, 4, 3, 6, 22, 3, 3, 67, 1, 64, 1, 64, 0, 0, 0, 0, 0, 0, 1]
  assert.ok(profiles(doc).saveHop(meadow))
  assert.deepEqual(profiles(doc).current.run, meadow)
  for (const bad of [
    {},
    [],
    run.slice(1),
    meadow.with(2, 5),
    meadow.with(8, 3),
    meadow.with(6, 2),
    meadow.with(11, 64),
    meadow.with(13, 1).with(6, 4),
    meadow.with(-1, 2),
    ...[2, 0, 11, 4, -1, 1, 29, 2 ** 27, 64, 4].map((value, i) => run.with(i, value)),
  ]) {
    doc.jar.set('sprunkivr_p0_hop', encode({ hop: 172, run: bad }))
    const book = profiles(doc)
    assert.equal(book.current.hop, 172)
    assert.equal(book.current.run, undefined)
    assert.equal(book.saveHop(bad), false)
  }
  doc.blocked = 'sprunkivr_p0_hop'
  const temporary = profiles(doc)
  assert.equal(temporary.saveHop(run), false)
  assert.deepEqual(temporary.current.run, run)
  assert.equal(profiles(doc).current.run, undefined)
})

test('Rail money, paint and unlocks follow one profile and reset independently in both players', () => {
  for (const target of ['', 'rail']) {
    const doc = browser()
    const book = profiles(doc, target)
    assert.equal(book.current.rail, undefined)
    assert.ok(book.saveRail(48, 2, true))
    book.select(1)
    assert.equal(book.current.rail, undefined)
    assert.ok(book.saveRail(100, 1, false))
    assert.equal(book.saveRail(-1, 4, true), false)
    book.select(0)
    const next = profiles(doc, target)
    assert.deepEqual(next.current.rail, { balance: 48, paint: 2, unlocked: true })
    assert.ok(next.saveRail(0, 0, false))
    const last = profiles(doc, target)
    assert.deepEqual(last.current.rail, { balance: 0, paint: 0, unlocked: false })
    assert.deepEqual(last.list[1].rail, { balance: 100, paint: 1, unlocked: false })
    assert.ok(last.clearGameData())
    assert.equal(profiles(doc, target).list[1].rail, undefined)
  }
})

test('bad or blocked Rail saves cannot award unlocks on reload', () => {
  const doc = browser()
  doc.blocked = 'sprunkivr_p0_rail'
  doc.jar.set(doc.blocked, encode({ balance: 1000000, paint: 2, unlocked: true }))
  const book = profiles(doc)
  assert.equal(book.current.rail, undefined)
  assert.equal(book.saveRail(50, 1, true), false)
  assert.equal(profiles(doc).current.rail, undefined)
})

test('Rail depot inventory persists separately by player on the web and in standalone builds', () => {
  for (const target of ['', 'rail']) {
    const doc = browser()
    const book = profiles(doc, target)
    const inventory = { style: 0, trains: 3, colours: 33 }
    assert.ok(book.saveRail(50, 5, false, inventory))
    assert.equal(book.saveRail(0, 0, true, { ...inventory, trains: 256 }), false)
    assert.equal(book.saveRail(0, 0, true, { ...inventory, trains: 65537 }), false)
    assert.equal(book.saveRail(0, 6, false, inventory), false)
    book.select(1)
    assert.equal(book.current.rail, undefined)
    assert.ok(book.saveRail(0, 0, false, { style: 1, trains: 2, colours: 1 }))
    const next = profiles(doc, target)
    assert.deepEqual(next.list[0].rail, { ...inventory, balance: 50, paint: 5, unlocked: false })
    assert.equal(next.current.rail.trains, 2)
    const commuter = { style: 8, trains: 258, colours: 1 }
    assert.ok(next.saveRail(0, 0, false, commuter))
    assert.equal(next.saveRail(0, 0, false, { ...commuter, style: 9 }), false)
    assert.deepEqual(profiles(doc, target).current.rail, { ...commuter, balance: 0, paint: 0, unlocked: false })
    assert.ok(next.clearGameData())
    assert.equal(profiles(doc, target).list[0].rail, undefined)
  }
})

test('a blocked savings goal stays temporary and malformed goals are ignored', () => {
  const doc = browser()
  doc.cookie = 'sprunkivr_p0_railGoal=' + encodeURIComponent(JSON.stringify([5, 12, 0]))
  const book = profiles(doc)
  assert.equal(book.current.railGoal, undefined)
  doc.blocked = 'sprunkivr_p0_railGoal'
  assert.equal(book.saveRailGoal([5, -1, 0]), false)
  assert.deepEqual(book.current.railGoal, [5, -1, 0])
  assert.equal(profiles(doc).current.railGoal, undefined)
})

test('Rail careers stay separate from Free Play, the other slots and standalone builds', () => {
  const doc = browser()
  for (const target of ['', 'rail']) {
    const book = profiles(doc, target)
    for (let slot = 0; slot < 3; slot++) {
      book.select(slot)
      assert.equal(book.current.career, undefined)
      assert.equal(book.current.railGoal, undefined)
      assert.ok(book.saveRailGoal([8, slot, 1]))
      assert.equal(book.saveRailGoal([8, 3, 2]), false)
      assert.equal(book.saveRailGoal([16, -1, 0]), false)
      assert.ok(book.saveRail(90 + slot, 1, false))
      assert.ok(book.saveCareer([45 + slot, 7, [1, 0, 1, 0, 1, 1, 0], 4, 0]))
      assert.equal(book.saveCareer([132, 10, [1, 0, 0, 0, 0, 0, 0], 4, 0]), false)
      assert.equal(book.saveCareer([123, -1, [0, 0, 0, 0, 0, 0, 0], 0, 0]), false)
      assert.equal(book.saveCareer([1, 1, [], 1, 1]), false)
    }
    const restored = profiles(doc, target)
    restored.list.forEach(({ rail, career, railGoal }, slot) => {
      assert.deepEqual(railGoal, [8, slot, 1])
      assert.equal(rail.balance, 90 + slot)
      assert.deepEqual(career, [45 + slot, 7, [1, 0, 1, 0, 1, 1, 0], 4, 0])
    })
    assert.ok(restored.clearGameData())
    assert.equal(profiles(doc, target).current.career, undefined)
    assert.equal(profiles(doc, target).current.railGoal, undefined)
  }
})
