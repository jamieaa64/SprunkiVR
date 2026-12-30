import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({ server: { host: '127.0.0.1', port: 5198 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/simulation.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  const url = server.resolvedUrls.local[0]
  await page.goto(url + 'simulation.html')
  const report = await page.evaluate(async () => {
    const { blaster } = await import('/src/arcade/blaster.ts')
    const { resources } = await import('/src/characters/resources.ts')
    const { profiles } = await import('/src/social/saves.mjs')
    const { validBoard } = await import('/tests/board-state.mjs')
    const book = profiles()
    const pack = resources('sprunki')
    // Compare independently simulated boards with different local profile XP.
    // Only the seed, initial team XP and player inputs are shared.
    const boards = ['host', 'guest'].map((role, i) => {
      const profile = profiles()
      profile.current.album.xp = i * 50
      const room = { live: true, role, match: { seed: 53942 } }
      const board = blaster({ book: profile, pack, room, sound() {} }, 'J')
      board.teamRank(13)
      board.action('rapid', 0)
      board.action('spread', 1)
      const selected = () => board.controls().find(([, , on]) => on)?.[0]
      if (selected() !== (i ? 'spread' : 'rapid')) throw Error('Wrong personal weapon')
      board.action('readyAuto', 0)
      board.action('readyAuto', 0)
      if (board.pack()[4] !== 0) throw Error('One player started a wave')
      board.action('readyAuto', 1)
      return board
    })
    for (let tick = 0; tick < 2400; tick++) {
      const a = { x: Math.sin(tick / 60), z: 0, jump: false, fire: false }
      const b = { ...a, x: 0, z: Math.cos(tick / 90) }
      const choice = boards[0].pack()[4] === 5 && boards[0].controls()[0][0]
      for (const board of boards) {
        if (choice) {
          board.action(choice, 1)
          if (board.pack()[4] !== 5) throw Error('Upgrade skipped teammate')
          board.action('readyBoost', 0)
        }
        board.update(1 / 60, a, b)
      }
      // Predict on just one peer, correct the input, then roll back.
      // Any change to the real board will diverge from the untouched peer.
      const lead = boards[0].world.getObjectByName('Local movement')
      boards[0].predict(0, Array(6).fill({ x: 1, z: 0, jump: true }))
      if (tick === 1 && !lead.position.length()) throw Error('No predicted movement')
      boards[0].predict(0, [b])
      boards[0].predict(0, [])
      if (lead.position.length()) throw Error('Stale prediction')
      const left = boards[0].pack(), right = boards[1].pack()
      const mismatch = left.findIndex((n, i) => n !== right[i])
      if (mismatch !== -1) throw Error('Blaster diverged on tick ' + tick + ' at ' + mismatch)
    }
    if (!boards[0].pack()[1]) throw Error('Expected at least one hit')
    for (const board of boards) board.close?.()
    const game = blaster({ book, pack, room: { live: true, role: 'host' }, sound() {} }, 'J')
    const guest = blaster(
      { book: profiles(), pack, room: { live: true, role: 'guest' }, sound() {} },
      'J',
    )
    const idle = { x: 0, z: 0, jump: false, fire: false }
    const check = (ok, msg) => {
      if (!ok) throw new Error(msg)
    }
    // Control idle work independently of display speed and browser load.
    const request = window.requestIdleCallback, cancel = window.cancelIdleCallback
    const callbacks = new Map()
    let ticket = 0
    window.requestIdleCallback = callback => { callbacks.set(++ticket, callback); return ticket }
    window.cancelIdleCallback = id => callbacks.delete(id)
    const built = []
    const counted = { ...pack, figure(i) { built.push(i); return pack.figure(i) } }
    const staged = blaster({ book, pack: counted, room: { live: false }, sound() {} }, 'J')
    const advance = () => {
      const [id, callback] = callbacks.entries().next().value
      callbacks.delete(id)
      callback({ didTimeout: false, timeRemaining: () => 8 })
    }
    staged.action('open')
    check(!built.length && callbacks.size === 1, 'loadout should defer models')
    advance()
    check(built.join() === '0', 'one model per idle callback')
    staged.action('all')
    staged.action('voice2')
    advance()
    check(built.join() === '0,2', 'ignore old roster when selection changes')
    staged.action('all')
    staged.action('auto')
    check(built.length === 6, 'immediate start must fill only wave one')
    advance()
    check(built.length === 7 && built[6] === 4, 'prepare the next wave in attack order')
    staged.close()
    check(!callbacks.size, 'exit must cancel idle work')
    window.requestIdleCallback = request
    window.cancelIdleCallback = cancel
    // Fixed rolls avoid intermittent survival and early 100 XP drops.
    const random = Math.random
    Math.random = () => 0.32
    const results = []
    for (const key of ['plasma', 'spread', 'rapid', 'chopper']) {
      game.action('again')
      game.action(key)
      game.action(key, 1)
      game.action('readyAuto')
      game.action('readyAuto', 1)
      let damaged = false,
        longest = 0,
        maxNotes = 0
      for (let n = 0; n < 6500 && !game.result(); n++) {
        const motion = { ...idle, x: n < 155 ? 1 : 0 }
        game.update(1 / 30, motion, idle)
        const a = game.pack()
        if (!validBoard(a))
          throw Error('frame ' + JSON.stringify(a))
        if (n % 3 === 0) guest.apply(a)
        if (a[4] === 5) {
          const choices = game.controls()
          check(choices.length === 6, 'expected two powers and four weapons')
          game.action(choices[0][0])
          game.action('readyBoost', 1)
        }
        for (let k = 261; k < 299; k += 2) if (a[k + 1] === 6 && a[k] > 0 && a[k] < 6) damaged = true
        longest = Math.max(longest, a[5])
        maxNotes = Math.max(maxNotes, a.slice(21, 63).filter((v, i) => !(i % 3) && v).length)
      }
      guest.apply(game.pack())
      check(
        game.result()?.won && game.result().summary === guest.result()?.summary,
        'shared win with ' + key,
      )
      check(longest > 11, 'map travel ' + longest)
      check(key === 'chopper' ? maxNotes === 0 : maxNotes > 0, 'notes ' + key)
      if (key === 'plasma') check(damaged, 'giant should survive a single hit')
      results.push({ key, ...game.result(), longest, maxNotes })
    }
    // Progression, persistence and the single-opponent reinforcement path.
    const solo = blaster({ book, pack, room: { live: false }, sound() {} }, 'E')
    solo.action('progression')
    const gold = book.current.gold
    solo.action('voice0')
    check(book.current.gold === gold, 'spend needs confirmation')
    solo.action('voice0')
    check(book.current.gold === gold - 10 && profiles().current.kit.sprunki === 9, 'friend save')
    solo.action('auto')
    for (let n = 0; n < 5500 && solo.pack()[4] !== 5; n++) {
      solo.update(1 / 30, idle)
      const a = solo.pack()
      check(!a[55] && !a[76], 'unlocked friend attacked')
    }
    check(solo.pack()[4] === 5, 'first skill point')
    solo.action('chopper')
    solo.action('chopper')
    check(book.current.kit.gear === 1, 'overspent skill points')
    solo.action('spread')
    solo.action('spread')
    check(profiles().current.kit.gear === 3, 'permanent spread')
    solo.action('again')
    solo.action('open')
    solo.action('all')
    solo.action('voice2')
    solo.action('auto')
    for (let n = 0; n < 1200 && solo.pack()[1] < 2; n++) {
      solo.update(1 / 30, idle)
      const a = solo.pack()
      if (a[4] === 5) solo.action('tempo')
      for (let i = 0; i < 19; i++) if (i !== 2) check(!a[55 + i * 7], 'unselected attacker')
    }
    check(solo.pack()[1] >= 2, 'one selected voice must repeat')
    book.playProgression(true)
    Math.random = random
    return results
  })
  console.log(report)
  await page.goto(url)
  const tap = (id) => page.tap('#' + id)
  await tap('phase')
  const [x, y] = (await page.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const d of String(x + y)) await tap('key-' + d)
  for (const id of ['allow-phase2', 'parent-done', 'other', 'blaster', 'hero-J']) await tap(id)
  // The launcher loads Blaster asynchronously after hero selection.
  await page.waitForSelector('#tool-voice0')
  assert.equal(await page.locator('[id^=tool-voice]').count(), 19)
  assert.equal(await page.getAttribute('#tool-voice0', 'aria-pressed'), 'true')
  const shot = async (id) => {
    await page.waitForTimeout(350)
    if (process.env.ARCADE_PREVIEW)
      await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/kit-' + id + '.png' })
  }
  await shot('mobile')
  await tap('tool-open')
  await tap('tool-chopper')
  await page.setViewportSize({ width: 844, height: 390 })
  await shot('landscape')
  assert(
    await page.locator('#tool-auto').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
    'landscape start should be on screen',
  )
  await tap('tool-auto')
  await page.setViewportSize({ width: 1280, height: 800 })
  await shot('blade')
  await page.waitForSelector('#tool-tempo', { timeout: 60000 })
  await shot('upgrade')
  await tap('tool-tempo')
  await page.waitForSelector('#tool-boots', { timeout: 60000 })
  await shot('boots')
  await tap('tool-boots')
  await tap('tool-start')
  await tap('tool-lineup')
  assert.equal(await page.locator('#tool-progression').isVisible(), true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
