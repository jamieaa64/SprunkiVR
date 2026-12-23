import { questControls, questRuntime } from './quest-controls.mjs'
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const hosted = process.env.SPRUNKI_TEST_RELAY === '1'
const lan = process.env.SPRUNKI_TEST_LAN
if (lan) assert.match(lan, /^(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+$/)
const server =
  lan || hosted ? null : await preview({ preview: { host: '127.0.0.1', port: 4197, strictPort: true } })
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ],
})
const errors = []
const homeRail = { balance: 137, style: 2, trains: 6, colours: 3, paint: 1, unlocked: false }
const hostRail = { balance: 900, style: 8, trains: 259, colours: 5, paint: 0, unlocked: false }
const guestCareer = [300, 15, [2, 0, 1, 1, 0, 0, 0], 0, 0]
const hostCareer = [840, 8, [0, 0, 0, 0, 0, 0, 0], 0, 0]
const careerSave = p => p.evaluate(() => {
  const raw = document.cookie.split('; ').find(c => c.startsWith('sprunkivr_p0_career='))
  return raw && JSON.parse(decodeURIComponent(raw.split('=')[1]))
})
const railSave = p => p.evaluate(() => {
  const raw = document.cookie.split('; ').find(c => c.startsWith('sprunkivr_p0_rail='))
  return raw && JSON.parse(decodeURIComponent(raw.split('=')[1]))
})
// Reproduce the brief missing records observed between Vercel requests.
// The second session and the two Wi-Fi previews run without simulated misses.
const misses = new Set(lan ? [] : ['check', 'join', 'poll', 'accept', 'reject'])
const host = await browser.newPage({ ignoreHTTPSErrors: !!lan, viewport: { width: 1280, height: 720 } })
const guest = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const click = (p, id) => p.locator('#' + id).click()
const wait = (p, selector) => p.locator(selector).first().waitFor({ state: 'visible' })
const status = (p, pattern) =>
  p.waitForFunction(
    (source) => new RegExp(source).test(document.querySelector('#score').textContent),
    pattern,
  )
const mix = (p, i, location) =>
  p.waitForFunction(
    ([i, l]) => document.querySelectorAll('.name')[i].dataset.location === l,
    [i, location],
  )
