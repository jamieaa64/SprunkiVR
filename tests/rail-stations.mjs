import assert from 'node:assert/strict'
import { questControls, questRuntime } from './quest-controls.mjs'
import { town, index } from '../src/arcade/town.mjs'

export async function stationVisits(browser, url) {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  const save = town().save()
  save.units[0].style = 'tube'
  save.units.push({ kind: 'track', at: index(6, 1), style: 'electric' })
  const stored = JSON.stringify(save)
  await p.addInitScript({ content: questRuntime })
  await p.addInitScript(() => {
    const wallet = { balance: 20, style: 1, trains: 2, colours: 1, paint: 0, unlocked: false }
    document.cookie = 'sprunkivr_p0_rail=' + encodeURIComponent(JSON.stringify(wallet)) + '; Path=/'
  })
  await p.addInitScript(data => localStorage.setItem('sprunkivr.city.1', data), stored)
  const tool = id => p.tap('#tool-' + id)
  const visit = id => p.waitForSelector('#rail-hud[data-visit="' + id + '"]', { state: 'attached' })
  const status = text => p.waitForFunction(value => document.querySelector('#score').textContent.includes(value), text)
  try {
    await p.goto(url)
    for (const id of ['other', 'rail', 'hero-J']) await p.tap('#' + id)
    await p.waitForSelector('#rail-hud[data-mode=walk]')
    const balance = await p.textContent('#rail-wallet')
    await tool('line')
    await tool('market')
    await status('Station shops')
    await p.touchscreen.tap(441, 266)
    // Hit the signs themselves, independently of the accessible action row.
    await p.touchscreen.tap(398, 251)
    await visit('bakery')
    await status('Hello!')
    await p.mouse.click(161, 235)
    await p.mouse.click(478, 265)
    await p.mouse.click(810, 468)
    await status('Yummy!')
    await status('Sent!')
    await p.touchscreen.tap(120, 469)
    await visit('')
    // The just-served order is on the leftmost plate. Redeem the staff
    // credit and eat it without dipping into the host wallet.
    await p.touchscreen.tap(175, 316)
    await tool('eat')
    await p.waitForSelector('#tool-eat', { state: 'detached' })
    await p.touchscreen.tap(796, 251)
    await visit('pizza')
    await status('Pick a sauce')
    await p.mouse.click(206, 209)
    await p.mouse.click(720, 432)
    await status('Into the oven!')
    await p.keyboard.press('Escape')
    await visit('')
    await tool('local')
    await visit('local')
    await status('Tube')
    await tool('brake')
    await status('Stopped')
    await tool('junction')
    await tool('rightRail')
    await tool('view')
    await tool('forward')
    await tool('swap')
    await status('Electric')
    await tool('exit')
    await visit('')
    await tool('back')
    assert.equal(await p.textContent('#rail-wallet'), balance)
    assert.equal(await p.evaluate(() => localStorage.getItem('sprunkivr.city.1')), stored)
    await p.click('#games')
    await p.click('#rail')
    await p.click('#hero-J')
    await p.waitForSelector('#rail-hud[data-mode=walk]')
    await tool('line')
    await tool('market')
    await p.touchscreen.tap(441, 266)
    await p.click('#vr')
    await p.waitForFunction(() => window.session)
    await p.waitForTimeout(600)
    const { aim } = questControls(p)
    const plate = x => aim(x * 1.55, 2.83 + (1.035 - 1.55) * 1.55, 0.53 + (0.92 - 4.25) * 1.55)
    const press = (button, value) => p.evaluate(([b, v]) => quest.controllers.right.updateButtonValue(b, v), [button, value])
    const carrying = held => p.waitForSelector('#tool-eat', { state: held ? 'attached' : 'detached' })
    const cash = () => p.textContent('#rail-wallet output')
    await plate(0.76)
    await p.evaluate(() => {
      const hand = quest.controllers.right
      hand.position.z -= 0.49
      hand.position.x += 0.11
      hand.position.y -= 0.076
    })
    await press('trigger', 1)
    await carrying(true)
    assert.equal(await cash(), '£18')
    // A downward pointer is not a bite. Moving the controller to the mouth is.
    await p.evaluate(() => quest.controllers.right.quaternion.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2))
    await p.waitForTimeout(350)
    await carrying(true)
    await p.evaluate(() => {
      const hand = quest.controllers.right
      hand.position.copy(quest.position)
      hand.position.y -= 0.12
      hand.position.z -= 0.16
    })
    await carrying(false)
    await press('trigger', 0)
    await p.waitForTimeout(840)
    await plate(-2.52)
    await press('a-button', 1)
    await carrying(true)
    await press('trigger', 1)
    await p.waitForTimeout(260)
    await press('trigger', 0)
    await p.waitForTimeout(260)
    await carrying(true)
    await press('a-button', 0)
    await carrying(false)
    assert.equal(await cash(), '£16')
    await p.evaluate(() => session.end())
    assert.deepEqual(errors, [])
  } finally {
    await p.close()
  }
}
