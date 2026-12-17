import { devRequest, requiresPhase, warning, requestPermission } from './launcher-settings'
import * as T from 'three'
import { targets } from './targets.mjs'
import { dashboardAddress } from './social/transport.mjs'
import { shape } from './shape'
import { createPortrait } from './characters'
import type { Mode, Player } from './arcade/common'

import { konami } from './arcade/simon-rules.mjs'
import { albumView, castNames, castKeys } from './album'
import { deluxe, deluxeFigure } from './characters/deluxe'
import { packFlags, selectedPacks } from './characters/lineup.mjs'
import { lobby } from './social/lobby'
import type { Link } from './social/link'
import type { profiles } from './social/saves.mjs'

type Cast = { id: string }[]

// Render the game's own meshes once. A cover never starts a voice, downloads
// artwork, or changes a placement in the live scene.
function cover(canvas: HTMLCanvasElement, renderer: T.WebGLRenderer, players: Cast, oc = false) {
  const scene = new T.Scene()
  scene.background = new T.Color(oc ? '#bd9aff' : '#65c7ff')
  const camera = new T.OrthographicCamera(-1.19, 1.19, 0.93, -0.022, 0.01, 8)
  camera.position.z = 2
  const sun = new T.DirectionalLight('#fff4dc', 2.15)
  sun.position.set(-3, 6, 4)
  scene.add(sun, new T.HemisphereLight('#fffaff', '#ffedd7', 2.15))
  for (const s of [-1, 1]) {
    for (let j = -1; j <= 1; j++)
      shape(scene, 'white', s * 0.81 + j * 0.19, 0.778, -0.71, 0.186, j ? 0.077 : 0.118, 0.08)
    shape(scene, '#77d259', s * 0.79, -0.16, -0.89, 0.91, 0.69, 0.56)
    shape(scene, '#4fc255', s * 1.2, 0.31, -0.58, 0.26, 0.37, 0.31)
  }
  shape(scene, '#b5ed63', 0, -0.41, -0.65, 1.96, 0.67, 0.43)
  const indexes = oc ? [3, 2, 17, 44, 8] : players.length === 3 ? [1, 0, 2] : [5, 13, 0, 17, 4]
  indexes.forEach((i, j) => {
    const offset = j - (indexes.length - 1) / 2
    const rig = oc ? deluxeFigure(deluxe![i], false) : null
    rig?.animate(0.1, 0, true)
    const body =
      rig?.root ?? createPortrait(players[i].id, [0.2, 0.3, 0.07, 0.8, 0.35][j], players.length > 3)
    body.position.set(
      offset * 0.436,
      -0.027 - 0.03 * Math.abs(offset),
      -Math.abs(offset) * 0.19 + 0.26,
    )
    body.rotation.set(0, -0.135 * offset, offset * -0.085)
    body.scale.setScalar(1.16 - 0.061 * Math.abs(offset))
    scene.add(body)
  })
  renderer.render(scene, camera)
  canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height)
}

