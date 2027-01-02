import assert from 'node:assert/strict'
import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { questRuntime, questControls } from './quest-controls.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true })
  p.setDefaultTimeout(12000)
  const errors = []
  const optional = []
  p.on('request', r => {
    const path = new URL(r.url()).pathname
    if (/\/(deluxe-rig|dinosaur)-.*\.js$|\/oc-deluxe\//.test(path)) optional.push(path)
  })
  p.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
  p.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  await p.addInitScript({ content: questRuntime })
  await p.addInitScript(() => {
    window.replies = []
    window.levels = []
    window.Worker = class extends Worker {
      postMessage(message) {
        window.levels.push(message.level)
        super.postMessage(message)
      }
      constructor(...args) {
        super(...args)
        this.addEventListener('message', e => window.replies.push(e.data))
      }
    }
  })
  const shot = async id => {
    if (process.env.ARCADE_PREVIEW) await p.screenshot({ path: process.env.ARCADE_PREVIEW + '/chess-' + id + '.png' })
  }
  const status = text => p.waitForFunction(s => document.querySelector('#score').textContent.includes(s), text)
  const click = id => p.click('#' + id)
  const open = async hero => {
    await click('chess')
    await click('hero-' + hero)
    await status('Your turn')
    await p.waitForTimeout(500)
  }
  await p.goto(server.resolvedUrls.local[0])
  await click('other')
  await shot('picker')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile-picker')
  await open('E')
  await shot('mobile')
  assert.deepEqual(await p.locator('#tools button').allTextContents(), ['⚙'])
  assert.equal(await p.isVisible('#city-zoom-toggle'), false)
  // Start to drag Brud, then change to a two-finger camera gesture.
  // The first finger must not release a pawn on the highlighted square.
  const cdp = await p.context().newCDPSession(p)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', { id: 1, x: 214, y: 498 })
  await touch('touchMove', { id: 1, x: 214, y: 435 })
  await status('Brud · Pawn')
  await touch('touchStart', { id: 1, x: 214, y: 435 }, { id: 2, x: 130, y: 435 })
  await touch('touchMove', { id: 1, x: 256, y: 435 }, { id: 2, x: 88, y: 435 })
  await touch('touchEnd')
  await status('Your turn')
  assert.equal(await p.locator('#tool-undo').count(), 0)
  assert.equal(await p.textContent('#city-zoom-fit'), '2×')
  await click('tool-settings')
  await shot('settings')
  await click('tool-camera')
  await click('tool-close')
  await click('city-zoom-toggle')
  await click('city-zoom-fit')
  await click('city-zoom-toggle')
  await p.setViewportSize({ width: 1200, height: 800 })
  await p.waitForTimeout(350)
  await shot('start')
  await click('tool-settings')
  await click('tool-difficulty')
  assert.deepEqual(await p.locator('#tools button').allTextContents(), ['Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert', '×'])
  await click('tool-level5')
  await click('city-zoom-toggle')
  await click('city-zoom-in')
  await click('city-zoom-right')
  await click('city-zoom-lower')
  await click('city-zoom-lower')
  await click('city-zoom-toggle')
  await p.waitForTimeout(500)
  await shot('angle')
  assert.equal(await p.textContent('#city-zoom-fit'), '1.5×')
  await p.mouse.move(520, 390)
  await p.mouse.wheel(0, -125)
  await p.keyboard.down('Shift')
  await p.mouse.wheel(0, 100)
  await p.keyboard.up('Shift')
  await p.waitForTimeout(250)
  await shot('wheel')
  await p.mouse.down()
  await p.mouse.move(655, 410, { steps: 8 })
  await p.mouse.up()
  await status('Your turn')
  await p.waitForFunction(() => document.querySelector('#city-zoom-fit').textContent === '1×')
  await click('city-zoom-toggle')
  await click('city-zoom-fit')
  await click('city-zoom-toggle')
  await p.waitForTimeout(300)
  await p.mouse.move(637, 548)
  await p.mouse.down()
  await p.mouse.move(637, 418)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.mouse.up()
  await status('Your turn')
  await p.mouse.move(637, 548)
  await p.mouse.down()
  await p.mouse.move(52, 425)
  await p.mouse.up()
  await status('Your turn')
  assert.equal(await p.locator('#tool-undo').count(), 0)
  await p.mouse.move(637, 548)
  await p.mouse.down()
  await p.mouse.move(637, 418)
  await status('Brud · Pawn e4')
  await shot('drag')
  await p.mouse.up()
  await status('Thinking')
  await status('Your turn')
  await shot('reply')
  assert.equal(await p.evaluate(() => window.replies.length), 1)
  assert.deepEqual(await p.evaluate(() => window.levels), [5])
  await click('tool-settings')
  await click('tool-difficulty')
  await click('tool-level2')
  assert.ok(await p.isVisible('#tool-undo'), 'Switching level keeps the match')
  await click('tool-undo')
  await status('Your turn')
  await click('tool-settings')
  await click('tool-mode')
  await status('White to move')
  const tap = (...args) => p.touchscreen.tap(...args)
  await tap(637, 550)
  await tap(637, 420)
  await status('Black to move')
  await tap(565, 235)
  await tap(565, 360)
  await status('White to move')
  await tap(637, 420)
  await tap(565, 360)
  await status('Pawn attacks')
  await p.waitForTimeout(1150)
  await shot('duel')
  await status('Black to move · exd5')
  await p.waitForTimeout(800)
  await shot('captured')
  await click('tool-settings')
  await click('tool-again')
  await click('tool-yes')
  await status('White to move')
  await click('games')
  assert.deepEqual(optional, [], 'Chess and its captures must use only the standard cast')
  await click('city')
  await p.waitForSelector('body[data-game=city]:not(.picking)')
  assert.equal(await p.isDisabled('#city-zoom-out'), true)
  await click('games')
  await click('players')
  await click('profile-1')
  if (!await p.isVisible('#chess')) await click('other')
  await open('J')
  await tap(382, 620)
  await status('Gray · Knight')
  await tap(382, 620)
  await status('Your turn')
  await click('vr')
  await p.waitForFunction(() => window.session)
  await p.waitForTimeout(700)
  const { press } = questControls(p)
  await press(0.124, 1.48, -2.34)
  await status('Pawn')
  await press(0.124, 1.816, -2.70)
  await status('Thinking')
  await status('Your turn')
  await p.evaluate(() => session.end())
  await checkPerformers(browser)
  assert.deepEqual(errors, [])
  console.log('Chess passed with drag, cancellation, AI worker, tap capture, rematch, profile switch and simulated Quest')
} finally {
  await browser.close()
  await server.close()
}

