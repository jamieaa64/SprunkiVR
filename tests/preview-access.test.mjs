import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomInt } from 'node:crypto'
import { previewAccess } from '../server/preview-access.mjs'

const dev = 'https://dev.sprunkivr.org',
  path = '/preview-unlock'
const env = {
  VERCEL_ENV: 'preview',
  VERCEL_GIT_COMMIT_REF: 'codex/city-world',
  SPRUNKI_PREVIEW_PASSWORD: String(randomInt(10000, 100000)),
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

test('only exact configured public sites bypass the guard', async () => {
  assert.equal(
    await get('https://sprunkivr.org/', '', { SPRUNKI_PUBLIC_HOSTS: 'sprunkivr.org' }),
    undefined,
  )
  for (const host of [
    'www.sprunkivr.org',
    'beta.sprunkivr.org',
    'sprunkivr.org.example',
    'new.vercel.app',
  ]) {
    const response = await get('https://' + host + '/?host=sprunkivr.org', '', {
      ...env,
      VERCEL_ENV: undefined,
      SPRUNKI_PUBLIC_HOSTS: 'sprunkivr.org',
    })
    assert.equal(response.status, 303)
  }
  assert.equal((await get('https://private.example/', '', {})).status, 503)
  assert.equal(
    await get('https://games.example/', '', {
      SPRUNKI_PUBLIC_HOSTS: 'another.example, games.example',
    }),
    undefined,
  )
  assert.equal((await get(dev + '/', '', {})).status, 503)
  assert.equal((await get('https://staging.sprunkivr.org/', '', {})).status, 503)
  assert.equal((await get('https://staging.sprunkivr.org/assets/match.wasm')).status, 401)
  assert.equal(
    (
      await get('https://branch.vercel.app/', '', {
        VERCEL_ENV: 'preview',
        VERCEL_GIT_COMMIT_REF: 'codex/separate-build',
      })
    ).status,
    503,
  )
  assert.equal((await get(dev + '/')).headers.get('location'), path)
  const prompt = await get(dev + path)
  assert.match(await prompt.text(), /type="password"/)
  assert.match(prompt.headers.get('cache-control'), /no-store/)
  for (const asset of ['/assets/game.js', '/assets/session.js', '/assets/match.wasm', '/index.html'])
    assert.equal((await get(dev + asset)).status, 401)
  assert.equal((await get('https://branch.vercel.app/assets/match.wasm')).status, 401)
})
for (const ref of ['staging', 'codex/city-rail', 'never-seen-before', undefined]) {
  test(`the first ${ref} preview stays closed until Vercel attaches Preview settings`, async () => {
    const branch = { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: ref }
    const url = 'https://branch-preview.vercel.app/'
    assert.equal((await get(url, '', branch)).status, 503)
    assert.equal((await get(url + 'assets/game.js', '', branch)).status, 503)
    assert.equal((await get(url + 'assets/match.wasm', '', { ...env, ...branch })).status, 401)
    assert.equal((await get(url, '', { ...env, ...branch })).headers.get('location'), path)
    assert.equal((await get(url, '', { ...branch, VERCEL_ENV: 'production' })).status, 503)
  })
}

test('only the crawler exclusion is readable before preview sign-in', async () => {
  const response = await get(dev + '/robots.txt', '', {})
  assert.equal(await response.text(), 'User-agent: *\nDisallow: /\n')
  assert.match(response.headers.get('x-robots-tag'), /noindex/)
  assert.equal(
    await get('https://sprunkivr.org/robots.txt', '', { SPRUNKI_PUBLIC_HOSTS: 'sprunkivr.org' }),
    undefined,
  )
})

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
  assert.equal(await get(dev + '/assets/match.wasm', token), undefined)
  assert.equal((await get(dev + '/assets/match.wasm', token + 'x')).status, 401)
  assert.equal((await get('https://branch.vercel.app/assets/match.wasm', token)).status, 401)
  assert.equal(
    (
      await get(dev + '/assets/match.wasm', token, {
        ...env,
        SPRUNKI_PREVIEW_PASSWORD: env.SPRUNKI_PREVIEW_PASSWORD.slice(1),
      })
    ).status,
    401,
  )
  t.mock.timers.tick(7 * 86400 * 1000)
  assert.equal((await get(dev + '/assets/match.wasm', token)).status, 401)
})
