import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomInt } from 'node:crypto'
import { devToolsAccess, previewAccess } from '../server/preview-access.mjs'

const host = 'https://sprunkivr.org'
const password = String(randomInt(10000, 100000))
const env = {
  SPRUNKI_PREVIEW_PASSWORD: password,
  SPRUNKI_PREVIEW_SIGNING_KEY: randomBytes(32).toString('hex'),
}
const ip = '192.0.2.1'
const body = JSON.stringify({ pin: password })
const post = ({
  data = body,
  origin = host,
  type = 'application/json',
  config = env,
  allow = () => true,
} = {}) =>
  devToolsAccess(
    new Request(host + '/api/dev-tools', {
      method: 'POST',
      headers: { origin, 'content-type': type },
      body: data,
    }),
    config,
    ip,
    allow,
  )

test('Dev tools use the server-only preview PIN and never confer a preview session', async () => {
  const reply = await post()
  assert.equal(reply.status, 204)
  assert.equal(reply.headers.get('set-cookie'), null)
  assert.match(reply.headers.get('cache-control'), /no-store/)
  assert.equal(await reply.text(), '')
  const short = password.slice(1)
  const data = JSON.stringify({ pin: short })
  assert.equal((await post({ data })).status, 401)
  assert.equal((await post({ data, config: { SPRUNKI_PREVIEW_PASSWORD: short } })).status, 204)
  assert.equal((await post({ config: {} })).status, 503)
  assert.equal((await post({ origin: 'https://example.org' })).status, 403)
  assert.equal((await post({ type: 'text/plain' })).status, 415)
  assert.equal((await post({ data: '{' })).status, 400)
  assert.equal((await post({ data: JSON.stringify({ pin: Number(password) }) })).status, 400)
  assert.equal((await post({ data: 'é'.repeat(513) })).status, 413)
  assert.equal((await devToolsAccess(new Request(host + '/api/dev-tools'), env)).status, 405)
})
test('Dev tools and preview login share one attempt budget and fail closed on store errors', async () => {
  const keys = []
  const allow = (key) => {
    keys.push(key)
    return false
  }
  assert.equal((await post({ allow })).status, 429)
  const dev = 'https://dev.sprunkivr.org'
  const login = new Request(dev + '/preview-unlock', {
    method: 'POST',
    headers: { origin: dev },
    body: new URLSearchParams({ password }),
  })
  assert.equal((await previewAccess(login, env, ip, allow)).status, 429)
  assert.equal(keys.length, 2)
  assert.equal(keys[0], keys[1])
  assert.ok(!keys[0].includes(ip))
  assert.equal((await post({ allow: () => Promise.reject(Error()) })).status, 503)
})

test('clearing the game expires only the preview cookie on same-origin preview hosts', async () => {
  const data = JSON.stringify({ logout: true })
  const publicReply = await post({ config: { SPRUNKI_PUBLIC_HOSTS: 'sprunkivr.org' }, data })
  assert.equal(publicReply.status, 204)
  assert.equal(publicReply.headers.get('set-cookie'), null)
  const config = { ...env, VERCEL_ENV: 'preview' }
  const denied = await post({ config, origin: 'https://example.org', data })
  assert.equal(denied.status, 403)
  assert.equal(denied.headers.get('set-cookie'), null)
  const reply = await post({ config, data, allow: () => false })
  assert.equal(reply.status, 204)
  assert.equal(
    reply.headers.get('set-cookie'),
    '__Host-sprunki_preview=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
  )
})
