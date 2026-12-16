import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboard } from '../server/dashboard.mjs'
import { profiles } from '../src/social/saves.mjs'

test('the private dashboard allows Wi-Fi reading and keeps build controls on the Mac', async () => {
  let handle
  dashboard.configureServer({
    middlewares: {
      use(route, middleware) {
        assert.equal(route, '/__dev')
        handle = middleware
      },
    },
  })
  const localAddress = '192.168.1.20'
  const host = localAddress + ':4443'
  async function request(method, url, remoteAddress, hostname = host) {
    let status
    await handle({
      method, url,
      headers: { host: hostname, origin: 'https://' + hostname, 'x-sprunki': 'dashboard' },
      socket: { localAddress, localPort: 4443, remoteAddress, encrypted: true },
    }, {
      setHeader() {},
      writeHead(code) { status = code },
      end() {},
    })
    return status
  }
  const tablet = '192.168.1.30'
  assert.equal(await request('GET', '/doc?file=README.md', tablet), 200)
  assert.equal(await request('GET', '/doc?file=README.md', '203.0.113.1'), 403)
  assert.equal(await request('GET', '/doc?file=README.md', localAddress, 'staging.sprunkivr.org'), 403)
  assert.equal(await request('POST', '/build', tablet), 403)
  assert.equal(await request('POST', '/performance', tablet), 403)
  assert.equal(await request('POST', '/uploaded', tablet), 403)
  assert.equal(await request('POST', '/build?target=all&version=1', localAddress), 404)
  assert.equal(await request('GET', '/zip?id=test', tablet), 403)
  assert.equal(await request('GET', '/zip?id=test', localAddress), 403)
})

test('itch saves survive reload, stay separate by game and tolerate blocked storage', () => {
  const store = new Map()
  const doc = {
    defaultView: { localStorage: {
      getItem: key => store.get(key),
      setItem: (key, value) => store.set(key, value),
    } },
  }
  const game = profiles(doc, 'simon')
  game.select(1)
  game.mute(true)
  assert.equal(profiles(doc, 'simon').active, 1)
  assert.equal(profiles(doc, 'simon').current.muted, true)
  assert.equal(profiles(doc, 'all').active, 0)
  assert.equal(profiles(doc, 'city').current.muted, false)
  const blocked = profiles({ defaultView: {} }, 'hop')
  blocked.mute(true)
  assert.equal(blocked.available, false)
  assert.equal(blocked.current.muted, true)
})
