// Exercise the generated match in a blank browser page. No room, player
// profile, saved recording or relay key is needed.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0 },
  plugins: [{
    name: 'test-match',
    resolveId(id) { if (id === '/test-match.js') return id },
    load(id) {
      if (id === '/test-match.js') return `
        export { Simulation } from '@purrnet/three'
        export { Scene } from 'three'
        export { game } from '/src/game/game.js'
        export { Player, RunInput, display } from '/src/social/match.ts'
        export { invitations } from '/src/social/approval.ts'
        export { avatar, visitor } from '/src/arcade/rail-crew.ts'
      `
    },
  }],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  await page.route('**/simulation.html', route => route.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  await page.goto(server.resolvedUrls.local[0] + 'simulation.html')
  const result = await page.evaluate(async () => {
    const { Simulation, Scene, game, Player, RunInput, display, invitations, avatar, visitor } = await import('/test-match.js')
    const world = new Scene(), coach = new Scene()
    const e = avatar(world, [coach], 'E')
    const place = (x, z, show = false, jump = 0) =>
      e([x, z, 0, 'walk', false], show, false, 1 / 60, 1, { showPet: true, jump })
    place(4, 1)
    const pet = world.getObjectByName("Rail · E's T-rex")
    if (!pet?.visible || world.getObjectByName('Rail · E').visible) throw Error('Missing first-person companion')
    for (let i = 1; i <= 60; i++) place(4, 1 - i / 30)
    if (pet.position.z >= 0 || pet.position.z <= -1) throw Error('Companion did not follow')
    place(0, 0, true, 0.32)
    if (pet.parent !== coach || pet.position.y !== 0.4 || coach.getObjectByName('Rail · E').position.y <= 0.7)
      throw Error('Jump must keep the companion on the carriage floor')
    const rider = visitor()
    rider.rejoin()
    rider.act('drive', false)
    const throttle = value => {
      rider.input(0, 0, 0, value)
      return rider.power
    }
    const before = throttle(0.4)
    rider.releasePower()
    const powers = [before, throttle(0.4), throttle(0), throttle(0.4)]
    invitations('J', async () => false)
    const sim = await Simulation.load(game, {
      scene: new Scene(), hosting: 'player-hosted', start: true, timeTravel: { keepSeconds: 10 },
    })
    try {
      const input = new RunInput()
      let started = false, stopped = false, recovered = false
      let held = 0, invalidReleased = false
      display.runner = (_, tick, x, z, jump, fire) => {
        if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid runner coordinates')
        if (recovered && !x && !z && !jump && !fire) invalidReleased = true
        if (x > 0 && jump && fire) held++
        if (held && !x && !z && !jump && !fire) stopped = true
        if (stopped && x < 0) recovered = true
      }
      const until = performance.now() + 10000
      while (sim.travel.last < 120) {
        if (performance.now() > until) throw Error('Match stalled at ' + sim.travel.last)
        await new Promise(requestAnimationFrame)
        // Repeat one held input through a simulated outage. Then keep
        // updating the sequence, even with a steady stick direction.
        if (sim.travel.last >= 60) input.sequence++
        input.x = sim.travel.last >= 90 ? 3 : input.sequence ? -1 : 1
        input.z = 1
        input.fire = input.jump = true
        sim.setInput(input)
        sim.frame()
        const mine = sim.entities(Player).find(p => p.isOwner)
        if (mine && !started) {
          started = true
          mine.race(true, 0)
        }
      }
      if (!held || held > 12 || !stopped || !recovered) throw Error('Stale input did not expire and recover')
      if (!invalidReleased) throw Error('Out-of-range input did not release controls')
      sim.pause()
      const recording = sim.recording()
      const last = sim.travel.last
      if (!recording || !sim.showTick(last)) throw Error('Missing recording')
      sim.frame()
      const played = sim.travel.hash
      sim.replay(recording)
      if (!sim.showTick(last)) throw Error('Could not replay through the last tick')
      sim.frame()
      const { checked, differs, unreadable, hash } = sim.travel
      return { powers, last, checked, differs, unreadable, played, hash }
    } finally {
      sim.close()
    }
  })
  assert.deepEqual(result.powers, [0.4, 0, 0, 0.4])
  assert.equal(result.differs, 0)
  assert.equal(result.unreadable, 0)
  assert.ok(result.checked >= 120)
  assert.ok(result.played && result.played !== '0000000000000000')
  assert.equal(result.played, result.hash)
  console.log('Rail handover and Cheetah replay passed for', result.checked, 'ticks')
} finally {
  await browser?.close()
  await server.close()
}
