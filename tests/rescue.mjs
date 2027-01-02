import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

// Exercise the actual game simulation at a fixed step. Compare both roles
// using the same inputs. Local snapshots also let us isolate rare encounters.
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
    // Load Vite's bank definitions on the isolated simulation page.
    await import('/@vite/client')
    const T = await import('/node_modules/three/build/three.module.js')
    const { course, levelCount, campaignDistance, guardianSlots, rescueLimit, validRun, magnet } =
      await import('/src/arcade/hop-course.mjs')
    const { hop, prepareHop, worldCasts } = await import('/src/arcade/hop.ts')
    const { paintCard, cardWidth, cardHeight } = await import('/src/arcade/round-card.ts')
    const { Cue } = await import('/src/arcade/hop-feedback.ts')
    const { halfWidth, heroHeight, metroHit, metroX } = await import('/src/arcade/hop-terrain.mjs')
    const { validBoard } = await import('/tests/board-state.mjs')
    const { resources, gameCast, preparePacks } = await import('/src/characters/resources.ts')
    await preparePacks(7)
    const { profiles } = await import('/src/social/saves.mjs')
    const make = (role, key = 'sprunki', seed, sound = () => {}, host = 'E') => {
      const pack = key === 'mixed' ? gameCast(3, 0, true) : resources(key)
      const book = profiles()
      const game = hop({ pack, book, sound, room: { live: !!role, role, match: seed && { seed } } }, host)
      return {
        ...game,
        get sky() {
          return game.sky
        },
        foils: () => book.current.album[key + 'Foil'],
      }
    }
    for (const mask of [1, 2, 3, 4, 5, 6, 7]) {
      for (const offset of [0, 18, 37]) {
        const base = gameCast(mask, offset, true)
        const slots = guardianSlots(base.cards)
        const casts = worldCasts(base, slots)
        for (const [world, cast] of casts.entries()) {
          const cards = cast.cards.slice(0, 19)
          if (cards.some(c => c.index === 19) || new Set(cards.map(c => c.id)).size !== 19)
            throw Error('Invalid patrol slots')
          if (world < 2 || !(mask & 2)) {
            if (cast.cards.some(c => c.pack !== 'sprunki')) throw Error('Early pack unlock')
          } else if (world === 2) {
            if (cards.some(c => c.pack !== 'dino') || cards[slots[world]].index !== 1)
              throw Error('Fossil Falls lost its dinosaur cast')
          } else {
            const equipped = gameCast((mask & 3) || 1, offset, true)
            if (cast.signature !== equipped.signature) throw Error('Lost equipped cast')
          }
          if (cast.cards.some(c => c.pack === 'oc-deluxe')) throw Error('OC entered Jump')
        }
      }
    }
    const boards = ['host', 'guest'].map(role => make(role, 'sprunki', 12883))
    for (const board of boards) {
      let note = board.world.getObjectByName('Hop note 0')
      if (!note) throw Error('Missing opening scenery')
      for (; note; note = note.parent) if (!note.visible) throw Error('Hidden opening scenery')
    }
    for (let tick = 0; tick < 1200; tick++) {
      const a = { x: 1, z: 0, jump: tick % 60 === 0, fire: false }
      const b = { ...a, jump: tick % 75 === 0 }
      for (const board of boards) {
        if (tick === 300 || tick === 330) board.action('pause', 1)
        if (tick === 600) board.action('again')
        board.update(1 / 60, a, b)
      }
      // Predict on just one peer, correct the input, then roll back.
      // Any change to the real board will diverge from the untouched peer.
      const lead = boards[0].world.getObjectByName('Local movement')
      boards[0].predict(0, Array(6).fill({ x: 1, z: 0, jump: true }))
      if (tick === 88 && !lead.position.length()) throw Error('No predicted movement')
      boards[0].predict(0, [b])
      boards[0].predict(0, [])
      if (lead.position.length()) throw Error('Stale prediction')
      const left = boards[0].pack(), right = boards[1].pack()
      const mismatch = left.findIndex((n, i) => n !== right[i])
      if (mismatch !== -1) throw Error('Hop diverged on tick ' + tick + ' at ' + mismatch)
    }
    for (const board of boards) board.close?.()
    // Do not wait for real idle time. A checkpoint or room update can
    // arrive before the first background callback on a busy device.
    const { rescueParty } = await import('/src/arcade/rescue.ts')
    const scheduled = new Map()
    const request = window.requestIdleCallback, cancel = window.cancelIdleCallback
    let serial = 0
    try {
      window.requestIdleCallback = fn => { scheduled.set(++serial, fn); return serial }
      window.cancelIdleCallback = id => scheduled.delete(id)
      const base = gameCast(1, 0, true)
      const figures = [], enemies = []
      const pack = {
        ...base,
        figure(i) { figures.push(i); return base.figure(i) },
        performer(i, night) { enemies.push(i); return base.performer(i, night) },
      }
      const party = rescueParty(new T.Group(), { pack, book: profiles(), sound() {} })
      const route = course(27, 1, guardianSlots(pack.cards))
      party.arrange(route)
      party.pose(0)
      if (enemies.length !== 7 || figures.length) throw Error('Unneeded opening figures')
      party.approach(10)
      const [key, step] = scheduled.entries().next().value
      scheduled.delete(key)
      step({ didTimeout: true })
      if (figures.length !== 1) throw Error('Expected one figure per idle callback')
      party.arrange(route, 127)
      party.pose(0)
      if (scheduled.size || figures.length !== 7 || party.count() !== 7)
        throw Error('Restored followers should reuse the warm figure and cancel old work')
      party.arrange(route)
      party.approach(40)
      party.startAttack(1)
      party.pose(2)
      if (figures.slice(7).join() !== '0,13,17') throw Error('Missing emergency helpers')
      party.cancel()
      if (scheduled.size) throw Error('Idle work remained after closing Hop')
      const saved = rescueParty(new T.Group(), { pack, book: profiles(), sound() {} })
      saved.arrange(route, 127)
      saved.pose(0)
      if (enemies.length !== 7) throw Error('Rebuilt enemies for rescued friends')
      const peer = hop({ pack, book: profiles(), sound() {}, room: { live: true, role: 'guest' } }, 'E')
      if (enemies.length !== 7) throw Error('Guest built a provisional cast')
      // Even if the seeds match, the first real frame must show the actors.
      peer.apply(peer.pack())
      if (enemies.length !== 14) throw Error('Guest missed the first host cast')
      peer.close()
      const next = course(27, 3, guardianSlots(pack.cards))
      const rigs = new Map()
      const steps = saved.upcoming(next, pack, rigs)
      if (steps.next().done || rigs.size !== 1 || saved.count() !== 7)
        throw Error('Upcoming patrol disturbed the current act')
      const first = rigs.values().next().value
      saved.arrange(next, 0, pack, rigs)
      saved.pose(0)
      if (!first.root.parent || enemies.length !== 21)
        throw Error('Partial patrol preparation was discarded or duplicated')
    } finally {
      window.requestIdleCallback = request
      window.cancelIdleCallback = cancel
    }
    // Resume the largest saved reunion through the picker path. Interrupted
    // construction cannot collect anything, change the save or play sounds.
    {
      const run = [
        2, 27, 14, 3, 10, 0, rescueLimit(13), 0, 127, 0,
        ...Array.from({ length: 13 }, (_, i) => i % 2 ? 63 : 127), 1,
      ]
      if (!validRun(run)) throw Error('Invalid reunion fixture')
      const snapshot = JSON.stringify(run)
      const opening = {
        book: { active: 0, current: { run, album: {} } },
        room: { live: false },
        sound() { throw Error('Sound before launch') },
      }
      let checks = 0
      if (await prepareHop(opening, 7, 'J', () => ++checks < 12))
        throw Error('Cancelled opening escaped')
      const restored = await prepareHop(opening, 7, 'J', () => true)
      if (restored.pack.cards.some(c => c.pack === 'oc-deluxe')) throw Error('Restored an OC in Jump')
      const crowd = restored.game.world.getObjectByName('Rescued friends')
      if (!crowd?.parent.visible || crowd.children.filter(c => c.visible).length < 91)
        throw Error('Incomplete saved reunion')
      if (JSON.stringify(run) !== snapshot) throw Error('Opening changed saved progress')
      restored.game.close()
    }
    const solo = make()
    const host = make('host'),
      guest = make('guest')
    let sawSharedFlight = false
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
    const shot = (name, game = solo, aspect = 16 / 9) => {
      if (!preview || shots[name]) return
      scene.remove(solo.world)
      scene.add(game.world)
      scene.background.set(game.sky)
      renderer.setSize(Math.round(630 * aspect), 630)
      const { eye, look, fov } = game.camera(aspect, false)
      const camera = new T.PerspectiveCamera(fov, aspect, 0.35, 80)
      camera.position.copy(eye)
      camera.lookAt(look)
      renderer.render(scene, camera)
      scene.remove(game.world)
      scene.add(solo.world)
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
    check(metroHit(6, 22, 1) && !metroHit(6, 22, 0) && !metroHit(6, 22, 2.3) &&
      !metroHit(6, 20, 1) && metroX(16) === 22, 'Metro crosses the middle lane only')
    // A brief tap in the opening must work even if released before the runner appears.
    const early = make()
    early.action('jump')
    for (let i = 0; i < 81; i++) early.update(dt, control(1))
    check(early.pack()[6] > 0.3 && early.pack()[7] > 0.8, 'opening tap jumps in held direction')
    early.close()
    // Hold A, override it with D and release D. Check each step including
    // the very first tick of a reversal and the tick the runner lands.
    for (const hz of [30, 60, 120]) {
      const groundPath = []
      for (const jumpAt of [-1, 0, 1, 2]) {
        let frame = 0
        const game = make()
        const tick = 1 / hz
        for (let i = 0; i < hz * 1.25; i++) game.update(tick, control())
        for (let leg = 0; leg < 9; leg++) {
          const dir = leg % 2 ? 1 : -1
          for (let i = 0; i < hz * 0.2; i++) {
            const x = game.pack()[6]
            game.update(tick, control(dir, leg === jumpAt && i === 0))
            const dx = game.pack()[6] - x
            check(dx * dir > 0, 'reversal ' + [hz, jumpAt, leg, i, dx])
            if (jumpAt === -1) groundPath.push(dx)
            else check(dx === groundPath[frame++], 'jump changed horizontal motion')
          }
        }
        check(game.pack()[9], 'reversals continued through landing')
        game.close()
      }
    }
    const runIntoPatrol = (game, pair) => {
      const f = game.pack()
      game.update(
        dt,
        control(
          f[8] > 0.65 ? 0 : f[6] >= 5 && f[7] > 0 ? 0.42 : 1,
          f[9] && f[6] >= 0.84 && f[6] < 1.5,
        ),
        pair ? control() : undefined,
      )
    }
    const actor = solo.world.getObjectByName('Glider').parent
    check(!actor.visible, 'a new solo game starts without a runner')
    for (let i = 0; i < 20; i++) solo.update(dt, control())
    check(!actor.visible, 'portal opens before the runner appears')
    shot('opening-gate')
    for (let i = 0; i < 24; i++) solo.update(dt, control())
    check(actor.visible && actor.position.x < -0.25 && actor.position.y > 0.65, 'jump out of opening portal')
    shot('opening-jump')
    for (let i = 0; i < 32; i++) solo.update(dt, control())
    check(actor.visible && actor.position.x === 0 && actor.position.y < 0.1, 'land at spawn')
    for (let i = 0; i < 120; i++) solo.update(dt, control(1))
    check(
      solo.pack()[1] === 10 && Math.abs(solo.pack()[6] - 4 + halfWidth) < 0.001,
      'blocked at first crate',
    )
    shot('training-block')
    const crate = solo.world.getObjectByName('Jump crate')
    let compressed = false
    for (let i = 0; i < 90; i++) {
      solo.update(dt, control(i < 20 ? 1 : 0, i === 0))
      if (crate.scale.y < 0.9) {
        compressed = true
        shot('crate-impact')
      }
    }
    check(compressed && Math.abs(crate.scale.y - 1) < 0.01, 'crate springs back')
    solo.action('again')
    for (let i = 0; i < 3000 && !solo.status().startsWith('Try again'); i++)
      runIntoPatrol(solo, false)
    check(
      solo.status().startsWith('Try again') && solo.pack()[1] === 0,
      'ten hits end a round ' + solo.pack().slice(0, 14) + ' ' + solo.status(),
    )
    check(solo.result()?.won === false && solo.result().summary.includes('rescued'), 'loss summary')
    solo.action('again')
    check(solo.pack()[1] === 10 && !solo.result(), 'restart')
    // Wait at the takeoff edge for the next patrol to enter jumping range.
    const route = (frame, pair) => course(frame.at(pair ? -7 : -5), frame.at(pair ? -6 : -4))
    const terrain = (frame, pair) => route(frame, pair).islands
    const launched = [-1, -1],
      takeoff = [-1, -1]
    function guide(frame, seat, pair) {
      const { islands, patrols, links } = route(frame, pair)
      let next = 0
      const targets = islands.slice(1).map((_, i) => (i === 7 || patrols.has(i + 1) ? next++ : -1))
      const edges = islands.map(([, right]) => right)
      const j = 6 + seat * 9
      const x = frame[j],
        grounded = !!frame[j + 3]
      const offset = 6 + (pair ? 18 : 9) + 27
      const step = !frame[offset]
        ? -1
        : targets.findIndex(
            (id, k) =>
              x < islands[k + 1][0] - 0.08 ||
              (id >= 0 && frame[offset + 2 + id * 8] === -1) ||
              (launched[seat] === k && !grounded && x < islands[k + 1][0] + 0.35),
          )
      const link = links[step]
      const goal =
        step < 0
          ? 43.05
          : link.kind === 'hill' || link.kind === 'down' || link.kind === 'run'
            ? link.end - 1.1
            : edges[step] - 0.29
      const near = (target) => Math.max(-1, Math.min(1, (target - x) * 5))
      if (step < 0) {
        if (frame.at(pair ? -6 : -4) % 2 === 0 && frame[offset + 1] < 0) {
          const sinceHit = frame[0] - frame[offset + 51]
          if (sinceHit < 2.05) return control(near(43.05))
          return control(near(42.06), grounded)
        }
        return control(near(goal))
      }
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
      if (!grounded && launched[seat] === step && ['glide', 'climb', 'dash'].includes(link.kind))
        return control(near(tx), frame[0] - takeoff[seat] >= 0.41)
      if (grounded && x < goal - 0.14) return control(near(goal))
      if (grounded && x < goal + 0.22 && mob >= 0 && mob < 6) {
        // Choose takeoff as the patrol approaches the front of its island.
        const [speed, phase] = route(frame, pair).tempos[mob]
        if (
          Math.sin(
            (frame[0] +
              (link.kind === 'glide'
                ? 1.29
                : link.kind === 'dash'
                  ? 0.87
                  : link.kind === 'jet' || link.kind === 'climb'
                    ? 0.97
                    : 0.7)) *
              speed +
              phase,
          ) > -0.92
        )
          return control(near(goal))
      }
      if (grounded) {
        launched[seat] = step
        takeoff[seat] = frame[0]
      }
      return control(near(tx), grounded)
    }
    // E on a narrow guest display. J's steps should continue for the
    // frames between packets, and the pet should follow E's visible lead.
    const phone = make('guest', 'sprunki', 12883, undefined, 'J')
    function landPair(game) {
      for (let i = 0; i < 96; i++) {
        game.update(dt, control(), control())
        game.camera(0.46, false, dt)
      }
    }
    landPair(phone)
    // Arrive alone and go back for the second runner. The game must not
    // pin the leader at the gate or count someone who already walked away.
    const waiting = make('host', 'sprunki', 12883, undefined, 'J')
    landPair(waiting)
    waiting.apply(waiting.pack().with(6, 38.85).with(7, 1.62))
    const lights = waiting.world.getObjectByName('Team gate')
    const observer = make('guest', 'sprunki', 12883, undefined, 'J')
    const ticks = (gate = lights) => gate.children.map(badge => badge.children.at(-1).visible)
    const otherGate = observer.world.getObjectByName('Team gate')
    waiting.update(dt, control(), control())
    check(lights.visible && ticks()[0] && !ticks()[1], 'only the first runner reached the gate')
    observer.apply(waiting.pack())
    check(otherGate.visible && ticks(otherGate)[0] && !ticks(otherGate)[1], 'guest sees host at gate')
    shot('one-at-gate', waiting)
    for (let i = 0; i < 22; i++) waiting.update(dt, control(-1, i === 0), control())
    check(waiting.pack()[6] < 38 && waiting.pack()[7] > 2 && !ticks().some(Boolean) &&
      waiting.pack()[110] === -1, 'jump back for a friend without starting the shield')
    observer.apply(waiting.pack())
    check(!ticks(otherGate).some(Boolean), 'guest sees host leave the gate')
    observer.close()
    waiting.close()
    const j = phone.world.getObjectByName('Local movement')
    const rex = phone.world.getObjectByName("E's T-rex")
    const x = () => j.position.x + j.children[0].position.x
    phone.camera(0.46, false, dt)
    const startX = rex.position.x
    phone.predict(1, Array(24).fill(control(1)))
    for (let batch = 0; batch < 6; batch++) {
      const from = x()
      for (let i = 0; i < 5; i++) phone.update(dt, control(1), control())
      const state = phone.pack()
      let last = from
      for (let i = 0; i < 5; i++) {
        phone.camera(0.46, false, dt)
        const dx = x() - last
        if (batch > 1) check(dx > 0.03 && dx < 0.1, 'Batched J movement ' + dx)
        last = x()
      }
      check(phone.pack().every((v, i) => v === state[i]), 'Remote animation affected play')
    }
    check(rex.position.x > startX + 0.6 && phone.pack()[15] === 0.52,
      'T-rex waited for E to be confirmed')
    phone.close()
    // A guest sees magnet flight before confirmation, including rollback and
    // the transition to a confirmed catch without a restart or double award.
    const pickup = make('guest', 'sprunki', 12883)
    landPair(pickup)
    const initial = pickup.pack()
    initial[6] = -2
    initial[109] = magnet
    pickup.apply(initial)
    const note = pickup.world.getObjectByName('Hop note 0')
    const pendingMoves = Array(10).fill(control(1))
    const beforePickup = pickup.pack()
    pickup.predict(1, pendingMoves)
    const flight = note.position.clone()
    check(note.visible && flight.z > 0.1, 'Guest magnet did not start during prediction')
    check(pickup.pack().every((v, i) => v === beforePickup[i]), 'Preview scored a pickup')
    pickup.predict(1, [])
    check(note.visible && note.position.z === 0 && note.scale.x === 0.94, 'Rollback lost the note')
    pickup.update(dt, control(), pendingMoves.shift())
    pickup.predict(1, pendingMoves)
    check(note.position.distanceTo(flight) < 0.001, 'Magnet arc restarted on confirmation')
    const credited = pickup.pack()[2]
    for (let i = 0; i < 32; i++) pickup.update(dt, control(), control())
    check(!note.visible && credited > 0 && pickup.pack()[2] === credited, 'Magnet scored twice')
    pickup.close()
    // Replay delayed guest inputs across the first rescue. A preview must
    // bounce on the same tick without taking credit or moving the real patrol.
    for (const key of ['sprunki', 'dino']) {
      const live = make('guest', key, 12883)
      const effects = []
      const lagged = make('guest', key, 12883, (...args) => effects.push(args))
      const pending = []
      launched.fill(-1)
      let hit = -1
      for (let tick = 0; tick < 900; tick++) {
        const next = guide(live.pack(), 1, true)
        live.update(dt, control(), next)
        pending.push(next)
        if (pending.length > 28) lagged.update(dt, control(), pending.shift())
        lagged.camera(0.46, false, dt)
        const frame = live.pack()
        if (hit < 0 && frame[53] === 1) hit = tick
        if (hit >= 0 && tick === hit + 12) break
      }
      check(hit >= 0, 'No first guest stomp in ' + key)
      const before = lagged.pack(), expected = live.pack()
      const lead = lagged.world.children.filter(node => node.name === 'Local movement')[1]
      const prior = effects.length
      lagged.predict(1, pending)
      lagged.predict(1, pending)
      check(effects.length === prior, 'Predicted stomp made a sound')
      check(Math.abs(before[16] + lead.position.y - expected[16]) < 0.001,
        'Predicted stomp height in ' + key + ' ' + (before[16] + lead.position.y) + ' vs ' + expected[16])
      const first = lagged.camera(0.46, false, dt).eye.x
      const second = lagged.camera(0.46, false, dt).eye.x
      check(second > first && second - first < 0.125, 'Camera stalled or jumped between confirmations ' + first + ' -> ' + second)
      check(lagged.pack().every((v, i) => v === before[i]), 'Preview changed confirmed state')
      lagged.predict(1, [])
      // Deliver the backlog in packets, drawing four frames per packet.
      for (let i = 0; i < pending.length; i += 4) {
        for (const sample of pending.slice(i, i + 4)) lagged.update(dt, control(), sample)
        for (let j = 0; j < 4; j++) lagged.camera(0.46, false, dt)
      }
      check(effects.slice(prior).filter(([a, b]) => a === 880 && b === 145).length === 1,
        'Expected one confirmed stomp in ' + key)
      check(lagged.pack().every((v, i) => v === expected[i]), 'Stomp diverged on confirmation')
      const friend = lagged.world.getObjectByName('Jump patrol 0')
      lagged.camera(0.46, false, dt)
      for (let i = 0; i < 8; i++) lagged.update(dt, control(), control(1))
      const batch = lagged.pack()
      lagged.camera(0.46, false, dt)
      const rendered = friend.position.clone()
      lagged.camera(0.46, false, dt)
      check(friend.position.z !== rendered.z && friend.position.distanceTo(rendered) < 0.15,
        'Rescued follower stalled or snapped between confirmations in ' + key)
      check(lagged.pack().every((v, i) => v === batch[i]), 'Follower smoothing changed the simulation')
      live.close()
      lagged.close()
    }
    // Leave the first island early and run into the side of its patrol.
    // This should visibly knock the runner back before returning to spawn.
    function checkHit(game, pair) {
      let jumped = false
      const step = (input = control()) => game.update(dt, input, pair ? control() : undefined)
      const lip = terrain(game.pack(), pair)[1][0] + 0.05
      let across = false
      for (let i = 0; i < 245 && game.pack()[1] === 10; i++) {
        const jump = !jumped && game.pack()[6] > 0.84
        jumped ||= jump
        const f = game.pack()
        if (f[9] && f[6] > 4 && f[7] === 0) across = true
        step(control(across ? 1 : f[6] >= 5 ? 0.42 : 1, jump))
        if (pair) game.camera(0.46, false, dt)
      }
      const impact = game.pack()
      const pet = game.world.getObjectByName("E's T-rex").position
      check(
        pet.x > 2 && pet.x < impact[6],
        'the T-rex follows behind E ' + pet.x + ' / ' + impact[6],
      )
      check(
        impact[1] === 9 && impact[6] > lip && impact[6] < terrain(impact, pair)[1][1],
        'side contact before respawn: ' + impact.slice(0, 10),
      )
      if (pair) {
        const valid = (data) => validBoard(data)
        check(valid(impact), 'shared hit frame')
        const bad = impact.slice()
        bad[impact.length - 6] = levelCount + 1
        check(!valid(bad), 'invalid campaign level')
        bad[impact.length - 6] = impact[impact.length - 6]
        bad[impact.length - 5] = 7
        check(!valid(bad), 'future rescues')
        bad[impact.length - 5] = impact[impact.length - 5]
        bad[109] = 4
        check(!valid(bad), 'spent an uncollected shield')
        bad[109] = impact[109]
        bad[bad.length - 4] = Cue.ShieldFall + 1
        check(!valid(bad), 'unknown damage cue')
        bad[bad.length - 4] = impact.at(-4)
        bad[bad.length - 3] = impact[0] + 1
        check(!valid(bad), 'future damage cue')
        guest.apply(impact)
        check(guest.status().includes('♥ 10') && impact[113] === 10, 'guest lost a heart on host hit')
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
      for (let i = 0; i < 34; i++) step()
      check(game.pack()[6] > 0 && game.pack()[6] < impact[6] &&
        game.world.getObjectByName('Return wings').visible, 'flight back to flag')
      if (!pair) shot('hop-flight')
      for (let i = 0; i < 44; i++) step()
      check(game.pack()[1] === 9 && game.pack()[6] <= 0 && game.pack()[8] > 0, 'protected respawn')
      if (!pair) shot('hop-return')
      for (let i = 0; i < 90; i++) step()
      if (!pair) {
        const model = game.world.getObjectByName('Glider').parent
        const afterReturn = game.pack()
        game.apply(afterReturn.with(1, 5))
        check(!model.rotation.x, 'happy at half health')
        game.apply(afterReturn.with(1, 4))
        check(model.rotation.x > 0, 'sad below half')
        shot('hop-sad')
        const healed = afterReturn.with(1, 4).with(-2, Cue.HealTwo).with(-1, afterReturn[0])
        game.apply(healed)
        check(!model.rotation.x, 'happy after healing below half')
        game.apply(healed.with(0, healed[0] + 2))
        check(model.rotation.x > 0, 'sad again after healing')
      }
      game.action('again')
    }
    checkHit(solo, false)
    checkHit(host, true)
    // Start both runners below full health to check each flag award.
    function checkHealing(game, pair, start) {
      launched.fill(-1)
      const healed = Math.min(10, start + 2)
      const cue = start === 9 ? Cue.Heal : Cue.HealTwo
      for (let i = 0; i < 1000 && game.pack()[1] > start; i++) runIntoPatrol(game, pair)
      check(game.pack()[1] === start, 'missing hearts ' + game.pack().slice(0, 12))
      for (let i = 0; i < 120; i++) game.update(dt, control(), pair ? control() : undefined)
      if (pair) game.apply(game.pack().with(113, start))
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
          check(f[1] === healed, 'checkpoint bonus ' + f.slice(0, 20))
          if (pair) {
            check(validBoard(f), 'valid heal')
            guest.apply(f)
            check(guest.status().includes('♥ ' + healed), 'guest sees own lives')
            const cues = [guest.pack().at(-4), guest.pack().at(-2)]
            check(cues.every(value => value === cue), 'each runner heals once')
          } else {
            check(f.at(-2) === cue, 'badge shows actual hearts gained')
            check(profiles().current.run[4] === healed, 'saved healed lives')
          }
          for (let k = 0; k < 20; k++) game.update(dt, control(), pair ? control() : undefined)
          if (!pair) shot(start === 9 ? 'hop-heal-one' : 'hop-heal')
          check(game.pack()[1] === healed, 'staying at a flag cannot farm lives')
          if (!pair) {
            const nearPatrol = terrain(f, false)[4][0] + 0.75
            for (let k = 0; k < 640 && game.pack()[1] === healed; k++)
              game.update(dt, control(Math.min(1, (nearPatrol - game.pack()[6]) * 5)))
            for (let k = 0; k < 100; k++) game.update(dt, control())
            check(
              game.pack()[1] === healed - 1 && Math.abs(game.pack()[6] - flag) < 0.01,
              'return to flag without a second bonus ' +
                game.pack().slice(0, 11) +
                ' ' +
                flag +
                ' ' +
                game.pack().at(-5),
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
    checkHealing(solo, false, 7)
    checkHealing(solo, false, 9)
    checkHealing(host, true, 7)
    // Give one campaign an idle callback per simulation tick. Others
    // exercise the immediate path, including a guest catching up mid-act.
    function warmCampaign(game) {
      scheduled.clear()
      window.requestIdleCallback = fn => { scheduled.set(++serial, fn); return serial }
      window.cancelIdleCallback = id => scheduled.delete(id)
      try {
        return play(game, false)
      } finally {
        window.requestIdleCallback = request
        window.cancelIdleCallback = cancel
      }
    }
    function play(game, pair) {
      let sawRunaway = false, sawRejection = false, sawDeparture = false, sawBooster = false
      launched.fill(-1)
      const size = game.pack().length
      const healthIndex = 6 + (pair ? 18 : 9) + 27
      const states = new Set()
      let current = 1
      let introLives, introNotes
      const demonstrations = new Set()
      const attacks = new Set()
      const stops = new Set()
      const crowd = (game) =>
        game.world.getObjectByName('Rescued friends').children.filter((body) => body.visible)
      const names = (game) =>
        crowd(game)
          .map((body) => body.name)
          .sort()
          .join(',')
      const firstSeed = game.pack().at(pair ? -7 : -5)
      let partyStart
      let pauseTest = false,
        jumped = false,
        landed = false
      for (let i = 0; i < 92000; i++) {
        const frame = game.pack()
        const level = frame.at(pair ? -6 : -4)
        const charge = frame[healthIndex + 59]
        const arrival = frame.at(pair ? -8 : -6)
        if ((game === solo || pair) && arrival < 0 && [7, 9, 11].includes(level) && frame[0] < 7.58) {
          const t = frame[0]
          const at = seconds => t >= seconds && t < seconds + dt
          const photo = name => shot((pair ? 'duo-' : '') + name + '-' + level, game)
          if (t < 1) {
            introLives = frame[1]
            introNotes = frame[2]
          }
          check(frame[9] && frame[7] === 0 && frame[1] === introLives && frame[2] === introNotes,
            'demonstration keeps the runner safe and grounded ' + level)
          if (at(0.32)) {
            check(game.world.getObjectByName('New equipment').visible, 'gear waits beside portal')
            photo('arrival')
          }
          if (at(1.55)) {
            const items = game.world.getObjectsByProperty('name', 'New equipment')
            check(items.length === (pair ? 2 : 1) && items.every(item => item.visible), 'one set per runner')
            if (level === 7) {
              const pairs = game.world.getObjectsByProperty('name', 'Boots on the ground')
              check(pairs.every(p => p.visible && p.children.length === 2 &&
                p.getWorldPosition(new T.Vector3()).y === 0), 'two boots on the ground per player')
            }
            photo('find')
            if (!pair) shot('phone-' + level, game, 9 / 19)
          }
          if (at(3.02) && level === 7) {
            const shoes = game.world.getObjectsByProperty('name', 'Jump boot')
            check(shoes.filter(s => s.visible).length === (pair ? 2 : 1), 'step into one boot first')
            photo('step')
          }
          if (at(3.55)) {
            check(game.world.getObjectByName('Equipment stars').visible &&
              !game.world.getObjectByName('New equipment').visible, 'equip ' + level)
            photo('equip')
          }
          if (at(4.46)) {
            check(game.world.getObjectByName('Glider').parent.position.y > 1, 'first jump')
            if (level === 7) check(game.world.getObjectByName('Boot glow').visible, 'first jump keeps charge')
            photo('jump')
          }
          if (at(4.93)) {
            const wings = game.world.getObjectByName('Glider')
            if (level === 7) check(!game.world.getObjectByName('Boot glow').visible &&
              game.world.getObjectByName('Jump ripple').visible && wings.parent.position.y > 1.55, 'second jump')
            if (level === 9) check(wings.visible && wings.scale.x === 1, 'demo wings')
            if (level === 11) check(game.world.getObjectByName('Booster exhaust').visible &&
              wings.parent.position.x > (pair ? 0.4 : 0.95), 'forward boost')
            demonstrations.add(level)
            photo('demo')
          }
          if (at(5.36)) photo('peak')
          if (at(5.94) && level === 9) {
            const wings = game.world.getObjectByName('Glider')
            check(wings.scale.x < 0.7 && game.world.getObjectByName('Dive streaks').visible, 'demo drop')
            photo('dive')
          }
          if (at(6.5)) {
            check(game.world.getObjectByName('Glider').parent.position.y > 0.08 &&
              game.world.getObjectByName('Equipment stars').visible, 'victory hop')
            photo('cheer')
          }
        }
        if (level !== current) {
          check(
            level === current + 1 && frame.at(pair ? -7 : -5) === firstSeed,
            'next level uses same seed',
          )
          check(game.sky === route(frame, pair).theme.sky, 'level sky')
          current = level
          launched.fill(-1)
          if (!pair) shot('world-' + level)
          if (game === mixed && [5, 9].includes(level)) shot('themed-' + level, game)
        }
        if (charge >= 0 && frame[0] - charge < 3.45) {
          const age = frame[0] - charge
          if (age < 1 || age > 3)
            check(
              game.world.getObjectByName('Rescue shield').visible === age < 1,
              'shield shatters',
            )
          if (pair) check(frame[6] >= 38.3 && frame[15] >= 38.3, 'both players watch the attack')
          attacks.add(level)
          check(frame[healthIndex] === (level % 2 ? 2 : 3), 'no early boss hits')
          if (!pair && frame[0] - charge > 1.25) shot('rescue-charge')
        }
        const x = frame[6]
        if (level === 13 && game === solo) {
          if (game.world.getObjectByName('Metro warning').visible) shot('metro-warning')
          if (Math.abs(metroX(frame[0]) - x - 3) < 0.16) shot('metro')
        }
        const stage = frame[healthIndex]
        const escape = frame[healthIndex + 1]
        if (game === mixed && scheduled.size) {
          const [id, work] = scheduled.entries().next().value
          scheduled.delete(id)
          const note = game.world.getObjectByName('Hop note 9')
          const before = note.position.clone()
          work({ didTimeout: true })
          check(before.equals(note.position), 'idle scenery moved a live note')
          check(game.pack().every((v, i) => v === frame[i]), 'idle scenery changed room state')
        }
        if (level === 2 && !stage && escape < 0) {
          const boss = game.world.getObjectsByProperty('name', 'Jump patrol 6').find(m => m.visible)
          const portal = game.world.getObjectByName('Boss portal')
          if (boss && boss.position.x > 42.4 && portal.visible) {
            sawRunaway = true
            if (game === solo) shot('runaway', game)
          }
          if (Math.abs(portal.position.x - 43.64) > 0.04) {
            check(game.world.getObjectByName('Phase 2 cage').visible, 'portal refused early entry')
            sawRejection = true
          }
        }
        if (level === 2 && !stage && escape < 0 && frame[0] - frame[healthIndex + 51] > 1.5) {
          check(game.world.getObjectByName('Phase 2 cage').visible, 'friends must be released')
          if (!pair) shot('cage')
        }
        if (level === 2 && escape >= 0 && !pair) {
          check(!game.world.getObjectByName('Phase 2 cage').visible, 'cage opened')
          if (frame[0] - escape > 0.22 && frame[0] - escape < 0.3) {
            check(game.world.getObjectByName('Cage burst').visible, 'cage splits apart')
            shot('cage-burst', game)
          }
          if (frame[0] - escape > 1)
            check(!game.world.getObjectByName('Cage burst').visible, 'cage clears before exit')
          if (frame[0] - escape > 0.83) shot('dance')
          const actor = game.world.getObjectByName('Glider').parent
          if (arrival < 0 && actor.visible && actor.scale.x < 0.72) {
            sawDeparture = true
            if (game === solo) shot('follow-friends', game)
          }
        }
        if (!stage) {
          const owner = frame[healthIndex + 50]
          check(level % 2 ? owner >= 0 : owner === -1, 'only Act 1 bosses follow')
        }
        check(frame.length === size && frame.every(Number.isFinite), 'fixed network frame')
        check(frame[1] <= 10, 'life limit at every checkpoint')
        states.add(level * 10 + stage)
        if (pair) {
          check(
            validBoard(frame),
            'valid rescue data',
          )
          guest.apply(frame)
          if (arrival < 0 && level === 7 && frame[0] >= 1.6 && frame[0] < 1.6 + dt) {
            const pairs = guest.world.getObjectsByProperty('name', 'New equipment')
            check(pairs.length === 2 && pairs.every(p => p.visible), 'guest sees two sets of gear')
          }
          if (level === 11 && !sawBooster && frame[115]) {
            const jets = guest.world.getObjectsByProperty('name', 'Booster exhaust')
            check(jets[1].visible, 'guest sees their own booster fire')
            sawBooster = true
          }
          const peer = guest.pack()
          if (!sawSharedFlight && frame[109] & 1) {
            for (let i = 0; i < 27; i++) {
              if (frame[24 + i] || !game.world.getObjectByName('Hop note ' + i).visible) continue
              check(
                !peer[24 + i] && guest.world.getObjectByName('Hop note ' + i).visible,
                'shared magnet flight',
              )
              sawSharedFlight = true
              break
            }
          }
          check(
            peer[1] === frame[1] &&
              peer[4] === frame[4] &&
              peer.slice(healthIndex).every((v, i) => v === frame[healthIndex + i]),
            'shared follower state',
          )
        }
        if (frame[4] !== 0) break
        if (arrival >= 0) {
          const age = frame[0] - arrival
          if (!stops.has(level)) {
            stops.add(level)
            check(level % 2 === 0 && game.status().includes('Friends Meadow'), 'only after Act 2')
            check(level === levelCount ? crowd(game).length >= 91 : crowd(game).length === (13 * level) / 2,
              'all friends gathered')
            check(!names(game).match(/Mr Black|Meteor/), 'villain never visits')
            if (pair) {
              check(names(guest) === names(game), 'same visitors')
              const forged = frame.with(-8, frame[0] + 1)
              check(
                !validBoard(forged),
                'future arrival',
              )
            } else if ((level === 4 && game === solo) || (level === 10 && game === mixed)) {
              const replay = game === mixed ? make(undefined, 'mixed') : make()
              check(replay.controls()[0][0] === 'continue', 'save at meadow')
              check(names(replay) === names(game), 'restored guests')
              replay.action('continue')
              replay.update(dt, control(0, true))
              for (let i = 0; i < 78; i++) replay.update(dt, control())
              check(replay.pack()[7] > 0, 'tap during the restored portal jumps on landing')
              replay.close()
            }
          }
          if (level === levelCount && !pair) {
            const star = game.world.getObjectByName('Dancing star')
            partyStart ??= star.position.x
            if (age > 1.82 && age < 1.86)
              check(Math.abs(star.position.x - partyStart) > 0.1 && frame[7] > 1, 'playable victory party')
          }
          if (age < 0.5) check(x < 1.5, 'release right before walking')
          if (age > 2.55 && game === solo) {
            shot('reunion-' + level, game)
            if (level === 2) shot('reunion-phone', game, 9 / 19)
          }
          if (age > 4.6 && age < 4.8 && pair)
            check(!game.status().includes('Wait') && game.world.getObjectByName('Team gate').visible,
              'show both seats at gate')
          game.update(
            dt,
            control(age < 0.5 || age > 2.65 ? 1 : 0, level === levelCount && age > 1.5 && age < 1.6),
            pair ? control(age > 5 ? 1 : 0) : undefined,
          )
          continue
        }
        const [owner, , fx, fy] = frame.slice(healthIndex + 2)
        if (owner >= 0 && escape < 0) {
          const [left, right, top] = terrain(frame, pair)[2]
          if (
            fx > terrain(frame, pair)[1][1] &&
            fx < left &&
            fy > top &&
            frame[6 + owner * 9] > left
          )
            jumped = true
          if (jumped && fx >= left && fx <= right && fy === top) landed = true
        }
        if (!pair) {
          if (level === 1 && x > 8.3) shot('training-hill')
          if (level === 1 && x > 20.8) shot('training-retry')
          if (x > 12.7 && x < 14.5) shot('rescue-trail')
          if (level >= 1 && x > 16 && x < 17) shot('level-' + level)
          if (x >= 36 && x < 38.3) shot('rescue-before')
          if (level === 5 && charge >= 0 && frame[0] - charge > 0.97)
            shot(game === solo ? 'rescue-shield' : 'dino-shield', game)
          if (x >= 38.4 && escape < 0 && charge > 0 && frame[0] - charge >= 3.5)
            shot((game === solo ? 'guardian-' : 'dino-') + level, game)
          if (x >= 38.7 && stage === 3 && charge >= 0 && frame[0] - charge > 3.48)
            shot('rescue-boss')
          if (escape > 0 && frame[0] - escape > 2.1) shot('rescue-portal')
        }
        if (escape > 0 && !pauseTest) {
          game.action('pause')
          game.update(dt, control(), pair ? control() : undefined)
          check(game.pack()[0] === frame[0], 'parade pause')
          game.action('pause')
          pauseTest = true
        }
        const running = escape >= 0 && level % 2 === 0
        game.update(
          dt,
          running ? control(1) : guide(frame, 0, pair),
          pair ? guide(frame, 1, pair) : undefined,
        )
      }
      check(
        jumped && landed,
        'a rescued friend jumps a gap independently and lands ' + game.status() + ' ' + firstSeed,
      )
      check(
        game.status().includes('All 91 freed!'),
        game.status() + ' ' + game.pack().slice(0, 13) + ' ' + firstSeed,
      )
      check(sawRunaway && sawRejection && (pair || sawDeparture),
        'boss exit, rejected portal, automatic departure ' + [sawRunaway, sawRejection, sawDeparture])
      if (game === solo || pair) check(demonstrations.size === 3, 'all three introductions')
      check(stops.size === levelCount / 2, 'every reunion')
      check(attacks.size === levelCount, 'friends attack every shield')
      check(game.result().symbols.includes('♫') && !/[a-z]/i.test(game.result().symbols), 'symbol score')
      check(game.result()?.won && game.result().summary.includes('91 of 91 freed'), 'win summary')
      if (preview && game === solo) {
        const card = document.createElement('canvas')
        card.width = cardWidth
        card.height = cardHeight
        paintCard(card, game.result())
        shots['finish-card'] = card.toDataURL('image/png').split(',')[1]
      }
      if (pair) check(sawBooster, 'guest dash exercised')
      if (pair) check(guest.result()?.summary === game.result().summary, 'shared result')
      check(
        game.best() === campaignDistance && states.size === levelCount * 3.5 && pauseTest,
        'three stomps and parade required',
      )
      game.action('again')
      check(
        game.status().includes('0 / 7 saved') && game.pack()[healthIndex] === 2,
        'reset followers and boss',
      )
      return true
    }
    const resumed = make()
    check(resumed.controls()[0][0] === 'continue', 'saved game offered')
    resumed.action('continue')
    check(resumed.pack()[6] === route(resumed.pack(), false).flags[0].x, 'respawn at saved flag')
    resumed.action('again')
    const prehistoric = make(undefined, 'dino')
    prehistoric.action('fresh')
    check(prehistoric.help.includes('Mr Black'), 'Mr Black in dinosaur pack')
    const mixed = make(undefined, 'mixed')
    mixed.action('fresh')
    const result = [
      play(solo, false),
      play(host, true),
      play(prehistoric, false),
      warmCampaign(mixed),
    ]
    for (const game of [solo, host, guest, prehistoric]) {
      const mask = game.foils()
      check(mask & (1 << 19), 'boss foil')
      check(mask.toString(2).split('1').length === 21, 'nineteen rescued foils plus the boss')
    }
    check(sawSharedFlight, 'magnet animated in co-op')
    check(!profiles().current.run, 'win clears checkpoint')
    // Walk into the hollow, press against its far wall and climb back out
    // on the left. No enemies can interrupt this terrain-only exercise.
    check(profiles().saveHop([1, 42, 1, 1, 6, 0, 0, 0, 63, 0]), 'practice flag')
    const practice = make()
    practice.action('continue')
    const training = course(42, 1)
    const pit = training.links.find((l) => l.kind === 'retry')
    const run = (direction, jump = false) => practice.update(dt, control(direction, jump))
    const walkTo = (x) => run(Math.max(-1, Math.min(1, 6 * (x - practice.pack()[6]))))
    const first = practice.world.getObjectByName('Hop note 9')
    const origin = first.position.clone()
    run(0)
    check(practice.status().includes('Magnet') && practice.pack()[2] === 1, 'caught once')
    check(first.visible && !practice.pack()[15 + 9], 'in flight but already claimed')
    for (let i = 0; i < 9; i++) run(0)
    const mid = first.position.clone()
    check(
      first.visible && mid.y > origin.y && mid.x < origin.x && mid.x > practice.pack()[6],
      'note arcs towards runner',
    )
    shot('magnet-flight', practice)
    practice.action('pause')
    for (let i = 0; i < 30; i++) run(0)
    check(first.visible && first.position.equals(mid), 'pause freezes magnet flight')
    practice.action('pause')
    for (let i = 0; i < 20; i++) run(0)
    check(!first.visible && practice.pack()[2] === 1, 'magnet finishes without a second award')
    const shelf = training.high[0]
    for (let i = 0; i < 65; i++) walkTo((shelf[0] + shelf[1]) / 2)
    let peak = -Infinity
    for (let i = 0; i < 60; i++) {
      run(0, i === 0)
      peak = Math.max(peak, practice.pack()[7])
    }
    check(Math.abs(peak - (shelf[2] - 0.18 - heroHeight)) < 0.001, 'head stops at underside')
    for (let i = 0; i < 240; i++) run(1)
    check(
      practice.pack()[9] &&
        practice.pack()[7] === pit.base &&
        Math.abs(practice.pack()[6] - pit.end + halfWidth) < 0.001,
      'standing at far wall',
    )
    shot('training-hollow', practice)
    for (let i = 0; i < 70; i++) run(1, i === 0)
    check(
      practice.pack()[7] === pit.base && !practice.status().includes('Jump left'),
      'cannot tunnel through far wall',
    )
    for (let i = 0; i < 60; i++) run(-1, i === 0)
    check(practice.pack()[7] === pit.floor && practice.pack()[6] < pit.x, 'jump back left')
    for (let i = 0; i < 60; i++) walkTo(pit.x - 0.39)
    for (let i = 0; i < 60; i++) run(1, i === 0)
    check(
      practice.pack()[6] > pit.end && practice.pack()[7] === pit.y && practice.pack()[1] === 6,
      'retry without losing a heart',
    )
    check(profiles().saveHop([1, 19, 2, 1, 6, 0, 7, 0, 63, 0]), 'second meadow flag')
    const valley = make()
    valley.action('continue')
    // Look across the hollow at the exposed edge under the magnet. Two
    // surfaces at the same distance would compete for the same pixels.
    const second = course(19, 2)
    const [bank, , height] = second.islands[second.rest]
    valley.world.updateMatrixWorld(true)
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(1, 0, 0), 0, 0.51)
    ray.camera = new T.PerspectiveCamera()
    for (const depth of [0.08, 0.15, 0.24, 0.38, 0.44, 1.2, 2.9]) {
      ray.ray.origin.set(bank - 0.5, height - depth, 0.14)
      const faces = ray
        .intersectObject(valley.world)
        .filter((h) => Math.abs(h.point.x - bank) < 0.001)
      check(faces.length === 1, 'one visible bank face at depth ' + depth)
    }
    for (let i = 0; i < 150; i++) valley.update(dt, control(1))
    check(!valley.status().includes('Jump left') && valley.pack()[1] === 6, 'second meadow hollow')
    shot('training-valley', valley)
    // A repeatable first flag on the quiet island, with two followers.
    check(profiles().saveHop([1, 7, 5, 1, 6, 22, 17, 3, 3, 0]), 'save fork')
    const fork = make()
    check(
      fork.pack()[1] === 6 &&
        fork.pack()[2] === 22 &&
        fork.pack()[15] === 0 &&
        fork.pack()[44] === 0 &&
        fork.pack()[52] === 0,
      'restore lives, notes and followers',
    )
    fork.action('continue')
    const high = course(7, 5).high
    const walk = (target, jump = false) =>
      fork.update(dt, control(Math.max(-1, Math.min(1, (target - fork.pack()[6]) * 6)), jump))
    const centre = ([a, b]) => (a + b) / 2
    for (let i = 0; i < 60; i++) walk(course(7, 5).launchX)
    check(fork.status().includes('Magnet'), 'magnet on low path')
    for (const shelf of high) {
      for (let i = 0; i < 75; i++) {
        walk(centre(shelf), i === 0)
        if (shelf === high[0] && i === 22) shot('geyser', fork)
      }
      check(
        fork.pack()[9] && fork.pack()[7] === shelf[2],
        'land on high route ' + shelf + ' ' + fork.pack().slice(6, 10),
      )
    }
    check(fork.status().includes('Shield'), 'shield on high path')
    shot('high-route', fork)
    for (let i = 0; i < 330 && fork.status().includes('Shield'); i++) fork.update(dt, control(1))
    check(!fork.status().includes('Shield') && fork.pack()[1] === 6, 'shield absorbs one loss')
    const pop = fork.world.getObjectByName('Bubble pop')
    check(pop.visible, 'shield bursts on impact')
    const contact = pop.position.clone()
    for (let i = 0; i < 7; i++) fork.update(dt, control(1))
    check(pop.visible && pop.position.equals(contact) && pop.children[0].scale.x > 1, 'pop spreads at impact')
    shot('bubble-pop', fork)
    for (let i = 0; i < 22; i++) fork.update(dt, control(1))
    check(!pop.visible, 'bubble spray clears')
    // Jump from the same rest island using each world's inputs. The high
    // cloud gap cannot be crossed from its centre with a normal jump.
    for (const [seed, level] of [
      [42, 1],
      [4, 3],
      [1, 7],
      [6, 9],
    ]) {
      check(
        profiles().saveHop([1, seed, level, 1, 6, 2, level === 1 ? 0 : 10, 3, 3, 0]),
        'save at quiet island',
      )
      const game = make()
      game.action('continue')
      const { high, bridges, launchX } = course(seed, level)
      const steer = (target, jump = false) =>
        game.update(dt, control(Math.max(-1, Math.min(1, (target - game.pack()[6]) * 6)), jump))
      if (level === 3) {
        // The bridge on the right is lit on arrival and disappears after 2.94 s.
        const middle = centre(bridges[1])
        for (let i = 0; i < 150; i++) steer(middle)
        check(game.pack()[9] && Math.abs(game.pack()[6] - middle) < 0.09, 'walk onto moon bridge')
        for (let i = 0; i < 34; i++) steer(middle)
        check(!game.pack()[9], 'moon bridge fades')
        continue
      }
      for (let i = 0; i < 60; i++) steer(launchX)
      for (const [k, shelf] of high.entries()) {
        for (let i = 0; i < 165; i++) {
          const second = level === 7 ? k === 0 : level === 9 && k > 1
          steer(
            k === 0 && level === 7 && i < 26 ? launchX : centre(shelf),
            i === 0 || (second && i === 26),
          )
        }
        check(
          game.pack()[9] && game.pack()[7] === shelf[2],
          'special jump ' + level + ' ' + k + ' ' + game.pack().slice(6, 10),
        )
      }
      check(game.status().includes('Shield'), 'reached upper reward')
    }
    // Use the same second press with all three items. The first jump
    // leaves the charge intact and landing recharges the equipment.
    for (const level of [7, 9, 11]) {
      check(profiles().saveHop([2, 7, level, 1, 6, 2, 0, 3, 3, 0, ...Array(levelCount).fill(0)]), 'gear checkpoint')
      const game = make()
      game.action('continue')
      const lamp = game.world.getObjectByName(level === 7 ? 'Boot glow' : 'Booster ready')
      const glider = game.world.getObjectByName('Glider')
      const plume = game.world.getObjectByName('Booster exhaust')
      for (let i = 0; i < 26; i++) game.update(dt, control(0, i === 0))
      shot('charged-' + level, game)
      check(lamp.visible && !plume.visible, 'charged on first jump')
      for (let i = 0; i < 6; i++) game.update(dt, control(level === 11 ? 1 : 0, i === 0))
      shot('gear-' + level, game)
      if (level === 9) {
        check(glider.visible && glider.scale.x === 1, 'glider opens')
        const height = game.pack()[7]
        const wing = glider.getObjectByName('Left sky wing')
        const flap = wing.rotation.z
        game.update(dt, control())
        check(wing.rotation.z !== flap, 'wings flap while gliding')
        for (let i = 0; i < 6; i++) game.update(dt, { ...control(), z: 1 })
        check(game.world.getObjectByName('Dive streaks').visible && Math.abs(wing.rotation.y) > 0.5 && Math.abs(wing.rotation.z) > 0.75, 'wings fold')
        shot('sky-dive', game)
        check(game.pack()[7] < height - 0.7 && glider.scale.x < 1, 'fast descent')
      } else check(!lamp.visible && plume.visible === (level === 11), 'gear spent')
      for (let i = 0; i < 95; i++) game.update(dt, control())
      check(game.pack()[9] && lamp.visible && !plume.visible, 'gear recharged')
      game.close()
    }
    // Starting a jump at the last Sky flag must leave time for the second press,
    // including on the approach to the boss before its shield breaks.
    for (const level of [9, 10]) {
      check(profiles().saveHop([2, 42, level, 3, 6, 0, 0, 0, 3, 0, ...Array(levelCount).fill(0)]), 'sky flag')
      const game = make()
      game.action('continue')
      const glider = game.world.getObjectByName('Glider')
      for (let i = 0; i < 38; i++) game.update(dt, control(0, i === 0 || i === 24))
      check(glider.visible && glider.scale.x === 1 && game.pack()[7] > 3.1,
        'glide over the final platform before the shield scene in act ' + level)
      shot('last-sky-' + level, game)
      const y = game.pack()[7]
      game.action('dive')
      for (let i = 0; i < 6; i++) game.update(dt, control())
      check(game.pack()[7] < y - 0.7, 'touch dive on the final platform')
      for (let i = 0; i < 235; i++) game.update(dt, control())
      check(!game.world.getObjectByName('Rescue shield').visible, 'shield breaks once on the ground')
      game.close()
    }
    // Even a player who missed every patrol sees the three shield helpers
    // get captured and released. Never add these visitors to the rescue total.
    {
      const book = profiles()
      check(book.saveHop([1, 7, 5, 1, 6, 22, 17, 3, 3, 0]), 'campaign before practice')
      const saved = JSON.stringify(book.current.run)
      const game = hop({ pack: resources('sprunki'), book: { ...book,
        saveHop() { throw Error('practice tried to save over the campaign') },
        collect() { throw Error('practice tried to award a card') },
      }, room: { live: false }, sound() {} }, 'J')
      const skip = () => ['levels', 'world0', 'boss2'].forEach(key => game.action(key))
      skip()
      check(game.pack().at(-4) === 5, 'cannot skip while cheats are off')
      document.body.classList.add('dev-unlocked')
      const shared = make('host', 'sprunki', 7)
      shared.action('pause')
      for (const key of ['levels', 'world0', 'boss2']) shared.action(key)
      check(!shared.controls().some(([id]) => id === 'levels') && shared.pack().at(-6) === 1,
        'room cannot teleport')
      shared.close()
      check(game.controls().some(([id]) => id === 'levels'), 'practice from Continue')
      skip()
      check(game.pack().at(-4) === 2 && game.pack()[6] > 38, 'Act 2 boss shortcut')
      let captured = false, danced = false
      for (let i = 0; i < 1500 && !game.status().includes('Friends Meadow'); i++) {
        const f = game.pack()
        const drive = x => Math.max(-1, Math.min(1, (x - f[6]) * 5))
        game.update(dt, f[42] ? control(drive(f[101] < 0 ? 38.65 : f[94]), !!f[9]) : guide(f, 0, false))
        const cage = game.world.getObjectByName('Phase 2 cage')
        if (!captured && cage.visible && f[0] - f[101] > 3.3) {
          const guests = [0, 13, 17].map(slot => game.world.getObjectByName('Shield helper ' + slot))
          check(guests.every(g => g.visible && !g.children[0].visible && g.children[1].visible),
            'shield helpers turn to Phase 2')
          shot('guests-captured', game)
          captured = true
        }
        if (!danced && f[43] >= 0 && f[0] - f[43] > 0.8) {
          const first = game.world.getObjectByName('Shield helper 0')
          check(first.visible && first.children[0].visible && !cage.visible, 'helpers dance in Phase 1')
          danced = true
        }
      }
      check(captured && danced && game.status().includes('Friends Meadow  •  0 rescued'),
        'no bonus credit for shield helpers ' + game.status() + game.pack().slice(0, 10))
      check(game.best() === 0, 'no practice distance record')
      game.action('pause')
      for (const key of ['levels', 'world6', 'boss1']) game.action(key)
      check(game.pack().at(-4) === 13 && game.pack()[6] > 38, 'Guardian from meadow')
      game.action('again')
      check(game.pack().at(-4) === 13 && game.pack()[6] > 38, 'replay practice fight')
      game.close()
      document.body.classList.remove('dev-unlocked')
      check(JSON.stringify(profiles().current.run) === saved, 'practice preserved the original flag')
    }
    // The warning, sound and collision must agree in the running game.
    // Use the same middle-height flag once standing still and once jumping.
    for (const evade of [false, true]) {
      const chimes = []
      check(profiles().saveHop([2, 7, 13, 1, 6, 0, 0, 0, 63, 0, ...Array(levelCount).fill(0)]), 'Metro flag')
      const game = make(undefined, 'sprunki', undefined, hz => chimes.push(hz))
      game.action('continue')
      const train = game.world.getObjectByName('Flying Metro')
      const warning = game.world.getObjectByName('Metro warning')
      let warned, jumped = false
      for (let i = 0; i < 425; i++) {
        const distance = train.position.x - game.pack()[6]
        const jump = evade && !jumped && train.visible && distance < 4.6
        jumped ||= jump
        game.update(dt, control(0, jump))
        if (warning.visible) warned ??= i
        if (Math.abs(distance) < 0.13 && evade) shot('avoid-metro', game)
      }
      check(warned < 310 && chimes.includes(622) && chimes.includes(830), 'warning before train')
      check(game.pack()[1] === (evade ? 6 : 5), 'jump clears the train, standing costs one heart')
      game.close()
    }
    // A cleared Act 2 gate must not retrigger the charge on reload.
    check(profiles().saveHop([1, 7, 6, 3, 6, 22, 17, 3, 127, 7]), 'save open portal')
    renderer.dispose()
    return { shots, result }
  }, !!process.env.ARCADE_PREVIEW)
  assert.deepEqual(result, [true, true, true, true])
  await page.reload()
  await page.evaluate(async () => {
    const { hop } = await import('/src/arcade/hop.ts')
    const { profiles } = await import('/src/social/saves.mjs')
    const { resources } = await import('/src/characters/resources.ts')
    const book = profiles()
    const open = () =>
      hop({ pack: resources('sprunki'), book, room: { live: false }, sound() {} }, 'J')
    book.select(1)
    if (open().controls()[0][0] === 'continue') throw Error('cross-profile save')
    book.select(0)
    const game = open()
    if (!game.status().includes('Fossil Falls · Act 2')) throw Error('wrong act after reload')
    game.action('continue')
    if (game.pack()[42] !== 0 || game.status().includes('Shield'))
      throw Error('wrong boss or shield after reload')
    for (let i = 0; i < 90; i++) game.update(1 / 60, { x: 1, jump: false })
    if (!game.status().includes('Through the portal'))
      throw Error('stuck after reload ' + game.status())
    open().action('fresh')
    if (profiles().current.run || profiles().current.hop !== book.current.hop)
      throw Error('new run')
  })
  for (const [name, base64] of Object.entries(shots))
    writeFileSync(process.env.ARCADE_PREVIEW + '/' + name + '.png', Buffer.from(base64, 'base64'))
  console.log(
    'Sprunki Jump hits, checkpoint healing, solo and shared rescues, fourteen generated acts, themed casts, seven guardians, Mr Black and foils passed',
  )
} finally {
  await browser.close()
  await server.close()
}
