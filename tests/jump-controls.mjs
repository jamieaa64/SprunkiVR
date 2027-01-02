import { randomInt } from 'node:crypto'
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { themes } from '../src/arcade/hop-course.mjs'

const pin = String(randomInt(10000, 100000))
process.env.SPRUNKI_PREVIEW_PASSWORD = pin
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const profile of ['xbox', 'wasd']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.setDefaultTimeout(7000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(profile => {
      localStorage.setItem('sprunkivr.deck', profile)
      window.scenes = []
      window.__THREE_DEVTOOLS__ = new EventTarget()
      __THREE_DEVTOOLS__.addEventListener('observe', e => {
        if (e.detail.isScene) scenes.push(e.detail)
      })
    }, profile)
    const key = page.keyboard
    const click = id => page.click('#' + id)
    const tool = id => click('tool-' + id)
    const wait = test => page.waitForFunction(test)
    const shot = name => process.env.ARCADE_PREVIEW &&
      page.screenshot({ path: process.env.ARCADE_PREVIEW + '/jump-' + name + '.png' })
    await page.goto(server.resolvedUrls.local[0])
    if (profile === 'wasd') {
      await click('settings')
      await click('settings-dev')
      await key.type(pin)
      await page.waitForSelector('#settings-dev[aria-pressed=true]')
      await click('settings-back')
    }
    await click('other')
    await click('hop')
    const [a, b] = (await page.innerText('#prompt')).match(/\d+/g).map(Number)
    for (const digit of String(a + b)) await click('key-' + digit)
    await click('allow-phase2')
    await click('parent-done')
    await click('hero-J')
    await page.waitForSelector('nav #tool-pause')
    await page.evaluate(() => {
      window.runner = scenes.map(s => s.getObjectByName('Local movement')).find(Boolean).children[0]
    })
    await wait(() => runner.children[0].scale.x === 1 && runner.children[0].position.y === 0)
    assert.equal(await page.isVisible('#tool-jump'), false)
    await page.focus('#fullscreen')
    await key.press('Enter')
    await page.waitForSelector('#tool-jumpPads')
    assert.equal(await page.getAttribute('#fullscreen', 'aria-pressed'), 'false')
    await tool('jumpPads')
    await key.press('p')
    await page.waitForSelector('#tool-jump')
    // Keep A down for the whole sequence. Verify actual travel as well as
    // the arrows, including when D is released by a focused UI control.
    await page.focus('#fullscreen')
    await page.evaluate(() => document.activeElement.addEventListener('keydown',
      event => event.stopPropagation(), { once: true }))
    await key.down('a')
    await wait(() => runner.position.x < -0.45)
    for (const jump of [null, 'Space', 'w']) {
      await key.down('d')
      await key.down('a') // auto-repeat must not steal priority from D
      await wait(() => runner.position.x > 0.2)
      if (jump) {
        await key.down(jump)
        await wait(() => runner.position.y > 0.85)
      } else {
        await page.focus('#fullscreen')
        await page.evaluate(() => document.activeElement.addEventListener('keyup',
          event => event.stopPropagation(), { once: true }))
      }
      await key.up('d')
      await page.waitForSelector('#tool-left[aria-pressed=true]')
      await wait(() => runner.position.x < -0.45)
      if (jump) {
        await key.up(jump)
        // Run back to the middle before hitting the end of the island.
        await key.down('d')
        await wait(() => runner.position.y === 0)
        await key.up('d')
        await wait(() => runner.position.x < -0.45)
      }
    }
    await key.up('a')
    await page.waitForSelector('#tool-left[aria-pressed=false]')
    await key.down('d')
    await page.waitForSelector('#tool-right[aria-pressed=true]')
    await key.down('a')
    await page.waitForSelector('#tool-left[aria-pressed=true]')
    await key.up('d')
    // An interrupted keyboard stream can resume with a repeat of A.
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.waitForSelector('#tool-left[aria-pressed=false]')
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await key.down('a')
    await page.waitForSelector('#tool-left[aria-pressed=true]')
    await key.up('a')
    await page.waitForSelector('#tool-left[aria-pressed=false]')
    await key.press('p')
    await tool('jumpPads')
    await tool('jumpGuide')
    await page.waitForSelector('#pad-guide[open]')
    assert.match(await page.innerText('#pad-guide'), /Dive/)
    await shot(profile === 'xbox' ? 'xbox-guide' : 'guide')
    await click('pad-resume')
    await shot('settings')
    await key.press('Enter')
    await page.waitForSelector('nav #tool-pause')
    assert.equal(await page.isVisible('#tool-jump'), false)
    if (profile === 'xbox') {
      await key.press('Escape')
      await page.waitForSelector('#tool-jumpPads')
      await key.press('Escape')
      await page.waitForSelector('nav #tool-pause')
      await click('fullscreen')
      await page.waitForSelector('#fullscreen[aria-pressed=true]')
      for (const shortcut of ['p', 'Enter']) {
        await page.focus('#fullscreen')
        await key.press(shortcut)
        await page.waitForSelector('#tool-jumpPads')
        await key.press(shortcut)
        await page.waitForSelector('nav #tool-pause')
        assert.equal(await page.getAttribute('#fullscreen', 'aria-pressed'), 'true')
      }
      await click('fullscreen')
      await page.waitForSelector('#fullscreen[aria-pressed=false]')
    }
    await shot('auto-hidden')
    await key.press('w')
    await wait(() => runner.position.y > 1)
    await wait(() => runner.position.y === 0)
    // Jump right, press A before releasing D and keep holding A alone
    // across touchdown. Check world positions away from both walls.
    const reverse = async (jump, padRight = false) => {
      await key.down('d')
      await wait(() => runner.position.x > 0.4)
      await key.down(jump)
      await wait(() => runner.position.y > 1.8)
      await key.down('a')
      await key.up('d')
      if (padRight) await page.evaluate(() => {
        Object.defineProperty(navigator, 'getGamepads', { configurable: true,
          value: () => [{ mapping: 'standard', connected: true, axes: [1, 0, 0, 0], buttons: [] }] })
      })
      const turn = await page.evaluate(() => runner.position.x)
      await wait(() => runner.position.y === 0)
      const landed = await page.evaluate(() => runner.position.x)
      await key.up(jump)
      assert.ok(landed < turn - 0.35, profile + ' ' + jump + ' turns after releasing D')
      await page.waitForFunction(x => runner.position.x < x - 0.35, landed)
      if (padRight) await page.evaluate(() => { delete navigator.getGamepads })
      await key.up('a')
    }
    await reverse('Space')
    await reverse('w')
    if (profile === 'xbox') await reverse('Space', true)
    // Space must not click the button under the Steam pointer.
    await page.hover('#tool-pause')
    await key.down('d')
    await wait(() => runner.position.x > 0.65)
    await key.press('Space')
    await wait(() => runner.position.y > 1)
    await key.down('a')
    await key.down('d') // repeat on the older key
    await wait(() => runner.position.y === 0)
    const landed = await page.evaluate(() => runner.position.x)
    assert.ok(landed < 0, profile + ' turned left in the air')
    await page.waitForFunction(x => runner.position.x < x - 0.16, landed)
    await key.up('a')
    await wait(() => runner.position.x > -1.1)
    // W jumps while already moving. Keep W down after landing. Turn again
    // without releasing D, and check Space remains an independent jump.
    await key.down('w')
    await wait(() => runner.position.y > 1)
    await key.down('a')
    await wait(() => runner.position.y === 0)
    await key.up('d')
    await key.down('s')
    await key.down('d')
    await key.press('Space')
    await wait(() => runner.position.y > 0.5 && runner.position.x > -2)
    for (const code of ['w', 'a', 's', 'd']) await key.up(code)
    await wait(() => runner.position.y === 0)
    await tool('pause')
    if (profile === 'xbox') {
      assert.equal(await page.locator('#tool-levels').count(), 0)
    } else {
      await tool('levels')
      await shot('worlds')
      await tool('world4')
      await shot('acts')
      await tool('levelsBack')
      await tool('levelsBack')
      await tool('pause')
      await page.setViewportSize({ width: 375, height: 720 })
      await tool('pause')
      await tool('levels')
      await shot('phone')
      for (const [i, { name }] of themes.entries()) {
        for (const act of [1, 2]) {
          await tool('world' + i)
          await tool('act' + act)
          await page.waitForSelector('nav #tool-pause')
          assert.ok((await page.textContent('#score')).includes(name + ' · Act ' + act))
          assert.equal(await page.isVisible('#jump-hud small'), false)
          assert.doesNotMatch(await page.innerText('#jump-hud'), /practi[cs]e/i)
          if (i === 3 && act === 1) {
            await wait(() => runner.getObjectByName('New equipment').visible)
            // Even a held jump must not skip the fitting or launch the
            // runner automatically when the lesson hands back control.
            await key.down('Space')
            await wait(() => runner.getObjectByName('Jump ripple').visible)
            assert.equal(await page.evaluate(() => runner.position.y), 0)
            await key.down('d')
            await wait(() => runner.position.x > 0.24)
            assert.equal(await page.evaluate(() => runner.position.y), 0)
            await key.up('d')
            await key.up('Space')
            await key.press('Space')
            await wait(() => runner.position.y > 0.5)
          }
          await tool('pause')
          await tool('levels')
        }
      }
      await tool('world6')
      await tool('boss2')
      await wait(() => runner.position.x > 38)
      await click('games')
      await click('hop')
      await click('hero-J')
      await page.waitForSelector('nav #tool-pause')
      assert.match(await page.textContent('#score'), /Meadow · Act 1/)
      await tool('pause')
      assert.match(await page.textContent('#tool-jumpPads'), /Off/)
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log(profile + ' Jump keyboard, both release orders, direction feedback and practice access passed')
  }
} finally {
  await browser.close()
  await server.close()
}
