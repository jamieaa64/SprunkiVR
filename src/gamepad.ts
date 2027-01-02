import './pad.css'
import { deckInput } from './deck-input'
import { padGuide, type Layout } from './pad-guide'
import { padUI } from './pad-ui'
import type { arcade } from './arcade'
import type { library } from './library'
import type { viewpoint } from './view'

type Pointer = {
  down(x: number, y: number): void
  move(x: number, y: number): void
  up(x: number, y: number, cancel: boolean): void
  leave(): void
}

const axis = (n = 0) => Math.sign(n) * Math.max(0, (Math.abs(n) - 0.19) / 0.81)
const direction = (n: number) => Math.abs(n) > 0.46 ? Math.sign(n) : 0
const speed = (n: number) => n * (0.22 + 0.78 * Math.abs(n))
const click = (id: string) => document.getElementById(id)?.click()

export function desktopControls(canvas: HTMLCanvasElement, games: ReturnType<typeof arcade>,
  menu: ReturnType<typeof library>, view: ReturnType<typeof viewpoint>, pointer: Pointer, settings: () => void) {
  const ui = padUI()
  let immersive = false
  const deck = deckInput(
    () => immersive || suspended || document.hidden,
    () => !!document.querySelector('#pad-guide[open]') || layout === 'rail' && !menu.open && !dialog,
    mouseMode,
    () => !menu.open && games.mode === 'hop' && games.has('jump') && !document.querySelector('dialog[open]'),
  )
  const guide = padGuide({
    get enabled() { return deck.enabled },
    get profile() { return deck.profile },
    select(profile) {
      if (profile !== deck.profile) reset()
      deck.select(profile)
      neutral = false
    },
  })
  const openGuide = document.createElement('button')
  openGuide.id = 'controller-settings'
  openGuide.title = 'Controller settings'
  openGuide.setAttribute('aria-label', openGuide.title)
  openGuide.innerHTML = '<svg viewBox="0 0 26 24" aria-hidden="true"><path d="M5 5h16q3 0 3 4v7q0 3-3 3h-3l-3-3h-4l-3 3H5q-3 0-3-3V9q0-4 3-4Z"/><path d="M6 11h5M8.5 8.5v5M17 12v.1M20 9v.1"/></svg>'
  openGuide.onclick = () => showGuide()
  document.getElementById('sound')!.after(openGuide)
  let layout: Layout = 'menu', tip = '', hideModeAt = 0
  function showGuide() {
    if (document.querySelector('dialog[open]')) return
    cancelMenu()
    release(true)
    if (!menu.open && games.mode !== 'chess') games.resetInput()
    unlock()
    ui.draw('', false, false, false)
    guide.show(games.mode, menu.open, games.mode === 'hop' && !menu.open ? 'hop' : layout,
      canLook, look, atFork())
  }
  const modeButton = document.createElement('button')
  modeButton.id = 'pointer-mode'
  modeButton.hidden = true
  modeButton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 3l16 10-7 1-4 7z"/>
    <g><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></g>
  </svg><svg class="rail-look" viewBox="0 0 24 24" aria-hidden="true">
    <g><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.3"/></g>
  </svg><kbd></kbd>`
  const shortcut = modeButton.querySelector('kbd')!
  modeButton.setAttribute('aria-label', 'Switch between cursor and look')
  document.body.append(modeButton)

  let enabled = true, active = false, suspended = false, neutral = false, interacting = false
  let previous = 0, heldBy: number | undefined, hovering = false
  let px = 0, py = 0, run = 0
  let repeated = 0, repeatIn = 0
  let dialog: HTMLDialogElement | null = null
  let context = '', canLook = false, look = false, cursor = false, square = false
  // Decide on release so holding Menu never opens settings or toggles pause
  // on the way out. Use wall time even on slower touchscreen laptops.
  const hold = document.createElement('div')
  hold.id = 'pad-return'
  hold.textContent = 'Hold Menu for Games'
  hold.hidden = true
  document.body.append(hold)
  let menuSince: number | undefined
  function cancelMenu() {
    if (menuSince === undefined) return
    menuSince = undefined
    hold.hidden = true
    guide.progress(0)
  }
  const motion = games.desktop
  const locked = () => document.pointerLockElement === canvas
  function unlock() {
    if (locked()) document.exitPointerLock()
  }
  function release(cancel: boolean) {
    if (heldBy !== undefined && !run) pointer.up(px, py, cancel)
    run = 0
    heldBy = undefined
    if (hovering) pointer.leave()
    hovering = false
  }
  function usingPad(on: boolean) {
    if (active === on) return
    active = on
    document.body.classList.toggle('using-pad', on)
    document.dispatchEvent(new Event('padchange'))
    if (on) {
      if (!deck.enabled) unlock()
      hideModeAt = performance.now() + 3200
    } else {
      previous = repeated = 0
      ui.mark()
      release(true)
      cursor = square = false
    }
  }
  function reset() {
    cancelMenu()
    deck.clear()
    neutral = !deck.enabled
    repeated = previous = 0
    motion.x = motion.z = 0
    motion.fire = false
    usingPad(false)
    unlock()
    ui.draw('', false, false, false)
  }
  window.addEventListener('blur', () => { suspended = true; reset() })
  window.addEventListener('focus', () => { suspended = false })
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset() })
  window.addEventListener('gamepaddisconnected', () => { if (!deck.enabled) reset() })
  function nativeInput() {
    cancelMenu()
    if (active) {
      neutral = !deck.enabled && interacting
      usingPad(false)
    }
  }
  function pointerInput(e: PointerEvent) {
    if (e.pointerType === 'mouse' && deck.enabled) {
      if (!locked() && !guide.open) {
        ui.followMouse(e.clientX, e.clientY)
        cursor = true
        square = false
      }
      return
    }
    if (e.pointerType !== 'mouse') deck.clear()
    nativeInput()
  }
  window.addEventListener('pointerdown', pointerInput, true)
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) pointerInput(e)
  }, true)
  function camera(dx: number, dy: number) {
    if (games.active) games.look(dx, dy)
    else view.navigate(0, 0, dx * 1.5, -dy * 1.6)
  }
  function mouseMode() {
    if (locked()) return unlock()
    if (!canLook || menu.open || document.querySelector('dialog[open]')) return
    // Only a real user gesture can request pointer lock. On denied or
    // unsupported embeds the ordinary mouse and drag controls stay intact.
    canvas.requestPointerLock?.()?.catch(() => {})
  }
  // Steam's left trigger is a secondary mouse click. Leave City's existing
  // right-click cancel intact for ordinary mouse users on the building board.
  function secondaryLook() {
    return !immersive && canLook && !menu.open && !document.querySelector('dialog[open]') &&
      (locked() || deck.enabled || layout !== 'city')
  }
  canvas.addEventListener('mousedown', e => {
    if (e.button === 2 && !(e.buttons & 1) && secondaryLook()) {
      e.preventDefault()
      mouseMode()
    }
  })
  canvas.addEventListener('contextmenu', e => {
    if (e.pointerType === 'touch' || !secondaryLook()) return
    e.preventDefault()
    e.stopPropagation()
  })
  // Only the live main-line choices get direct shortcuts. The route map
  // uses the same button IDs and retains normal menu navigation.
  function atFork() {
    return games.mode === 'rail' && !games.railMenu && games.has('tunnel') && games.has('village')
  }
  function chooseRoute(right: boolean) {
    ui.mark()
    games.command(right ? 'village' : 'tunnel')
  }
  window.addEventListener('wheel', e => {
    if (!deck.enabled || immersive || e.ctrlKey || !e.deltaY || menu.open ||
      document.querySelector('dialog[open]') || games.counter) return
    if (atFork()) {
      e.preventDefault()
      usingPad(true)
      // The Deck template sends wheel down for LB and wheel up for RB.
      return chooseRoute(e.deltaY < 0)
    }
    if (e.target !== canvas) return
    if (layout === 'city' || layout === 'chess') {
      e.preventDefault()
      e.stopPropagation()
      games.magnify(e.deltaY < 0 ? 1.15 : 1 / 1.15)
    } else if (layout !== 'menu' && layout !== 'simon' && layout !== 'depot') {
      e.preventDefault()
      usingPad(true)
      ui.navigate(0, 0, Math.sign(e.deltaY), true)
    }
  }, { passive: false, capture: true })
  function toggleLook() {
    if (heldBy !== undefined) return
    look = !look
    square = false
    cursor = !look
    ui.mark()
  }
  modeButton.onclick = () => active && !deck.enabled ? toggleLook() : mouseMode()
  window.addEventListener('keydown', e => {
    // Some Bluetooth pads also send key events during a stick movement.
    // Keep the live pad and its button edges intact. Keyboard shortcuts
    // still run, and an idle pad hands back control on the next key.
    if (deck.enabled || !interacting || e.code === 'KeyK' || e.code === 'F1' || e.code === 'Escape')
      nativeInput()
    if (e.code === 'F1' && !e.repeat) {
      e.preventDefault()
      return guide.open ? guide.back() : showGuide()
    }
    if (e.code === 'Escape') unlock()
    if (e.code !== 'KeyK' || e.repeat || e.ctrlKey || e.altKey || e.metaKey ||
      e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]')) return
    mouseMode()
  })
  document.addEventListener('mousemove', e => {
    if (locked() && canLook) camera(e.movementX * 0.003, e.movementY * 0.003)
  })

  let connection = 'Press a controller button to connect.'
  function read() {
    if (!enabled) return
    try {
      const pads = navigator.getGamepads?.()
      const pad = pads?.find(p => p?.connected && p.mapping === 'standard')
      deck.detect(pad?.id)
      connection = pad ? 'Standard gamepad connected · Try the buttons and sticks.' :
        !pads ? 'Gamepad access unavailable in this browser.' :
        pads.some(p => p?.connected) ? 'Controller detected without a standard mapping.' :
          'No gamepad detected yet · Press a controller button.'
      return pad
    } catch {
      connection = 'Gamepad access blocked by the browser.'
      enabled = false
    }
  }
  function frame(dt: number, xr: boolean) {
    motion.x = motion.z = 0
    motion.fire = false
    immersive = xr
    if (xr || suspended || document.hidden) {
      if (xr && guide.open) guide.back()
      if (active || locked()) reset()
      if (!modeButton.hidden) modeButton.hidden = true
      return
    }
    const mapped = deck.enabled
    const pad = mapped ? undefined : read()
    const taps = deck.taps
    let bits = deck.read()
    pad?.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) bits |= 1 << i })
    const down = (i: number) => !!(bits & (1 << i))
    const x = mapped ? Number(down(21)) - Number(down(20)) : axis(pad?.axes[0])
    const z = mapped ? Number(down(23)) - Number(down(22)) : axis(pad?.axes[1])
    const rx = axis(pad?.axes[2]), ry = axis(pad?.axes[3])
    interacting = !!(bits || x || z || rx || ry)
    if (!mapped && !pad && active) reset()
    if (!interacting) neutral = false
    if (interacting && !neutral) usingPad(true)
    const before = previous & ~taps
    const press = (i: number) => down(i) && !(before & (1 << i))
    previous = bits
    const modal = document.querySelector<HTMLDialogElement>('dialog[open]')
    const panel = !!modal || menu.open
    if (!active || menu.open || (modal && !guide.open)) cancelMenu()
    else if (press(9)) menuSince = performance.now()
    let tapMenu = false
    if (menuSince !== undefined) {
      const progress = (performance.now() - menuSince) / 800
      if (progress >= 1) {
        cancelMenu()
        if (guide.open) guide.back()
        release(true)
        unlock()
        click('games')
        return
      }
      if (!down(9)) {
        cancelMenu()
        tapMenu = !guide.open
      } else if (guide.open) guide.progress(progress)
      else if (progress >= .15) {
        hold.hidden = false
        hold.style.setProperty('--progress', progress * 100 + '%')
      }
    }
    if (guide.open) {
      guide.test((active ? bits : 0) | deck.lights, x, z, rx, ry, connection)
      if (active && (press(8) || press(1))) {
        cancelMenu()
        guide.back()
      }
      return
    }
    const mode = games.mode
    const stage = !games.active, rail = mode === 'rail', city = mode === 'city'
    const chess = mode === 'chess', hop = mode === 'hop', blaster = mode === 'blaster'
    const simon = mode === 'simon' || mode === 'studio'
    const gallery = simon && !!document.querySelector('#says-gallery:not([hidden])')
    const train = (rail || city) && games.has('forward') && games.has('brake')
    const table = chess || city && !games.has('exit')
    const choices = panel || simon || games.gear || games.railMenu || games.has('continue') ||
      hop && (games.has('jumpPads') || games.has('levels') || games.has('levelsBack')) ||
      chess && !games.has('settings')
    const depot = rail && games.has('previous') && games.has('next')
    const next = panel ? 'menu' : games.counter ? 'counter' : choices ? mode + '-menu' : mode
    const contextChanged = context !== next || modal !== dialog
    if (contextChanged) {
      release(true)
      context = next
      hideModeAt = performance.now() + 3200
      dialog = modal
      ui.scope(dialog)
      if (dialog?.id === 'round-end' && active) ui.mark(dialog.querySelector('button') ?? undefined)
      repeated = 0
      look = rail && !choices && !games.counter
      cursor = square = false
      if (panel || games.counter || choices) unlock()
    }
    if (!modal) canLook = !choices && !games.counter && (stage || rail || city || chess)
    if (mapped) look = locked()
    const aiming = active ? look : locked()
    const hideButton = !!modal || !canLook || (!canvas.requestPointerLock && !active)
    if (modeButton.hidden !== hideButton) modeButton.hidden = hideButton
    if (!modeButton.hidden) {
      const key = mapped || active || deck.profile === 'gamepad' ? 'R3' : rail ? 'K' : ''
      if (shortcut.textContent !== key || !modeButton.title) {
        shortcut.textContent = key
        modeButton.title = 'Cursor / look · ' + (mapped ? 'Bind R3 to K, or use LT' : key || 'K')
      }
      if (modeButton.ariaPressed !== String(aiming)) {
        modeButton.ariaPressed = String(aiming)
        hideModeAt = performance.now() + 3200
      }
      const label = rail ? (aiming ? 'Look mode. Switch to clicking' : 'Click mode. Switch to looking') : 'Switch between cursor and look'
      if (modeButton.ariaLabel !== label) modeButton.ariaLabel = label
      modeButton.classList.toggle('quiet', !rail && (active || aiming) && performance.now() > hideModeAt)
    }
    if (!modal) {
      layout = 'menu'
      tip = 'A Select'
      if (menu.open) {
        if (!navigator.userActivation?.hasBeenActive) tip = 'Tap Enable sound'
        if (ui.focus() instanceof HTMLInputElement) tip = 'Keyboard Type code'
      } else if (games.counter) {
        layout = 'counter'
        tip = 'RT Draw or drag'
      } else if (simon && !gallery) {
        layout = 'simon'
        tip = 'Y Go!'
      } else if (choices) {
        if (depot) layout = 'depot'
      } else if (train) {
        layout = 'train'
        tip = 'Y Forward'
      } else if (stage) {
        layout = mode === 'dino' ? 'dino' : 'stage'
        tip = 'RT Drag'
      } else if (hop) {
        layout = 'hop'
        tip = 'A Jump'
      } else if (blaster) {
        layout = 'blaster'
        tip = 'RT Fire'
      } else if (chess) {
        layout = 'chess'
        tip = 'D-pad Choose square'
      } else if (city) {
        layout = table ? 'city' : 'room'
        tip = table ? 'D-pad Tools' : 'A Use'
      } else if (rail) {
        layout = 'rail'
        tip = 'A Use'
      }
    }
    if (!active) {
      ui.draw('', false, false, locked())
      return
    }
    if (heldBy !== undefined && !down(heldBy)) release(false)
    if (press(8) && !dialog) return showGuide()
    if (mapped && press(9) && menu.open && !dialog) return menu.padBack()
    if (press(1) || mapped && dialog && press(9)) {
      if (heldBy !== undefined) return release(true)
      ui.mark()
      if (dialog) {
        const cancel = new Event('cancel', { cancelable: true })
        if (dialog.dispatchEvent(cancel)) dialog.close()
      } else if (menu.open) menu.padBack()
      else if (games.counter || rail) games.command('back')
      else if (chess) games.chessKey('Escape')
      else if (city) games.command(games.has('exit') ? 'exit' : 'build')
      else if (gallery) click(document.querySelector('.says-history:not([hidden])') ? 'says-back' : 'says-play')
      else if (hop && games.has('levelsBack')) click('tool-levelsBack')
      else if (hop && games.has('pause')) click('tool-pause')
      else if (blaster && !games.gear) click('tool-start')
      else click('games')
      return
    }
    if (!mapped && !panel && canLook && press(11)) toggleLook()
    const fork = !panel && atFork()
    if (fork && heldBy === undefined) {
      const left = press(4) || press(14), right = press(5) || press(15)
      if (left !== right) chooseRoute(right)
    }
    const arrowsX = fork ? 0 : Number(down(15)) - Number(down(14))
    const arrowsY = Number(down(13)) - Number(down(12))
    const horizontal = arrowsX || (choices && !depot ? direction(x) : 0)
    const vertical = arrowsY || (choices && !depot ? direction(z) : 0)
    const shoulders = Number(down(5)) - Number(down(4))
    const cycle = fork || table && !choices ? 0 : shoulders
    const repeat = cycle * 10 + horizontal * 3 + vertical
    repeatIn -= dt
    // Distinct D-pad and stick taps can arrive without an intervening idle frame.
    if (taps & ((15 << 12) | (15 << 20))) repeated = 0
    if (repeat && heldBy === undefined && (repeat !== repeated || repeatIn <= 0)) {
      repeatIn = repeat === repeated ? 0.13 : 0.38
      cursor = false
      if (chess && !choices && !cycle) {
        ui.mark()
        square = true
        games.chessKey(horizontal ? horizontal > 0 ? 'ArrowRight' : 'ArrowLeft' :
          vertical > 0 ? 'ArrowDown' : 'ArrowUp')
      } else if (cycle || !hop || choices) {
        ui.navigate(horizontal, horizontal ? 0 : vertical, cycle, !panel && !simon)
      }
    }
    repeated = repeat
    if (depot && !panel) motion.x = x
    if (!choices && !games.counter) {
      if (stage) {
        if (x || z) view.navigate(x * dt * 1.6, z * dt * 1.6, 0, 0)
        if (press(10)) view.reset()
      } else {
        motion.x = hop && arrowsX ? arrowsX : x
        motion.z = hop && arrowsY ? arrowsY : z
        motion.fire = blaster && down(2)
      }
      if (table) {
        if (shoulders) games.magnify(Math.exp(shoulders * dt * 1.4))
        if (press(10)) click('city-zoom-fit')
      }
    }
    if (choices && (down(6) || down(7))) ui.scroll((down(7) ? 1 : -1) * dt * 500)
    if (rx || ry) {
      if (look) {
        ui.mark()
        camera(rx * dt * 2.1, ry * dt * 1.6)
      } else {
        cursor = true
        square = false
        const step = Math.max(600, innerWidth * 0.78) * dt
        ui.move(speed(rx) * step, speed(ry) * step)
      }
    }
    const focused = ui.focus()
    const pointing = !look && !focused && !square && (cursor || !choices && !hop && !chess)
    const center = look && !focused && !square
    px = center ? innerWidth / 2 : ui.x
    py = center ? innerHeight / 2 : ui.y
    const overScene = !panel && !choices && (center || pointing && ui.hit() === canvas)
    if (!run && (heldBy !== undefined || overScene && !mapped)) {
      if (heldBy !== undefined || rx || ry || x || z || !hovering || center) pointer.move(px, py)
      hovering = true
    } else if (hovering) {
      pointer.leave()
      hovering = false
    }
    if (tapMenu && mapped && locked()) return unlock()
    if (tapMenu && heldBy === undefined) {
      if (rail && !games.counter && !train) games.command('options')
      else if (hop && games.has('levelsBack')) click('tool-levelsBack')
      else if (hop && games.has('pause')) click('tool-pause')
      else if (blaster && games.has('start')) click('tool-start')
      else settings()
      return
    }
    if (!panel && !games.counter) {
      if (simon && !gallery) {
        if (press(2)) document.querySelector<HTMLButtonElement>('.says-thumbs [aria-label=Delete]')?.click()
        if (press(3)) click('says-go')
      } else if (train) {
        if (press(2)) games.command('brake')
        if (press(3)) games.command('forward')
      } else if (!choices && rail) {
        if (press(2)) games.command('doors')
        if (press(3)) games.command('pilot')
        if (press(6) || mapped && press(24)) games.command('horn')
        if (press(7) && look || mapped && press(25)) games.command('view')
        if (press(10)) games.command('jump')
      } else if (!choices && stage) {
        if (press(2)) click('mix')
        if (press(3)) click(mode === 'dino' ? 'dino-sound' : 'tray-names')
      } else if (chess && !choices && press(2)) click('tool-settings')
      else if (chess && !choices && press(3)) click('tool-undo')
      else if (blaster && !choices && press(3)) click('tool-auto')
    }
    const drag = !choices && !hop && !(look && rail) && press(7)
    if (heldBy === undefined && (press(0) || drag)) {
      const arrow = hop && !choices && pointing && ui.hit()?.closest('button')?.id
      if (arrow === 'tool-left' || arrow === 'tool-right') {
        heldBy = 0
        run = arrow === 'tool-left' ? -1 : 1
      } else if (!drag && ui.activate(pointing)) {
        if (!choices) ui.mark()
      } else if (choices && !pointing) ui.navigate(0, 0, 0, !panel && !simon)
      else if (choices) return
      else if (hop) games.command('jump')
      else if (rail && look) games.command('aim')
      else if (chess && !pointing) games.chessKey('Space')
      else if (overScene) {
        heldBy = drag ? 7 : 0
        pointer.down(px, py)
      }
    }
    if (run) motion.x = run

    ui.draw(dialog ? 'B Back' : tip, pointing, heldBy !== undefined, center, mapped)
  }
  return { frame, locked, showGuide, get reading() { return guide.open } }
}
