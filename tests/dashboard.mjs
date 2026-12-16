import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { commands } from '../src/characters/actions/clips.mjs'

const folder = mkdtempSync(join(tmpdir(), 'sprunki-dashboard-test-'))
process.env.SPRUNKI_RELEASE_DIR = folder
const dev = await createServer({ server: { host: '127.0.0.1', port: 5292 } })
await dev.listen()
const built = await preview({ preview: { host: '127.0.0.1', port: 4292 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const url = dev.resolvedUrls.local[0]
  const release = built.resolvedUrls.local[0]
  for (const path of [
    '__dev/',
    '__dev/state',
    '__dev/performance',
    'dev/performance.js',
    'dev/dashboard.html',
    'dev/originals/oren.svg',
    'dev/characters.js',
    'dev/preview.js',
  ])
    assert.equal((await fetch(release + path)).status, 404)
  for (const file of readdirSync('dist/assets').filter((f) => f.endsWith('.js'))) {
    assert.doesNotMatch(
      readFileSync('dist/assets/' + file, 'utf8'),
      /__dev\/|installRuntime|XRDevice|__performanceProbe/,
    )
  }
  for (const headers of [{}, { origin: 'https://example.com', 'x-sprunki': 'dashboard' }])
    assert.equal((await fetch(url + '__dev/build', { method: 'POST', headers })).status, 403)
  assert.equal(
    (
      await fetch(url + '__dev/build?target=all&version=1', {
        method: 'POST',
        headers: { origin: new URL(url).origin, 'x-sprunki': 'dashboard' },
      })
    ).status,
    404,
  )
  assert.equal((await fetch(url + '__dev/doc?file=package.json')).status, 404)
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(12000)
  await page.goto(url)
  await page.waitForSelector('#dashboard')
  assert.match(await page.innerText('#version'), /Cheat tools/)
  const opened = page.waitForEvent('popup')
  await page.click('#dashboard')
  const tools = await opened
  tools.on('pageerror', (error) => errors.push(error.message))
  await tools.waitForSelector('#revision:not(:empty)')
  assert.equal(await tools.locator('#shelf a').count(), 8)
  for (const id of ['all', 'vanilla', 'dino', 'city', 'bakery', 'hop', 'blaster', 'simon']) {
    await tools.click('#shelf a[href="#game/' + id + '"]')
    await tools.waitForSelector('#game h1')
    const expected =
      id === 'dino'
        ? ['Dinosaurs']
        : ['vanilla', 'simon'].includes(id)
          ? ['Sprunkis Vanilla']
          : ['Sprunkis Vanilla', 'Dinosaurs']
    const links = tools
      .locator('.game-info article')
      .filter({ has: tools.getByRole('heading', { name: 'Character packs' }) })
      .locator('a')
    assert.deepEqual(
      await links.allTextContents(),
      expected.map((label) => label + ' →'),
    )
    if (id !== 'simon') await tools.click('#game a[href="#games"]')
  }
  await tools.waitForSelector('#game h1')
  assert.equal(await tools.innerText('#game h1'), 'Simon Says')
  await tools.click('#game .primary')
  await tools.waitForSelector('#source:not(:empty)')
  assert.equal(await tools.isChecked('input[value="simon"]'), true)
  assert.equal(await tools.locator('#targets input').count(), 8)
  assert.equal(await tools.locator('#build').count(), 0)
  await tools.fill('#version', 'bad; echo 1')
  assert.equal(await tools.isEnabled('#copy-command'), false)
  assert.equal(await tools.innerText('#command'), '')
  await tools.check('input[value="bakery"]')
  await tools.fill('#version', '1.0-test')
  assert.equal(
    await tools.innerText('#command'),
    "cd -- '" + process.cwd().replaceAll("'", "'\\''") + "' && npm run zip -- bakery 1.0-test",
  )
  assert.equal(await tools.innerText('#output-folder'), folder)
  await tools.click('#copy-command')
  assert.deepEqual(readdirSync(folder), [])
  // Run the known arguments directly. The test never executes text from the page.
  execFileSync('npm', ['run', 'zip', '--', 'bakery', '1.0-test'], {
    env: { ...process.env, NODE_ENV: 'production' },
  })
  await tools.bringToFront()
  await tools.waitForSelector('#history a', { timeout: 30000 })
  const href = await tools.getAttribute('#history a', 'href')
  assert.equal((await fetch(new URL(href, url))).status, 403)
  const download = tools.waitForEvent('download')
  await tools.click('#history a')
  const path = await (await download).path()
  assert.doesNotMatch(
    execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' }),
    /emulator|dashboard/,
  )
  assert.match(await tools.innerText('#history'), /Bakery · 1.0-test/)
  tools.once('dialog', (dialog) => dialog.accept())
  await tools.click('#history button')
  await tools.waitForSelector('.uploaded')
  await tools.reload()
  await tools.waitForSelector('.uploaded')
  await tools.click('a[href="#animations"]')
  await tools.waitForSelector('#stage canvas')
  assert.equal(await tools.locator('#clips button').count(), commands.length)
  await tools.fill('#search', 'sprint')
  await tools.click('#clips button[value="run"]')
  assert.equal(await tools.innerText('#description button:first-of-type'), 'sprint')
  assert.match(await tools.innerText('#description'), /Travel quickly/)
  assert.match(await tools.innerText('#example'), /sprint then wave/)
  await tools.click('#description button:text-is("go fast")')
  assert.match(await tools.innerText('#example'), /go fast then wave/)
  assert.match(await tools.innerText('#clip-summary'), /A fast dash/)
  await tools.fill('#search', 'wave')
  await tools.click('#clips button[value="wave"]')
  assert.equal(await tools.locator('#usage a').count(), 3)
  await tools.selectOption('#actor', 'pinki')
  await tools.click('#pause')
  assert.equal(await tools.innerText('#pause'), 'Play')
  await tools.click('a[href="#packages"]')
  assert.ok((await tools.locator('#modules details').count()) > 2)
  await tools.click('nav a[href="#characters"]')
  await tools.waitForSelector('#model canvas')
  await tools.waitForSelector('#notes p')
  assert.deepEqual(await tools.locator('#banks a').allTextContents(), [
    'Sprunkis Vanilla · 20',
    'Dinosaurs · 20',
  ])
  assert.equal(await tools.locator('#cast a').count(), 20)
  assert.match(await tools.innerText('#story'), /headphones/)
  assert.match(await tools.innerText('#notes'), /Easygoing/)
  await tools.click('#freeze')
  assert.equal(await tools.innerText('#freeze'), 'Play')
  const frame = await tools.locator('#model canvas').boundingBox()
  await tools.mouse.move(frame.x + 65, frame.y + 100)
  await tools.mouse.down()
  await tools.mouse.move(frame.x + 150, frame.y + 100, { steps: 5 })
  await tools.mouse.up()
  await tools.click('#reset-pose')
  await tools.click('#phases a:last-child')
  await tools.waitForSelector('img[src="/phase2/0-0.svg"]')
  await tools.click('#audition button:first-of-type')
  await tools.waitForSelector('#audition button:has-text("Stop")')
  await tools.click('#banks a[href="#characters/dino"]')
  await tools.waitForSelector('#audition button:has-text("Blend")')
  await tools.click('#audition button:has-text("Calls")')
  await tools.waitForSelector('#audition button:has-text("Stop")')
  await tools.click('nav a[href="#visitors"]')
  await tools.waitForSelector('#audition small')
  assert.equal(await tools.locator('#cast a').count(), 3)
  assert.equal(await tools.isVisible('#banks'), false)
  assert.equal(await tools.innerText('#cast-heading'), 'Visitors')
  await tools.click('#cast a[href="#visitors/e"]')
  await tools.waitForSelector('#character-name:text-is("E")')
  await tools.click('#phases a:last-child')
  await tools.waitForURL('**/#visitors/e/2')
  await tools.click('a[href="#docs/character-packs.md"]')
  await tools.waitForFunction(() =>
    document.querySelector('#contents').textContent.includes('resources('),
  )
  await tools.click('a[href="#docs"]')
  await tools.waitForFunction(() =>
    document.querySelector('#contents').textContent.startsWith('# SprunkiVR'),
  )
  assert.match(await tools.innerText('#contents'), /SprunkiVR/)
  await tools.close()
  await page.click('#vr')
  await page.getByText('Use controllers').click()
  await page.waitForSelector('#simulation')
  await page.getByRole('button', { name: 'Use hands' }).click()
  await page.getByText('Exit VR').click()
  await page.waitForSelector('#dashboard')
  await page.goto(release + '?quest=hands')
  await page.waitForSelector('#vanilla')
  assert.equal(await page.locator('#dashboard, #simulation').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Dashboard, animations, documentation, emulator, origin and production isolation passed',
  )
} finally {
  await browser.close()
  await dev.close()
  await built.close()
  rmSync(folder, { recursive: true, force: true })
}
