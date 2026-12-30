import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes, randomInt } from 'node:crypto'
import { siteAccess } from '../server/site-access.mjs'
import { picker } from '../server/preview-picker.mjs'

const hub = 'https://test.example'
const env = {
  SPRUNKI_PUBLIC_HOSTS: 'public.example',
  SPRUNKI_PICKER_HOST: 'test.example',
  SPRUNKI_PREVIEW_PASSWORD: String(randomInt(10000, 100000)),
  SPRUNKI_PREVIEW_SIGNING_KEY: randomBytes(32).toString('hex'),
  SPRUNKI_PREVIEW_REPO: 'org/repo',
  SPRUNKI_PREVIEW_TEMPLATE: '{branch}.example',
  SPRUNKI_REVISION: 'a'.repeat(40),
  SPRUNKI_BRANCH: 'feature/rail',
}
const game = 'https://feature-rail.example'
const route = '/preview-unlock'
const rows = [
  'main',
  'staging',
  'feature/rail',
  'broken',
  'moved',
  'wrong-ref',
  'old',
  '<img>',
].map((name) => ({ name, commit: { sha: env.SPRUNKI_REVISION } }))
function store() {
  const map = new Map()
  return {
    get: (key) => map.get(key),
    set: (key, value, { EX }) => map.set(key, value) && assert.ok(EX === 45 || EX === 65),
    getDel(key) {
      const value = map.get(key)
      map.delete(key)
      return value
    },
    multi() {
      return this
    },
    incr() {
      return this
    },
    expire() {
      return this
    },
    exec: async () => [1],
  }
}
const db = store()
const connect = async () => db
const access = (host, path = '/', data, origin = host, cookie = '', config = env) =>
  siteAccess(
    new Request(host + path, {
      method: data ? 'POST' : 'GET',
      headers: { origin, cookie },
      body: data ? new URLSearchParams(data) : null,
    }),
    config,
    '192.0.2.1',
    connect,
  )
async function fetcher(url, options) {
  if (url.startsWith('https://api.github.com/')) return Response.json(rows)
  assert.equal(options.redirect, 'manual')
  if (url.includes('broken')) throw Error()
  if (url.includes('old')) return new Response('public game')
  const config = { ...env }
  if (url.includes('moved')) config.SPRUNKI_REVISION = 'b'.repeat(40)
  if (url.includes('wrong-ref')) config.SPRUNKI_BRANCH = 'other'
  return siteAccess(new Request(url, { method: 'HEAD' }), config, '192.0.2.2', connect)
}

test('a portable installation protects the picker and exposes no branch names before sign-in', async () => {
  assert.equal(await access('https://public.example'), undefined)
  assert.equal((await access(hub)).headers.get('location'), route)
  const form = await (await access(hub, route)).text()
  assert.match(form, /type="password"/)
  assert.doesNotMatch(form, /feature\/rail/)
  const session = (await access(hub, route, { password: env.SPRUNKI_PREVIEW_PASSWORD })).headers
    .get('set-cookie')
    .split(';')[0]
  assert.equal((await access(hub, '/index.html', null, hub, session)).status, 404)
  assert.equal((await access(hub, route, { branch: 'feature/rail' }, game, session)).status, 403)
  assert.equal((await access(game, '/', null, hub, session)).status, 303)
  assert.match(
    (await access(hub, route, { logout: '1' }, hub, session)).headers.get('set-cookie'),
    /Max-Age=0/,
  )
})

test('the picker checks revision and exact ref, escapes names and rejects arbitrary hosts', async () => {
  const body = await (await picker(env, connect, null, fetcher)).text()
  assert.match(body, /Feature Rail/)
  assert.doesNotMatch(body, /value="(main|staging)"|<img>/)
  assert.match(body, /&lt;img&gt;/)
  for (const name of ['broken', 'moved', 'wrong-ref', 'old'])
    assert.ok(body.includes('value="' + name + '" disabled'))
  assert.equal((await picker(env, connect, 'https://invalid.example', fetcher)).status, 409)
  assert.equal(
    (
      await picker(
        env,
        async () => store(),
        null,
        () => {
          throw Error()
        },
      )
    ).status,
    503,
  )
})

