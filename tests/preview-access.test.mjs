import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { previewAccess } from '../server/preview-access.mjs'

const dev = 'https://dev.sprunkivr.org',
  path = '/preview-unlock'
const env = {
  VERCEL_ENV: 'preview',
  VERCEL_GIT_COMMIT_REF: 'codex/city-world',
  SPRUNKI_PREVIEW_PASSWORD: randomBytes(16).toString('hex'),
  SPRUNKI_PREVIEW_SIGNING_KEY: randomBytes(32).toString('hex'),
}
const get = (url, cookie = '', config = env) =>
  previewAccess(new Request(url, { headers: { cookie } }), config)
const post = (value, origin = dev, allowed = async () => true) =>
  previewAccess(
    new Request(dev + path, {
      method: 'POST',
      headers: { origin },
      body: new URLSearchParams({ password: value }),
    }),
    env,
    '192.0.2.1',
    allowed,
  )

test('preview guards the game and APIs, leaves production and local redirect alone', async () => {
  assert.equal(await get('https://sprunkivr.org/', '', { VERCEL_ENV: 'production' }), undefined)
  assert.equal(await get('https://local.sprunkivr.org/'), undefined)
  assert.equal((await get(dev + '/', '', {})).status, 503)
  assert.equal((await get('https://staging.sprunkivr.org/', '', {})).status, 503)
  assert.equal((await get('https://staging.sprunkivr.org/api/room')).status, 401)
  assert.equal((await get('https://branch.vercel.app/', '', {
    VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'codex/separate-build',
  })).status, 503)
  assert.equal((await get(dev + '/')).headers.get('location'), path)
  const prompt = await get(dev + path)
  assert.match(await prompt.text(), /type="password"/)
  assert.match(prompt.headers.get('cache-control'), /no-store/)
  for (const asset of ['/assets/game.js', '/api/relay', '/api/room', '/index.html'])
    assert.equal((await get(dev + asset)).status, 401)
  assert.equal((await get('https://branch.vercel.app/api/room')).status, 401)
})
for (const ref of ['staging', 'codex/pizza-and-houses', 'codex/meadow-hop-acts']) {
  test(`the first ${ref} preview stays closed until Vercel attaches branch secrets`, async () => {
    const branch = { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: ref }
    const url = 'https://branch-preview.vercel.app/'
    assert.equal((await get(url, '', branch)).status, 503)
    assert.equal((await get(url + 'assets/game.js', '', branch)).status, 503)
    assert.equal((await get(url + 'api/room', '', { ...env, ...branch })).status, 401)
    assert.equal((await get(url, '', { ...env, ...branch })).headers.get('location'), path)
    assert.equal(await get(url, '', { ...branch, VERCEL_ENV: 'production' }), undefined)
  })
}

test('rejects wrong password, foreign origin, excess tries and oversized requests', async () => {
  assert.equal((await post('invalid')).status, 401)
  assert.equal((await post(env.SPRUNKI_PREVIEW_PASSWORD, 'https://example.org')).status, 403)
  assert.equal((await post('x'.repeat(1100))).status, 413)
  assert.equal((await post('invalid', dev, async () => false)).status, 429)
  assert.equal(
    (
      await post('invalid', dev, async () => {
        throw Error()
      })
    ).status,
    503,
  )
})
test('cookie is signed, expires, and only works on one host with current secrets', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  const response = await post(env.SPRUNKI_PREVIEW_PASSWORD)
  assert.equal(response.status, 303)
  assert.equal(response.headers.get('location'), '/')
  const header = response.headers.get('set-cookie')
  assert.match(header, /Path=\/; HttpOnly; Secure; SameSite=Lax/)
  const token = header.split(';')[0]
  assert.ok(!token.includes(env.SPRUNKI_PREVIEW_PASSWORD))
  assert.equal(await get(dev + '/api/room', token), undefined)
  assert.equal((await get(dev + '/api/room', token + 'x')).status, 401)
  assert.equal((await get('https://branch.vercel.app/api/room', token)).status, 401)
  assert.equal(
    (await get(dev + '/api/room', token, { ...env, SPRUNKI_PREVIEW_PASSWORD: 'changed' })).status,
    401,
  )
  t.mock.timers.tick(7 * 86400 * 1000)
  assert.equal((await get(dev + '/api/room', token)).status, 401)
})
