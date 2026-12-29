// Exercise the actual Cheetah browser runtime. The default test uses the bundled
// loopback signalling service. --public uses PurrNet's shared development relay.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { relayConfig } from '../server/relay-config.mjs'
import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { createRelay } from '../node_modules/@purrnet/vite/relay/relay.mjs'

const online = process.argv.includes('--public')
const browser = await chromium.launch({ channel: 'chrome', args: [
  '--enable-unsafe-swiftshader', '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
] })
const failures = []
const click = (p, id) => p.locator('#' + id).click()
const wait = (p, id) => p.locator('#' + id).waitFor({ state: 'visible' })
async function allow(page, setting) {
  const [a, b] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
  for (const digit of String(a + b)) await click(page, 'key-' + digit)
  await click(page, 'allow-' + setting)
  await click(page, 'parent-done')
}
let server, relay
try {
  if (online) {
    process.env.VITE_PURRNET_PROJECT = ''
    process.env.VITE_PURRNET_RELAY_URL = ''
    // Use the production connection allowlist. Vite development still needs its
    // own script and style policy, and a loopback WebSocket for hot reload.
    const policy = relayConfig({ VITE_PURRNET_PROJECT: 'pk_pub_example' })
    const connections = policy['Content-Security-Policy'].match(/connect-src [^;]+/)[0]
    const headers = { 'Content-Security-Policy': connections + ' ws://127.0.0.1:5196' }
    server = await createServer({ server: { host: '127.0.0.1', port: 5196, strictPort: true, headers } })
    await server.listen()
  } else {
    relay = createRelay({ iceServers: [] })
    relay.listen(5280, '127.0.0.1')
    await once(relay, 'listening')
    server = await preview({ preview: { host: '127.0.0.1', port: 4196, strictPort: true } })
  }
  const url = server.resolvedUrls.local[0]
  const pages = await Promise.all([browser.newPage(), browser.newPage()])
  const [host, guest] = pages
  let sockets = 0
  for (const p of pages) {
    p.setDefaultTimeout(30000)
    p.on('pageerror', e => failures.push(e.name))
    p.on('request', r => {
      if (/\/api\/(room|relay)\b/.test(r.url())) failures.push('legacy service')
    })
    p.on('websocket', socket => {
      const endpoint = new URL(socket.url())
      if (endpoint.protocol === 'wss:' && endpoint.hostname.endsWith('.purrservers.com')) sockets++
    })
    await p.addInitScript(online => {
      window.bytes = 0
      const transport = online ? WebSocket : RTCDataChannel
      const send = transport.prototype.send
      transport.prototype.send = function(data) {
        window.bytes += data.byteLength ?? data.length ?? 0
        return send.call(this, data)
      }
      if (online) Object.defineProperty(window, 'RTCPeerConnection', { value: undefined })
    }, online)
    await p.goto(url)
    await click(p, 'players')
    await click(p, 'player-controls')
    await wait(p, 'key-1')
    await allow(p, 'multiplayer')
    await click(p, 'rename')
    await p.keyboard.type(p === host ? 'J' : 'E')
    await click(p, 'submit-entry')
  }
  await click(host, 'create')
  await wait(host, 'room-code')
  const code = await host.textContent('#room-code')
  assert.ok(/^[2-9A-HJ-NP-Z]{6}$/.test(code))
  for (const decision of ['reject', 'accept']) {
    await click(guest, 'join')
    await guest.keyboard.type(code)
    await click(guest, 'submit-entry')
    await wait(host, 'accept')
    assert.equal(await guest.locator('#choose-game, #leave-room').count(), 0)
    await click(host, decision)
    if (decision === 'reject') {
      await wait(guest, 'join')
      assert.match(await guest.textContent('#room-hint'), /rejected/)
    }
  }
  await wait(guest, 'leave-room')
  if (online) assert.ok(sockets >= 3)
  console.log('Host rejected, then approved the guest via ' + (online ? 'PurrRelay' : 'loopback'))
  await click(host, 'choose-game')
  await click(host, 'other')
  await click(host, 'hop')
  await wait(host, 'key-1')
  await allow(host, 'phase2')
  await click(host, 'hero-J')
  await wait(guest, 'key-1')
  await allow(guest, 'phase2')
  for (const p of pages) await wait(p, 'tool-right')
  const bytes = async () => (await Promise.all(pages.map(p => p.evaluate(() => window.bytes)))).reduce((a,b) => a+b)
  const before = await bytes()
  const start = performance.now()
  await guest.keyboard.down('ArrowRight')
  await Promise.all(pages.map(p => p.waitForFunction(() => /E [1-9]\d*m/.test(document.querySelector('#score').textContent))))
  await guest.keyboard.up('ArrowRight')
  const elapsed = performance.now() - start
  await host.keyboard.down('ArrowRight')
  await guest.waitForFunction(() => /J [1-9]\d*m/.test(document.querySelector('#score').textContent))
  await host.keyboard.up('ArrowRight')
  await guest.waitForTimeout(1600)
  console.log('First metre on both screens (ms)', Math.round(elapsed), 'combined bytes sent', await bytes() - before)
  await click(guest, 'tool-pause')
  for (const p of pages) await p.waitForFunction(() => document.querySelector('#tool-pause').textContent === 'Resume')
  assert.equal(await host.innerText('#score'), await guest.innerText('#score'))
  await guest.close()
  await wait(host, 'create')
  assert.deepEqual(failures, [])
  console.log('Shared Hop movement, pause and recovery after disconnect passed')
} finally {
  await browser.close()
  relay?.close()
  await server?.close()
}