test('the picker never sends the PIN and passes work once on exactly one origin and revision', async () => {
  const issue = async () => {
    const response = await picker(env, connect, env.SPRUNKI_BRANCH, fetcher)
    const body = await response.text()
    assert.ok(!body.includes('name="password"'))
    assert.match(body, /https:\/\/feature-rail.example\/preview-unlock/)
    return { ticket: body.match(/value="([0-9a-f]{64})"/)[1] }
  }
  const data = await issue()
  assert.equal((await access('https://wrong.example', route, data, hub)).status, 403)
  assert.equal((await access(game, route, data, 'https://wrong.example')).status, 403)
  const response = await access(game, route, data, hub)
  assert.equal(response.status, 303)
  const cookie = response.headers.get('set-cookie').split(';')[0]
  assert.equal(await access(game, '/assets/game.js', null, game, cookie), undefined)
  assert.equal((await access(game, route, data, hub)).status, 403)
  assert.equal(
    (
      await access(game, route, await issue(), hub, '', {
        ...env,
        SPRUNKI_REVISION: 'c'.repeat(40),
      })
    ).status,
    403,
  )
})

test('the optional headset bookmark is host-specific and cannot redirect to other origins', async () => {
  const local = 'https://headset.example'
  const settings = {
    ...env,
    SPRUNKI_LOCAL_HOST: 'headset.example',
    SPRUNKI_LOCAL_ORIGIN: 'https://10.5.2.8:4443',
  }
  const visit = async (config, path = '/') => siteAccess(new Request(local + path), config)
  assert.equal((await visit(env)).status, 303)
  assert.equal((await visit({ ...settings, VERCEL_ENV: 'preview' })).status, 303)
  const reply = await visit(settings, '/somewhere?mode=1')
  assert.equal(reply.status, 307)
  assert.equal(reply.headers.get('location'), 'https://10.5.2.8:4443/somewhere?mode=1')
  assert.equal(
    new URL((await visit(settings, '//untrusted.example')).headers.get('location')).host,
    '10.5.2.8:4443',
  )
  for (const dest of [
    undefined,
    'https://example.org',
    'http://10.0.0.1',
    'https://127.0.0.1',
    'https://u:p@192.168.1.1',
    'https://10.1.1.1/path',
  ])
    assert.equal((await visit({ ...settings, SPRUNKI_LOCAL_ORIGIN: dest })).status, 503)
})

test('other games use only configured HTTPS hosts and remain separate from branch tickets', async () => {
  const config = { ...env, SPRUNKI_FIRST_SPIKE_HOST: 'steam.example', SPRUNKI_PARTY_HOST: 'games.example' }
  const html = async settings => (await picker(settings, connect, null, fetcher)).text()
  assert.doesNotMatch(await html(env), /Other games/)
  const gate = await access(hub, route, null, hub, '', config)
  assert.doesNotMatch(await gate.text(), /Other games|steam\.example|games\.example/)
  const page = await html(config)
  assert.match(page, /href="https:\/\/steam\.example\/"/)
  assert.match(page, /href="https:\/\/games\.example\/"/)
  assert.doesNotMatch(page, /Join on phone|games\.example\/play/)
  assert.equal(page.match(/rel="noopener noreferrer"/g).length, 2)
  assert.doesNotMatch(page, /name="ticket"/)
  assert.equal((await picker(config, connect, 'games.example', fetcher)).status, 409)
  for (const bad of ['http://other.example', 'me@other.example', 'other.example/path',
    'other.example?x', 'x.example" onclick="alert(1)', '.bad.example', 'localhost']) {
    assert.doesNotMatch(await html({ ...env, SPRUNKI_PARTY_HOST: bad }), /Other games/)
  }
  const down = await picker(config, async () => { throw Error() }, null)
  assert.match(await down.text(), /Other games/)
})
