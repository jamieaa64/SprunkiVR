import * as T from 'three'
import { targets } from './targets.mjs'
import { localAddress } from './social/transport.mjs'
import { shape } from './shape'
import { createPortrait } from './characters'
import type { Mode, Player } from './arcade/common'

import { konami } from './arcade/commands.mjs'
import { albumView } from './album'
import { packNames } from './characters/packs.mjs'
import type { Pack } from './characters/resources'
import { lobby } from './social/lobby'
import type { Link } from './social/link'
import type { profiles } from './social/saves.mjs'

type Cast = { id: string }[]

// Render the game's own meshes once. A cover never starts a voice, downloads
// artwork, or changes a placement in the live scene.
function cover(canvas: HTMLCanvasElement, renderer: T.WebGLRenderer, players: Cast) {
  const scene = new T.Scene()
  scene.background = new T.Color('#65c7ff')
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
  const indexes = players.length === 3 ? [1, 0, 2] : [5, 13, 0, 17, 4]
  indexes.forEach((i, j) => {
    const offset = j - (indexes.length - 1) / 2
    const body = createPortrait(players[i].id, [0.2, 0.3, 0.07, 0.8, 0.35][j], players.length > 3)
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
  prepare: (mode: Mode) => Promise<void>,
  start: (mode: Mode, hero: Player, pack: Pack) => void,
  enable: (on: boolean) => void,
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
  const full = players.length > 3
  const localDev = __LOCAL_DEV__ && localAddress(location.hostname, location.port)
  const devSite =
    full &&
    !__ITCH__ &&
    (localDev ||
      ['staging.sprunkivr.org', 'dev.sprunkivr.org', 'local.sprunkivr.org'].includes(
        location.hostname,
      ) ||
      (location.hostname === '192.168.0.250' && location.port === '4443'))
  let open = single || new URLSearchParams(location.search).get('game') !== 'vanilla'
  let other = false,
    allowed = false,
    multiplayer = false,
    editing = false,
    fromPlayers = false,
    draftPhase = false,
    draftMulti = false,
    challenge = false,
    answer = '',
    error = false,
    x = 0,
    y = 0
  let choose: Mode | undefined
  let selected: Mode = 'vanilla'
  const code = konami()
  const version = byId('version')
  if (__LOCAL_DEV__ && localDev) {
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = '/dev/game.css'
    document.head.append(css)
    const tools = document.createElement('button')
    tools.id = 'dashboard'
    tools.textContent = 'Dev tools ↗'
    tools.onclick = () => window.open('/__dev/', '_blank', 'noopener,noreferrer')
    version.after(tools)
    const shortcut = document.createElement('button')
    shortcut.id = 'open-panel'
    shortcut.textContent = 'Dev dashboard ↗'
    shortcut.onclick = tools.onclick
    byId('dev-drawer').append(shortcut)
    if (location.hash === '#cheats')
      requestAnimationFrame(() => {
        if (atShelf()) showTools(true)
      })
  }
  const pad = byId('secret-pad')
  const drawer = byId('dev-drawer')
  document.body.classList.toggle('dev-unlocked', devSite)
  function showTools(expand: boolean) {
    drawer.hidden = !expand
    version.textContent = expand ? 'Cheat tools ▾' : 'Cheat tools ▴'
    version.setAttribute('aria-expanded', String(expand))
  }
  if (devSite) {
    version.classList.add('studio-link')
    version.setAttribute('aria-controls', drawer.id)
    byId('dev-gallery').onclick = studio
    showTools(false)
  }
  let social = false
  let cards = false
  const equipped = (): Pack => (book.current.album.pack === 'dino' ? 'dino' : 'sprunki')
  const album = albumView(book, reflect, () => {
    cards = false
    reflect()
  })
  function showCards() {
    album.open()
    cards = true
    reflect()
  }
  let invitation: { mode: Mode; hero: Player; pack: Pack } | undefined
  let pending: { mode: Mode; hero: Player } | undefined
  const people = lobby(
    book,
    room,
    changeProfile,
    reflect,
    () => category(false),
    unlock,
    () => !!pending,
    () => multiplayer,
    () => gate(true),
    studio,
  )
  function showPeople() {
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
  function follow(mode: Mode, hero: Player, night: boolean, pack: Pack) {
    cards = false
    social = false
    other = mode !== 'vanilla' && mode !== 'dino'
    if ((night || mode === 'blaster' || mode === 'hop') && !allowed) {
      invitation = { mode, hero, pack }
      open = true
      gate()
    } else play(mode, hero, pack)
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
  const covers = new Map<string, HTMLImageElement>()
  type Item = {
    id: string
    label: string
    action: () => void
    picture?: string
    subtitle?: string
    lit?: boolean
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
  async function play(mode: Mode, hero: Player = 'E', pack = equipped()) {
    if ((mode === 'hop' || mode === 'blaster') && !allowed) return
    if (room.live && (mode === 'city' || mode === 'studio')) return
    unlock()
    const ticket = ++request
    section.setAttribute('aria-busy', 'true')
    try {
      await prepare(mode)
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
      pending = { mode, hero }
      room.send({
        type: 'play',
        mode,
        hero: hero === 'oren' ? 'pinki' : hero === 'pinki' ? 'oren' : hero === 'E' ? 'J' : 'E',
        enabled: allowed && (mode === 'vanilla' || mode === 'dino'),
        ...(mode === 'hop' || mode === 'blaster' ? { pack } : {}),
      })
      showPeople()
      return
    }
    launch(mode, hero, pack)
  }
  function confirmed() {
    if (pending) launch(pending.mode, pending.hero)
  }
  function launch(mode: Mode, hero: Player, pack = equipped()) {
    pending = undefined
    social = false
    invitation = undefined
    open = false
    choose = undefined
    challenge = editing = false
    selected = mode
    start(mode, hero, pack)
    reflect()
  }
  function category(alt: boolean) {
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
  function saveControls() {
    if (!editing) return
    editing = false
    allowed = draftPhase
    multiplayer = draftMulti
    enable(allowed)
    if (!multiplayer && room.state !== 'idle') return room.leave()
    if (invitation) {
      if (!allowed) return showPeople()
      return play(invitation.mode, invitation.hero, invitation.pack)
    }
    if (!allowed) choose = undefined
    if (fromPlayers) return showPeople()
    reflect()
  }
  function gate(players = false) {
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
  function input(digit: string) {
    if (!challenge) return
    error = false
    if (digit === 'Clear') answer = ''
    else answer += digit
    if (answer.length >= 2) {
      if (Number(answer) === x + y) {
        challenge = false
        editing = true
        draftPhase = allowed
        draftMulti = multiplayer
      } else {
        answer = ''
        error = true
      }
    }
    reflect()
  }
  const atShelf = () =>
    open && full && !social && !cards && !choose && !challenge && !editing && room.state === 'idle'
  function studio() {
    if (__ITCH__ || room.state !== 'idle') return
    document.body.classList.add('dev-unlocked')
    people.close()
    pad.hidden = true
    void play('studio', 'oren')
  }
  function secret(key: string) {
    if (!section.hasAttribute('aria-busy') && atShelf() && code(key)) studio()
  }
  version.onclick = () => {
    if (!atShelf() || __ITCH__) return
    if (devSite) showTools(drawer.hidden)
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
    if (!open || !challenge || e.repeat) return
    if (/^\d$/.test(e.key)) input(e.key)
    if (e.key === 'Backspace') input('Clear')
    if (e.key === 'Escape') category(other)
  })
  function entry(id: Mode, label: string, subtitle: string): Item {
    return {
      id,
      label,
      subtitle,
      picture: id,
      action() {
        if (id === 'city' || id === 'vanilla' || id === 'dino') play(id)
        else {
          choose = id
          if ((id === 'blaster' || id === 'hop') && !allowed) gate()
          else reflect()
        }
      },
    }
  }
  function items(): Item[] {
    if (challenge)
      return ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Back', '0', 'Clear'].map((d) => ({
        id: 'key-' + d,
        label: d,
        action: () => (d === 'Back' ? (fromPlayers ? showPeople() : category(other)) : input(d)),
      }))
    if (editing)
      return [
        {
          id: 'allow-phase2',
          label: 'Phase 2 gore  •  ' + (draftPhase ? 'On' : 'Off'),
          lit: draftPhase,
          action() {
            draftPhase = !draftPhase
            reflect()
          },
        },
        ...(__ITCH__
          ? []
          : [
              {
                id: 'allow-multiplayer',
                label: 'Multiplayer  •  ' + (draftMulti ? 'On' : 'Off'),
                lit: draftMulti,
                action() {
                  draftMulti = !draftMulti
                  reflect()
                },
              },
            ]),
        {
          id: 'parent-done',
          label: room.live && !draftMulti ? 'Save & leave server' : 'Save & close',
          action: saveControls,
        },
      ]
    if (choose === 'simon')
      return (['oren', 'pinki'] as const).map((hero) => ({
        id: 'hero-' + hero,
        label: hero === 'oren' ? 'Oren' : 'Pinki',
        picture: hero,
        action: () => play('simon', hero),
      }))
    if (choose)
      return (['E', 'J'] as const).map((hero) => ({
        id: 'hero-' + hero,
        label: 'Play as ' + hero,
        picture: hero,
        action: () => play(choose!, hero),
      }))
    if (__GAME__ !== 'all') {
      const item = entry(__GAME__, targets[__GAME__].name, '')
      if (__GAME__ === 'bakery') {
        item.picture = undefined
        item.label = 'Play Bakery'
        item.action = () => play('bakery')
      }
      return [
        item,
        { id: 'phase', label: 'Parental Controls', lit: allowed, action: () => gate() },
        { id: 'cards', label: '★  My cards', action: showCards },
      ]
    }
    if (other)
      return [
        entry('blaster', 'Sprunki Blaster', 'Phase 2 • 5 waves'),
        entry('hop', 'Meadow Hop', '4 levels • Rescue'),
        ...(room.live ? [] : [entry('city', 'Sprunki City', 'Build & ride')]),
        ...(full ? [entry('simon', 'Simon Says', 'Type a trick')] : []),
        ...(full
          ? [
              {
                id: 'cards',
                label: 'Cards  ·  Using ' + packNames[equipped()] + '  ›',
                action: showCards,
              },
            ]
          : []),
      ]
    const list = [entry('vanilla', 'Vanilla Phase 1', '')]
    if (full) list.push(entry('dino', 'Dinosaur Jam', ''))
    if (full)
      list.push({
        id: 'phase',
        label: 'Parental Controls',
        lit: allowed || multiplayer,
        action: () => gate(),
      })
    if (full) list.push({ id: 'cards', label: '★  My cards', action: showCards })
    return list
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
        pill(
          x,
          13,
          442,
          104,
          !social && alt === other ? '#ffe266' : '#7055db',
          byId(alt ? 'other' : 'regular').textContent!,
          43,
          !social && alt === other ? ink : 'white',
        )
        hits.push({ x, y: 13, w: 442, h: 104, action: () => category(alt) })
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
      if (cards) {
        album.paint(allowed)
        ctx.drawImage(album.sheet, 0, 144)
        for (const target of album.targets) hits.push({ ...target, y: target.y + 144 })
      } else if (social) {
        for (const { x, y, w, h, label, bg, action, size } of people.cards()) {
          pill(x, y + 144, w, h, bg, label, size)
          if (action) hits.push({ x, y: y + 144, w, h, action })
        }
      } else {
        if (choose || challenge || editing)
          pill(
            16,
            148,
            1168,
            100,
            '#fffdf5',
            (challenge ? 'Parental Controls • ' : '') + byId('prompt').textContent!,
            47,
          )
        const actions = items()
        actions.forEach(({ id, label, picture, action, lit }, i) => {
          let x = 18,
            y = 150,
            w = 1164,
            h = full ? 585 : 705
          if (challenge) {
            x += (i % 3) * 396
            y = 276 + Math.floor(i / 3) * 151
            w = 372
            h = 128
          } else if (editing) {
            y = 280 + i * 187
            h = 155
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
            } else if (devSite && atShelf()) {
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
          } else if (full && i < 2) {
            x += i * 594
            w = 570
          } else if (i) {
            w = 643
            y = 764
            h = 112
          }
          hits.push({ x, y, w, h, action })
          pill(
            x,
            y,
            w,
            h,
            id === 'cards' ? '#ffdf55' : lit ? '#84edbf' : '#fffdf5',
            picture ? '' : label,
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
          pill(x + 22, y + h - 110, w - 44, 88, '#ffe266', label, 48)
        })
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
  function reflect() {
    version.hidden = __ITCH__ || (!atShelf() && full)
    if (__LOCAL_DEV__ && localDev) byId('dashboard').hidden = !atShelf()
    if (devSite && !drawer.hidden) showTools(false)
    if (!atShelf()) {
      code('')
      pad.hidden = true
    }
    document.body.classList.toggle('picking', open)
    section.hidden = !open || renderer.xr.isPresenting
    panel.visible = renderer.xr.isPresenting
    byId('regular').setAttribute('aria-pressed', String(!social && !other))
    byId('other').setAttribute('aria-pressed', String(!social && other))
    byId('players').textContent = room.live
      ? book.current.name + ' + ' + room.peer
      : 'Players · ' + book.current.name
    byId('players').setAttribute('aria-pressed', String(social))
    byId('social').hidden = !social
    album.panel.hidden = !cards
    shelf.hidden = social || cards
    if (social) people.render()
    const prompt = byId('prompt')
    prompt.textContent = challenge
      ? (error ? 'Try again   ' : '') + x + ' + ' + y + ' = ' + answer.padEnd(2, '_')
      : editing
        ? 'Parental Controls'
        : choose
          ? 'Choose your character'
          : ''
    prompt.hidden = !choose && !challenge && !editing
    const explain = byId('explain')
    explain.hidden = !challenge && !editing
    explain.textContent = editing
      ? 'Applies to all profiles until reload. Phase 2 includes scary images and sounds.'
      : (choose || invitation ? 'Phase 2 is off. ' : fromPlayers ? 'Multiplayer is off. ' : '') +
        'Ask a grown-up to solve the sum for Parental Controls.'
    shelf.className = challenge
      ? 'keypad'
      : editing
        ? 'parents'
        : choose
          ? 'heroes'
          : other
            ? 'collection'
            : 'regular'
    shelf.classList.toggle('single', single && !choose && !challenge && !editing)
    shelf.classList.toggle('paired', room.live)
    shelf.classList.toggle(
      'with-simon',
      !single && full && other && !choose && !challenge && !editing,
    )
    shelf.classList.toggle('duet', !single && full && !other && !choose && !challenge && !editing)
    const focus = (document.activeElement as HTMLElement)?.id
    shelf.replaceChildren()
    for (const item of social || cards ? [] : items()) {
      const b = document.createElement('button')
      b.id = item.id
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
      if (item.id === 'vanilla' || item.id === 'dino') {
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
      return allowed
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
