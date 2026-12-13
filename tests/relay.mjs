// Spin up an isolated, non-persistent local store. Never use a project database.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { preview } from 'vite'
import { WebSocket } from 'ws'
import assert from 'node:assert/strict'
import { attachRelay } from '../server/relay.mjs'
import { database } from '../server/redis.mjs'
import room from '../api/room.js'

const headers = Object.fromEntries(
  JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url))).headers[0].headers.map((h) => [
    h.key,
    h.value,
  ]),
)
const servers = []
async function serve(port) {
  const server = await preview({
    configFile: false,
    preview: { host: '127.0.0.1', port, strictPort: true, headers },
    plugins: [
      {
        name: 'test-hosted-room',
        configurePreviewServer(s) {
          s.middlewares.use('/api/room', room)
          attachRelay(s.httpServer)
        },
      },
    ],
  })
  servers.push(server)
  return server.resolvedUrls.local[0]
}
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
delete process.env.REDIS_URL
let container, db
try {
  const a = await serve(4198),
    b = await serve(4199)
  const send = async (base, body) =>
    fetch(base + 'api/room', {
      method: 'POST',
      headers: { origin: new URL(base).origin, 'content-type': 'application/json' },
      body: JSON.stringify({ relay: true, ...body }),
    })
  const call = async (base, body) => (await send(base, body)).json()
  const create = { op: 'create', name: 'E' }
  assert.equal((await send(a, create)).status, 503)
  container = docker(
    'run',
    '--rm',
    '--pull=never',
    '-d',
    '-p',
    '127.0.0.1::6379',
    'redis:7',
    'redis-server',
    '--save',
    '',
    '--appendonly',
    'no',
  )
  assert.match(container, /^[a-f0-9]{64}$/)
  const addr = docker('port', container, '6379/tcp')
  assert.match(addr, /^127\.0\.0\.1:\d+$/)
  process.env.REDIS_URL = 'redis://' + addr
  for (let i = 0; i < 20 && !db; i++) {
    await delay(100)
    try {
      db = await database()
    } catch {}
  }
  assert.ok(db, 'local store ready')
  assert.ok((await call(a, { ...create, relay: false })).error)
  const { code, token } = await call(a, create)
  assert.ok(code)
  const join = { op: 'join', name: 'J', code }
  assert.ok((await call(b, { ...join, offer: 'unwanted' })).error)
  const guest = await call(b, join)
  const pending = await call(a, { op: 'check', token, code })
  assert.deepEqual(Object.keys(pending).sort(), ['name', 'request'])
  const socket = async (url, secret) => {
    const ws = new WebSocket(url.replace(/^http/, 'ws') + 'api/relay', { origin: new URL(url).origin })
    await once(ws, 'open')
    ws.send(secret)
    return ws
  }
  const wait = (ws, event) =>
    once(ws, event, { signal: AbortSignal.timeout(4500) }).then(([value]) => value.toString())
  assert.equal(await wait(await socket(b, guest.token), 'close'), '1008')
  const accept = { op: 'accept', code, token, request: pending.request }
  assert.ok((await call(a, { ...accept, answer: 'unwanted' })).error)
  assert.equal((await call(a, accept)).status, 'done')
  assert.deepEqual(await call(b, { op: 'poll', code, token: guest.token }), {
    status: 'accepted',
    name: 'E',
  })
  const host = await socket(a, token)
  async function attach() {
    const ready = wait(host, 'message')
    const other = await socket(b, guest.token)
    assert.equal(await wait(other, 'message'), '@ready')
    assert.equal(await ready, '@ready')
    const message = wait(host, 'message')
    other.send('{"type":"clear"}')
    assert.equal(await message, '{"type":"clear"}')
    return other
  }
  const first = await attach()
  first.terminate()
  const second = await attach()
  const rejected = wait(second, 'close'),
    left = wait(host, 'close')
  host.on('message', () => assert.fail('unexpected game packet'))
  for (let i = 0; i < 3; i++) second.send('{"type":"chat","text":"test"}')
  assert.equal(await rejected, '1008')
  assert.equal(await left, '4001')
  assert.equal(await wait(await socket(b, guest.token), 'close'), '1008')
  console.log('Hosted approval, relay-only policy, reconnect, validation and revocation passed')
  const run = spawn(process.execPath, ['tests/multiplayer.mjs'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      SPRUNKI_TEST_LAN: '',
      SPRUNKI_TEST_RELAY: '1',
      HOST_PREVIEW: a,
      GUEST_PREVIEW: b,
    },
  })
  assert.equal((await once(run, 'exit'))[0], 0)
} finally {
  if (db?.isOpen) db.destroy()
  if (container) docker('stop', container)
  await Promise.all(servers.map((s) => s.close()))
}
