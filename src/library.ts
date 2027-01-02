import { devRequest, requiresPhase, warning, requestPermission } from './launcher-settings'
import * as T from 'three'
import { targets } from './targets.mjs'
import { dashboardAddress, localAddress } from './social/transport.mjs'
import { renderCover } from './characters/cover'
import { preparePacks } from './characters/resources'
import { createPortrait } from './characters'
import type { Preparation, Opening } from './arcade'
import type { Mode, Player } from './arcade/common'

import { konami } from './arcade/simon-rules.mjs'
import { albumView, castNames, castKeys } from './album'
import { deluxe } from './characters/deluxe'
import { packFlags, selectedPacks } from './characters/lineup.mjs'
import { lobby } from './social/lobby'
import type { Link } from './social/link'
import type { profiles } from './social/saves.mjs'

type Cast = { id: string }[]

// Render the game's own meshes once. A cover never starts a voice, downloads
// artwork, or changes a placement in the live scene.
function cover(canvas: HTMLCanvasElement, renderer: T.WebGLRenderer, players: Cast) {
  const indexes = players.length === 3 ? [1, 0, 2] : [5, 13, 0, 17, 4]
  const bodies = indexes.map((i, j) =>
    createPortrait(players[i].id, [0.2, 0.3, 0.07, 0.8, 0.35][j], players.length > 3),
  )
  renderCover(renderer, bodies, '#65c7ff')
  canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height)
}

