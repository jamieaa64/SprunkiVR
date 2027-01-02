import { keyboardCode } from '../deck-input'
import { releaseGraphics } from '../release-graphics'
import * as T from 'three'
import { thumbstick } from './thumbstick'
import { movementKeys } from './movement-keys'
import { roundEnd } from './round-end'
import type { simon } from './simon'
import type { blasterBoard } from './blaster-menu'
import { vec, type Button, type Mode, type Player, type Parts, type Game } from './common'

export type Preparation = {
  bakery?: (current: () => boolean) => ReturnType<typeof import('./bakery-game').prepareBakery>
  hop?: (mask: number, who: Player, current: () => boolean) => ReturnType<typeof import('./hop').prepareHop>
  rail?: typeof import('./rail').prepareRail
  chess?: typeof import('./chess').prepareChess
}

export type Opening = {
  bakery?: import('./bakery-game').BakeryStart
  hop?: import('./hop').HopStart
  rail?: import('./rail').RailStart
  chess?: import('./chess').ChessStart
}

export function arcade(scene: T.Scene, camera: T.PerspectiveCamera, renderer: T.WebGLRenderer, base: Omit<Parts, 'pack'>) {
  let show: ReturnType<typeof simon> | undefined
  let cards: Parts['pack']['cards'] = []
  const table = new T.Group()
  const sun = new T.DirectionalLight('#fff7dc', 2.03)
  sun.position.set(-4, 9, 5)
  table.add(sun, new T.HemisphereLight('#fff', '#fee1ee', 1.95))
  scene.add(table)
  table.visible = false
  let game: Game | undefined,
    mode: Mode = 'vanilla'
  const keys = new Set<string>()
  // Only horizontal presses enter this list. Holding A, pressing D and
  // releasing D exposes the original A without needing another keydown.
  const runKeys: string[] = []
  const direction = (code?: string) => code === 'KeyA' || code === 'ArrowLeft' ? -1 :
    code === 'KeyD' || code === 'ArrowRight' ? 1 : 0
  let pendingW = 0
  const desktop = { x: 0, z: 0, fire: false }
  const strip = document.getElementById('tools')!,
    title = document.getElementById('game-title')!,
    score = document.getElementById('score')!
  const stick = thumbstick(strip, () => base.band.unlock())
  let town: typeof import('./city') | undefined
  let zoom: ReturnType<typeof import('./city').cityZoom> | undefined
  let motion: ReturnType<typeof import('./city').cityMotion> | undefined
  let feedback: ReturnType<typeof import('./city').cityFeedback> | undefined
  let shooter: typeof import('./blaster') | undefined
  let platform: typeof import('./hop') | undefined
  let railway: typeof import('./rail') | undefined
  let chessBoard: typeof import('./chess') | undefined
  let counter: typeof import('./bakery-game') | undefined

  // Literal build flags let Rollup remove every unselected import from a ZIP.
  // Load before changing scenes so a failed request leaves the picker usable.
  async function prepare(m: Mode): Promise<Preparation | undefined> {
    if ((__GAME__ === 'all' || __GAME__ === 'simon') && (m === 'simon' || m === 'studio')) {
      if (show) return
      const { simon } = await import('./simon')
      show ??= simon(scene, base)
    } else if ((__GAME__ === 'all' || __GAME__ === 'city') && m === 'city') {
      town ??= await import('./city')
      zoom ??= town.cityZoom(strip, camera, point, up)
      motion ??= town.cityMotion(zoom)
      feedback ??= town.cityFeedback(table)
    } else if ((__GAME__ === 'all' || __GAME__ === 'blaster') && m === 'blaster') {
      shooter ??= await import('./blaster')
    } else if ((__GAME__ === 'all' || __GAME__ === 'hop') && m === 'hop') {
      platform ??= await import('./hop')
      return { hop: (mask, who, current) => platform!.prepareHop(base, mask, who, current) }
    } else if ((__GAME__ === 'all' || __GAME__ === 'rail') && m === 'rail') {
      railway ??= await import('./rail')
      feedback ??= railway.cityFeedback(table)
      return { rail: railway.prepareRail }
    } else if ((__GAME__ === 'all' || __GAME__ === 'chess') && m === 'chess') {
      chessBoard ??= await import('./chess')
      zoom ??= chessBoard.cityZoom(strip, camera, point, up)
      motion ??= chessBoard.cityMotion(zoom)
      return { chess: chessBoard.prepareChess }
    } else if (__GAME__ === 'bakery' && m === 'bakery') {
      counter ??= await import('./bakery-game')
      return { bakery: current => counter!.prepareBakery(base, current) }
    } else if (m !== 'vanilla' && m !== 'dino') throw Error('Game unavailable')
  }
  const faceButtons = new Set<XRInputSource>()
  const viewer = new T.Matrix4(), roomViewer = new T.Matrix4()
  let gripping = false
  // A secondary click anywhere on the City board or its dock cancels the
  // current tool. Keep the browser menu everywhere else, including other games.
  window.addEventListener('contextmenu', (event) => {
    if (
      mode !== 'city' ||
      !game ||
      game.station ||
      buttons.has('exit') ||
      document.body.classList.contains('picking') ||
      document.querySelector('dialog[open]') ||
      !(event.target instanceof Element) ||
      !event.target.closest('canvas, #tools, #city-zoom')
    )
      return
    event.preventDefault()
    // Mobile browsers can send a context menu halfway through a hold.
    // Some report it as a MouseEvent, so also check the active fingers.
    if (event.pointerType === 'touch' || zoom?.touching) return
    game.action('build')
    pointer = undefined
    zoom?.cancel()
    draw()
  })
  const bar = document.getElementById('game-bar')!
  const end = roundEnd(scene, base.sound, (choice) => {
    if (!end.active) return
    if (choice === 'games') document.getElementById('games')!.click()
    else {
      base.band.unlock()
      game?.action('again')
    }
  })
  const ledger = document.createElement('div')
  ledger.id = 'city-ledger'
  ledger.hidden = true
  const counters = Array.from({ length: 6 }, () => document.createElement('span'))
  ledger.append(...counters)
  const xp = document.createElement('progress')
  xp.id = 'run-xp'
  xp.setAttribute('aria-label', 'XP towards next level')
  xp.hidden = true
  score.before(ledger, xp)
  let lastLedger = ''
  let loadout: ReturnType<typeof blasterBoard> | undefined
  let pickingGear = false
  const buttons = new Map<string, HTMLButtonElement>()
  function clearButtons() {
    // Rail puts Emotes in the header while retaining the same controller action.
    buttons.get('emotes')?.remove()
    buttons.get('pause')?.remove()
    strip.replaceChildren()
    buttons.clear()
  }
  let actions: Button[] = []
  let lastScore = '',
    padX = 0,
    padZ = 0,
    trigger = false
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = 240
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const ui = new T.Mesh(
    new T.PlaneGeometry(2.46, 0.328),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  )
  ui.renderOrder = 920
  ui.visible = false
  scene.add(ui)
  const ink = '#24314e'
  function draw() {
    if (!game) return
    const text = game.status()
    const data = game.ledger?.() ?? []
    const summary = data.join(' ')
    // The card owns Play again. Keep it in game.controls() for host validation.
    const next = end.active ? [] : game.controls()
    const jumpRun = direction(runKeys.at(-1))
    if (mode === 'hop' && jumpRun) {
      for (const button of next) {
        if (button[0] === 'left') button[2] = jumpRun < 0
        if (button[0] === 'right') button[2] = jumpRun > 0
      }
    }
    const changed = next.length !== actions.length || next.some(([id], i) => id !== actions[i][0])
    if (
      !changed &&
      text === lastScore &&
      summary === lastLedger &&
      next.every(([, label, on], i) => label === actions[i][1] && on === actions[i][2])
    )
      return
    if (mode === 'rail' && next.some(([id]) => id === 'travelNo')) strip.dataset.travel = text
    else delete strip.dataset.travel
    actions = next
    xp.hidden = !game.xpProgress
    if (game.xpProgress) xp.value = game.xpProgress()
    pickingGear = mode === 'blaster' && actions.some(([id]) => id === 'plasma')
    if (pickingGear) {
      loadout ??= shooter!.blasterBoard(scene)
      strip.dataset.kit = actions.some(([id]) => id === 'open')
        ? 'solo'
        : actions.some(([id]) => id === 'readyManual' || id === 'readyBoost')
          ? 'pair'
          : 'boost'
      strip.dataset.title = text
      loadout.draw(actions, text, cards)
    } else delete strip.dataset.kit
    if (changed) {
      clearButtons()
      const hopMenu = mode === 'hop' && actions.some(([key, label]) =>
        key === 'levelsBack' || key === 'levels' || (key === 'pause' && label === '▶'))
      for (const [id] of actions) {
        const button = document.createElement('button')
        button.id = 'tool-' + id
        // Wait for release when a menu replaces its buttons under the pointer.
        const onClick = hopMenu ||
          mode === 'chess' || mode === 'rail' && ['apply', 'depot', 'yard', 'trains', 'workshop', 'travelYes', 'travelNo', 'meet', 'output', 'vr', 'games'].includes(id)
        button.onpointerdown = (e) => {
          if (e.button !== 0) return
          if (hopMenu) e.preventDefault()
          if (pickingGear || onClick) return
          // Keep Space bound to the rail context action after a mouse tap.
          // Buttons reached through Tab still accept normal keyboard clicks.
          if (mode === 'rail') e.preventDefault()
          button.setPointerCapture(e.pointerId)
          if (id === 'pause' || id === 'start') stick.reset()
          const options =
            id === 'auto' &&
            mode === 'city' &&
            e.target instanceof Element &&
            e.target.matches('.city-more')
          game?.action(options ? 'actions' : id)
          draw()
        }
        button.onlostpointercapture = () => {
          if (id === 'left' || id === 'right') game?.release?.()
        }
        button.onclick = (e) => {
          if (pickingGear || e.detail === 0 || onClick) {
            game?.action(
              mode === 'city' && id === 'auto' && button.getAttribute('aria-pressed') === 'true'
                ? 'actions'
                : id,
            )
            draw()
          }
        }
        button.onkeyup = () => {
          if (id === 'left' || id === 'right') game?.release?.()
        }
        buttons.set(id, button)
        if (mode === 'rail' && id === 'emotes') document.getElementById('rail-settings')!.before(button)
        else if (mode === 'hop' && id === 'pause' && !hopMenu)
          document.getElementById('fullscreen')!.after(button)
        else strip.append(button)
      }
    }
    if (lastLedger !== summary) {
      lastLedger = summary
      ledger.hidden = !summary
      data.forEach((value, i) => {
        if (counters[i].textContent !== value) counters[i].textContent = value
      })
    }
    lastScore = text
    score.textContent = text
    const panelText = game.hud?.(bar) ?? text
    c.clearRect(0, 0, 1800, 240)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    function pill(x: number, y: number, w: number, label: string, on = false) {
      c.beginPath()
      c.roundRect(x, y, w, 100, 42)
      c.fillStyle = on ? '#ffe266' : '#fffdf5'
      c.fill()
      c.strokeStyle = ink
      c.lineWidth = 8
      c.stroke()
      c.fillStyle = ink
      c.font = '700 47px Fredoka,sans-serif'
      const [name, price] = label.split('\n')
      c.fillText(name, x + w / 2, y + (price ? 32 : 51), w - 18)
      if (price) {
        c.font = '700 37px Fredoka,sans-serif'
        c.fillStyle = '#285941'
        c.fillText(price, x + w / 2, y + 75, w - 12)
      }
    }
    if (summary) {
      const tints = ['#ffdf62', '#ffeaa0', '#fffdf5', '#94f1fd', '#ffb88b', '#a4f399']
      let x = 9
      data.forEach((value, i) => {
        const width = [202, 370, 330, 228, 226, 206][i]
        c.fillStyle = tints[i]
        c.beginPath()
        c.roundRect(x, 5, width, 52, 23)
        c.fill()
        if (i === 1 && game?.xpProgress) {
          c.fillStyle = '#5ee2b2'
          c.beginPath()
          c.roundRect(x, 5, width * game.xpProgress(), 52, 22)
          c.fill()
        }
        c.fillStyle = ink
        c.font = '700 40px Fredoka,sans-serif'
        c.fillText(value, x + width / 2, 33, width - 10)
        x += width + 9
      })
      c.fillStyle = '#24314e'
      c.beginPath()
      c.roundRect(125, 62, 1550, 53, 25)
      c.fill()
      c.fillStyle = '#fffdf5'
      c.font = '700 39px Fredoka,sans-serif'
      c.fillText(text, 900, 89, 1510)
    } else pill(355, 7, 1090, panelText)
    const w = Math.min(350, 1800 / actions.length)
    actions.forEach(([id, title, selected], i) => {
      const el = buttons.get(id)!
      if (el.dataset.caption !== title) {
        el.dataset.caption = title
        const [label, price] = title.split('\n')
        if (mode === 'city') town!.cityButton(el, id, label, price)
        else if (mode === 'chess') chessBoard!.chessButton(el, id, label, () => { lastScore = '' })
        else if (mode === 'rail') railway!.railButton(el, id, title)
        else {
          el.textContent = label
          if (mode === 'hop') {
            const names: Record<string, string> = {
              left: 'Left', right: 'Right', jump: 'Jump', dive: 'Dive', pause: label === '▶' ? 'Resume' : 'Pause',
            }
            if (names[id]) el.setAttribute('aria-label', names[id])
            if (id === 'pause' && label === 'Ⅱ') {
              el.title = 'Pause and settings (P)'
              el.replaceChildren(document.querySelector('#settings svg')!.cloneNode(true))
            }
          }
          if (price) {
            const small = document.createElement('small')
            small.textContent = price
            el.append(small)
          }
          if (pickingGear) shooter!.blasterButton(el, id, cards)
        }
      }
      el.setAttribute('aria-pressed', String(!!selected))
      const x = 900 + (i - actions.length / 2) * w + 7
      if (mode === 'city') town!.paintCityButton(c, el, x, w - 14, title, selected)
      else if (mode === 'rail') railway!.railTile(c, id, title, x, w - 14, selected)
      else if (mode === 'chess' && el.firstChild instanceof HTMLCanvasElement) {
        pill(x, 126, w - 14, '')
        c.drawImage(el.firstChild, x + (w - 14) / 2 - 68, 131, 136, 90)
      } else pill(x, 126, w - 14, title, selected)
    })
    map.needsUpdate = true
  }
  function release() {
    trigger = false
    game?.release?.()
  }
  function resetInput() {
    base.room.match?.releaseControls()
    game?.chessInput?.cancel()
    game?.railInput?.cancel()
    keys.clear()
    runKeys.length = 0
    pendingW = 0
    feedback?.clear()
    motion?.reset()
    gripping = false
    faceButtons.clear()
    movement.clear()
    game?.panel?.release()
    zoom?.cancel()
    stick.reset()
    release()
    game?.cityInput?.viewer(undefined)
    pointer = undefined
    padX = padZ = 0
  }
  function stop() {
    zoom?.stop()
    end.clear()
    bar.hidden = false
    stick.show()
    resetInput()
    game?.panel?.stop()
    game?.music?.(true)
    base.band.leaveArcade()
    if (game) {
      const roots = game.close?.() ?? []
      if (loadout) roots.push(loadout.face)
      releaseGraphics(scene, game.world, ...roots)
      game = undefined
      loadout = undefined
      clearButtons()
      actions = []
      lastScore = lastLedger = ''
      ledger.hidden = xp.hidden = true
      delete strip.dataset.kit
      delete strip.dataset.travel
    }
    pickingGear = false
    table.visible = ui.visible = false
  }
  const walking = () => game?.railInput?.walking || (mode === 'city' && buttons.has('roomTurn'))
  const movement = movementKeys((axis, code) => {
    if (!walking() || end.active || document.querySelector('dialog[open]') ||
        document.body.classList.contains('picking')) return false
    // Leave the Steam D-pad available for choosing a route at a fork.
    return !(axis === 'x' && code.startsWith('Arrow') && document.body.classList.contains('deck-mode') &&
      buttons.has('tunnel') && buttons.has('village'))
  })
  window.addEventListener('blur', resetInput)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetInput()
  })
  const blocked = (e: KeyboardEvent) => end.active || e.metaKey || e.ctrlKey ||
    document.querySelector('dialog[open]') || document.body.classList.contains('picking')
  // Track both edges before focused controls or Steam Input can consume
  // them. Always release keys we own, even if a menu opened mid-stride.
  window.addEventListener('keydown', e => {
    if (mode !== 'hop' || !buttons.has('jump')) return
    const code = keyboardCode(e)
    if (!direction(code) || blocked(e)) return
    e.preventDefault()
    pendingW = 0
    // Repeats can restore a key after blur but cannot reorder held keys.
    if (!runKeys.includes(code)) runKeys.push(code)
  }, true)
  window.addEventListener('keyup', e => {
    if (!runKeys.length) return
    const index = runKeys.indexOf(keyboardCode(e))
    if (index !== -1) runKeys.splice(index, 1)
  }, true)
  window.addEventListener('keydown', (e) => {
    if (!game || game.panel || blocked(e)) return
    if (game.chessInput) {
      if (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(e.code)) return
      if (!e.repeat) game.chessInput.key(e.code)
      if (e.code.startsWith('Arrow') || e.code === 'Space') {
        e.preventDefault()
        return
      }
    }
    if (game.railInput && e.code === 'Space' && e.target instanceof HTMLButtonElement) return
    const code = mode === 'hop' ? keyboardCode(e) : e.code
    if (mode === 'hop') {
      // Escape can be reserved by the browser. P works in fullscreen too.
      const escape = code === 'Escape' && !e.defaultPrevented &&
        document.getElementById('fullscreen')?.getAttribute('aria-pressed') !== 'true'
      const inSettings = buttons.has('jumpPads') || buttons.has('levelsBack') || buttons.has('levels')
      const activating = code === 'Enter' && inSettings && e.target instanceof HTMLButtonElement &&
        strip.contains(e.target)
      if (!activating && (code === 'KeyP' || code === 'Enter' || escape) &&
          (buttons.has('pause') || buttons.has('levelsBack'))) {
        e.preventDefault()
        if (!e.repeat) game.action(buttons.has('levelsBack') ? 'levelsBack' : 'pause')
        return
      }
      if (inSettings) return
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code))
      e.preventDefault()
    if (mode === 'hop') {
      if (direction(code) || e.repeat) return
      if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
        // If W leads a diagonal, give the sideways key a moment to arrive.
        // A tap or a W press while already running jumps immediately.
        if (code === 'KeyW' && !runKeys.length) {
          pendingW = performance.now() + 50
        } else {
          pendingW = 0
          game.action('jump')
        }
        return
      }
    }
    if (!e.repeat) game.railInput?.key(code, true)
    keys.add(code)
  })
  window.addEventListener('keyup', (e) => {
    const code = mode === 'hop' ? keyboardCode(e) : e.code
    if (code === 'KeyW' && pendingW) {
      pendingW = 0
      game?.action('jump')
    }
    keys.delete(code)
    game?.railInput?.key(e.code, false)
  })
  function select(m: Mode, who: Player, pack?: Parts['pack'], opening?: Opening, phaseAllowed = false) {
    stop()
    mode = m
    const active = m !== 'vanilla' && m !== 'dino'
    document.body.classList.toggle('arcade', active)
    document.body.dataset.game = m
    table.visible = active
    delete strip.dataset.kit
    xp.hidden = true
    if (!active) return
    if (m === 'simon' || m === 'studio') {
      if (who !== 'oren' && who !== 'pinki') throw Error('Missing performer')
      game = show!(who, m === 'studio')
      table.add(game.world)
      strip.replaceChildren()
      title.textContent = game.title
      ledger.hidden = true
      lastLedger = ''
      return game.sky
    }
    if (who !== 'E' && who !== 'J') throw Error('Missing hero')
    if (!pack) throw Error('Missing arcade pack')
    cards = pack.cards
    const parts = { ...base, pack }
    const { book, room } = parts
    // Jump selects its own music bank after resolving the current world.
    if (m === 'blaster' || m === 'rail')
      base.band.arcadeMode(pack.cards)
    // Only these two games share the board controls. Rail runs its own room.
    if (room.live && (m === 'hop' || m === 'blaster')) {
      const first = room.role === 'host' ? who : who === 'E' ? 'J' : 'E'
      game = m === 'hop'
        ? platform!.duo(opening!.hop!.game, room)
        : shooter!.duo(shooter!.blaster(parts, first), room, book.current.album.xp)
    } else {
      game =
        m === 'city'
          ? town!.city(parts, zoom!)
          : m === 'rail'
            ? railway!.rail(parts, who, opening!.rail!)
            : m === 'bakery'
              ? counter!.bakeryGame(parts, opening!.bakery!)
              : m === 'hop'
                ? opening!.hop!.game
                : m === 'chess'
                  ? chessBoard!.chess(parts, zoom!, phaseAllowed, opening!.chess!)
                  : shooter!.blaster(parts, who)
      game.recast?.(pack)
    }
    title.textContent =
      game.title +
      (m === 'city' || m === 'rail' || (m === 'chess' && room.live) ? '' : ' · ' + who) +
      (room.live ? '  •  ' + book.current.name + ' + ' + room.peer : '')
    table.add(game.world)
    draw()
    return game.sky
  }
  const pad = (v = 0) => (Math.abs(v) < 0.16 ? 0 : v)
  function controllers(frame: XRFrame, space: XRReferenceSpace, dt: number) {
    padX = padZ = 0
    trigger = false
    if (end.active) return
    const sources = Array.from(frame.session.inputSources)
    for (const src of sources) {
      if (src.handedness === 'left') {
        padX = pad(src.gamepad?.axes[2])
        padZ = pad(src.gamepad?.axes[3])
      }
      if (mode !== 'city' && !game?.railInput && src.gamepad?.buttons[4]?.pressed) trigger = true
    }
    if (game?.railInput) {
      const pose = frame.getViewerPose(space)
      if (!pose) return resetInput()
      const right = sources.find(s => s.handedness === 'right' && !s.hand)?.gamepad
      viewer.fromArray(pose.transform.matrix)
      roomViewer.copy(viewer).premultiply(camera.parent!.matrixWorld).premultiply(inverse.copy(table.matrixWorld).invert())
      game.railInput.headset(viewer, pad(right?.axes[2]), roomViewer)
      return
    }
    const city = game?.cityInput
    if ((!city && !game?.chessInput) || !motion) return
    const inside = buttons.has('roomTurn')
    const tabletop = !game?.station && !buttons.has('exit')
    const pose = frame.getViewerPose(space)
    if (!pose || (!tabletop && !inside)) {
      motion.reset()
      gripping = false
      return
    }
    viewer.fromArray(pose.transform.matrix).premultiply(camera.parent!.matrixWorld)
    const walk = motion.walk(padX, padZ, viewer)
    padX = walk.x
    padZ = walk.z
    if (inside) city?.viewer(viewer.premultiply(inverse.copy(table.matrixWorld).invert()))
    // A grip can only take the table when no pointer is painting or carrying.
    const grips = tabletop && pointer === undefined
      ? sources.filter((s) => !s.hand && s.gripSpace && s.gamepad?.buttons[1]?.pressed)
      : []
    const [a, b] = grips
    const p = a && frame.getPose(a.gripSpace!, space)?.transform.position
    const q = b && frame.getPose(b.gripSpace!, space)?.transform.position
    gripping = !!p
    if (p) {
      padX = padZ = 0
      feedback?.clear()
      motion.grip.move(table, a, p, q ? b : undefined, q)
      return
    }
    motion.grip.reset()
    const right = sources.find((s) => s.handedness === 'right' && !s.hand)?.gamepad
    const turn = motion.steer(pad(right?.axes[2]), pad(right?.axes[3]), dt, inside)
    if (turn) city?.turn(turn)
  }
  const ray = new T.Ray(),
    inverse = new T.Matrix4(),
    local = vec()
  const plane = new T.Plane(vec(0, 0, 1), 0)
  const floor = new T.Plane(vec(0, 1, 0), 0)
  function hit(r: T.Ray) {
    if (end.active) return end.hit(r)
    if (game?.panel) return game.panel.distance(r) !== undefined ? 'panel' : ''
    if (loadout?.face.visible) return loadout.hit(r, local)
    if (!ui.visible || !game) return ''
    ray.copy(r).applyMatrix4(inverse.copy(ui.matrixWorld).invert())
    if (!ray.intersectPlane(plane, local) || Math.abs(local.x) > 1.23 || Math.abs(local.y) > 0.164)
      return ''
    const w = Math.min(350, 1800 / actions.length)
    const i = Math.floor((local.x * 1800) / 2.46 / w + actions.length / 2)
    return (local.y < 0 ? actions[i]?.[0] : null) ?? '-'
  }
  let pointer: number | XRInputSource | undefined
  function point(id: number | XRInputSource, r: T.Ray, down: boolean) {
    if (!game || gripping) return
    if ((game.cityInput || game.chessInput || game.railInput) && typeof id !== 'number' && !id.hand) {
      // A/X and trigger share one press. Letting go of just one of the
      // two buttons must not drop an object or start a second purchase.
      if (down && faceButtons.has(id)) return
      const pressed = !!id.gamepad?.buttons[4]?.pressed
      if (!down && pressed && !faceButtons.has(id)) {
        faceButtons.add(id)
        if (!id.gamepad?.buttons[0]?.pressed) {
          base.band.unlock()
          down = true
        }
      } else if (!pressed && faceButtons.delete(id) && !id.gamepad?.buttons[0]?.pressed) up(id)
    }
    if (end.active) {
      if (down) end.press(r)
      return
    }
    if (game.panel) {
      if (typeof id !== 'number') game.panel.point(id, r, down)
      return
    }
    if (game.chessInput && pointer !== undefined && pointer !== id) return
    const key = hit(r)
    if (game.chessInput && key && pointer === id && !down) game.chessInput.cancel()
    if ((game.cityInput || game.railInput?.drag) && pointer !== undefined && pointer !== id) return
    const hover = game.cityInput ?? (typeof id === 'number' ? undefined : game.railInput)
    if (hover) {
      if (down) feedback?.clear()
      else if (pointer === undefined) {
        ray.copy(r).applyMatrix4(inverse.copy(table.matrixWorld).invert())
        feedback?.show(id, key ? undefined : hover.target(ray))
      }
    }
    if (key && !((game.cityInput || game.railInput?.drag) && pointer === id && !down)) {
      if (down && key !== '-') {
        if (key === 'left' || key === 'right') {
          if (pointer !== undefined && pointer !== id) return
          pointer = id
        }
        game.action(key)
        draw()
      }
      return
    }
    // Hop accepts an independent jump from the other trigger or pinch.
    // Only the hand holding a direction can release it.
    if (mode === 'hop') {
      if (down) game.action('jump')
      return
    }
    if (pointer !== undefined && pointer !== id) return
    if (down) pointer = id
    if (!down && typeof id === 'object' && id.handedness === 'left' && pointer === undefined) return
    game.point?.(ray.copy(r).applyMatrix4(inverse.copy(table.matrixWorld).invert()), down)
    if (down && mode === 'city') draw()
  }
  function up(id: number | XRInputSource, lost = false) {
    if (typeof id !== 'number') {
      if (lost) {
        faceButtons.delete(id)
        feedback?.show(id)
      } else if (faceButtons.has(id)) return
    }
    if (typeof id !== 'number') game?.panel?.release(id)
    if (pointer === id) {
      pointer = undefined
      if (lost) {
        game?.chessInput?.cancel()
        game?.railInput?.cancel()
      }
      release()
    }
  }
  function update(dt: number, xr: boolean) {
    if (!game) return
    // Use the existing controls to follow game state, including city rides,
    // the end of a round and remote restarts in a two-player session.
    const axis =
      mode === 'blaster' && !pickingGear && buttons.has('start')
        ? 'xz'
        : mode === 'city' && buttons.has('exit')
          ? buttons.has('roomTurn')
            ? 'xz'
            : 'x'
          : undefined
    stick.show(xr ? undefined : game.railInput?.walking ? 'xz' : axis)
    const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const horizontal = mode === 'hop' ? direction(runKeys.at(-1)) :
      held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
    if (mode === 'hop' && pendingW && performance.now() >= pendingW) {
      pendingW = 0
      game.action('jump')
    }
    const input = {
      // A controller can report Right even after D comes up. Do not let
      // its axis subtract from a held keyboard direction in Jump.
      x: mode === 'hop' && horizontal ? horizontal : T.MathUtils.clamp(
        stick.axes.x + padX + horizontal + desktop.x,
        -1,
        1,
      ),
      z: T.MathUtils.clamp(
        stick.axes.z + padZ + desktop.z + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp'),
        -1,
        1,
      ),
      jump: keys.has('Space') || !!held('KeyW', 'ArrowUp') || trigger,
      fire: keys.has('Space') || trigger || desktop.fire,
    }
    if (walking()) {
      // A held direction takes priority over any residual stick movement.
      if (movement.x) input.x = movement.x
      if (movement.z) input.z = movement.z
    } else movement.clear()
    game.update(Math.min(0.05, dt), input)
    if (mode === 'rail') {
      if (title.textContent !== game.title) title.textContent = game.title
      if (scene.background instanceof T.Color) scene.background.set(game.sky)
      if (scene.fog instanceof T.Fog) {
        scene.fog.color.set(game.sky)
        // The seated XR world is scaled up around the tracked head.
        const scale = xr ? 1.55 : 1
        scene.fog.near = 76 * scale
        scene.fog.far = 165 * scale
        if (xr && camera.far !== 265) {
          camera.far = 265
          camera.updateProjectionMatrix()
        }
      }
    }
    if (mode === 'hop' && scene.background instanceof T.Color) scene.background.set(game.sky)
    game.music?.()
    const result = game.result?.()
    if (result && !end.active) {
      resetInput()
      stick.show()
    }
    end.update(result, xr, dt)
    const hideBar = end.active || !!game.station
    if (bar.hidden !== hideBar) bar.hidden = hideBar
    if (game.best) base.book.best(mode, game.best())
    const { eye, look, fov, ride, train } = game.camera(xr ? 1.55 : innerWidth / innerHeight, xr, dt)
    zoom?.show((mode === 'city' || mode === 'chess') && !xr && !ride, mode === 'chess')
    ui.visible = xr && !game.panel && !end.active && !pickingGear && !game.station
    if (loadout) loadout.face.visible = xr && pickingGear && !end.active
    if (xr) {
      // Anchor the tabletop around the recentered eye. For a ride, move the
      // world past the seat so both the head and tracked hands remain live.
      const distance = eye.distanceTo(look)
      const pitch = Math.asin((eye.y - look.y) / distance)
      table.rotation.set(
        ride ? 0 : pitch - 0.285,
        ride || mode === 'city' || mode === 'chess' ? Math.atan2(look.x - eye.x, eye.z - look.z) : 0,
        0,
      )
      const scale = ride ? 1.55 : 4.45 / distance
      table.scale.setScalar(scale)
      table.position.copy(eye)
      if (!ride) table.position.lerp(look, 0.245)
      table.position
        .applyQuaternion(table.quaternion)
        .multiplyScalar(-scale)
        .add(vec(0, 2.83, 0.53))
      if (train) {
        // Below the train in both outside views. Keep the strip in the
        // same place in the cab so the next button stays under the ray.
        ui.position.set(0, 1.4, -1.48)
        ui.rotation.x = -0.62
        ui.scale.setScalar(1.12)
      } else {
        // Keep the bakery's price tags, food and serving gestures clear.
        ui.position.set(0, game.bakeryOpen ? 1.62 : ride ? 2.19 : 1.47, ride ? -1.45 : -1.23)
        ui.rotation.x = game.bakeryOpen ? -0.55 : ride ? -0.31 : -0.81
        ui.scale.setScalar(ride ? 0.7 : 1)
      }
    } else {
      table.position.set(0, 0, 0)
      table.rotation.set(0, 0, 0)
      table.scale.setScalar(1)
      camera.position.copy(eye)
      camera.lookAt(look)
      const near = ride ? 0.03 : 0.35
      const far = mode === 'rail' ? 171 : mode === 'city' && !ride ? Math.max(80, eye.distanceTo(look) + 55) : 80
      if (camera.fov !== fov || camera.near !== near || camera.far !== far) {
        camera.far = far
        camera.near = near
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      camera.updateMatrixWorld()
    }
    table.updateMatrixWorld()
    game.renderInset?.(renderer, scene)
    if (game.cityInput || (game.railInput && xr)) feedback?.update()
    game.railInput?.focus(xr ? undefined : camera)
    if (!game.panel) draw()
  }
  function distance(r: T.Ray) {
    if (end.active) return end.distance(r)
    if (game?.panel) return game.panel.distance(r) ?? 3.35
    if (hit(r))
      return r.origin.distanceTo(
        local.applyMatrix4(loadout?.face.visible ? loadout.face.matrixWorld : ui.matrixWorld),
      )
    if (mode === 'hop') return 3.35
    ray.copy(r).applyMatrix4(inverse.copy(table.matrixWorld).invert())
    if (game?.station) return Math.min(6, (game.station.distance(ray) ?? 2) * table.scale.x)
    if (ray.intersectPlane(floor, local))
      return Math.min(6, r.origin.distanceTo(local.applyMatrix4(table.matrixWorld)))
    return 2.4
  }
  return {
    prepare,
    select,
    desktop,
    get counter() { return !!game?.station },
    get railMenu() { return !!game?.railInput?.menu },
    get gear() { return pickingGear },
    has: (id: string) => buttons.has(id),
    chessKey: (key: string) => game?.chessInput?.key(key),
    command(id: string) {
      if (game?.station && id === 'back') {
        game.station.leave()
        if (mode === 'bakery') document.getElementById('games')!.click()
      } else game?.action(id)
    },
    look(dx: number, dy: number) {
      if (game?.station) return
      if (game?.railInput) game.railInput.look(dx, dy)
      else if (buttons.has('roomTurn')) game?.cityInput?.turn(dx, -dy)
      else if (buttons.has('exit')) game?.pan?.(-dx / Math.PI, 0, 0.5, 0.5)
      else if (mode === 'city' || mode === 'chess') {
        zoom?.rotate(dx)
        zoom?.incline(-dy)
      }
    },
    magnify: (scale: number) => zoom?.magnify(scale),
    receive(m: import('../social/link').Message) {
      game?.receive?.(m)
    },
    update,
    point,
    fingers(id: XRInputSource, index: T.Vector3, thumb: T.Vector3) {
      game?.panel?.fingers(id, index, thumb)
    },
    cityTouch(e: PointerEvent, ray: T.Ray) {
      if ((mode !== 'city' && mode !== 'chess') || e.pointerType !== 'touch') return false
      const hold =
        e.type === 'pointerdown' && !bar.hidden ? game?.cityInput?.touchHold(ray) : undefined
      const handled = zoom?.touch(e, ray, hold)
      if (handled && e.type === 'pointerdown') base.band.unlock()
      return handled
    },
    railSwipe(id: number, dx: number, dy: number) {
      if (pointer !== id || !game?.railInput?.walking) return false
      game.railInput.swipe(dx, dy)
      return true
    },
    pan(id: number, dx: number, dy: number, x: number, y: number) {
      if (pointer === id) game?.pan?.(dx, dy, x, y)
    },
    up,
    clearHover: () => feedback?.clear(),
    stop,
    resetInput,
    controllers,
    hit,
    distance,
    get mode() {
      return mode
    },
    get finished() {
      return end.active
    },
    get active() {
      return !!game
    },
    get help() {
      return game?.help
    },
  }
}
