import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, profiles, validMix, unpackTown } from '../src/social/saves.mjs'
import { cast } from '../src/characters/catalog.mjs'
import { field, home, slots } from '../src/mix.mjs'
import { town } from '../src/arcade/town.mjs'
import { localAddress, questRelay, roomTransport } from '../src/social/transport.mjs'

test('room setup keeps hosted relays, LAN and single-computer testing separate', () => {
  const wifi = new URL('https://192.168.1.12:4443')
  const web = new URL('https://games.example.org')
  const loopback = new URL('http://localhost:4173')
  assert.equal(roomTransport(web), undefined)
  assert.equal(roomTransport(wifi, ' ', '', true).relay, 'wss://192.168.1.12:4443/local-room')
  assert.equal(roomTransport(loopback).relay, 'ws://127.0.0.1:5280')
  assert.equal(roomTransport(loopback, '', '', true).relay, undefined)
  for (const site of [web, wifi, loopback]) {
    assert.deepEqual(roomTransport(site, ' pk_pub_test '), { projectKey: 'pk_pub_test', relay: undefined })
    assert.equal(roomTransport(site, '', ' https://relay.example.org ').relay, 'https://relay.example.org')
    assert.throws(() => roomTransport(site, '', 'http://relay.example.org'))
  }
})

test('local rooms stay on the private Quest HTTPS address', () => {
  assert.equal(questRelay(new URL('https://10.0.0.8:4443/')), 'wss://10.0.0.8:4443/local-room')
  for (const origin of ['http://10.0.0.8:4443', 'https://10.0.0.8:4173', 'https://127.0.0.1:4443',
    'https://games.example.org:4443', 'https://10.0.0.8.example.org:4443', 'https://198.51.100.1:4443'])
    assert.equal(questRelay(new URL(origin)), undefined)
})

test('only loopback and private IPv4 are local addresses', () => {
  for (const port of ['4173', '4443', '5173'])
    assert.equal(localAddress('local.example.org', port), false)
  for (const host of [
    'localhost',
    '127.0.0.1',
    '[::1]',
    '10.0.0.4',
    '192.168.1.25',
    '172.16.0.1',
    '172.31.255.255',
  ])
    assert.equal(localAddress(host), true, host)
  for (const host of [
    'sprunkivr.vercel.app',
    'local.sprunkivr.org',
    'dev.sprunkivr.org',
    'game.test',
    'localhost.test',
    '10.0.0.4.test',
    '192.168.0.1.example',
    '172.15.255.255',
    '172.32.0.1',
    '[2001:db8::1]',
    '10.6.2.256',
    '192.169.1.1',
    '192.0.2.1',
  ])
    assert.equal(localAddress(host), false, host)
})

function cookies() {
  const values = new Map()
  return {
    location: { protocol: 'https:' },
    get cookie() {
      return [...values.values()].join('; ')
    },
    set cookie(value) {
      assert.match(value, /; SameSite=Strict; Secure$/)
      values.set(value.split('=')[0], value.split(';')[0])
    },
  }
}

test('gold, spending and the fourth Hop level are saved per player', () => {
  const doc = cookies()
  const book = profiles(doc)
  book.best('hop', 172)
  assert.equal(book.buyHeart(), false)
  for (let i = 0; i < 12; i++) book.earnGold()
  assert.equal(book.buyHeart(), true)
  assert.equal(book.buyHeart(), false)
  book.select(1)
  assert.equal(book.current.gold, 0)
  const restored = profiles(doc)
  restored.select(0)
  assert.equal(restored.current.gold, 2)
  assert.equal(restored.current.hop, 172)
})