export function library(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  players: Cast,
  reset: () => void,
  prepare: (mode: Mode, night: boolean, mask: number, current: () => boolean) => Promise<Preparation | undefined>,
  start: (mode: Mode, hero: Player, mask: number, night: boolean, opening?: Opening) => void,
  enable: (mask: number) => void,
  book: ReturnType<typeof profiles>,
  room: Link,
  changeProfile: (i: number) => void,
  unlock: () => void,
) {
  const byId = (id: string) => document.getElementById(id)!
  const thumbnail = byId('thumbnail') as HTMLCanvasElement
  const single = __GAME__ !== 'all'
  if (single) {
    document.title = targets[__GAME__].name
    byId('regular').textContent = 'Home'
    byId('other').hidden = true
  }
  if (!single || __GAME__ === 'vanilla') cover(thumbnail, renderer, players)
  const section = byId('library')
  const shelf = byId('choices')
  const output = byId('output')
  const full = players.length > 3
  const localDev = __LOCAL_DEV__ && dashboardAddress(location.hostname)
  const preview = import.meta.env.SPRUNKI_FEATURE_PREVIEW === true
  const devSite =
    full &&
    !__ITCH__ &&
    (preview || localDev || (location.port === '4443' && localAddress(location.hostname)))
  let open = single || new URLSearchParams(location.search).get('game') !== 'vanilla'
  const permissions = book.permissions
  const available = !full ? 1 : deluxe ? 7 : 3
  let allowed = full && permissions.phase ? available : 0
  let other = false,
    multiplayer = !__ITCH__ && permissions.multiplayer,
    editing = false,
    fromPlayers = false,
    challenge = false,
    answer = '',
    error = false,
    x = 0,
    y = 0
  let settings: '' | 'options' | 'pin' | 'clear' = ''
  let fromSettings = false,
    focusSetting = '',
    settingsMessage = '',
    saveWarning = false
  let devEnabled = devSite,
    checking = false,
    openGallery = false,
    requestId = 0
  type PickerMode = Exclude<Mode, 'studio'>
  let career = false
  type Route = ReturnType<typeof import('./arcade/rail-route.mjs').readRoute>
  let choose: { id: PickerMode; players: readonly Player[]; route?: Route; fromBuilder?: boolean; notice?: string } | undefined
  let selected: Mode = 'vanilla'
  const code = konami()
  const credits = byId('credits')
  const creditsPanel = byId('credits-panel') as HTMLDialogElement
  if (__GAME__ === 'all' || __GAME__ === 'rail') {
    const sounds = document.createElement('a')
    sounds.href = './licences/rail.txt'
    sounds.target = '_blank'
    sounds.rel = 'noopener noreferrer'
    sounds.textContent = 'Sprunki Rail · Sound credits'
    creditsPanel.append(sounds)
  }
  credits.onclick = () => creditsPanel.showModal()
  const version = byId('version')
  if (__LOCAL_DEV__ && localDev) {
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = '/dev/game.css'
    document.head.append(css)
    if (location.hash === '#cheats')
      requestAnimationFrame(() => {
        if (atShelf()) showTools(true)
      })
  }
  const pad = byId('secret-pad')
  const drawer = byId('dev-drawer')
  function showTools(expand: boolean) {
    drawer.hidden = !expand
    version.textContent = expand ? 'Cheat tools ▾' : 'Cheat tools ▴'
    version.setAttribute('aria-expanded', String(expand))
  }
  const versionText = version.textContent
  function setDev(on: boolean) {
    devEnabled = on
    document.body.classList.toggle('dev-unlocked', on)
    version.classList.toggle('studio-link', on)
    showTools(false)
    if (on) version.setAttribute('aria-controls', drawer.id)
    else {
      version.textContent = versionText
      version.removeAttribute('aria-controls')
      version.removeAttribute('aria-expanded')
      document.dispatchEvent(new Event('sprunkivr:dev-off'))
    }
  }
  byId('dev-gallery').onclick = studio
  setDev(devEnabled)
  let social = false
  let cards = false
  const selectable = () => (room.live ? available & 3 : available)
  const equipped = (mode: Mode) => selectedPacks(book.current.album, selectable(), mode)
  const names = (mask: number) =>
    castKeys
      .filter((k) => mask & packFlags[k])
      .map((k) => castNames[k])
      .join(' + ')
  const album = albumView(book, reflect, () => {
    cards = false
    reflect()
  })
  function showCards() {
    cancelLoad()
    album.open()
    cards = true
    reflect()
  }
  type GameRequest = { mode: Mode; hero: Player; mask: number; night: boolean; opening?: Opening }
  let invitation: GameRequest | undefined
  let pending: GameRequest | undefined
  const approved = () => (invitation ? (allowed & invitation.mask) === invitation.mask : !!allowed)
  const people = lobby(
    book,
    room,
    changeProfile,
    reflect,
    () => category(false),
    unlock,
    () => !!pending,
    () => multiplayer,
    () => gate(true, 'multi'),
    studio,
  )
  function leaveSettings() {
    requestId++
    settings = settingsMessage = answer = ''
    checking = fromSettings = openGallery = false
  }
  function showPeople() {
    leaveSettings()
    cards = false
    if (invitation && room.live) room.send({ type: 'menu' })
    social = true
    choose = invitation = undefined
    challenge = editing = false
    reflect()
  }
  function roomChanged() {
    cancelLoad()
    invitation = pending = undefined
    if (!open) {
      open = true
      reset()
    }
    people.close()
    showPeople()
  }
  function follow(mode: Mode, hero: Player, night: boolean, mask: number) {
    cancelLoad()
    invitation = undefined
    challenge = editing = false
    cards = false
    social = false
    other = mode !== 'vanilla' && mode !== 'dino'
    if ((night || requiresPhase(mode)) && (allowed & mask) !== mask) {
      invitation = { mode, hero, mask, night }
      open = true
      gate()
    } else play(mode, hero, mask, night)
  }
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 900
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  )
  panel.renderOrder = 950
  scene.add(panel)
  const hasDeluxe = full && !!deluxe
  const covers = new Map<string, HTMLImageElement>()
  type Item = {
    id: string
    label: string
    action: () => void
    picture?: string
    subtitle?: string
    lit?: boolean
    locked?: boolean
  }
  let hits: { x: number; y: number; w: number; h: number; action: () => void }[] = []
  const ink = '#24314e'
  function pill(
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string,
    text = '',
    size = 44,
    fg = ink,
  ) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, Math.min(50, h * 0.4))
    ctx.fillStyle = bg
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.font = '700 ' + size + 'px Fredoka,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.fillText(text, x + w / 2, y + h * 0.51, w - 28)
  }
  let request = 0
  async function play(
    mode: Mode,
    hero: Player = 'E',
    mask = mode === 'vanilla' ? 1 : mode === 'dino' ? 2 : equipped(mode),
    night = (mode === 'vanilla' || mode === 'dino') && !!(allowed & mask),
  ) {
    if (!mask || ((night || requiresPhase(mode)) && (allowed & mask) !== mask)) return
    if (room.live && (mode === 'city' || mode === 'studio')) return
    unlock()
    const ticket = ++request
    const game: GameRequest = { mode, hero, mask, night }
    const route = mode === 'rail' && !room.live && !career ? choose?.route : undefined
    const careerMode = career && (!room.live || room.role === 'host')
    section.setAttribute('aria-busy', 'true')
    try {
      const cast = mode === 'studio' || mode === 'simon' || mode === 'chess' ? packFlags.sprunki : mask
      const current = () => ticket === request
      const [build] = await Promise.all([prepare(mode, night, mask, current), preparePacks(cast)])
      if (current() && build?.bakery)
        game.opening = { bakery: await build.bakery(current) }
      if (current() && build?.hop)
        game.opening = { hop: await build.hop(mask, hero, current) }
      if ((__GAME__ === 'all' || __GAME__ === 'rail') && current() && build?.rail && route) {
        const { runRoute } = await import('./arcade/rail-run')
        if (room.state !== 'idle') return
        game.opening = { route: (hero, parts) => runRoute(route, hero, parts) }
      } else if (current() && build?.rail)
        game.opening = { rail: await build.rail(book, room, mask, careerMode, current) }
      if (current() && build?.chess)
        game.opening = { chess: await build.chess(room, hero, current) }
    } catch (error) {
      if (ticket !== request) return
      if (room.live) room.send({ type: 'menu' })
      console.error(error)
      byId('prompt').textContent = 'Could not load game. Check your connection and reload.'
      byId('prompt').hidden = false
      return
    } finally {
      if (ticket === request) section.removeAttribute('aria-busy')
    }
    if (ticket !== request) return
    if (room.live && room.role === 'host') {
      // Stay in the lobby until the other player is through their own Phase 2 gate.
      pending = game
      room.send({
        type: 'play',
        mode,
        hero: hero === 'oren' ? 'pinki' : hero === 'pinki' ? 'oren' : hero === 'E' ? 'J' : 'E',
        enabled: night,
        ...(requiresPhase(mode) || mode === 'rail'
          ? { pack: mask === 3 ? 'mixed' : mask === 2 ? 'dino' : 'sprunki' }
          : {}),
      })
      showPeople()
      return
    }
    launch(game)
  }
  function confirmed() {
    if (pending) launch(pending)
  }
  function launch({ mode, hero, mask, night, opening }: GameRequest) {
    if ((night || requiresPhase(mode)) && (allowed & mask) !== mask) return showPeople()
    leaveSettings()
    pending = undefined
    social = false
    invitation = undefined
    open = false
    choose = undefined
    challenge = editing = false
    selected = mode
    start(mode, hero, mask, night, opening)
    reflect()
  }
  function category(alt: boolean) {
    cancelLoad()
    leaveSettings()
    cards = false
    if (pending) {
      pending = undefined
      room.send({ type: 'menu' })
    }
    if (room.state !== 'idle' && (!room.live || room.role === 'guest')) return showPeople()
    people.close()
    social = false
    other = alt
    choose = undefined
    challenge = editing = false
    reflect()
  }
  function cancelLoad() {
    request++
    section.removeAttribute('aria-busy')
  }
  function games(notify = true) {
    cancelLoad()
    // A declined invitation returns the host to the shelf they chose it from.
    const previous = pending?.mode ?? selected
    pending = invitation = undefined
    if (notify && room.live) room.send({ type: 'menu' })
    open = true
    reset()
    category(!single && previous !== 'vanilla' && previous !== 'dino')
  }
  function toggleControl(setting: 'phase' | 'multi') {
    if (!editing) return
    if (setting === 'multi') multiplayer = !multiplayer
    else allowed = allowed ? 0 : available
    saveWarning = !book.savePermissions(!!allowed, multiplayer)
    if (setting !== 'multi') {
      enable(allowed)
      return reflect()
    }
    if (!multiplayer && room.state !== 'idle') return room.leave()
    reflect()
  }
  function closeControls() {
    if (!editing) return
    editing = false
    if (invitation) {
      if (!approved()) return showPeople()
      return play(invitation.mode, invitation.hero, invitation.mask, invitation.night)
    }
    if (!allowed) choose = undefined
    if (fromPlayers) return showPeople()
    if (fromSettings) return showSettings()
    reflect()
  }
  function gate(players = false, focus = '') {
    cancelLoad()
    fromSettings = settings === 'options'
    settings = ''
    focusSetting = choose || invitation ? 'phase' : focus
    fromPlayers = players
    social = editing = false
    people.close()
    x = 8 + Math.floor(Math.random() * 10)
    y = 4 + Math.floor(Math.random() * 6)
    answer = ''
    error = false
    challenge = true
    reflect()
  }
  function showSettings(view: typeof settings = 'options', gallery = false) {
    if (room.state !== 'idle') return
    cancelLoad()
    leaveSettings()
    people.close()
    settings = view
    openGallery = gallery
    social = cards = editing = challenge = false
    choose = invitation = undefined
    reflect()
  }
  function back() {
    if (settings === 'options') return category(other)
    if (settings || fromSettings) return showSettings()
    if (fromPlayers || invitation) return showPeople()
    category(other)
  }
  async function checkPin() {
    if (__ITCH__) return
    const current = ++requestId
    checking = true
    const result = devRequest({ pin: answer })
    answer = ''
    reflect()
    const message = await result
    if (requestId !== current || settings !== 'pin') return
    checking = false
    if (message) {
      settingsMessage = message
      return reflect()
    }
    setDev(true)
    if (openGallery) return studio()
    showSettings()
  }
  async function clearData() {
    if (checking) return
    checking = true
    const current = ++requestId
    settingsMessage = 'Clearing game data…'
    reflect()
    const message = __ITCH__ ? '' : await devRequest({ logout: true })
    if (current !== requestId) return
    checking = false
    setDev(false)
    const ok = book.clearGameData()
    if (!ok || (preview && message)) {
      settingsMessage = !ok
        ? 'Some saves could not be cleared. Check browser storage.'
        : 'Preview sign-out unavailable. Reload to finish.'
      return reflect()
    }
    location.reload()
  }
  function input(digit: string) {
    if (settings === 'pin') {
      if (checking) return
      settingsMessage = ''
      answer = digit === 'Clear' ? '' : answer + digit
      if (answer.length === 5) return void checkPin()
      return reflect()
    }
    if (!challenge) return
    error = false
    if (digit === 'Clear') answer = ''
    else answer += digit
    if (answer.length >= 2) {
      if (Number(answer) === x + y) {
        challenge = false
        editing = true
      } else {
        answer = ''
        error = true
      }
    }
    reflect()
  }
  const atShelf = () =>
    open &&
    full &&
    !settings &&
    !social &&
    !cards &&
    !choose &&
    !challenge &&
    !editing &&
    room.state === 'idle'
  function studio() {
    if (__ITCH__ || room.state !== 'idle') return
    if (!devEnabled) return showSettings('pin', true)
    leaveSettings()
    people.close()
    pad.hidden = true
    void play('studio', 'oren')
  }
  function secret(key: string) {
    if (!section.hasAttribute('aria-busy') && atShelf() && code(key)) studio()
  }
  version.onclick = () => {
    if (!atShelf() || __ITCH__) return
    if (devEnabled) showTools(drawer.hidden)
    else pad.hidden = !pad.hidden
  }
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'b', 'a']) {
    const el = document.createElement('button')
    el.textContent =
      ({ ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' } as Record<string, string>)[
        key
      ] ?? key.toUpperCase()
    el.setAttribute('aria-label', key)
    el.onclick = () => secret(key)
    pad.append(el)
  }
  let stick = '',
    a = false,
    b = false
  function controllers(frame: XRFrame) {
    if (!atShelf()) return
    for (const input of frame.session.inputSources) {
      const pad = input.gamepad
      if (!pad || input.hand) continue
      if (input.handedness === 'left') {
        const dx = pad.axes[2] || 0,
          dy = pad.axes[3] || 0
        const direction =
          Math.max(Math.abs(dx), Math.abs(dy)) < 0.68
            ? ''
            : Math.abs(dx) > Math.abs(dy)
              ? dx > 0
                ? 'ArrowRight'
                : 'ArrowLeft'
              : dy > 0
                ? 'ArrowDown'
                : 'ArrowUp'
        if (direction && !stick) secret(direction)
        stick = direction
      } else if (input.handedness === 'right') {
        const nextA = !!pad.buttons[4]?.pressed,
          nextB = !!pad.buttons[5]?.pressed
        if (nextB && !b) secret('b')
        if (nextA && !a) secret('a')
        a = nextA
        b = nextB
      }
    }
  }
  window.addEventListener('keydown', (e) => {
    if (creditsPanel.open) return
    if (atShelf() && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === 'Escape' && !drawer.hidden) {
        showTools(false)
        version.focus()
      } else secret(e.key)
      return
    }
    if (open && social && people.editing && !e.metaKey && !e.ctrlKey) {
      if (people.editing === 'join' && document.querySelector('#social form') && e.key !== 'Escape') return
      if (e.key === 'Enter' || e.key === 'Backspace') e.preventDefault()
      if (!e.repeat) people.key(e.key)
      return
    }
    if (!open || e.repeat) return
    if (e.key === 'Escape' && (settings || challenge || editing)) return back()
    if (!challenge && settings !== 'pin') return
    if (/^\d$/.test(e.key)) input(e.key)
    if (e.key === 'Backspace') input('Clear')
  })
  function entry(id: PickerMode): Item {
    const game = targets[id]
    return {
      id,
      label: game.name,
      subtitle:
        requiresPhase(id) && !allowed
          ? 'Phase 2 required'
          : !single && 'subtitle' in game
            ? game.subtitle
            : '',
      locked: requiresPhase(id) && !allowed,
      picture: id,
      action() {
        if (!('players' in game)) play(id)
        else {
          career = false
          choose = { id, players: game.players }
          if (requiresPhase(id) && !allowed) gate()
          else reflect()
        }
      },
    }
  }
  function selectRail(value: boolean) {
    career = value
    if (choose) choose.route = choose.notice = undefined
    reflect()
  }
  async function loadRoute(source: File | string) {
    const menu = choose
    if (!menu || menu.id !== 'rail' || room.state !== 'idle') return
    if (__GAME__ !== 'all' && __GAME__ !== 'rail') return
    try {
      const { readRoute, routeBytes } = await import('./arcade/rail-route.mjs')
      if (source instanceof File && source.size > routeBytes) throw Error('Choose a route under 1 MiB.')
      const route = readRoute(typeof source === 'string' ? source : await source.text())
      if (menu !== choose || room.state !== 'idle') return
      menu.route = route
      menu.fromBuilder = typeof source === 'string'
      menu.notice = undefined
      career = false
    } catch (error) {
      if (menu !== choose) return
      menu.notice = error instanceof Error ? error.message : 'Could not open route.'
    }
    reflect()
  }
  function items(): Item[] {
    if (settings === 'options')
      return [
        {
          id: 'settings-phase',
          label: 'Phase 2 gore  •  ' + (allowed ? 'On' : 'Off'),
          lit: !!allowed,
          action: () => gate(false, 'phase'),
        },
        ...(__ITCH__
          ? []
          : [
              {
                id: 'settings-multi',
                label: 'Multiplayer  •  ' + (multiplayer ? 'On' : 'Off'),
                lit: multiplayer,
                action: () => gate(false, 'multi'),
              },
              {
                id: 'settings-dev',
                label: 'Cheat tools  •  ' + (devEnabled ? 'On' : 'Off'),
                lit: devEnabled,
                action() {
                  if (!devEnabled) return showSettings('pin')
                  setDev(false)
                  reflect()
                },
              },
            ]),
        {
          id: 'settings-clear',
          label: __ITCH__ ? 'Clear this game’s saves' : 'Clear all game cookies',
          action: () => showSettings('clear'),
        },
        { id: 'settings-back', label: 'Back to games', action: back },
      ]
    if (settings === 'clear')
      return [
        { id: 'settings-cancel', label: 'Keep my saves', action: back },
        { id: 'settings-confirm', label: 'Delete all game data', action: clearData },
      ]
    if (challenge || settings === 'pin')
      return ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Back', '0', 'Clear'].map((d) => ({
        id: 'key-' + d,
        label: d,
        action: () => (d === 'Back' ? back() : input(d)),
      }))
    if (editing)
      return [
        {
          id: 'allow-phase2',
          label: 'Phase 2 gore · All packs  •  ' + (allowed ? 'On' : 'Off'),
          lit: !!allowed,
          action: () => toggleControl('phase'),
        },
        ...(__ITCH__
          ? []
          : [
              {
                id: 'allow-multiplayer',
                label: 'Multiplayer  •  ' + (multiplayer ? 'On' : 'Off'),
                lit: multiplayer,
                action: () => toggleControl('multi'),
              },
            ]),
        { id: 'parent-done', label: 'Close', action: closeControls },
      ]
    if (choose) {
      const { id, players } = choose
      const heroes: Item[] = players.map((hero) => ({
        id: 'hero-' + hero,
        label: id === 'simon' ? hero[0].toUpperCase() + hero.slice(1) : 'Play as ' + hero,
        picture: hero,
        action: () => play(id, hero),
      }))
      // The builder already selected a train and a journey. Only ask who is playing.
      if (id !== 'rail' || choose.fromBuilder) return heroes
      return [
        { id: 'rail-career', label: 'Career', lit: career, action: () => selectRail(true) },
        { id: 'rail-free', label: 'Free Play', lit: !career && !choose.route, action: () => selectRail(false) },
        ...heroes,
      ]
    }
    if (__GAME__ !== 'all') {
      const item = entry(__GAME__)
      if (__GAME__ === 'bakery') {
        item.picture = undefined
        item.label = 'Play ' + item.label
      }
      return [
        item,
        { id: 'phase', label: 'Parental Controls', lit: !!allowed, action: () => gate() },
        { id: 'cards', label: '★  My cards', action: showCards },
      ]
    }
    if (other)
      return [
        entry('blaster'),
        entry('hop'),
        ...(room.live ? [] : [entry('city')]),
        entry('rail'),
        ...(full ? [entry('simon')] : []),
        entry('chess'),
        ...(full
          ? [
              {
                id: 'cards',
                label: 'Cards & packs  ›',
                action: showCards,
              },
            ]
          : []),
      ]
    const list = [entry('vanilla')]
    if (full) list.push(entry('dino'))
    if (hasDeluxe && !room.live)
      list.push({
        id: 'oc-deluxe',
        label: 'OC Deluxe',
        picture: 'oc-deluxe',
        action: () => {
          if (!room.live) play('vanilla', 'E', 4)
        },
      })
    if (full)
      list.push({
        id: 'phase',
        label: 'Parental Controls',
        lit: !!allowed || multiplayer,
        action: () => gate(false, 'phase'),
      })
    if (full) list.push({ id: 'cards', label: '★  My cards', action: showCards })
    return list
  }
  function instructions() {
    if (settings === 'pin') return [settingsMessage || 'Enter the five-digit Cheat tools code.']
    if (settings === 'clear')
      return [
        settingsMessage ||
          'This erases all three profiles, progress, cupcakes, settings and word history on this browser. It cannot be undone.',
      ]
    if (settings)
      return [
        saveWarning
          ? 'Cookies are blocked. Changes may be temporary.'
          : 'Parental controls apply to all three players on this browser.',
      ]
    if (challenge) {
      if (focusSetting === 'phase' && (choose || invitation)) return [warning, requestPermission]
      if (focusSetting === 'phase')
        return [
          'Phase 2 contains gore that may be unsuitable for children.',
          'Ask a grown-up to solve the sum to change parental controls.',
        ]
      return [
        focusSetting === 'multi'
          ? 'Ask a grown-up to solve the sum to change multiplayer.'
          : 'Ask a grown-up to solve the sum for parental controls.',
      ]
    }
    if (editing) {
      if (saveWarning) return ['Cookies are blocked. Changes only apply until you reload.']
      if (choose || invitation)
        return [
          approved()
            ? 'Phase 2 is on. Tap Close to continue.'
            : invitation
              ? 'The host needs Phase 2 for ' + names(invitation.mask) + '.'
              : 'Turn on Phase 2 to play.',
        ]
      if (focusSetting === 'multi')
        return ['Multiplayer changes apply immediately to all three players.']
      return [
        'Phase 2 includes gore, scary images and sounds. Changes apply to all players on this browser.',
      ]
    }
    return []
  }
  function required(id: string) {
    return (
      (focusSetting === 'phase' && id === 'allow-phase2') ||
      (id === 'allow-multiplayer' && focusSetting === 'multi')
    )
  }
  // Share one profile badge between the browser and the in-world shelf.
  const badge = byId('player-badge') as HTMLCanvasElement
  function playerTab() {
    const name = book.current.name
    const action = room.live ? (room.role === 'host' ? 'Host' : 'Guest')
      : __ITCH__ ? 'Players' : 'Play together'
    byId('player-action').textContent = action
    byId('players').setAttribute('aria-label', action + ' · ' + name +
      (__ITCH__ ? ' · Profiles' : ' · Multiplayer and profiles'))
    const b = badge.getContext('2d')!
    b.clearRect(0, 0, badge.width, badge.height)
    b.lineWidth = 7
    b.strokeStyle = ink
    function person(x: number, y: number, colour: string) {
      b.fillStyle = colour
      b.beginPath()
      b.roundRect(x - 46, y + 39, 92, 50, [39, 39, 11, 11])
      b.fill()
      b.stroke()
      b.beginPath()
      b.arc(x, y, 31, 0, Math.PI * 2)
      b.fill()
      b.stroke()
    }
    if (!__ITCH__) person(127, 36, '#73eae2')
    person(__ITCH__ ? 90 : 56, 57, '#ffe266')
    b.fillStyle = ink
    b.font = '700 49px Fredoka, sans-serif'
    b.textBaseline = 'middle'
    b.textAlign = 'center'
    b.fillText(name, __ITCH__ ? 90 : 56, 57)
  }
  function draw() {
    hits = []
    ctx.clearRect(0, 0, 1200, 900)
    // Crop to a narrow strip during play, keeping the timer gap transparent.
    const height = open ? 900 : 80
    texture.repeat.y = height / 900
    texture.offset.y = 1 - texture.repeat.y
    if (open) {
      panel.position.set(0, 2.1, -1.48)
      panel.rotation.x = -0.32
      panel.scale.set(2.13, 1.598, 1)
      for (const alt of single ? [false] : [false, true]) {
        const x = alt ? 745 : 13
        const tabWidth = alt && !byId('settings').hidden ? 329 : 442
        pill(
          x,
          13,
          tabWidth,
          104,
          !social && alt === other ? '#ffe266' : '#7055db',
          byId(alt ? 'other' : 'regular').textContent!,
          43,
          !social && alt === other ? ink : 'white',
        )
        hits.push({ x, y: 13, w: tabWidth, h: 104, action: () => category(alt) })
      }
      pill(470, 13, 260, 104, social ? '#85edc1' : '#245589')
      ctx.drawImage(badge, 485, 27, 90, 76)
      const lines = byId('player-action').textContent!.split(' ')
      ctx.fillStyle = social ? ink : 'white'
      ctx.font = '700 38px Fredoka,sans-serif'
      lines.forEach((line, i) => ctx.fillText(line, 644, 65 + (i - (lines.length - 1) / 2) * 39, 147))
      hits.push({ x: 470, y: 13, w: 260, h: 104, action: showPeople })
      if (!byId('settings').hidden) {
        pill(1087, 13, 100, 104, settings ? '#ffe266' : '#fffdf5', '⚙', 66)
        hits.push({ x: 1087, y: 13, w: 100, h: 104, action: toggleSettings })
      }
      if (cards) {
        album.paint(allowed, selectable(), room.live)
        ctx.drawImage(album.sheet, 0, 144)
        for (const target of album.targets) hits.push({ ...target, y: target.y + 144 })
      } else if (social) {
        for (const { x, y, w, h, label, bg, action, size } of people.cards()) {
          pill(x, y + 144, w, h, bg, label, size)
          if (action) hits.push({ x, y: y + 144, w, h, action })
        }
      } else {
        if (choose || challenge || editing || settings) {
          const lines = instructions()
          if (lines.length) {
            pill(16, 130, 1168, 134, '#fffdf5')
            ctx.font = '700 30px Fredoka,sans-serif'
            lines.forEach((line, i) => ctx.fillText(line, 600, 151 + i * 32, 1110))
          }
          pill(
            252,
            lines.length ? 205 : 151,
            696,
            lines.length ? 56 : 94,
            '#ffe689',
            byId('prompt').textContent!,
            42,
          )
        }
        const actions = items()
        actions.forEach(({ id, label, picture, action, lit, locked }, i) => {
          let x = 18,
            y = 150,
            w = 1164,
            h = full ? 585 : 705
          if (challenge || settings === 'pin') {
            x += (i % 3) * 396
            y = 276 + Math.floor(i / 3) * 151
            w = 372
            h = 128
          } else if (settings) {
            y = 284 + i * 119
            h = 102
          } else if (editing) {
            const step = 600 / actions.length
            y = 278 + i * step
            h = step - 15
          } else if (choose) {
            const rail = choose.id === 'rail'
            x += (i % 2) * 594
            y = rail && picture ? 413 : 282
            w = 570
            h = rail ? (picture ? 460 : 107) : 591
          } else if (single) {
            if (i === 0) h = 560
            else {
              y = 738
              x += (i - 1) * 594
              w = 570
              h = 130
            }
          } else if (id === 'cards') {
            y = 764
            h = 112
            if (!other) {
              x = 687
              w = 495
            } else if (devEnabled && atShelf()) {
              w = 570
              pill(612, y, w, h, '#85edc1', 'Simon Says · Cheat tools', 42)
              hits.push({ x: 612, y, w, h, action: studio })
            }
          } else if (other) {
            const count = actions.filter((item) => item.picture).length
            const step = 1188 / count
            x += i * step
            y = 162
            w = step - 24
            h = 564
          } else if (full && picture) {
            const step = 1188 / (hasDeluxe && !room.live ? 3 : 2)
            x += i * step
            w = step - 24
          } else if (i) {
            w = 643
            y = 764
            h = 112
          }
          if (picture && !credits.hidden) h -= 28
          hits.push({ x, y, w, h, action })
          pill(
            x,
            y,
            w,
            h,
            id === 'cards' || (required(id) && !lit) ? '#ffdf55' : lit ? '#84edbf' : '#fffdf5',
            picture
              ? ''
              : required(id) && !lit
                ? '➜  ' + label + (choose || invitation ? '  ·  Required' : '')
                : label,
            52,
          )
          if (!picture) return
          const img = picture === 'vanilla' ? thumbnail : covers.get(picture)
          const ih = h - 145
          if (img && (img instanceof HTMLCanvasElement || img.naturalWidth)) {
            const width = img instanceof HTMLCanvasElement ? img.width : img.naturalWidth
            const height = img instanceof HTMLCanvasElement ? img.height : img.naturalHeight
            const s = Math.min((w - 36) / width, ih / height)
            ctx.drawImage(
              img,
              x + (w - width * s) / 2,
              y + 18 + (ih - height * s) / 2,
              width * s,
              height * s,
            )
          }
          if (locked) pill(x + 12, y + 18, w - 24, 69, '#ffe3af', 'Phase 2 required', 33)
          pill(x + 22, y + h - 110, w - 44, 88, '#ffe266', label, 48)
        })
        if (!credits.hidden) {
          const credit = byId('attribution').textContent!
          const y = full ? 736 : 860
          ctx.font = '600 30px Fredoka,sans-serif'
          ctx.lineWidth = 6
          ctx.strokeStyle = ink
          ctx.strokeText(credit, 600, y)
          ctx.fillStyle = 'white'
          ctx.fillText(credit, 600, y)
        }
      }
    } else {
      panel.position.set(0, 3.04, -2.67)
      panel.rotation.x = 0
      const dino = selected === 'dino'
      const music = selected === 'vanilla' || dino
      const width = music ? 4.7 : 3.75
      panel.scale.set(width, 0.25, 1)
      function tool(x: number, label: string, action: () => void, lit = false) {
        const w = music ? 130 : 148
        const left = 600 + (x * 1200) / width - w / 2
        pill(left, 7, w, 66, lit ? '#ffe266' : '#fffdf5', label, 29)
        hits.push({ x: left, y: 0, w, h: 80, action })
      }
      tool(-0.92, 'Games', games, true)
      if (music) {
        if (dino) tool(-2.04, '↻ ' + book.current.sound, () => byId('dino-sound').click(), true)
        tool(dino ? -1.48 : -1.44, 'Shuffle', () => byId('mix').click())
        tool(0.92, 'Clear', () => byId('clear').click())
        tool(2.04, 'Names', () => byId('tray-names').click(), book.current.trayNames)
      }
      tool(
        music ? (dino ? 1.5 : 1.44) : 0.92,
        byId('sound').title,
        () => byId('sound').click(),
        byId('sound').title === 'Unmute',
      )
    }
    texture.needsUpdate = true
    panel.updateMatrixWorld()
  }
  function toggleSettings() {
    if (settings) category(other)
    else showSettings()
  }
  byId('settings').onclick = toggleSettings
  function reflect() {
    byId('settings').hidden = !open || !full || room.state !== 'idle' || !!invitation
    byId('settings').setAttribute('aria-pressed', String(!!settings || fromSettings))
    version.hidden = __ITCH__ || (!atShelf() && full)
    credits.hidden = !!settings || social || cards || !!choose || challenge || editing
    if (devEnabled && !drawer.hidden) showTools(false)
    if (!atShelf()) {
      code('')
      pad.hidden = true
    }
    document.body.classList.toggle('picking', open)
    section.hidden = !open || renderer.xr.isPresenting
    panel.visible = renderer.xr.isPresenting
    byId('regular').setAttribute('aria-pressed', String(!settings && !social && !other))
    byId('other').setAttribute('aria-pressed', String(!settings && !social && other))
    playerTab()
    byId('players').setAttribute('aria-pressed', String(social))
    byId('social').hidden = !social
    album.panel.hidden = !cards
    shelf.hidden = social || cards
    if (social) people.render(renderer.xr.isPresenting)
    const prompt = byId('prompt')
    prompt.textContent =
      settings === 'pin'
        ? checking
          ? 'Checking…'
          : '●'.repeat(answer.length).padEnd(5, '○')
        : settings === 'clear'
          ? 'Clear all game data?'
          : settings
            ? 'Settings'
            : challenge
              ? (error ? 'Try again   ' : '') + x + ' + ' + y + ' = ' + answer.padEnd(2, '_')
              : editing
                ? 'Parental Controls'
                : choose
                  ? choose.notice ?? choose.route?.name ?? (choose.id === 'rail' && career ? 'Career · Valley Line' : 'Choose your character')
                  : ''
    prompt.hidden = !prompt.textContent
    const explain = byId('explain')
    const lines = instructions()
    explain.hidden = !lines.length
    explain.replaceChildren(
      ...lines.map((line, i) => {
        const row = document.createElement(i ? 'strong' : 'span')
        row.textContent = line
        return row
      }),
    )
    shelf.className =
      challenge || settings === 'pin'
        ? 'keypad'
        : settings
          ? 'parents settings-page'
          : editing
            ? 'parents'
            : choose
              ? 'heroes'
              : other
                ? 'collection'
                : 'regular'
    shelf.classList.toggle('single', single && !settings && !choose && !challenge && !editing)
    shelf.classList.toggle('paired', room.live)
    shelf.classList.toggle(
      'with-simon',
      !single && full && other && !settings && !choose && !challenge && !editing,
    )
    shelf.classList.toggle(
      'duet',
      !single && full && !other && !settings && !choose && !challenge && !editing,
    )
    shelf.classList.toggle('trio', hasDeluxe && !room.live && shelf.classList.contains('duet'))
    const focus = (document.activeElement as HTMLElement)?.id
    shelf.replaceChildren()
    // The browser's device dialog is available on screen before entering immersive VR.
    if (settings === 'options' && !renderer.xr.isPresenting) {
      const vr = document.createElement('button')
      vr.id = 'settings-vr'
      vr.textContent = 'VR'
      vr.onclick = () => byId('vr').click()
      shelf.append(output, vr)
      if (focus === vr.id) vr.focus()
      if (focus === output.id) output.focus()
      if (__LOCAL_DEV__ && localDev) {
        const tools = document.createElement('button')
        tools.id = 'dashboard'
        tools.textContent = 'Dev tools ↗'
        tools.onclick = () => window.open('/__dev/', '_blank', 'noopener,noreferrer')
        shelf.append(tools)
        if (focus === tools.id) tools.focus()
      }
    }
    for (const item of social || cards ? [] : items()) {
      const b = document.createElement('button')
      b.id = item.id
      if (item.locked) b.classList.add('phase-locked')
      if (required(item.id)) {
        b.classList.add('required-setting')
        if (choose || invitation) {
          const tag = document.createElement('small')
          tag.textContent = 'Required for this game'
          b.append(tag)
        }
      }
      b.onclick = item.action
      if (item.picture) {
        if (item.picture === 'vanilla') b.append(thumbnail)
        else {
          let img = covers.get(item.picture)
          if (!img) {
            img = new Image()
            img.alt = ''
            img.onload = draw
            img.src = './covers/' + item.picture + '.webp'
            covers.set(item.picture, img)
          }
          b.append(img)
        }
      }
      const text = document.createElement('span')
      text.textContent = item.label
      b.append(text)
      if (item.id === 'vanilla' || item.id === 'dino' || item.id === 'oc-deluxe') {
        const play = document.createElement('strong')
        play.textContent = '▶  Play'
        b.append(play)
      }
      if (item.subtitle) {
        const sub = document.createElement('small')
        sub.textContent = item.subtitle
        b.append(sub)
      }
      if (item.lit !== undefined) b.setAttribute('aria-pressed', String(item.lit))
      shelf.append(b)
      if (b.id === focus && !renderer.xr.isPresenting) b.focus()
    }
    if ((__GAME__ === 'all' || __GAME__ === 'rail') && choose?.id === 'rail' && !choose.fromBuilder && !settings && !challenge &&
        !editing && !renderer.xr.isPresenting && room.state === 'idle') {
      const button = document.createElement('button')
      button.id = 'rail-route'
      button.textContent = choose.route ? 'Change route' : 'Open route'
      button.setAttribute('aria-pressed', String(!!choose.route))
      button.onclick = () => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json,application/json'
        input.onchange = () => { if (input.files?.[0]) void loadRoute(input.files[0]) }
        input.click()
      }
      const editor = document.createElement('button')
      editor.id = 'rail-editor'
      editor.textContent = 'Route builder'
      editor.onclick = async () => {
        const menu = choose
        const { editRail } = await import('./arcade/rail-editor.mjs')
        if (menu && choose === menu && room.state === 'idle') editRail(book.current, menu.route, (route: Route) => {
          if (choose !== menu || room.state !== 'idle') return
          menu.route = route
          menu.notice = undefined
          career = false
          reflect()
        })
      }
      shelf.append(button, editor)
    }
    draw()
  }
  byId('games').onclick = () => games()
  byId('players').onclick = showPeople
  byId('regular').onclick = () => category(false)
  byId('other').onclick = () => category(true)
  // A PIN redirect can discard the original fragment. Accept the greeting
  // only from an explicitly configured builder in the tab that opened us.
  if ((__GAME__ === 'all' || __GAME__ === 'rail') && window.opener && import.meta.env.VITE_RAIL_BUILDER) {
    const builder = window.opener
    const origins = new Set<string>(import.meta.env.VITE_RAIL_BUILDER.split(','))
    let ready = ''
    const receive = (e: MessageEvent) => {
      if (e.source !== builder || !origins.has(e.origin) || !atShelf()) return
      if (e.data?.type === 'rail-route-hello') {
        ready = e.origin
        builder.postMessage({ type: 'rail-route-ready' }, ready)
        return
      }
      if (e.origin !== ready || e.data?.type !== 'rail-route' || typeof e.data.text !== 'string') return
      window.removeEventListener('message', receive)
      entry('rail').action()
      void loadRoute(e.data.text)
    }
    window.addEventListener('message', receive)
    setTimeout(() => window.removeEventListener('message', receive), 180000)
  }
  document.fonts.ready.then(draw)
  reflect()
  const ray = new T.Ray(),
    point = new T.Vector3(),
    inverse = new T.Matrix4()
  const local = new T.Plane(new T.Vector3(0, 0, 1), 0)
  function hit(r: T.Ray) {
    ray.copy(r).applyMatrix4(inverse.copy(panel.matrixWorld).invert())
    if (!ray.intersectPlane(local, point) || Math.abs(point.x) > 0.5 || Math.abs(point.y) > 0.5)
      return false
    return open || !!buttonAtPoint()
  }
  function buttonAtPoint() {
    const u = (point.x + 0.5) * 1200,
      v = (0.5 - point.y) * (open ? 900 : 80)
    return hits.find(({ x, y, w, h }) => u >= x && u < x + w && v >= y && v < y + h)
  }
  function select(r: T.Ray) {
    if (section.hasAttribute('aria-busy')) return true
    if (!hit(r)) return open
    buttonAtPoint()?.action()
    return true
  }
  return {
    follow,
    controllers,
    confirmed,
    roomChanged,
    remoteMenu: () => games(false),
    padBack() {
      if (!drawer.hidden) return showTools(false)
      if (social && people.editing) return people.key('Escape')
      if (editing) return closeControls()
      if (cards) return (document.getElementById('mix-done') ?? document.getElementById('album-back'))?.click()
      back()
    },
    get phaseAllowed() {
      return !!(allowed & 1)
    },
    clearGate() {
      challenge = editing = false
      invitation = undefined
    },
    reflect,
    draw,
    select,
    hit,
    get open() {
      return open
    },
    get depth() {
      return panel.position.z
    },
  }
}
