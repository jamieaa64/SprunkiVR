import assert from 'node:assert/strict'
import { once } from 'node:events'

const click = (page, id) => page.locator('#' + id).click()
const wait = (page, id) => page.locator('#' + id).waitFor({ state: 'visible' })

// Inspect the actual avatar on the host. A guest-side camera can look
// stationary while the host keeps applying its last movement input.
async function interruptedWalk(host, guest) {
  const position = () => host.evaluate(() => {
    const avatar = window.scenes.map(scene => scene.getObjectByName('Rail · E')).find(Boolean)
    if (!avatar?.visible) throw Error('Missing guest on the platform')
    return avatar.position.z
  })
  const client = await guest.context().newCDPSession(guest)
  await client.send('Debugger.enable')
  for (const key of ['w', 's']) {
    const start = await position()
    await guest.keyboard.down(key)
    await host.waitForFunction(z => window.scenes.some(scene => {
      const avatar = scene.getObjectByName('Rail · E')
      return avatar && Math.abs(avatar.position.z - z) > 0.24
    }), start)
    // Suspend the entire guest, then separately drop traffic in both
    // directions while the local browser is still running.
    const suspend = key === 'w'
    const interrupt = value => Promise.all([host, guest].map(p =>
      p.evaluate(cut => { window.interrupted = cut }, value)))
    if (suspend) {
      const paused = once(client, 'Debugger.paused', { signal: AbortSignal.timeout(10000) })
      await client.send('Debugger.pause')
      await paused
    } else {
      await interrupt(true)
      await guest.keyboard.up(key)
    }
    try {
      await host.waitForTimeout(700)
      const stopped = await position()
      await host.waitForTimeout(1150)
      assert.ok(Math.abs(await position() - stopped) < 0.02, 'Stale input kept moving the guest')
    } finally {
      if (suspend) {
        await client.send('Debugger.resume')
        await guest.keyboard.up(key)
      } else await interrupt(false)
    }
    await guest.waitForTimeout(1000)
    await wait(guest, 'rail-hud')
  }
  await client.detach()
  await click(guest, 'tool-emotes')
  await click(guest, 'tool-wave')
  await host.waitForFunction(() => document.querySelector('#rail-partner')?.textContent.includes('Waving'))
  console.log('Guest suspension, two-way interruption and resumed Rail controls passed')
}

// Reopen rooms on the same pages. This also checks that closing a session
// releases its callbacks and that a previous approval cannot admit a player.
export async function recoverRooms(host, guest) {
  for (const game of ['vanilla', 'dino', 'chess', 'simon', 'blaster', 'rail']) {
    await click(guest, 'games')
    await click(guest, 'leave-room')
    await wait(host, 'create')
    await wait(guest, 'join')
    await click(host, 'create')
    await wait(host, 'room-code')
    await click(guest, 'join')
    await guest.keyboard.insertText(await host.textContent('#room-code'))
    await click(guest, 'submit-entry')
    await wait(host, 'accept')
    assert.equal(await guest.locator('#leave-room').count(), 0)
    await click(host, 'accept')
    await wait(guest, 'leave-room')
    await click(host, 'choose-game')
    const stage = game === 'vanilla' || game === 'dino'
    if (!await host.isVisible('#' + game)) await click(host, stage ? 'regular' : 'other')
    await click(host, game)
    if (!stage) await click(host, game === 'simon' ? 'hero-pinki' : 'hero-J')
    for (const p of [host, guest]) {
      if (stage) await p.waitForFunction(id => document.body.dataset.game === id &&
        document.querySelectorAll('.name').length === 20, game)
      else if (game === 'chess') await p.waitForFunction(() => /White|Black/.test(document.querySelector('#score').textContent))
      else await wait(p, { simon: 'says-input', blaster: 'tool-readyManual', rail: 'rail-hud' }[game])
    }
    console.log('New approval and game start passed for', game)
  }
  await host.waitForFunction(() => document.querySelector('#rail-partner')?.textContent.includes('Platform'))
  const viewport = guest.viewportSize()
  for (const [width, height] of [[390, 844], [844, 390], [320, 568], [1280, 720]]) {
    await guest.setViewportSize({ width, height })
    const emotes = guest.locator('header nav #tool-emotes')
    await emotes.waitFor({ state: 'visible' })
    const rect = await emotes.boundingBox()
    const menu = await guest.locator('header nav').boundingBox()
    const settings = await guest.locator('#rail-settings').boundingBox()
    assert.ok(Math.abs(rect.y - settings.y) < 5, 'Emotes should share the top row')
    for (const id of ['game-bar', 'tool-line', 'tool-yard']) {
      const other = await guest.locator('#' + id).boundingBox()
      if (other) assert.ok(other.x + other.width <= menu.x || other.y >= menu.y + menu.height,
        id + ' overlaps the top menu at ' + width)
    }
  }
  await guest.setViewportSize(viewport)
  await click(guest, 'rail-fold')
  await guest.locator('#tool-emotes').waitFor({ state: 'hidden' })
  await click(guest, 'rail-fold')
  await interruptedWalk(host, guest)
  await host.close()
  await wait(guest, 'join')
}
