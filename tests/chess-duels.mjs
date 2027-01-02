import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const dev = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await dev.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 820 } })
  await page.route('**/duels.html', route => route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }))
  await page.goto(dev.resolvedUrls.local[0] + 'duels.html')
  const results = await page.evaluate(async preview => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { chessSet, place, courtyard } = await import('/src/arcade/chess-set.ts')
    const { effects } = await import('/src/arcade/chess-motion.ts')
    const { match } = await import('/src/arcade/chess-rules.mjs')
    const world = new T.Group(), scene = new T.Scene()
    const sun = new T.DirectionalLight('#fff7dc', 2.03)
    sun.position.set(-4, 9, 5)
    scene.add(world, sun, new T.HemisphereLight('#fff', '#fee1ee', 1.95))
    const set = chessSet(world)
    const notes = []
    const motion = effects(world, hz => notes.push(hz))
    const { capturedPieces } = await import('/src/arcade/chess-captures.ts')
    const { chessRoom } = await import('/src/arcade/chess-room.ts')
    const { chessButton, cityZoom } = await import('/src/arcade/chess.ts')
    const tools = document.createElement('div')
    document.body.append(tools)
    const view = cityZoom(tools, new T.PerspectiveCamera(), () => {}, () => {})
    view.show(true, true)
    for (const home of [0, Math.PI]) {
      view.homeAngle(home)
      view.rotate(2 * Math.PI + 0.6)
      view.travel(1, 1)
      view.incline(0.3)
      view.magnify(2)
      const turn = view.yaw
      for (let i = 0; i < 90; i++) view.settle(1 / 60, true)
      if (view.yaw !== turn) throw Error('Camera moved during a drag')
      for (let i = 0; i < 60; i++) view.settle(1 / 60, false)
      if (!(view.yaw < turn && view.yaw > turn - 0.6)) throw Error('Camera did not ease home')
      for (let i = 0; i < 100; i++) view.settle(1 / 60, false)
      const eye = new T.Vector3(0, 1, 1), look = new T.Vector3()
      view.frame(eye, look)
      if (look.length() || view.yaw !== home || Math.abs(eye.z - Math.cos(home)) > 1e-6)
        throw Error('Wrong home position')
    }
    view.stop()
    tools.remove()
    document.querySelector('#city-zoom').remove()
    for (const [role, title] of Object.entries({ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' })) {
      const el = document.createElement('button')
      chessButton(el, role, title, () => {})
      const canvas = el.querySelector('canvas')
      if (!canvas || el.textContent || !el.ariaLabel.includes(title)) throw Error('Promotion portrait')
      for (let i = 0; i < 100; i++) {
        const pixels = canvas.getContext('2d').getImageData(0, 0, 86, 104).data
        if (pixels.some(Boolean)) break
        if (i === 99) throw Error('Empty portrait ' + role)
        await new Promise(resolve => setTimeout(resolve, 20))
      }
    }
    for (const allowed of [false, true]) {
      const shelf = new T.Group()
      const captives = capturedPieces(shelf, allowed)
      const game = match()
      for (const san of ['e4', 'd5', 'exd5', 'Qxd5']) game.play(san)
      captives.arrange(game.captures, 0, game.last)
      captives.update(1, false)
      const [left, right] = shelf.children
      if (!(left.position.x < -4 && right.position.x > 4)) throw Error('Wrong commander')
      const rim = piece => new T.Color().fromBufferAttribute(
        piece.children[0].children[0].geometry.attributes.color, 0).getHexString()
      if (rim(left) !== '9959ff' || rim(right) !== 'ffb126') throw Error('Captured army changed colour')
      const night = !!left.getObjectByName('Phase 2 · Brud')
      if (night !== allowed || !!left.getObjectByName('brud-head') === allowed) throw Error('Wrong phase')
      game.undo(false)
      captives.arrange(game.captures, 2)
      captives.update(2, true)
      if (left.position.z < 4 || right.visible || left.scale.x < 0.7) throw Error('Undo or portrait shelf')
      captives.arrange([], 3)
      if (shelf.children.some(figure => figure.visible)) throw Error('Rematch left a captured piece')
      const queen = match('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1')
      queen.play('exd5')
      captives.arrange(queen.captures, 4)
      captives.update(5, false)
      const crown = shelf.getObjectByName('Chess hat q')
      if (!crown || Math.abs(crown.getWorldScale(new T.Vector3()).x - 0.84) > 0.01)
        throw Error('Captured Pinki lost her crown')
    }
    const check = match()
    const sent = []
    const host = chessRoom({ role: 'host', send(m) { sent.push(m) } },
      () => check.board, move => check.play(move), () => {}, { w: 9.125, b: 0 })
    const copy = match()
    const clocks = { w: 10, b: 0 }
    const guest = chessRoom({ role: 'guest', send() {} }, () => copy.board,
      move => copy.play(move), () => {}, clocks)
    host.play({ from: 'e2', to: 'e4' })
    guest.receive(sent[0], false)
    if (clocks.w !== 9.125 || clocks.b || guest.running || host.running) throw Error('Clock during move')
    guest.landed()
    guest.receive({ type: 'chess', kind: 'settled', turn: 1 }, false)
    if (!guest.running || guest.waiting) throw Error('Black clock did not start after landing')
    const request = { type: 'chess', kind: 'request', turn: 1, from: 'd7', to: 'd5', promotion: '' }
    host.receive(request, false)
    host.receive({ type: 'chess', kind: 'settled', turn: 1 }, false)
    host.receive(request, false)
    if (host.canReset || check.board.turn() !== 'b') throw Error('Remote landing skipped the local animation')
    host.landed()
    host.receive({ ...request, turn: 0 }, false)
    host.receive({ ...request, to: 'd2' }, false)
    if (check.board.turn() !== 'b') throw Error('Accepted an early, stale or illegal request')
    host.receive(request, false)
    host.receive(request, false)
    if (check.last.san !== 'd5') throw Error('Valid request failed')
    const result = []
    const camera = new T.PerspectiveCamera(33, 480 / 410, 0.01, 50)
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(480, 410)
    if (preview) courtyard(world)
    // Same scene for all twelve fights to catch stale props or actor transforms.
    for (const yaw of [0, -2.7]) {
      for (const [role, from, move, moment] of [
        ['p', '3P4', 'd4', 0.31], ['n', '2N5', 'c4', 0.39], ['b', '3B4', 'd4', 0.94],
        ['r', '4R3', 'e4', 0.96], ['k', '3K4', 'd4', 1.04], ['q', '3Q4', 'd4', 1.17],
      ]) {
        const game = match('7k/8/8/4p3/' + from + '/8/8/' + (role === 'k' ? '8' : 'K7') + ' w - - 0 1')
        const capture = game.play({ from: move, to: 'e5' })
        const actor = set.take(role, 'w'), rival = set.take('p', 'b')
        actor.root.position.copy(place(move))
        rival.root.position.copy(place('e5'))
        notes.length = 0
        const battle = motion.start(capture, new Map([[move, actor], ['e5', rival]]), yaw)
        const stage = world.getObjectByName('duel-' + role)
        let t = 0, sampled = false, done = false
        const sample = 0.46 + place(move).distanceTo(place('e5')) * 0.083 + moment
        while (t < 5 && !done) {
          t += 1 / 60
          done = battle.step(1 / 60, t)
          if (sampled || t < sample) continue
          sampled = stage.visible && stage.scale.x === (yaw ? -1 : 1)
          if (preview && !yaw) {
            camera.position.copy(battle.focus).add(new T.Vector3(0, 2.03, 3.67))
            camera.lookAt(battle.focus)
            renderer.render(scene, camera)
            const canvas = document.createElement('canvas')
            canvas.width = 480
            canvas.height = 410
            canvas.getContext('2d').drawImage(renderer.domElement, 0, 0)
            document.body.append(canvas)
          }
        }
        const landed = actor.root.position.distanceTo(place('e5')) < 1e-6
        const restored = actor.root.scale.x === 1 && actor.weapon.visible && rival.weapon.visible
        if (!sampled || !landed || !restored || !done || stage.visible || rival.root.scale.x > 0)
          throw Error('Unfinished duel ' + role + ' at yaw ' + yaw)
        result.push(notes.join(','))
        actor.root.visible = rival.root.visible = false
      }
    }
    renderer.dispose()
    return result
  }, !!process.env.ARCADE_PREVIEW)
  assert.equal(new Set(results).size, 6)
  assert.deepEqual(results.slice(0, 6), results.slice(6))
  if (process.env.ARCADE_PREVIEW) await page.screenshot({ path: process.env.ARCADE_PREVIEW + '/chess-duels.png' })
  console.log('All six Chess captures, mirrored duels, sound cues, landings and reuse passed')
} finally {
  await browser.close()
  await dev.close()
}