export function library(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  players: Cast,
  reset: () => void,
  prepare: (mode: Mode, night: boolean) => Promise<void>,
  start: (mode: Mode, hero: Player, mask: number, night: boolean) => void,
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
  const devSite =
    full &&
    !__ITCH__ &&
    (localDev ||
      ['staging.sprunkivr.org', 'dev.sprunkivr.org', 'local.sprunkivr.org'].includes(
        location.hostname,
      ) ||
      (location.hostname === '192.168.0.250' && location.port === '4443'))
  let open = single || new URLSearchParams(location.search).get('game') !== 'vanilla'
  const permissions = book.permissions
  const available = !full ? 1 : deluxe ? 7 : 3
  let allowed = full
    ? available &
      ((permissions.phase ? 1 : 0) |
        (permissions.dinoPhase ? 2 : 0) |
        (permissions.ocPhase ? 4 : 0))
    : 0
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
  let choose: { id: PickerMode; players: readonly Player[] } | undefined
  let selected: Mode = 'vanilla'
  const code = konami()
  const credits = byId('credits')
  const creditsPanel = byId('credits-panel') as HTMLDialogElement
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
  const equipped = () => selectedPacks(book.current.album, selectable())
  const playable = () => equipped() & allowed
  const names = (mask: number) =>
    castKeys
      .filter((k) => mask & packFlags[k])
      .map((k) => castNames[k])
      .join(' + ')
  const settingId = (key: string) =>
    key === 'sprunki' ? 'allow-phase2' : key === 'dino' ? 'allow-dino-phase2' : 'allow-oc-phase2'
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
  type GameRequest = { mode: Mode; hero: Player; mask: number; night: boolean }
  let invitation: GameRequest | undefined
  let pending: GameRequest | undefined
  const approved = () =>
    invitation ? (allowed & invitation.mask) === invitation.mask : !!playable()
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
  const ocCover = full && deluxe ? document.createElement('canvas') : null
  if (ocCover) {
    ocCover.width = thumbnail.width
    ocCover.height = thumbnail.height
    cover(ocCover, renderer, players, true)
  }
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
    mask = mode === 'vanilla'
      ? 1
      : mode === 'dino'
        ? 2
        : requiresPhase(mode)
          ? playable()
          : equipped(),
    night = (mode === 'vanilla' || mode === 'dino') && !!(allowed & mask),
  ) {
    if (!mask || ((night || requiresPhase(mode)) && (allowed & mask) !== mask)) return
    if (room.live && (mode === 'city' || mode === 'studio')) return
    unlock()
    const ticket = ++request
    section.setAttribute('aria-busy', 'true')
    try {
      await prepare(mode, night)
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
      pending = { mode, hero, mask, night }
      room.send({
        type: 'play',
        mode,
        hero: hero === 'oren' ? 'pinki' : hero === 'pinki' ? 'oren' : hero === 'E' ? 'J' : 'E',
        enabled: night,
        ...(requiresPhase(mode)
          ? { pack: mask === 3 ? 'mixed' : mask === 2 ? 'dino' : 'sprunki' }
          : {}),
      })
      showPeople()
      return
    }
    launch({ mode, hero, mask, night })
  }
  function confirmed() {
    if (pending) launch(pending)
  }
  function launch({ mode, hero, mask, night }: GameRequest) {
    if ((night || requiresPhase(mode)) && (allowed & mask) !== mask) return showPeople()
    leaveSettings()
    pending = undefined
    social = false
    invitation = undefined
    open = false
    choose = undefined
    challenge = editing = false
    selected = mode
    start(mode, hero, mask, night)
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
  function toggleControl(setting: number | 'multi') {
    if (!editing) return
    if (setting === 'multi') multiplayer = !multiplayer
    else allowed ^= setting
    saveWarning = !book.savePermissions(
      !!(allowed & 1),
      multiplayer,
      !!(allowed & 2),
      !!(allowed & 4),
    )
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
    if (!playable()) choose = undefined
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
    if (
      !ok ||
      (['dev.sprunkivr.org', 'staging.sprunkivr.org'].includes(location.hostname) && message)
    ) {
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
        requiresPhase(id) && !playable()
          ? 'Phase 2 required'
          : !single && 'subtitle' in game
            ? game.subtitle
            : '',
      locked: requiresPhase(id) && !playable(),
      picture: id,
      action() {
        if (!('players' in game)) play(id)
        else {
          choose = { id, players: game.players }
          if (requiresPhase(id) && !playable()) gate()
          else reflect()
        }
      },
    }
  }
  function items(): Item[] {
    if (settings === 'options')
      return [
        {
          id: 'settings-phase',
          label:
            'Phase 2 gore  •  ' +
            (allowed === available ? 'All packs' : allowed ? names(allowed) : 'Off'),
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
        ...castKeys
          .filter((k) => available & packFlags[k])
          .map((k) => ({
            id: settingId(k),
            label: castNames[k] + ' · Phase 2 gore  •  ' + (allowed & packFlags[k] ? 'On' : 'Off'),
            lit: !!(allowed & packFlags[k]),
            action: () => toggleControl(packFlags[k]),
          })),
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
      return players.map((hero) => ({
        id: 'hero-' + hero,
        label: id === 'simon' ? hero[0].toUpperCase() + hero.slice(1) : 'Play as ' + hero,
        picture: hero,
        action: () => play(id, hero),
      }))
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
        ...(full ? [entry('simon')] : []),
        ...(full
          ? [
              {
                id: 'cards',
                label:
                  'Cards & packs  ·  ' +
                  (equipped() === 7 ? 'All three' : names(equipped())) +
                  '  ›',
                action: showCards,
              },
            ]
          : []),
      ]
    const list = [entry('vanilla')]
    if (full) list.push(entry('dino'))
    if (ocCover && !room.live)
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
              : 'Allow Phase 2 for at least one selected pack.',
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
      (focusSetting === 'phase' &&
        castKeys.some(
          (k) => settingId(k) === id && !!(packFlags[k] & (invitation?.mask ?? equipped())),
        )) ||
      (id === 'allow-multiplayer' && focusSetting === 'multi')
    )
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
      pill(
        470,
        13,
        260,
        104,
        social ? '#85edc1' : '#245589',
        byId('players').textContent!,
        40,
        social ? ink : 'white',
      )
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
            x += i * 594
            y = 282
            w = 570
            h = 591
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
            const step = 1188 / (ocCover && !room.live ? 3 : 2)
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
          const img =
            picture === 'vanilla'
              ? thumbnail
              : picture === 'oc-deluxe'
                ? ocCover
                : covers.get(picture)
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
    byId('players').textContent = room.live
      ? book.current.name + ' + ' + room.peer
      : 'Players · ' + book.current.name
    byId('players').setAttribute('aria-pressed', String(social))
    byId('social').hidden = !social
    album.panel.hidden = !cards
    shelf.hidden = social || cards
    if (social) people.render()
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
                  ? 'Choose your character'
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
    shelf.classList.toggle('trio', !!ocCover && !room.live && shelf.classList.contains('duet'))
    const focus = (document.activeElement as HTMLElement)?.id
    shelf.replaceChildren()
    // The browser's device dialog is available on screen before entering immersive VR.
    if (settings === 'options' && !renderer.xr.isPresenting) {
      shelf.append(output)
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
          tag.textContent =
            invitation || (equipped() & (equipped() - 1)) === 0
              ? 'Required for this game'
              : 'Allow at least one selected pack'
          b.append(tag)
        }
      }
      b.onclick = item.action
      if (item.picture) {
        if (item.picture === 'vanilla') b.append(thumbnail)
        else if (item.picture === 'oc-deluxe' && ocCover) b.append(ocCover)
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
    draw()
  }
  byId('games').onclick = () => games()
  byId('players').onclick = showPeople
  byId('regular').onclick = () => category(false)
  byId('other').onclick = () => category(true)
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