test('three one-letter profiles keep separate music, city, scores and mute after reload', () => {
  const doc = cookies()
  const book = profiles(doc)
  assert.deepEqual(
    book.list.map((p) => p.name),
    ['A', 'B', 'C'],
  )
  assert.equal(initial('é'), '')
  assert.equal(book.rename('AB'), false)
  assert.equal(book.rename('e'), true)
  const mix = cast.map(() => home)
  mix[0] = field
  mix[1] = 3
  book.mix([...mix, home])
  book.best('hop', 12)
  book.best('hop', 6)
  book.mute(true)
  const saved = town().save()
  saved.plots[0] = { type: 'shop', progress: 0.237 }
  saved.units = Array.from({ length: 12 }, () => saved.units[0])
  const first = book.city()
  assert.equal(first.save(saved), true)
  book.select(1)
  assert.equal(first.save(town().save()), false)
  assert.equal(book.current.muted, false)
  assert.equal(book.current.mix[0], home)
  book.best('blaster', 22)
  book.city().save(saved)
  book.select(2)
  book.city().save(saved)
  book.select(7)
  assert.ok(doc.cookie.length < 4096)
  const loaded = profiles(doc)
  assert.equal(loaded.active, 2)
  assert.equal(loaded.current.blaster, 0)
  loaded.select(1)
  assert.equal(loaded.current.blaster, 22)
  loaded.select(0)
  assert.equal(loaded.current.name, 'E')
  assert.equal(loaded.current.hop, 12)
  assert.equal(loaded.current.muted, true)
  assert.deepEqual(loaded.current.mix, mix)
  assert.equal(loaded.city().load().units.length, 12)
  assert.deepEqual(loaded.city().load().plots[0], { type: 'shop', progress: 0.24 })
})

test('city and music name toggles are independent and saved per profile', () => {
  const doc = cookies()
  const book = profiles(doc)
  assert.equal(book.current.cityNames, false)
  assert.equal(book.current.trayNames, true)
  book.toggleNames('cityNames')
  assert.equal(book.current.trayNames, true)
  book.toggleNames('trayNames')
  book.select(1)
  assert.equal(book.current.cityNames, false)
  assert.equal(book.current.trayNames, true)
  const loaded = profiles(doc)
  loaded.select(0)
  assert.equal(loaded.current.cityNames, true)
  assert.equal(loaded.current.trayNames, false)
})

test('an existing city is imported only for the first profile', () => {
  const doc = cookies()
  const legacy = town().save()
  legacy.people = 10
  doc.defaultView = { localStorage: { getItem: () => JSON.stringify(legacy) } }
  const book = profiles(doc)
  book.select(1)
  assert.equal(book.city().load(), undefined)
  book.select(0)
  assert.equal(book.city().load().people, 10)
  delete doc.defaultView
  assert.equal(profiles(doc).city().load().people, 10)
})

test('invalid save data and blocked cookies leave a usable temporary profile', () => {
  const book = profiles({
    location: { protocol: 'http:' },
    get cookie() {
      return 'sprunkivr_p0=%QQ; sprunkivr_slot=9'
    },
    set cookie(_) {},
  })
  assert.equal(book.current.name, 'A')
  book.rename('j')
  assert.equal(book.current.name, 'J')
  assert.equal(book.available, false)
  assert.equal(unpackTown([3, 'bad', []]), undefined)
  for (const mix of [[3, 3], [slots, home], [2.5, home], [field - 1, home], [], null])
    assert.equal(validMix(mix, 2), false)
  assert.equal(validMix([field, field, home, home, 0], 5), true)
})

test('Blaster friends, mode and earned equipment stay with one local profile', () => {
  const jar = cookies()
  const book = profiles(jar)
  const initial = { sprunki: 8, dino: 8, gear: 1, progression: false }
  assert.deepEqual(book.current.kit, initial)
  assert.equal(book.befriend('sprunki', 0), false)
  for (let n = 0; n < 20; n++) book.earnGold()
  book.playProgression(true)
  for (const i of [-1, 3, 19, 0.5, 32]) assert.equal(book.befriend('sprunki', i), false)
  assert.equal(book.befriend('other', 0), false)
  assert.ok(book.befriend('sprunki', 0))
  assert.equal(book.befriend('sprunki', 0), false)
  assert.equal(book.current.gold, 10)
  assert.equal(book.unlockGear(3, 1), false)
  assert.ok(book.unlockGear(3, 2))
  assert.equal(book.unlockGear(3, 2), false)
  book.best('blaster', 50)
  const again = profiles(jar)
  assert.deepEqual(again.current.kit, { sprunki: 9, dino: 8, gear: 9, progression: true })
  assert.equal(again.current.gold, 10)
  assert.equal(again.current.blaster, 50)
  again.select(1)
  assert.deepEqual(again.current.kit, initial)
})
