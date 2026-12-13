import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

// Exercise the actual game simulation at a fixed step. Only send ordinary
// movement and jump inputs to the host. The second world gets network frames.
const server = await createServer({ server: { host: '127.0.0.1', port: 5193 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => {
    if (m.type() === 'log') console.log(m.text())
  })
  await page.route('**/simulation.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'simulation.html')
  const { shots, result } = await page.evaluate(async (preview) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { hop } = await import('/src/arcade/hop.ts')
    const { validMessage } = await import('/src/social/protocol.mjs')
    const { resources } = await import('/src/characters/resources.ts')
    const { profiles } = await import('/src/social/saves.mjs')
    const make = (role, key = 'sprunki') => {
      const pack = resources(key)
      const book = profiles()
      const game = hop({ pack, book, sound() {}, room: { live: !!role, role } }, 'E')
      return { ...game, foils: () => book.current.album[key + 'Foil'] }
    }
    const solo = make()
    const host = make('host'),
      guest = make('guest')
    const shots = {}
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(1120, 630)
    const scene = new T.Scene()
    scene.background = new T.Color(solo.sky)
    const sun = new T.DirectionalLight('#fff7dc', 2.03)
    sun.position.set(-4, 9, 5)
    scene.add(solo.world, sun, new T.HemisphereLight('#fff', '#fee1ee', 1.95))
    await Promise.all([...document.images].map((i) => i.decode()))
    await new Promise((r) => setTimeout(r, 350))
    const shot = (name) => {
      if (!preview || shots[name]) return
      const { eye, look, fov } = solo.camera(16 / 9, false)
      const camera = new T.PerspectiveCamera(fov, 16 / 9, 0.35, 80)
      camera.position.copy(eye)
      camera.lookAt(look)
      renderer.render(scene, camera)
      shots[name] = renderer.domElement.toDataURL('image/png').split(',')[1]
    }
    const check = (ok, message) => {
      if (!ok) throw Error(message)
    }
    const dt = 1 / 60
    const control = (x = 0, jump = false) => ({ x, z: 0, fire: false, jump })
    check(solo.status().includes('♥ 10'), 'initial lives')
    for (let i = 0; i < 2000 && !solo.status().startsWith('Try again'); i++) solo.update(dt, control(1))
    check(solo.status().startsWith('Try again') && solo.pack()[1] === 0, 'ten falls end a round')
    check(solo.result()?.won === false && solo.result().summary.includes('rescued'), 'loss summary')
    solo.action('again')
    check(solo.pack()[1] === 10 && !solo.result(), 'restart')
    // Wait at the takeoff edge for the next patrol to enter jumping range.
    const edges = [4, 8.8, 13.3, 19, 22.6, 27, 32, 37]
    const targets = [0, 1, 2, -1, 3, 4, 5, 6]
    const launched = [-1, -1]
    function guide(frame, seat, pair) {
      const j = 6 + seat * 9
      const x = frame[j],
        grounded = !!frame[j + 3]
      const offset = 6 + (pair ? 18 : 9) + 27
      const step = targets.findIndex((id, k) => (id < 0 ? x < 19.94 : frame[offset + 2 + id * 8] === -1))
      const goal = step < 0 ? 43.05 : edges[step] - 0.18
      const near = (target) => Math.max(-1, Math.min(1, (target - x) * 5))
      if (step < 0) return control(near(goal))
      const mob = targets[step]
      if (mob === 6 && x >= 38.25 && grounded) launched[seat] = 8
      const tx =
        mob < 0 ? 21.32 : mob === 6 && launched[seat] !== 8 ? 38.62 : frame[offset + 2 + mob * 8 + 2]
      if (mob === 6 && launched[seat] === 8) return control(near(tx), grounded)
      if (!grounded && launched[seat] !== step) return control(near(goal))
      if (grounded && x < goal - 0.14) return control(near(goal))
      if (grounded && x < goal + 0.22 && mob !== -1 && tx - goal > 2.52) return control(near(goal))
      if (grounded) launched[seat] = step
      return control(near(tx), grounded)
    }
    // Leave the first island early and run into the side of its patrol.
    // This should visibly knock the runner back before returning to spawn.
    function checkHit(game, pair) {
      let jumped = false
      const step = (input = control()) => game.update(dt, input, pair ? control() : undefined)
      for (let i = 0; i < 180 && game.pack()[1] === 10; i++) {
        const jump = !jumped && game.pack()[6] > 2.3
        jumped ||= jump
        step(control(1, jump))
      }
      const impact = game.pack()
      check(
        impact[1] === 9 && impact[6] > 5 && impact[6] < 9,
        'side contact before respawn: ' + impact.slice(0, 10),
      )
      if (pair) {
        const valid = (data) => validMessage({ type: 'arcade', kind: 'frame', data }, 'host')
        check(valid(impact), 'shared hit frame')
        const bad = impact.slice()
        bad[bad.length - 4] = 40
        check(!valid(bad), 'unknown damage cue')
        bad[bad.length - 4] = impact.at(-4)
        bad[bad.length - 3] = impact[0] + 1
        check(!valid(bad), 'future damage cue')
        guest.apply(impact)
        check(guest.pack().at(-4) === impact.at(-4) && guest.pack()[1] === 9, 'guest sees hit')
      }
      for (let i = 0; i < 10; i++) step(control(1, true))
      if (!pair) shot('hop-impact')
      game.action('pause')
      const paused = game.pack()
      for (let i = 0; i < 70; i++) step()
      check(game.pack()[0] === paused[0], 'pause holds reaction')
      game.action('pause')
      for (let i = 0; i < 12; i++) step()
      if (!pair) shot('hop-recoil')
      check(game.pack()[1] === 9 && game.pack()[6] === impact[6], 'one hit while recoiling')
      for (let i = 0; i < 35; i++) step()
      check(game.pack()[1] === 9 && game.pack()[6] <= 0 && game.pack()[8] > 0, 'protected respawn')
      if (!pair) shot('hop-return')
      for (let i = 0; i < 90; i++) step()
      if (!pair) shot('hop-sad')
      game.action('again')
    }
    checkHit(solo, false)
    checkHit(host, true)
    // Start with two missing lives. Both runners reaching the same new
    // checkpoint must grant just one shared life, even on a return visit.
    function checkHealing(game, pair) {
      launched.fill(-1)
      for (let i = 0; i < 400 && game.pack()[1] > 8; i++)
        game.update(dt, control(1), pair ? control() : undefined)
      check(game.pack()[1] === 8, 'two falls')
      for (let i = 0; i < 120; i++) game.update(dt, control(), pair ? control() : undefined)
      for (let i = 0; i < 1900; i++) {
        const frame = game.pack()
        const move = (seat) => {
          const j = 6 + seat * 9
          return frame[j] >= 14.75 && frame[j + 3] ? control() : guide(frame, seat, pair)
        }
        game.update(dt, move(0), pair ? move(1) : undefined)
        const f = game.pack()
        if (f[6] >= 14.7 && f[9] && (!pair || (f[15] >= 14.7 && f[18]))) {
          check(f[1] === 9, 'checkpoint restored one life per team: ' + f.slice(0, 20))
          if (pair) {
            guest.apply(f)
            check(guest.pack()[1] === 9, 'guest sees shared life')
          }
          for (let k = 0; k < 20; k++) game.update(dt, control(), pair ? control() : undefined)
          if (!pair) shot('hop-heal')
          check(game.pack()[1] === 9, 'staying at a flag cannot farm lives')
          if (!pair) {
            for (let k = 0; k < 180 && game.pack()[1] === 9; k++) game.update(dt, control(1))
            for (let k = 0; k < 60; k++) game.update(dt, control())
            check(
              game.pack()[1] === 8 && Math.abs(game.pack()[6] - 15.04) < 0.01,
              'return to flag without a second bonus',
            )
          }
          game.action('again')
          return
        }
      }
      throw Error('checkpoint not reached: ' + game.status())
    }
    checkHealing(solo, false)
    checkHealing(host, true)
    function play(game, pair) {
      launched.fill(-1)
      const size = game.pack().length
      const healthIndex = 6 + (pair ? 18 : 9) + 27
      const states = new Set()
      let pauseTest = false,
        jumped = false,
        landed = false
      for (let i = 0; i < 6000; i++) {
        const frame = game.pack()
        const x = frame[6]
        const stage = frame[healthIndex]
        const escape = frame[healthIndex + 1]
        check(frame.length === size && frame.every(Number.isFinite), 'fixed network frame')
        check(frame[1] <= 10, 'life limit at every checkpoint')
        states.add(stage)
        if (pair) {
          check(
            validMessage({ type: 'arcade', kind: 'frame', data: frame }, 'host'),
            'valid rescue data',
          )
          guest.apply(frame)
          const peer = guest.pack()
          check(
            peer[1] === frame[1] &&
              peer[4] === frame[4] &&
              peer.slice(healthIndex).every((v, i) => v === frame[healthIndex + i]),
            'shared follower state',
          )
        }
        if (frame[4] !== 0) break
        const [owner, , fx, fy] = frame.slice(healthIndex + 2)
        if (owner >= 0 && escape < 0) {
          if (fx > 8.9 && fx < 9.9 && fy > 1.08 && frame[6 + owner * 9] > 10) jumped = true
          if (jumped && fx >= 10 && fx <= 13.3 && fy === 1.02) landed = true
        }
        if (!pair) {
          if (x > 12.7 && x < 14.5) shot('rescue-trail')
          if (x >= 38.7 && stage === 3) shot('rescue-boss')
          if (escape > 0 && frame[0] - escape > 2.1) shot('rescue-portal')
        }
        if (escape > 0 && !pauseTest) {
          game.action('pause')
          game.update(dt, control(), pair ? control() : undefined)
          check(game.pack()[0] === frame[0], 'parade pause')
          game.action('pause')
          pauseTest = true
        }
        game.update(dt, guide(frame, 0, pair), pair ? guide(frame, 1, pair) : undefined)
      }
      check(jumped && landed, 'a rescued friend jumps a gap independently and lands')
      check(game.status().includes('All 7 freed!'), game.status())
      check(game.result()?.won && game.result().summary.includes('7 of 7 freed'), 'win summary')
      if (pair) check(guest.result()?.summary === game.result().summary, 'shared result')
      check(game.best() === 43 && states.size === 4 && pauseTest, 'three stomps and parade required')
      game.action('again')
      check(
        game.status().includes('0 / 7 saved') && game.pack()[healthIndex] === 3,
        'reset followers and boss',
      )
      return true
    }
    const prehistoric = make(undefined, 'dino')
    check(prehistoric.help.includes('Meteor'), 'dinosaur boss')
    const result = [play(solo, false), play(host, true), play(prehistoric, false)]
    for (const game of [solo, host, guest, prehistoric]) {
      const mask = game.foils()
      check(mask & (1 << 19), 'boss foil')
      check(mask.toString(2).split('1').length === 8, 'six rescued foils plus the boss')
    }
    renderer.dispose()
    return { shots, result }
  }, !!process.env.ARCADE_PREVIEW)
  assert.deepEqual(result, [true, true, true])
  for (const [name, base64] of Object.entries(shots))
    writeFileSync(process.env.ARCADE_PREVIEW + '/' + name + '.png', Buffer.from(base64, 'base64'))
  console.log(
    'Meadow Hop hits, checkpoint healing, solo and shared rescues, Meteor and seven foils per run passed',
  )
} finally {
  await browser.close()
  await server.close()
}