const name = async (p, n) => {
  await click(p, 'rename')
  await p.keyboard.type(n)
  await click(p, 'submit-entry')
}
const solve = async (p, setting = 'phase2') => {
  await wait(p, '#key-1')
  const [a, b] = (await p.textContent('#prompt')).match(/\d+/g).map(Number)
  for (const d of String(a + b)) await click(p, 'key-' + d)
  assert.equal(await p.getAttribute('#allow-' + setting, 'aria-pressed'), 'false')
  await click(p, 'allow-' + setting)
  await click(p, 'parent-done')
}
const allowMultiplayer = async (p) => {
  await click(p, 'players')
  assert.equal(await p.locator('#create, #join').count(), 0)
  await click(p, 'player-controls')
  await solve(p, 'multiplayer')
  assert.equal(await p.locator('.name').count(), 19)
}
try {
  for (const p of [host, guest]) {
    p.setDefaultTimeout(14000)
    if (hosted) {
      await p.addInitScript(() => {
        // A relay-only session must work without access to any peer APIs.
        Object.defineProperty(window, 'RTCPeerConnection', { value: undefined })
      })
    }
    if (!lan)
      await p.route('**/api/room', (route) => {
        const { op } = route.request().postDataJSON()
        if (!misses.delete(op)) return route.continue()
        const error =
          op === 'accept' || op === 'reject' ? 'Request withdrawn' : 'Code expired or unavailable'
        return route.fulfill({ json: { error } })
      })
    p.on('pageerror', (e) => {
      errors.push(e)
      console.error(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 140))
    })
    await p.addInitScript(save => {
      if (!document.cookie.split('; ').some(c => c.startsWith('sprunkivr_p0_rail=')))
        document.cookie = 'sprunkivr_p0_rail=' + encodeURIComponent(JSON.stringify(save)) + '; Path=/'
    }, p === host ? hostRail : homeRail)
    await p.addInitScript(save => {
      if (!document.cookie.split('; ').some(c => c.startsWith('sprunkivr_p0_career=')))
        document.cookie = 'sprunkivr_p0_career=' + encodeURIComponent(JSON.stringify(save)) + '; Path=/'
    }, p === host ? hostCareer : guestCareer)
    await p.goto(
      lan
        ? p === host
          ? 'https://' + lan + ':4443/'
          : 'http://' + lan + ':4173/'
        : hosted
          ? (p === host ? process.env.HOST_PREVIEW : process.env.GUEST_PREVIEW) + '?relay=1'
          : server.resolvedUrls.local[0],
    )
    await allowMultiplayer(p)
  }
  await name(host, 'ZJ')
  assert.equal(await host.textContent('#profile-0'), '1  •  J')
  await name(guest, 'E')
  await click(host, 'regular')
  await click(host, 'vanilla')
  await host.locator('.name').nth(1).click()
  await host.reload()
  await click(host, 'vanilla')
  await mix(host, 1, 'stage')
  await click(host, 'games')
  await click(host, 'players')
  await wait(host, '#create')
  await click(host, 'profile-1')
  await click(host, 'regular')
  await click(host, 'vanilla')
  await mix(host, 1, 'tile')
  await click(host, 'games')
  await click(host, 'players')
  await click(host, 'profile-0')
  assert.equal(await host.textContent('#profile-0'), '1  •  J')
  console.log('Cookie reload, one-letter names and separate profiles passed')
  await click(host, 'create')
  const code = await host.textContent('#room-code')
  assert.match(code, /^[A-Z]{8}$/)
  const request = async () => {
    await click(guest, 'join')
    await guest.keyboard.type(code)
    await click(guest, 'submit-entry')
    await wait(host, '#accept')
    assert.match(await host.textContent('#room-hint'), /^E wants/)
    assert.equal(await guest.locator('#choose-game').count(), 0)
  }
  await request()
  await click(host, 'reject')
  await wait(guest, '#join')
  assert.match(await guest.textContent('#room-hint'), /rejected/)
  await request()
  await click(host, 'accept')
  await wait(host, '#choose-game')
  await wait(guest, '#leave-room')
  assert.match(await host.textContent('#room-title'), /Host J \(you\).*Guest E/)
  assert.match(await guest.textContent('#room-title'), /Host J.*Guest E \(you\)/)
  assert.equal(misses.size, 0)
  if (!lan) console.log('Fresh invitation, polling and approval recovered after transient misses')
  console.log(
    'Private request, reject, second request and approved ' +
      (hosted ? 'relay' : 'WebRTC') +
      ' session passed',
  )
  await click(host, 'choose-game')
  await click(host, 'vanilla')
  await mix(guest, 1, 'stage')
  await guest.locator('.name').nth(2).click()
  await mix(host, 2, 'stage')
  await click(guest, 'clear')
  await mix(host, 1, 'tile')
  await mix(guest, 2, 'tile')
  await host.mouse.move(310, 441)
  await host.mouse.down()
  await host.mouse.move(530, 270, { steps: 5 })
  await guest.waitForTimeout(500)
  await guest.mouse.move(530, 270)
  await guest.mouse.down()
  await guest.mouse.move(600, 179, { steps: 5 })
  await guest.mouse.up()
  await mix(host, 0, 'meadow')
  await host.mouse.up()
  await mix(guest, 0, 'meadow')
  await click(host, 'clear')
  await mix(guest, 0, 'tile')
  await guest.mouse.move(310, 441)
  await guest.mouse.down()
  await guest.mouse.move(530, 270, { steps: 5 })
  await host.waitForTimeout(500)
  await host.mouse.move(530, 270)
  await host.mouse.down()
  await host.mouse.move(600, 179, { steps: 5 })
  await host.mouse.up()
  await mix(guest, 0, 'meadow')
  await guest.mouse.up()
  await mix(host, 0, 'meadow')
  await click(guest, 'clear')
  await mix(host, 0, 'tile')
  console.log('Shared stage, guest placements, clear and handoffs in both directions passed')
  await click(host, 'games')
  await click(host, 'dino')
  await guest.waitForFunction(() => document.body.dataset.game === 'dino')
  await guest.locator('.name').first().click()
  await mix(host, 0, 'stage')
  assert.equal(await host.locator('.name').first().innerText(), 'Tyrannosaurus')
  await click(guest, 'dino-sound')
  assert.match(await guest.textContent('#dino-sound'), /Music/)
  assert.match(await host.textContent('#dino-sound'), /Calls/)
  await click(host, 'games')
  await click(host, 'other')
  // Both devices are still in Phase 1. Test both names, transfers, seat
  // ownership, driver handover, independent cameras and guest power.
  const railMode = (p, mode) => wait(p, '#rail-hud[data-mode="' + mode + '"]')
  const teammate = (p, text) => p.waitForFunction(s =>
    document.querySelector('#rail-partner')?.textContent.includes(s), text)
  const shot = async (p, name) => {
    if (process.env.ARCADE_PREVIEW) await p.screenshot({ path: process.env.ARCADE_PREVIEW + '/crew-' + name + '.png' })
  }
  await host.locator('#rail img').evaluate(img => img.decode())
  await shot(host, 'picker')
  await click(host, 'rail')
  await click(host, 'hero-J')
  await teammate(host, 'Guest E · Platform')
  await teammate(guest, 'Host J · Platform')
  const wallet = (p, amount) => p.waitForFunction(expected =>
    document.querySelector('#rail-wallet output')?.textContent === expected, '£' + amount)
  const offer = pattern => guest.waitForFunction(expected =>
    document.querySelector('#rail-offer')?.textContent.includes(expected), pattern)
  await wallet(guest, 900)
  for (const p of [host, guest]) {
    await click(p, 'tool-line')
    await click(p, 'tool-departures')
    await wait(p, '#rail-departures')
  }
  const boards = await Promise.all([host, guest].map(p => p.getAttribute('#rail-departures', 'aria-label')))
  const seconds = boards.map(board => Number(board.match(/08:00:(\d+)/)[1]))
  assert.ok(Math.abs(seconds[0] - seconds[1]) <= 1)
  assert.equal(await guest.locator('#tool-ride').count(), 0)
  await click(host, 'tool-ride')
  for (const p of [host, guest]) {
    await p.waitForSelector('#rail-hud[data-mode=passenger]', { timeout: 95000 })
    await wallet(p, 900)
  }
  await teammate(host, 'Guest E · Seated')
  await teammate(guest, 'Host J · Seated')
  assert.equal(await guest.locator('#tool-alight').count(), 0)
  await click(guest, 'tool-cameras')
  await click(guest, 'tool-angle1')
  await click(host, 'tool-line')
  await click(host, 'tool-finishRide')
  for (const p of [host, guest]) await railMode(p, 'walk')
  assert.match(await host.textContent('#rail-role'), /You · Host/)
  assert.match(await guest.textContent('#rail-role'), /You · Guest/)
  await click(guest, 'tool-line')
  await click(guest, 'tool-depot')
  await offer('Electric · Owned')
  await click(guest, 'tool-next')
  await offer('High Speed · Owned')
  await click(guest, 'tool-next')
  await offer('Steam · Owned')
  await click(guest, 'tool-paint2')
  await offer('Forest green · Owned')
  await click(guest, 'tool-next')
  await offer('Wooden · Locked £80')
  await click(guest, 'tool-paint1')
  await offer('Berry red · Locked £100')
  assert.equal(await guest.locator('#tool-apply,#tool-cheats').count(), 0)
  await shot(guest, 'guest-depot')
  await click(host, 'tool-line')
  await click(host, 'tool-depot')
  await click(host, 'tool-paint1')
  await click(host, 'tool-apply')
  await click(host, 'tool-back')
  await wallet(guest, 800)
  await offer('Berry red · Owned')
  await offer('Wooden · Locked £80')
  await click(guest, 'tool-back')
  assert.deepEqual(await railSave(guest), homeRail)
  await click(guest, 'tool-wave')
  await teammate(host, 'E · Waving')
  await shot(host, 'wave')
  await shot(guest, 'arrival')
  await click(guest, 'tool-line')
  await click(guest, 'tool-lift')
  for (const p of [host, guest]) await wait(p, '#rail-hud[data-coach="3"]')
  await click(host, 'tool-line')
  await click(host, 'tool-lift')
  for (const p of [host, guest]) await wait(p, '#rail-hud[data-coach="1"]')
  await click(guest, 'tool-line')
  await click(guest, 'tool-stations')
  await click(guest, 'tool-tab-metro')
  await click(guest, 'tool-metro2')
  for (const p of [host, guest]) {
    await wait(p, '#rail-hud[data-line="City Metro"]')
    await status(p, 'Rainbow Towers')
    await wallet(p, 800)
  }
  await shot(guest, 'metro')
  await click(guest, 'tool-line')
  await click(guest, 'tool-stations')
  await click(guest, 'tool-tab-skyrail')
  await click(guest, 'tool-skyrail4')
  for (const p of [host, guest]) {
    await wait(p, '#rail-hud[data-line="Skyrail"]')
    await status(p, 'Cloud Tower')
    await wallet(p, 800)
  }
  await click(host, 'tool-line')
  await click(host, 'tool-stations')
  await click(host, 'tool-tab-valley')
  await click(host, 'tool-valley0')
  await wait(guest, '#rail-hud[data-line="Valley Line"]')
  await guest.keyboard.press('x')
  await wait(host, '#rail-hud[data-stage="boarding"]')
  await host.keyboard.press('Space')
  await status(host, '6 aboard')
  await host.keyboard.press('x')
  await status(host, 'Both players')
  await guest.keyboard.press('Space')
  await teammate(host, 'E · Coach 1')
  for (const p of [host, guest]) await wallet(p, 820)
  assert.deepEqual(await railSave(host), { ...hostRail, balance: 820, paint: 1, colours: 7 })
  assert.deepEqual(await railSave(guest), homeRail)
  await host.mouse.click(478, 469)
  await railMode(host, 'seat')
  await teammate(guest, 'J · Seated')
  await guest.mouse.click(802, 469)
  await railMode(guest, 'seat')
  await teammate(host, 'E · Seated')
  await shot(host, 'seats')
  await shot(guest, 'opposite')
  for (const p of [host, guest]) {
    await p.keyboard.press('b')
    await railMode(p, 'walk')
  }
  const takeCab = p => p.mouse.click(640, 282)
  await takeCab(host)
  await railMode(host, 'drive')
  await teammate(guest, 'J · Driving')
  await takeCab(guest)
  await status(guest, 'J is driving')
  await host.keyboard.press('b')
  await teammate(guest, 'J · Coach')
  await takeCab(guest)
  await railMode(guest, 'drive')
  await teammate(host, 'E · Driving')
  await host.keyboard.press('Space')
  await railMode(host, 'seat')
  await click(host, 'tool-cameras')
  await click(host, 'tool-angle6')
  await shot(host, 'platform')
  await guest.keyboard.press('x')
  await status(guest, 'Ready for')
  await guest.keyboard.press('w')
  for (const p of [host, guest]) {
    await p.waitForFunction(() => +document.querySelector('#rail-speed strong').textContent > 2)
    await wait(p, '#rail-hud[data-notch="1"]')
  }
  await guest.keyboard.press('r')
  await wait(host, '#rail-hud[data-pilot="true"]')
  await shot(guest, 'driving')
  // Take over as soon as the host engages Auto, even before the guest
  // receives the next frame. Choosing neutral twice must keep Auto off.
  await guest.keyboard.press('n')
  await guest.keyboard.press('n')
  for (const p of [host, guest])
    await wait(p, '#rail-hud[data-pilot="false"][data-notch="0"]')
  await click(guest, 'tool-line')
  await click(guest, 'tool-stations')
  await click(guest, 'tool-valley1')
  for (const p of [host, guest]) await wait(p, '#rail-hud[data-pilot="true"][data-outside="true"]')
  await click(host, 'tool-line')
  await click(host, 'tool-rejoin')
  for (const p of [host, guest]) await wait(p, '#rail-hud[data-pilot="true"][data-aboard="true"]')
  await click(guest, 'games')
  await wait(host, '#hop')
  console.log('Shared Rail transfers, waves, seats, driver handover, fares and guest driving passed')
  await click(host, 'rail')
  await click(host, 'rail-career')
  await click(host, 'hero-J')
  for (const p of [host, guest]) {
    await wait(p, '#rail-hud[data-career][data-cars="1"][data-served="8"]')
    await wallet(p, 840)
    await click(p, 'tool-line')
    await click(p, 'tool-depot')
    await click(p, 'tool-tune3')
  }
  assert.equal(await guest.locator('#tool-apply').count(), 0)
  await click(host, 'tool-apply')
  for (const p of [host, guest]) {
    await wallet(p, 740)
    await wait(p, '#rail-hud[data-cars="2"]')
    await click(p, 'tool-back')
  }
  await guest.keyboard.press('x')
  await wait(host, '#rail-hud[data-stage="boarding"]')
  await host.keyboard.press('Space')
  await guest.keyboard.press('Space')
  await wait(guest, '#rail-hud[data-aboard="true"]')
  await takeCab(guest)
  await railMode(guest, 'drive')
  for (const p of [host, guest]) await status(p, '5/8 aboard')
  await wallet(guest, 740)
  await guest.keyboard.press('x')
  await status(guest, 'Ready for')
  await guest.keyboard.press('w')
  await wait(host, '#rail-hud[data-stage="running"]')
  assert.deepEqual(await careerSave(host), [740, 8, [0, 0, 0, 1, 0, 0, 0], 0, 0])
  assert.deepEqual(await careerSave(guest), guestCareer)
  if (process.env.RAIL_JOURNEY) {
    await guest.keyboard.press('r')
    await wait(host, '#rail-hud[data-pilot="true"]')
    await host.waitForSelector('#rail-hud[data-served="10"]', { timeout: 300000 })
    for (const p of [host, guest]) await wallet(p, 765)
    assert.deepEqual(await careerSave(host), [765, 10, [0, 0, 0, 1, 0, 0, 0], 0, 0])
    assert.deepEqual(await careerSave(guest), guestCareer)
    console.log('First Career drop-off paid the host and preserved the guest save')
  }
  await click(host, 'tool-line')
  await click(host, 'tool-trains')
  await click(host, 'tool-kind2')
  await click(host, 'tool-apply')
  await wait(host, '#tool-apply:text("Drive train")')
  await click(host, 'tool-back')
  for (const p of [host, guest]) {
    await wait(p, '#rail-hud[data-cars="1"][data-line*="Cavern Line"]')
    await wallet(p, process.env.RAIL_JOURNEY ? 65 : 40)
  }
  await click(guest, 'tool-line')
  await click(guest, 'tool-trains')
  await wait(guest, '#rail-offer strong:text("Echo · Owned")')
  assert.equal(await guest.locator('#tool-apply').count(), 0)
  assert.equal((await careerSave(host))[5], 5)
  assert.deepEqual(await careerSave(guest), guestCareer)
  await click(guest, 'games')
  await wait(host, '#hop')
  console.log('Guest drove the upgraded Career train while only the host spent money')
  await click(host, 'simon')
  await click(host, 'hero-pinki')
  await wait(guest, '#says-input')
  assert.equal(await host.textContent('#says label'), 'Pinki')
  assert.equal(await guest.textContent('#says label'), 'Oren')
  await host.fill('#says-input', 'skateboard')
  await host.press('#says-input', 'Enter')
  const missed = (p) => p.evaluate(() => localStorage.getItem('sprunkivr.simon.missed.1'))
  assert.equal(await missed(host), null)
  await host.fill('#says-input', 'private host words dance twice')
  await guest.fill('#says-input', 'please run then pop')
  await Promise.all([host.press('#says-input', 'Enter'), guest.press('#says-input', 'Enter')])
  for (const p of [host, guest]) {
    await p.waitForFunction(
      () => document.querySelector('#says-live')?.textContent === 'Oren run • Pinki dance',
    )
    assert.equal(await p.locator('#says-input').inputValue(), '')
  }
  if (process.env.ARCADE_PREVIEW)
    await host.screenshot({ path: process.env.ARCADE_PREVIEW + '/says-duo.png' })
  await host.waitForFunction(() =>
    document.querySelector('#says-live')?.textContent.includes('Oren pop'),
  )
  assert.equal(await missed(guest), null)
  assert.equal(await missed(host), null)
  await host.fill('#says-input', 'open')
  await guest.fill('#says-input', 'close')
  await Promise.all([host.press('#says-input', 'Enter'), guest.press('#says-input', 'Enter')])
  for (const p of [host, guest])
    await p.waitForFunction(
      () => document.querySelector('#says-live')?.textContent === 'Oren close • Pinki open',
    )
  await host.fill('#says-input', 'eat gummy bears')
  await guest.fill('#says-input', 'take the underground')
  await Promise.all([host.press('#says-input', 'Enter'), guest.press('#says-input', 'Enter')])
  for (const p of [host, guest])
    await p.waitForFunction(
      () => document.querySelector('#says-live')?.textContent === 'Oren Tube • Pinki Gummy Bear',
    )
  await host.fill('#says-input', 'miss the train')
  await guest.fill('#says-input', 'southern train')
  await Promise.all([host.press('#says-input', 'Enter'), guest.press('#says-input', 'Enter')])
  for (const p of [host, guest])
    await p.waitForFunction(
      () => document.querySelector('#says-live')?.textContent === 'Oren Passenger train • Pinki Late',
    )
  await host.fill('#says-input', 'wee')
  await guest.fill('#says-input', 'poo')
  await Promise.all([host.press('#says-input', 'Enter'), guest.press('#says-input', 'Enter')])
  for (const p of [host, guest])
    await p.waitForFunction(
      () => document.querySelector('#says-live')?.textContent === 'Oren poo • Pinki wee',
    )
  await click(guest, 'games')
  await wait(host, '#hop')
  assert.equal(await host.isVisible('#says-input'), false)
  console.log('Independent Simon Says routines with Pinki as host and Oren as guest passed')
  await click(host, 'hop')
  await solve(host)
  await click(host, 'hero-J')
  await wait(guest, '#key-Back')
  await wait(host, '#cancel-start')
  await click(guest, 'key-Back')
  await wait(host, '#hop')
  await click(host, 'hop')
  await click(host, 'hero-J')
  await solve(guest)
  await wait(guest, '#tool-right')
  await status(guest, '♥ 10')
  await status(host, '♥ 10')
  await guest.keyboard.down('ArrowRight')
  await status(host, 'E [12]m')
  await guest.keyboard.up('ArrowRight')
  await host.keyboard.down('ArrowRight')
  await status(guest, 'J [12]m')
  await host.keyboard.up('ArrowRight')
  await click(guest, 'tool-pause')
  await host.waitForFunction(() => document.querySelector('#tool-pause').textContent === 'Resume')
  await click(host, 'games')
  await click(host, 'cards')
  await click(host, 'pack-dino')
  await click(host, 'equip-pack')
  await click(host, 'album-back')
  await click(host, 'blaster')
  await click(host, 'hero-E')
  await wait(guest, '#tool-auto')
  for (const player of [host, guest]) assert.match(await player.textContent('#city-ledger'), /Dino/)
  await click(host, 'tool-start')
  await Promise.all([wait(host, '#tool-again'), wait(guest, '#tool-again')])
  const result = (p) => p.getAttribute('#round-end', 'aria-label')
  assert.match(await result(host), /Game over! Wave 1 of 5/)
  assert.equal(await result(host), await result(guest))
  await click(guest, 'tool-again')
  for (const player of [host, guest]) {
    await wait(player, '#tool-auto')
    assert.equal(await player.locator('#round-end').count(), 0)
    assert.match(await player.textContent('#city-ledger'), /♥ 3/)
  }
  console.log('Both players saw the same result and the guest restarted the round')
  await click(guest, 'tool-auto')
  await status(host, '[1-9] tagged')
  await status(guest, '[1-9] tagged')
  await Promise.all([wait(host, '#tool-heart'), wait(guest, '#tool-heart')])
  const stats = (p) => p.locator('#city-ledger span').allTextContents()
  const before = await stats(host)
  assert.deepEqual(await stats(guest), before)
  await click(guest, 'tool-heart')
  await Promise.all([wait(host, '#tool-start'), wait(guest, '#tool-start')])
  for (const p of [host, guest]) {
    assert.equal((await stats(p))[3], '♥ ' + (Number(before[3].slice(2)) + 1))
    assert.equal(await p.locator('#tool-buy').count(), 0)
  }
  console.log('Shared XP and gold, guest upgrade and shared health passed')
  await click(host, 'games')
  await click(host, 'cards')
  await click(host, 'mix-packs')
  await click(host, 'packs-blaster')
  await click(host, 'mix-sprunki')
  await click(host, 'mix-done')
  await click(host, 'album-back')
  await click(host, 'blaster')
  await click(host, 'hero-J')
  for (const p of [host, guest]) {
    await wait(p, '#tool-auto')
    assert.match(await p.textContent('#city-ledger'), /Mixed/)
  }
  await click(host, 'games')
  await click(host, 'regular')
  await click(host, 'dino')
  await guest.waitForFunction(
    () => document.body.dataset.game === 'dino' && document.querySelectorAll('.name').length === 20,
  )
  await guest.locator('.name').last().click()
  await mix(host, 19, 'stage')
  await guest.waitForFunction(() => document.body.dataset.phase === '2')
  await host.locator('.name').last().click()
  await mix(guest, 19, 'tile')
  assert.equal(await guest.getAttribute('body', 'data-phase'), '2')
  await guest.mouse.move(998, 554)
  await guest.mouse.down()
  await guest.mouse.move(650, 175, { steps: 6 })
  await guest.mouse.up()
  for (const p of [host,guest]) {
    await mix(p, 19, 'meadow')
    assert.equal(await p.getAttribute('body', 'data-phase'), '1')
  }
  console.log('Host arcade pack and guest Meteor transformation synced on both players')
  await click(guest, 'games')
  await click(guest, 'leave-room')
  await wait(host, '#create')
  await wait(guest, '#join')
  assert.deepEqual(await railSave(guest), homeRail)
  await click(guest, 'other')
  await click(guest, 'rail')
  await click(guest, 'hero-J')
  await wallet(guest, 137)
  await click(guest, 'tool-line')
  await click(guest, 'tool-depot')
  await offer('Wooden · Owned')
  await offer('Berry red · Owned')
  await click(guest, 'tool-paint2')
  await offer('Forest green · Locked £250')
  await wait(guest, '#tool-apply')
  await click(guest, 'games')
  await click(guest, 'players')
  assert.deepEqual(await careerSave(guest), guestCareer)
  console.log('Guest returned to their own Rail balance, train and colours')
  await click(host, 'regular')
  await click(host, 'vanilla')
  await mix(host, 1, 'stage')
  assert.deepEqual(errors, [])
  console.log(
    'Both runners, shared pause, both maths checks, guest Blaster hits and disconnect restoration passed',
  )
  // Create a second room with a controller in immersive VR. The guest stays on screen.
  await host.addInitScript({ content: questRuntime })
  await host.reload()
  await click(host, 'players')
  await wait(host, '#create')
  await click(host, 'vr')
  await host.waitForFunction(() => window.session && document.querySelector('.name').hidden)
  const { menuTap, press } = questControls(host)
  await menuTap(300, 775)
  const nextCode = await host.textContent('#room-code')
  await click(guest, 'join')
  for (const letter of nextCode) await click(guest, 'letter-' + (letter.charCodeAt(0) - 65))
  await click(guest, 'submit-entry')
  const attached = (selector) => host.locator(selector).waitFor({ state: 'attached' })
  await attached('#accept')
  await menuTap(315, 620)
  await attached('#choose-game')
  await menuTap(600, 490)
  await menuTap(300, 433)
  await mix(guest, 1, 'stage')
  await guest.locator('.name').nth(2).click()
  await mix(host, 2, 'stage')
  await press(0.92, 3.04, -2.67) // Clear from VR
  await mix(guest, 2, 'tile')
  await click(guest, 'games')
  await click(guest, 'leave-room')
  await attached('#create')
  assert.deepEqual(errors, [])
  console.log('Quest controller created a room, accepted a guest and cleared the shared stage')
} catch (e) {
  for (const p of [host, guest])
    console.log((await p.locator('body').innerText()).slice(0, 380).replace(/[A-Z]{8}/g, '[code]'))
  throw e
} finally {
  await browser.close()
  await server?.close()
}
