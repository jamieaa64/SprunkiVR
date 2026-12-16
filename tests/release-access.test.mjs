import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboard } from '../server/dashboard.mjs'
import { dashboardAddress } from '../src/social/transport.mjs'
import { profiles } from '../src/social/saves.mjs'

test('dashboard links require the exact development IP or home subnet', () => {
  for (const host of ['127.0.0.1', '192.168.0.1', '192.168.0.100', '192.168.0.250'])
    assert.equal(dashboardAddress(host), true, host)
  for (const host of [
    'localhost',
    '[::1]',
    '127.0.0.2',
    '10.0.0.1',
    '172.16.1.1',
    '192.168.1.2',
    '192.168.0.256',
    '192.168.0.10.example',
    'local.sprunkivr.org',
    'staging.sprunkivr.org',
  ])
    assert.equal(dashboardAddress(host), false, host)
})

test('the private dashboard allows Wi-Fi reading and keeps build controls on the Mac', async () => {
  const handlers = new Map()
  dashboard.configureServer({
    middlewares: {
      use(route, middleware) {
        handlers.set(route, middleware)
      },
    },
  })
  const localAddress = '192.168.0.20'
  const host = localAddress + ':4443'
  async function request(method, url, remoteAddress, hostname = host, path = '/__dev') {
    let status
    await handlers.get(path)(
      {
        method,
        url,
        headers: { host: hostname, origin: 'https://' + hostname, 'x-sprunki': 'dashboard' },
        socket: { localAddress, localPort: 4443, remoteAddress, encrypted: true },
      },
      {
        setHeader() {},
        writeHead(code) {
          status = code
        },
        end() {},
      },
      () => {
        status = 200
      },
    )
    return status
  }
  const tablet = '192.168.0.30'
  assert.equal(await request('GET', '/dashboard.html', tablet, host, '/dev'), 200)
  assert.equal(await request('GET', '/dashboard.html', '192.168.1.2', host, '/dev'), 403)
  assert.equal(await request('GET', '/doc?file=README.md', tablet), 200)
  assert.equal(await request('GET', '/doc?file=docs/development.md', tablet), 200)
  for (const file of ['docs/AGENTS.md', 'docs/characters/AGENTS.md'])
    assert.equal(await request('GET', '/doc?file=' + file, tablet), 404)
  for (const peer of ['203.0.113.1', '192.168.1.7', '10.0.0.1', '127.0.0.2'])
    assert.equal(await request('GET', '/doc?file=README.md', peer), 403)
  for (const name of ['localhost', 'local.sprunkivr.org', '192.168.0.21'])
    assert.equal(await request('GET', '/doc?file=README.md', tablet, name + ':4443'), 403)
  assert.equal(
    await request('GET', '/doc?file=README.md', localAddress, 'staging.sprunkivr.org'),
    403,
  )
  assert.equal(await request('POST', '/build', tablet), 403)
  assert.equal(await request('POST', '/performance', tablet), 403)
  assert.equal(await request('POST', '/uploaded', tablet), 403)
  assert.equal(await request('GET', '/animation-requests', tablet), 200)
  assert.equal(await request('POST', '/animation-requests', tablet), 403)
  assert.equal(await request('POST', '/build?target=all&version=1', localAddress), 404)
  assert.equal(await request('GET', '/zip?id=test', tablet), 403)
  assert.equal(await request('GET', '/zip?id=test', localAddress), 403)
})

test('itch saves survive reload, stay separate by game and tolerate blocked storage', () => {
  const store = new Map()
  const doc = {
    defaultView: {
      localStorage: {
        get length() {
          return store.size
        },
        key: (i) => [...store.keys()][i],
        removeItem: (key) => store.delete(key),
        getItem: (key) => store.get(key),
        setItem: (key, value) => store.set(key, value),
      },
    },
  }
  const game = profiles(doc, 'simon')
  game.select(1)
  game.mute(true)
  assert.equal(profiles(doc, 'simon').active, 1)
  assert.equal(profiles(doc, 'simon').current.muted, true)
  assert.equal(profiles(doc, 'all').active, 0)
  assert.equal(profiles(doc, 'city').current.muted, false)
  profiles(doc, 'city').mute(true)
  assert.equal(game.clearGameData(), true)
  assert.equal(profiles(doc, 'simon').active, 0)
  assert.equal(profiles(doc, 'city').current.muted, true)
  const blocked = profiles({ defaultView: {} }, 'hop')
  blocked.mute(true)
  assert.equal(blocked.available, false)
  assert.equal(blocked.current.muted, true)
})