// Sample the real articulated models at known moments without relying on
// frame timing, screenshot differences or a test API in the shipped game.
async function checkPerformers(browser) {
  const dev = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  await dev.listen()
  const page = await browser.newPage()
  try {
    await page.route('**/board.html', route => route.fulfill({ contentType: 'text/html', body: '<body></body>' }))
    await page.goto(dev.resolvedUrls.local[0] + 'board.html')
    const result = await page.evaluate(async () => {
      const { Group } = await import('/node_modules/three/build/three.module.js')
      const { chessSet, place } = await import('/src/arcade/chess-set.ts')
      const { spectators } = await import('/src/arcade/chess-life.ts')
      const { prepareChess } = await import('/src/arcade/chess.ts')
      let checks = 0
      const abandoned = await prepareChess({ live: false }, 'J', () => ++checks < 4)
      if (abandoned || checks !== 4) throw Error('Kept building a cancelled Chess game')
      const world = new Group()
      const set = chessSet(world)
      const pieces = new Map()
      for (const [square, type, side] of [['a2','p','w'], ['b2','p','w'], ['a8','r','b']]) {
        const actor = set.take(type, side)
        actor.root.position.copy(place(square))
        pieces.set(square, actor)
      }
      const life = spectators(pieces)
      const a = pieces.get('a2'), b = pieces.get('b2')
      const head = a.root.getObjectByName('brud-head')
      const friend = b.root.getObjectByName('brud-head')
      const bot = world.getObjectByName('fun-bot-head')
      const base = actor => actor.root.children[0].children[0]
      if (base(a) === base(b) || base(a).geometry !== base(b).geometry || head === friend)
        throw Error('Pawns should share base geometry with independent poses')
      const first = set.take('n', 'w'), second = set.take('n', 'w')
      first.weapon.rotation.x = 1
      if (second.weapon.rotation.x || first.weapon.children[0].geometry !== second.weapon.children[0].geometry)
        throw Error('Knights should share sword geometry with independent salutes')
      life.settle(0)
      life.update(0.1, '')
      const rest = head.position.y
      life.update(0.6, '')
      const breathing = head.position.y !== rest
      life.update(2.6, '')
      const chatting = head.rotation.y < -0.45 && friend.rotation.y > 0.45
      for (let i = 0; i < 120; i++) life.update(4.1, '')
      const steady = Math.abs(bot.rotation.y) < 0.2
      life.update(24, '')
      const bored = head.position.y < 0.40
      life.settle(25, 'b2', { to: 'a3', captured: 'p' })
      life.update(25.34, '')
      const startled = head.parent.parent.position.y > 0.24
      return { breathing, chatting, steady, bored, startled, facing: a.facing - pieces.get('a8').facing }
    })
    assert.deepEqual(result, {
      breathing: true, chatting: true, steady: true, bored: true, startled: true, facing: Math.PI,
    })
  } finally {
    await page.close()
    await dev.close()
  }
}
