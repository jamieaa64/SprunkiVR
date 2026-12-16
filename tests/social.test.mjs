import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, profiles, validMix, unpackTown } from '../src/social/saves.mjs'
import { cast } from '../src/characters/catalog.mjs'
import { field, home, slots } from '../src/mix.mjs'
import { town } from '../src/arcade/town.mjs'
import { invite, endpoint } from '../server/invitations.mjs'
import { localAddress } from '../src/social/transport.mjs'

test('only loopback, private IPv4 and the named Mac server can use direct multiplayer', () => {
  for (const port of ['4173', '4443', '5173']) {
    assert.ok(localAddress('local.sprunkivr.org', port))
    for (const other of ['dev.sprunkivr.org', 'sprunkivr.org', 'local.sprunkivr.org.example'])
      assert.equal(localAddress(other, port), false)
  }
  assert.equal(localAddress('local.sprunkivr.org', '443'), false)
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

const offer = 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'
test('only the owner decides a specific request and only the accepted guest sees the answer', async () => {
  const store = new Map()
  const call = (q) => invite(store, q, 0)
  const { code, token } = await call({ op: 'create', name: 'J' })
  assert.match(code, /^[A-Z]{8}$/)
  const join = { op: 'join', code, offer, name: 'E' }
  const check = { op: 'check', code, token }
  assert.ok((await call({ op: 'list' })).error)
  assert.ok((await call({ ...join, offer: offer + 'm=audio 9 RTP/AVP 0\r\n' })).error)
  const first = await call(join)
  assert.ok((await call(join)).error)
  assert.ok((await call({ ...check, token: first.token })).error)
  const pending = await call(check)
  assert.equal(pending.name, 'E')
  const approve = { op: 'accept', code, token, request: pending.request, answer: offer }
  assert.ok((await call({ ...approve, token: first.token })).error)
  assert.equal((await call({ ...approve, op: 'reject' })).status, 'done')
  const poll = { op: 'poll', code, token: first.token }
  assert.equal((await call(poll)).status, 'rejected')
  const second = await call(join)
  assert.ok((await call(approve)).error)
  assert.equal((await call({ ...poll, token: second.token })).status, 'waiting')
  const next = await call(check)
  assert.equal((await call({ ...approve, request: next.request })).status, 'done')
  assert.equal((await call(poll)).answer, undefined)
  assert.equal((await call({ ...poll, token: second.token })).answer, offer)
  assert.ok((await call(join)).error)
  assert.ok((await invite(store, { ...poll, token: second.token }, 30001)).error)
})

test('a guest can withdraw, and pending requests and unused codes expire', async () => {
  const store = new Map()
  const { code, token } = await invite(store, { op: 'create', name: 'J' }, 0)
  const join = { op: 'join', code, name: 'E', offer }
  const guest = await invite(store, join, 1)
  const check = { op: 'check', code, token }
  assert.equal((await invite(store, { op: 'withdraw', code, token: guest.token }, 2)).status, 'left')
  assert.deepEqual(await invite(store, check, 3), {})
  assert.ok((await invite(store, join, 4)).token)
  assert.deepEqual(await invite(store, check, 90005), {})
  assert.ok((await invite(store, join, 300000)).error)
})

test('the room service refuses reads, cross-origin requests and oversized posts', async () => {
  const service = endpoint(new Map())
  const headers = { host: 'game.test', origin: 'https://game.test', 'content-type': 'application/json' }
  async function send(options) {
    const res = {
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v
      },
      end() {},
    }
    await service(
      { method: 'POST', headers, socket: { encrypted: true }, body: { op: 'list' }, ...options },
      res,
    )
    assert.equal(res.headers['Cache-Control'], 'private, no-store')
    return res.statusCode
  }
  assert.equal(await send({ method: 'GET' }), 405)
  assert.equal(await send({ headers: { ...headers, origin: 'https://other.test' } }), 403)
  assert.equal(await send({ body: { op: 'join', offer: 'x'.repeat(16000) } }), 413)
})

test('approval arriving during a guest poll cannot be mistaken for expiry', async () => {
  const store = new Map()
  const { code, token } = await invite(store, { op: 'create', name: 'J' })
  const guest = await invite(store, { op: 'join', name: 'E', code, offer })
  const { request } = await invite(store, { op: 'check', code, token })
  const concurrent = {
    async get(key) {
      const result = store.get(key)
      if (key === code + '-join')
        await invite(store, { op: 'accept', code, token, request, answer: offer })
      return result
    },
  }
  const decision = await invite(concurrent, { op: 'poll', code, token: guest.token })
  assert.equal(decision.status, 'accepted')
})

test('hosted room validates transport, operation and byte budget before accessing Redis', async () => {
  let transactions = 0
  const service = endpoint(
    {
      transact: async () => {
        transactions++
        return {}
      },
    },
    true,
  )
  const send = async (body, origin = 'https://game.test') => {
    const res = { setHeader() {}, end() {} }
    await service(
      {
        method: 'POST',
        headers: { host: 'game.test', origin, 'content-type': 'application/json' },
        socket: { encrypted: true, remoteAddress: '127.0.0.1' },
        body,
      },
      res,
    )
    return res.statusCode
  }
  const create = { op: 'create', name: 'E', relay: true }
  assert.equal(await send(create, 'http://game.test'), 403)
  assert.equal(await send({ ...create, name: '😀'.repeat(4100) }), 413)
  for (const invalid of [
    { ...create, name: 'AA' },
    { ...create, offer: 'x' },
    { ...create, relay: false },
    { op: 'unknown', relay: true },
    { op: 'check', code: 'ABCDEFGH', relay: true, token: 'bad' },
    { op: 'join', code: 'ABCDEFGH', relay: true, name: 'E', text: 'hi' },
  ])
    assert.equal(await send(invalid), 400)
  assert.equal(transactions, 0)
  assert.equal(await send(create), 200)
  assert.equal(transactions, 1)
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
