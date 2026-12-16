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
    const { course } = await import('/src/arcade/hop-course.mjs')
    const { hop } = await import('/src/arcade/hop.ts')
    const { validMessage } = await import('/src/social/protocol.mjs')
    const { resources } = await import('/src/characters/resources.ts')
    const { profiles } = await import('/src/social/saves.mjs')
    const make = (role, key = 'sprunki') => {
      const pack = resources(key)
      const book = profiles()
      const game = hop({ pack, book, sound() {}, room: { live: !!role, role } }, 'E')
      return {
        ...game,
        get sky() {
          return game.sky
        },
        foils: () => book.current.album[key + 'Foil'],
      }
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
      scene.background.set(solo.sky)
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
    for (const game of [solo, host, guest])
      check(game.world.getObjectByName("E's T-rex"), 'E has a companion')
    check(solo.status().includes('♥ 10'), 'initial lives')
    for (let i = 0; i < 2000 && !solo.status().startsWith('Try again'); i++) solo.update(dt, control(1))
    check(solo.status().startsWith('Try again') && solo.pack()[1] === 0, 'ten falls end a round')
    check(solo.result()?.won === false && solo.result().summary.includes('rescued'), 'loss summary')
    solo.action('again')
    check(solo.pack()[1] === 10 && !solo.result(), 'restart')
    // Wait at the takeoff edge for the next patrol to enter jumping range.
    const route = (frame, pair) => course(frame.at(pair ? -7 : -5), frame.at(pair ? -6 : -4))
    const terrain = (frame, pair) => route(frame, pair).islands
    const launched = [-1, -1]
    function guide(frame, seat, pair) {
      const { islands, patrols } = route(frame, pair)
      let next = 0
      const targets = islands.slice(1).map((_, i) => (i === 7 || patrols.has(i + 1) ? next++ : -1))
      const edges = islands.map(([, right]) => right)
      const j = 6 + seat * 9
      const x = frame[j],
        grounded = !!frame[j + 3]
      const offset = 6 + (pair ? 18 : 9) + 27
      const step = targets.findIndex(
        (id, k) =>
          x < islands[k + 1][0] - 0.08 ||
          (id >= 0 && frame[offset + 2 + id * 8] === -1) ||
          (launched[seat] === k && !grounded && x < islands[k + 1][0] + 0.35),
      )
      const goal = step < 0 ? 43.05 : edges[step] - 0.18
      const near = (target) => Math.max(-1, Math.min(1, (target - x) * 5))
      if (step < 0) return control(near(goal))
      const id = targets[step]
      const mob = id >= 0 && frame[offset + 2 + id * 8] === -1 ? id : -1
      if (mob === 6 && x >= 38.25 && grounded) launched[seat] = 8
      const tx =
        mob < 0
          ? islands[step + 1][0] + 0.98
          : mob === 6 && launched[seat] !== 8
            ? 38.62
            : frame[offset + 2 + mob * 8 + 2]
      if (mob === 6 && launched[seat] === 8) return control(near(tx), grounded)
      if (!grounded && launched[seat] !== step) return control(near(goal))
      if (grounded && x < goal - 0.14) return control(near(goal))
      if (grounded && x < goal + 0.22 && mob >= 0 && mob < 6) {
        // Choose takeoff as the patrol approaches the front of its island.
        const [speed, phase] = route(frame, pair).tempos[mob]
        if (Math.sin((frame[0] + 0.7) * speed + phase) > -0.92) return control(near(goal))
      }
      if (grounded) launched[seat] = step
      return control(near(tx), grounded)
    }
    // Leave the first island early and run into the side of its patrol.
    // This should visibly knock the runner back before returning to spawn.
    function checkHit(game, pair) {
      let jumped = false
      const step = (input = control()) => game.update(dt, input, pair ? control() : undefined)
      const lip = terrain(game.pack(), pair)[1][0] + 0.05
      let across = false
      for (let i = 0; i < 245 && game.pack()[1] === 10; i++) {
        const jump = !jumped && game.pack()[6] > 2.3
        jumped ||= jump
        const f = game.pack()
        if (f[9] && f[6] > 4) across = true
        step(control(across ? 1 : Math.min(1, (lip - f[6]) * 6), jump))
      }
      const impact = game.pack()
      const pet = game.world.getObjectByName("E's T-rex").position
      check(pet.x > 2 && pet.x < impact[6], 'the T-rex follows behind E ' + pet.x + ' / ' + impact[6])
      check(
        impact[1] === 9 && impact[6] > lip && impact[6] < terrain(impact, pair)[1][1],
        'side contact before respawn: ' + impact.slice(0, 10),
      )
      if (pair) {
        const valid = (data) => validMessage({ type: 'arcade', kind: 'frame', data }, 'host')
        check(valid(impact), 'shared hit frame')
        const bad = impact.slice()
        bad[111] = 5
        check(!valid(bad), 'invalid campaign level')
        bad[111] = impact[111]
        bad[112] = 7
        check(!valid(bad), 'future rescues')
        bad[112] = impact[112]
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
      const flag = route(game.pack(), pair).flags[0].x
      for (let i = 0; i < 1900; i++) {
        const frame = game.pack()
        const move = (seat) => {
          const j = 6 + seat * 9
          return frame[j] >= flag - 0.14 && frame[j + 3] ? control() : guide(frame, seat, pair)
        }
        game.update(dt, move(0), pair ? move(1) : undefined)
        const f = game.pack()
        if (f[6] >= flag - 0.17 && f[9] && (!pair || (f[15] >= flag - 0.17 && f[18]))) {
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
              game.pack()[1] === 8 && Math.abs(game.pack()[6] - flag) < 0.01,
              'return to flag without a second bonus',
            )
          }
          game.action('again')
          return
        }
      }
      throw Error(
        'checkpoint not reached: ' +
          game.status() +
          ' ' +
          game.pack().slice(0, 24) +
          ' ' +
          game.pack().slice(-7),
      )
    }
    checkHealing(solo, false)
    checkHealing(host, true)
    function play(game, pair) {
      launched.fill(-1)
      const size = game.pack().length
      const healthIndex = 6 + (pair ? 18 : 9) + 27
      const states = new Set()
      let current = 1
      const attacks = new Set()
      const firstSeed = game.pack().at(pair ? -7 : -5)
      let pauseTest = false,
        jumped = false,
        landed = false
      for (let i = 0; i < 21000; i++) {
        const frame = game.pack()
        const level = frame.at(pair ? -6 : -4)
        const charge = frame.at(pair ? -8 : -6)
        if (level !== current) {
          check(
            level === current + 1 && frame.at(pair ? -7 : -5) === firstSeed,
            'next level uses same seed',
          )
          check(game.sky === route(frame, pair).theme.sky, 'level sky')
          current = level
          launched.fill(-1)
          if (!pair) shot(['', '', 'rescue-night', 'crystals', 'sunset'][level])
        }
        if (charge >= 0 && frame[0] - charge < 3.45) {
          if (pair) check(frame[6] >= 38.3 && frame[15] >= 38.3, 'both players watch the attack')
          attacks.add(level)
          check(frame[healthIndex] === 3, 'no early boss hits')
          if (!pair && frame[0] - charge > 1.25) shot('rescue-charge')
        }
        const x = frame[6]
        const stage = frame[healthIndex]
        const escape = frame[healthIndex + 1]
        check(frame.length === size && frame.every(Number.isFinite), 'fixed network frame')
        check(frame[1] <= 10, 'life limit at every checkpoint')
        states.add(level * 10 + stage)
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
          const [left, right, top] = terrain(frame, pair)[2]
          if (fx > terrain(frame, pair)[1][1] && fx < left && fy > top && frame[6 + owner * 9] > left)
            jumped = true
          if (jumped && fx >= left && fx <= right && fy === top) landed = true
        }
        if (!pair) {
          if (x > 12.7 && x < 14.5) shot('rescue-trail')
          if (level >= 3 && x > 16 && x < 17) shot('level-' + level)
          if (x >= 36 && x < 38.3) shot('rescue-before')
          if (x >= 38.7 && stage === 3 && charge >= 0 && frame[0] - charge > 3.48) shot('rescue-boss')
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
      check(
        game.status().includes('All 28 freed!'),
        game.status() + ' ' + game.pack().slice(0, 13) + ' ' + firstSeed,
      )
      check(attacks.size === (game.help.includes('Meteor') ? 0 : 4), 'all Mr Black transformations')
      check(game.result()?.won && game.result().summary.includes('28 of 28 freed'), 'win summary')
      if (pair) check(guest.result()?.summary === game.result().summary, 'shared result')
      check(game.best() === 172 && states.size === 16 && pauseTest, 'three stomps and parade required')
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
      check(mask.toString(2).split('1').length === 21, 'nineteen rescued foils plus the boss')
    }
    renderer.dispose()
    return { shots, result }
  }, !!process.env.ARCADE_PREVIEW)
  assert.deepEqual(result, [true, true, true])
  for (const [name, base64] of Object.entries(shots))
    writeFileSync(process.env.ARCADE_PREVIEW + '/' + name + '.png', Buffer.from(base64, 'base64'))
  console.log(
    'Meadow Hop hits, checkpoint healing, solo and shared rescues, four generated levels, friend attacks, Meteor and foils passed',
  )
} finally {
  await browser.close()
  await server.close()
}
