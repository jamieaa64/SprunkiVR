// Exercise the actual Cheetah browser runtime. The default test uses the bundled
// loopback signalling service. --public uses PurrNet's shared development relay.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { questRelay } from '../src/social/transport.mjs'
import { relayConfig } from '../server/relay-config.mjs'
import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { createRelay } from '../node_modules/@purrnet/vite/relay/relay.mjs'

const online = process.argv.includes('--public')
const baseline = process.env.SPRUNKI_BASELINE_ROOT
const stress = process.argv.includes('--stress')
const recovery = process.argv.includes('--recovery')
const lan = process.env.SPRUNKI_TEST_LAN
const local = lan && new URL('https://' + lan + ':4443/')
if (recovery) assert.ok(!baseline && !online && !local && !stress, 'Recovery tests require loopback')
if (local) assert.ok(!baseline && !online && local.hostname === lan && questRelay(local))
assert.ok(!online || (!baseline && !stress), 'Run comparison tests only on loopback')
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
  if (baseline) {
    server = await preview({ root: baseline, preview: { host: '127.0.0.1', port: 0 } })
  } else if (online) {
    process.env.VITE_PURRNET_PROJECT = ''
    process.env.VITE_PURRNET_RELAY_URL = ''
    // Use the production connection allowlist. Vite development still needs its
    // own script and style policy, and a loopback WebSocket for hot reload.
    const policy = relayConfig({ VITE_PURRNET_PROJECT: 'pk_pub_example' })
    const connections = policy['Content-Security-Policy'].match(/connect-src [^;]+/)[0]
    const headers = { 'Content-Security-Policy': connections + ' ws://127.0.0.1:5196' }
    server = await createServer({ server: { host: '127.0.0.1', port: 5196, strictPort: true, headers } })
    await server.listen()
  } else if (!local) {
    relay = createRelay({ iceServers: [] })
    relay.listen(5280, '127.0.0.1')
    await once(relay, 'listening')
    server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  }
  const url = local ? local.href : server.resolvedUrls.local[0]
  const pages = await Promise.all([0, 1].map(() => browser.newPage({ ignoreHTTPSErrors: !!local })))
  const [host, guest] = pages
  let sockets = 0
  for (const p of pages) {
    p.setDefaultTimeout(30000)
    p.on('pageerror', e => failures.push(e.name))
    p.on('request', r => {
      if (!baseline && /\/api\/(room|relay)\b/.test(r.url())) failures.push('legacy service')
    })
    if (local) await p.route('**/*', route => {
      if (new URL(route.request().url()).origin === local.origin) return route.continue()
      failures.push('unexpected external request')
      return route.abort()
    })
    p.on('websocket', socket => {
      const endpoint = new URL(socket.url())
      if (local && endpoint.href === questRelay(local)) sockets++
      if (local && endpoint.host !== local.host) failures.push('external WebSocket')
      if (!local && endpoint.protocol === 'wss:' && endpoint.hostname.endsWith('.purrservers.com')) sockets++
    })
    await p.addInitScript(({ online, stress, recovery, lan }) => {
      if (lan) {
        window.RTCPeerConnection = class extends RTCPeerConnection {
          constructor(config) {
            if (config?.iceServers?.length) throw Error('Unexpected ICE server on LAN')
            super(config)
          }
        }
      }
      window.bytes = window.framesSeen = window.delay = 0
      if (stress || recovery) {
        // Inspect actual Three.js poses without exposing a debug API in the game.
        window.__THREE_DEVTOOLS__ = new EventTarget()
        window.scenes = []
        window.__THREE_DEVTOOLS__.addEventListener('observe', e => {
          if (e.detail.isScene) window.scenes.push(e.detail)
        })
      }
      if (stress) requestAnimationFrame(function frame() {
        window.framesSeen++
        requestAnimationFrame(frame)
      })
      const queue = new WeakMap()
      let serial = 0
      const transport = online ? WebSocket : RTCDataChannel
      const send = transport.prototype.send
      transport.prototype.send = function(data) {
        window.bytes += typeof data === 'string' ? new TextEncoder().encode(data).length : data.byteLength ?? data.size
        if (recovery && window.interrupted) return
        if (window.delay) {
          // Model ordered delivery with jitter and an occasional long stall.
          // The WASM heap may be reused immediately after send.
          const copy = ArrayBuffer.isView(data)
            ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice()
            : data.slice(0)
          const now = performance.now()
          const jitter = ++serial % 100 === 0 ? 180 : serial * 17 % 31
          const due = Math.max(queue.get(this) ?? 0, now + window.delay + jitter)
          queue.set(this, due)
          setTimeout(() => {
            if (this.readyState === 'open') send.call(this, copy)
          }, due - now)
          return
        }
        return send.call(this, data)
      }
      if (online) Object.defineProperty(window, 'RTCPeerConnection', { value: undefined })
    }, { online, stress, recovery, lan: !!local })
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
  assert.ok((baseline ? /^[A-Z]{8}$/ : /^[2-9A-HJ-NP-Z]{6}$/).test(code))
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
  if (online || local) assert.ok(sockets >= 3)
  console.log('Host rejected, then approved the guest via ' + (online ? 'PurrRelay' : local ? 'Quest HTTPS' : 'loopback'))
  await click(host, 'choose-game')
  await click(host, 'other')
  await click(host, 'hop')
  await wait(host, 'key-1')
  await allow(host, 'phase2')
  await click(host, 'hero-J')
  await wait(guest, 'key-1')
  await allow(guest, 'phase2')
  for (const p of pages) await wait(p, 'tool-pause')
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
  if (stress) {
    const clients = await Promise.all(pages.map(p => p.context().newCDPSession(p)))
    for (const client of clients) await client.send('Performance.enable')
    const sample = () => Promise.all(clients.map(async (client, i) => {
      const { metrics } = await client.send('Performance.getMetrics')
      const task = metrics.find(m => m.name === 'TaskDuration').value
      return pages[i].evaluate(task => ({
        task, time: performance.now(), bytes: window.bytes, frames: window.framesSeen,
      }), task)
    }))
    for (const delay of [0, 60, 190]) {
      for (const page of pages) await page.evaluate(ms => { window.delay = ms }, delay)
      if (delay) await guest.waitForTimeout(1200)
      if (!baseline) await guest.evaluate(() => {
        const runners = []
        for (const scene of window.scenes) scene.traverse(node => {
          if (node.name === 'Local movement') runners.push(node)
        })
        if (runners.length !== 2) throw Error('Missing Hop runners')
        window.lead = 0
        window.tracking = true
        const pet = runners[1].parent.getObjectByName("E's T-rex")
        if (!pet) throw Error('Missing guest T-rex')
        window.walkSpikes = [0, 0, 0]
        let previous = null
        requestAnimationFrame(function check(t) {
          // Both runners now have a display offset. Only the local one
          // measures prediction. Check what the guest actually sees for all three.
          const positions = runners.map(node => node.children[0].position.x + node.position.x)
          positions.push(pet.position.x)
          if (previous) {
            const limit = 0.08 + (t - previous.t) * 0.009
            positions.forEach((x, i) => {
              if (Math.abs(x - previous.positions[i]) > limit) window.walkSpikes[i]++
            })
          }
          previous = { positions, t }
          window.lead = Math.max(window.lead, runners[1].position.length())
          if (window.tracking) requestAnimationFrame(check)
        })
      })
      const start = await sample()
      for (let i = 0; i < 30; i++) {
        const runner = pages[i % 2]
        const key = i % 4 < 2 ? 'ArrowLeft' : 'ArrowRight'
        await runner.keyboard.down(key)
        await runner.waitForTimeout(320)
        await runner.keyboard.up(key)
        await runner.waitForTimeout(680)
      }
      const end = await sample()
      console.log(JSON.stringify({ build: baseline ? 'main' : 'branch', delay, players: end.map((to, i) => {
        const from = start[i], seconds = (to.time - from.time) / 1000
        return {
          fps: Math.round((to.frames - from.frames) / seconds),
          taskMsPerSecond: Math.round(1000 * (to.task - from.task) / seconds),
          bytesPerSecond: Math.round((to.bytes - from.bytes) / seconds),
        }
      }) }))
      if (!baseline) {
        const [lead, spikes] = await guest.evaluate(() => {
          window.tracking = false
          return [window.lead, window.walkSpikes]
        })
        console.log('Peak predicted displacement (m)', lead.toFixed(3), 'abrupt steps [J, E, T-rex]', spikes)
        if (delay === 190) {
          assert.ok(lead > 0.7, 'Local movement history ran out under high latency')
          assert.deepEqual(spikes, [0, 0, 0], 'Abrupt movement on guest during delayed delivery')
        }
        assert.ok(lead > 0, 'Guest never predicted movement with ' + delay + ' ms of delay')
      }
      const sent = performance.now()
      await click(guest, 'tool-pause')
      for (const p of pages) await p.waitForFunction(() => document.querySelector('#tool-pause').ariaLabel === 'Resume')
      console.log('Pause on both screens (ms)', Math.round(performance.now() - sent))
      assert.equal(await host.innerText('#score'), await guest.innerText('#score'))
      await click(host, 'tool-pause')
      for (const p of pages) await p.waitForFunction(() => document.querySelector('#tool-pause').ariaLabel === 'Pause')
    }
  }
  await click(guest, 'tool-pause')
  for (const p of pages) await p.waitForFunction(() => document.querySelector('#tool-pause').ariaLabel === 'Resume')
  assert.equal(await host.innerText('#score'), await guest.innerText('#score'))
  if (!baseline && !online && !local && !stress && !recovery) {
    await click(guest, 'tool-jumpPads')
    await guest.waitForSelector('body[data-jump-pads="On"]')
    assert.equal(await host.getAttribute('body', 'data-jump-pads'), 'Auto')
    await click(guest, 'tool-jumpGuide')
    await guest.waitForSelector('#pad-guide[open]')
    assert.equal(await host.isVisible('#pad-guide'), false)
    await click(guest, 'pad-resume')
    await click(host, 'tool-pause')
    await guest.waitForSelector('#tool-jump')
    assert.equal(await host.isVisible('#tool-jump'), false)
    await click(guest, 'tool-pause')
    await host.waitForSelector('#tool-jumpPads')
  }
  if (recovery) {
    const { recoverRooms } = await import('./room-recovery.mjs')
    await recoverRooms(host, guest)
  } else {
    await guest.close()
    await wait(host, 'create')
  }
  assert.deepEqual(failures, [])
  console.log('Sprunki Jump movement, pause and recovery after disconnect passed')
} finally {
  await browser.close()
  relay?.close()
  await server?.close()
}
