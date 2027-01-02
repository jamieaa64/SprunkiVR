import { castOffset } from './characters/lineup.mjs'
import { releaseGraphics } from './release-graphics'
import './style.css'
import codeLicence from '../LICENSE.txt?url'
import { fullscreen } from './fullscreen'
import * as T from 'three'
import { runtime, stageNear } from './runtime'
import { profiles } from './social/saves.mjs'
import { link, type Message } from './social/link'
import { sharedStage } from './social/stage'
import { Band } from './music'
import { audioOutput } from './audio-output'
import { meadow, stage } from './meadow'
import { visitorLight } from './cel'
import type { nightscape } from './nightscape'
import { home, place, toggle, field, stageOnly } from './mix.mjs'
import { tray } from './tray'
import { performer } from './performer'
import { finish, prepare } from './arcade/idle-work'
import { arcade, type Opening } from './arcade'
import { playSettings, type Mode, type Player } from './arcade/common'
import { black, cast } from './characters'
import { deluxe, type DeluxeCard } from './characters/deluxe'
import { spot, packId } from './characters/packs.mjs'
import { resources, gameCast, dinosaurModels } from './characters/resources'
import type { moonlight } from './moonlight'
import { soundModes } from './characters/dinosaurs.mjs'
import { synthCast } from './characters/catalog.mjs'
import { releaseMotion, type Velocity } from './physics.mjs'
import { visitors } from './visitors'
import { viewpoint } from './view'
import { library } from './library'
import { targets } from './targets.mjs'
import { desktopControls } from './gamepad'
import { tracking } from './tracking'
import { makeTimer } from './timer'

const element = (id: string) => document.getElementById(id)!
element('code-licence').setAttribute('href', codeLicence)
const hint = element('hint')
const dialog = document.querySelector('dialog')!
function show(title: string, text: string) {
  dialog.querySelector('h2')!.textContent = title
  element('info').textContent = text
  dialog.showModal()
}

async function start() {
  const mode = new URLSearchParams(location.search).get('quest')
  const simulator =
    __LOCAL_DEV__ && (mode === 'hands' || mode === 'controllers')
      ? (await import('./emulator')).emulate(mode)
      : null
  fullscreen(element('fullscreen'))
  const band = new Band()
  audioOutput(band)
  // The picker detaches its audio button while a game is open. Keep the
  // same audio chooser and permission handling available from play settings.
  const output = element('output')
  function openSetting(id: string) {
    if (id === 'output') output.click()
    else element(id).click()
  }
  const world = runtime(element('scene'))
  await band.prepare()
  const { scene, camera, renderer } = world
  const canvas = renderer.domElement
  const stageScene = new T.Scene()
  scene.add(stageScene)
  // The library shares the meadow, but none of the stage props or visitors.
  const daylight = meadow(scene)
  const stageBackground = scene.background
  const meadowFog = scene.fog!
  const stageFog = meadowFog.clone()
  let deck: ReturnType<typeof stage> | undefined
  const full = band.original
  const roster = full ? [...cast, black] : synthCast
  function makeCast(cards?: DeluxeCard[]) {
    const group = new T.Scene()
    stageScene.add(group)
    const players = (cards ?? roster).map((_, i) => performer(group, i, full, cards?.[i]))
    return { group, players, updateTray: tray(group, players), walkers: visitors(group, players) }
  }
  const standard = makeCast()
  let extra: ReturnType<typeof makeCast> | undefined
  let { players, updateTray, walkers } = standard
  let oc = false
  let dino = false,
    enabled = false,
    night = false
  const blackIndex = cast.length
  const blackAvailable = () => enabled
  const visible = (i: number) => i !== blackIndex || blackAvailable()
  if (full) players[blackIndex].label.remove()
  element('names').classList.toggle('full', full)
  let vanillaStage: typeof import('./nightscape') | undefined
  let dinosaurStage: typeof import('./moonlight') | undefined
  let dusk: ReturnType<typeof nightscape> | undefined
  let moon: ReturnType<typeof moonlight> | undefined
  function switchPhase(on: boolean) {
    if (on === night || (on && !blackAvailable())) return
    night = on
    if (on && dino) moon ??= dinosaurStage!.moonlight(stageScene, deck!.row, walkers.bank)
    if (on && !dino) dusk ??= vanillaStage!.nightscape(stageScene, deck!.row, walkers.bank)
    moon?.(on && dino)
    dusk?.show(on && !dino, walkers.bank)
    if (garden) garden.visible = dino && !on
    document.body.dataset.phase = on ? '2' : '1'
    visitorLight(on)
    walkers.lawn.visible = !on
    deck!.setNight(on)
    stageFog.color.set(on ? (dino ? '#372550' : '#640d2c') : '#d5f7ff')
    band.switchPhase(on)
  }
  // Keep each partially prepared cast for a later selection. Nothing
  // switches the active labels, saved mix or music bank until launch.
  function* prepareStage(deluxeMode: boolean) {
    if (!deck) {
      deck = stage(stageScene)
      yield
    }
    if (deluxeMode && deluxe) {
      if (!extra) {
        extra = makeCast(deluxe)
        extra.group.visible = false
        for (const player of extra.players) player.label.remove()
        bindLabels(extra.players)
        yield
      }
      yield* extra.walkers.opening
    } else yield* standard.walkers.opening
  }
  const view = viewpoint(world.player, camera)
  const timer = makeTimer(scene)
  const book = profiles(document, __ITCH__ ? __GAME__ : '')
  const room = link(scene, {
    change: () => menu.roomChanged(),
    connected() {
      if (!full) {
        room.leave('Multiplayer needs the complete character set')
        return
      }
      band.sync([])
      if (room.role === 'guest') {
        positions.fill(home)
        menu.clearGate()
        phaseSetting(false)
      }
    },
    ended() {
      shared.reset()
      loadProfile(book.active)
    },
    receive,
  })
  const games = arcade(scene, camera, renderer, {
    xr: renderer.xr,
    openSetting,
    book,
    room,
    band,
    sound: (start, end, duration) => band.chime(start, end, duration),
  })
  const menu = library(
    scene,
    renderer,
    players,
    () => {
      shared.reset()
      games.stop()
      if (camera.far !== 80) {
        camera.far = 80
        camera.updateProjectionMatrix()
      }
      band.releaseTracks()
      releaseGraphics(scene, ...players.flatMap((player) => player.releaseModels()))
      scene.background = stageBackground
      visitorLight(night)
      scene.fog = meadowFog
      cancel()
      if (oc) switchDeluxe(false)
      view.reset()
    },
    async (mode, canSwitch, mask, current) => {
      if (mode !== 'vanilla' && mode !== 'dino') return games.prepare(mode)
      await prepare(prepareStage(mask === 4 && !room.live), current)
      if (!current() || !canSwitch) return
      if ((__GAME__ === 'all' || __GAME__ === 'vanilla') && mode === 'vanilla')
        vanillaStage ??= await import('./nightscape')
      else if ((__GAME__ === 'all' || __GAME__ === 'dino') && mode === 'dino')
        dinosaurStage ??= await import('./moonlight')
    },
    begin,
    (mask) => phaseSetting(!!(mask & (oc ? 4 : dino ? 2 : 1))),
    book,
    room,
    loadProfile,
    () => band.unlock(),
  )
  function begin(mode: Mode, who: Player, mask: number, canSwitch: boolean, opening?: Opening) {
    band.unlock()
    if (room.live) {
      shared.reset()
      if (room.role === 'guest') room.send({ type: 'ready' })
    }
    const selection = mode === 'studio' ? 'sprunki' : targets[mode].pack
    if (mode === 'vanilla' || mode === 'dino') {
      setCast(mode === 'dino')
      switchDeluxe(mask === 4 && !room.live)
      phaseSetting(canSwitch)
    }
    const album = book.current.album
    const cast = opening?.hop?.pack ?? opening?.rail?.pack ?? (selection === 'equipped'
      ? gameCast(mask, room.live ? 0 : castOffset(album, mode), true)
      : resources(selection))
    const sky = games.select(mode, who, cast, opening, menu.phaseAllowed)
    visitorLight(night && !games.active)
    scene.background = sky ? new T.Color(sky) : stageBackground
    scene.fog = mode === 'rail' && sky ? new T.Fog(sky, 76, 165) : sky ? null : stageFog
    view.reset()
    layout()
  }
  // The local 45-slot pack owns a separate tray and walkers. The 20-slot
  // album, saved mixes and sharedStage always refer to the standard cast.
  const deluxeMix = new Map<number, number[]>()
  function switchDeluxe(on: boolean) {
    if (!deluxe || !extra || oc === on) return
    switchPhase(false)
    band.switchDeluxe(on)
    if (oc)
      deluxeMix.set(
        book.active,
        positions.map((p, i) => (i === blackIndex ? home : p)),
      )
    oc = on
    standard.group.visible = !oc
    extra.group.visible = oc
    const next = oc ? extra : standard
    players = next.players
    walkers = next.walkers
    updateTray = next.updateTray
    document.body.toggleAttribute('data-deluxe', oc)
    element('names').replaceChildren(...players.map((p) => p.label))
    restore()
    blackTile()
    layout()
  }
  let garden: T.Group | undefined
  function setCast(on: boolean) {
    if (!full || on === dino) return
    switchPhase(false)
    dino = on
    if (on) garden ??= dinosaurModels().dinosaurGarden(walkers.bank)
    if (garden) garden.visible = on
    hovered = home
    players.forEach((player, i) => {
      player.setDinosaur(on)
      walkers.actors[i + 3].name = player.name
    })
    blackTile()
    band.switchDinosaurs(on, book.current.sound)
    element('dino-sound').textContent = '↻ ' + book.current.sound
    if (room.live) positions.fill(home)
    else restore()
  }
  function blackTile() {
    if (blackAvailable()) element('names').append(players[blackIndex].label)
    else {
      players[blackIndex].label.remove()
      positions[blackIndex] = home
      switchPhase(false)
    }
  }
  function phaseSetting(on: boolean) {
    if (!full) return
    enabled = on
    blackTile()
    cancel()
    layout()
  }
  let positions: number[] = players.map(() => home)
  const shared = sharedStage(room, walkers, {
    positions: () => positions,
    set(next, elapsed) {
      positions = next
      refresh(elapsed)
    },
    local: () => drag?.player ?? home,
    root: targetRoot,
    enabled: blackAvailable,
    night: () => night,
    phase: switchPhase,
    elapsed: () => band.seconds,
    cancel: () => cancel(),
    shuffle: () => element('mix').click(),
    clear: () => element('clear').click(),
  })
  function receive(m: Message) {
    if (m.type === 'menu') {
      menu.remoteMenu()
      return
    }
    if (
      menu.open &&
      m.type === 'play' &&
      room.role === 'guest' &&
      ((m.mode === 'simon' && (m.hero === 'oren' || m.hero === 'pinki')) ||
        ((m.hero === 'J' || m.hero === 'E') &&
          (m.mode === 'chess' || m.mode === 'hop' || m.mode === 'blaster' || m.mode === 'rail' || m.mode === 'vanilla' || m.mode === 'dino')))
    ) {
      const mask = m.mode === 'dino' || m.pack === 'dino' ? 2 : m.pack === 'mixed' ? 3 : 1
      menu.follow(m.mode, m.hero, m.enabled === true, mask)
      return
    }
    if (m.type === 'ready' && room.role === 'host') {
      menu.confirmed()
      return
    }
    if (menu.open) return
    if (games.active) games.receive(m)
    else shared.receive(m)
  }
  function restore() {
    band.sync([])
    if (full) {
      positions = oc
        ? (deluxeMix.get(book.active)?.slice() ?? players.map(() => home))
        : [...(dino ? book.current.dinoMix : book.current.mix), home]
      positions.forEach((p, i) => {
        if (p !== field) return
        walkers.marker.position.set((((i * 7) % 17) - 8) * 0.28, 0, -4.7)
        walkers.drop(i)
      })
    }
    band.muted = book.current.muted
    soundIcon()
  }
  function loadProfile(i: number) {
    if (room.live) return
    games.select('vanilla', 'E')
    book.select(i)
    setCast(false)
    menu.clearGate()
    restore()
    phaseSetting(menu.phaseAllowed)
    layout()
  }
  let hovered = home
  const temp = new T.Vector3()

  function layout() {
    const xr = renderer.xr.isPresenting
    view.mode(xr)
    showTrayNames()
    menu.reflect()
    if (!xr) {
      camera.near = stageNear
      camera.aspect = innerWidth / innerHeight
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.337, 0.435 / camera.aspect)))
      camera.updateProjectionMatrix()
      renderer.setSize(innerWidth, innerHeight)
    }
    if (deck) deck.row.position.y = xr ? 1.41 : 1.06
    players.forEach(({ bench, label }, i) => {
      if (oc) {
        const row = Math.floor(i / 15)
        const col = (i % 15) - 7 + (row === 1 && !enabled ? (i < blackIndex ? 0.5 : -0.5) : 0)
        bench.scale.setScalar(xr ? 0.26 : 0.32)
        bench.position.set(
          col * (xr ? 0.167 : 0.225),
          xr ? 0.97 - row * 0.15 : 0.876 - row * 0.109,
          xr ? -1.58 + row * 0.23 : -1.72 + row * 0.366,
        )
        bench.rotation.y = -bench.position.x * (xr ? 0.38 : 0.16)
      } else if (full) {
        const near = i >= 10
        const column = near ? i - (blackAvailable() ? 14.5 : 14) : i - 4.5
        const scale = xr ? 0.384 : 0.478
        bench.scale.setScalar(scale)
        bench.position.set(
          column * (xr ? 0.245 : 0.335),
          xr ? (near ? 0.73 : 0.952) : near ? 0.664 : 0.827,
          xr ? (near ? -1.15 : -1.51) : near ? -0.96 : -1.51,
        )
        bench.rotation.y = -bench.position.x * (xr ? 0.38 : 0.16)
      } else {
        bench.position.set((i - 1) * (xr ? 0.64 : 0.79), xr ? 0.68 : 0.58, -1.27)
        bench.scale.setScalar(xr ? 0.79 : 1)
      }
      label.hidden = xr
    })
    scene.updateMatrixWorld()
    refresh()
    updateTimer(xr)
    if (!xr) labels()
  }
  function showTrayNames() {
    if (!book.current.trayNames) canvas.title = ''
    element('names').hidden = !book.current.trayNames
    element('tray-names').setAttribute('aria-pressed', String(book.current.trayNames))
  }
  element('tray-names').onclick = () => {
    book.toggleNames('trayNames')
    showTrayNames()
    if (book.current.trayNames && !renderer.xr.isPresenting) labels()
    menu.draw()
  }
  function phaseClue() {
    return night ? 'Meadow → Phase 1' : 'Stage → Phase 2'
  }
  function updateTimer(xr: boolean) {
    const target = drag?.player ?? hovered
    const special = target === blackIndex && blackAvailable()
    const clue =
      (special || book.current.trayNames) && xr && !games.active && !menu.open
        ? players[target]?.name
        : ''
    timer(
      band.seconds,
      band.running,
      xr,
      band.duration,
      clue,
      special ? phaseClue() : dino && clue ? spot[clue] : '',
      !menu.open && !games.finished && (!games.active || games.mode === 'blaster'),
    )
  }
  function base(index: number) {
    const slot = positions[index]
    return slot === home ? players[index].bench : deck!.pods[slot].pod
  }
  function refresh(elapsed?: number) {
    if (!deck) return
    // The tray keeps the current phase, including after Clear and Shuffle.
    const trigger = positions[blackIndex]
    if (blackAvailable() && trigger !== home) switchPhase(trigger !== field)
    walkers.sync(positions, renderer.xr.isPresenting)
    players.forEach(({ root, label, bench }, i) => {
      root.visible = bench.visible = visible(i)
      if (!visible(i)) return
      const active = positions[i] !== home
      label.setAttribute('aria-pressed', String(active))
      label.dataset.location = positions[i] === field ? 'meadow' : active ? 'stage' : 'tile'
      if (positions[i] === field || drag?.player === i || shared.held === i) return
      base(i).getWorldPosition(root.position)
      root.position.y += 0.031 * (active ? 1 : bench.scale.x)
      root.scale.setScalar(active ? 0.93 : bench.scale.x)
      root.rotation.y = -root.position.x * (renderer.xr.isPresenting ? 0.45 : 0.16)
    })
    updateTray(positions, night, home)
    deck.pods.forEach(({ trim, shade }, i) => {
      const occupant = positions.indexOf(i)
      shade.visible = occupant !== home
      trim.material.color.set(players[occupant]?.tileColor ?? (night ? '#ac506b' : '#71e3bf'))
      trim.material.emissive.set(night ? '#270d1a' : '#000000')
    })
    if (full && !room.live && !oc) book.mix(positions, dino)
    if (full && !oc && !games.active && !menu.open)
      positions.forEach((slot, i) => {
        if (slot >= 0) book.collect(packId(dino), i, i === blackIndex && night)
      })
    if (!games.active || menu.open) band.sync(menu.open ? [] : stageOnly(positions), elapsed)
    status()
  }
  let lastHint = ''
  let lastCount = -1,
    lastWaiting = -1,
    lastPhase = ''
  function status() {
    let count = 0,
      waiting = 0
    for (let i = 0; i < positions.length; i++)
      if (positions[i] >= 0) {
        count++
        if (band.waiting(i)) waiting++
      }
    const phase =
      hovered === blackIndex && blackAvailable()
        ? 'switch' + players[blackIndex].name + night
        : oc
          ? 'oc' + enabled + night + hovered + book.current.trayNames
          : dino
            ? 'dino' + (book.current.trayNames ? hovered : home) + enabled + night
            : night
              ? 'night'
              : enabled
                ? 'enabled'
                : 'day'
    if (
      count === lastCount &&
      waiting === lastWaiting &&
      phase === lastPhase &&
      hint.textContent === lastHint
    )
      return
    lastCount = count
    lastWaiting = waiting
    lastPhase = phase
    let message: string
    if (hovered === blackIndex && blackAvailable())
      message = players[blackIndex].name + ' · ' + phaseClue()
    else if (oc && book.current.trayNames && players[hovered]) message = players[hovered].name
    else if (dino && book.current.trayNames && hovered >= 0 && hovered < blackIndex)
      message = players[hovered].label.title + '\n' + spot[players[hovered].name]
    else if (night && !waiting)
      message =
        (count ? count + ' / 7 · ' : '') +
        'Drag ' +
        players[blackIndex].name +
        ' to the meadow for Phase 1'
    else if (count)
      message =
        count +
        ' / 7 on stage · ' +
        (waiting
          ? waiting + ' waiting for next loop'
          : count === 7
            ? 'Drag to replace'
            : 'Tap a performer to remove')
    else if (oc)
      message = 'OC Deluxe · ' + (enabled ? 'Add Black? for Phase 2' : 'Tap or drag to play')
    else if (dino)
      message = enabled ? 'Put Meteor on a + for zombies' : 'Tap a dinosaur or drag it to a +'
    else
      message = enabled
        ? 'Drag Mr Black to a + to start Phase 2'
        : 'Drag to a + for music or the meadow to roam'
    hint.classList.toggle('spot', message.includes('\n'))
    hint.textContent = lastHint = message
  }
  window.addEventListener('resize', () => {
    if (!renderer.xr.isPresenting) layout()
  })
  // DOM labels are anchored to each performer's home in the desktop view.
  function labels() {
    if (!book.current.trayNames) return
    players.forEach(({ bench, label }, i) => {
      temp.copy(bench.position)
      temp.z += full ? 0.082 : 0.32
      temp.project(camera)
      label.style.left = (1 + temp.x) * 50 + '%'
      label.style.top = (1 - temp.y) * 50 + (full ? 0.35 : 1) + '%'
      label.style.transform =
        dino && players[i].name.length > 14 ? 'translateX(-50%) scaleX(0.82)' : ''
    })
  }

  const raycaster = new T.Raycaster()
  const mouse = new T.Vector2()
  function mouseRay(e: PointerEvent) {
    return e.pointerType === 'mouse' && controls.locked()
      ? screenRay(innerWidth / 2, innerHeight / 2)
      : screenRay(e.clientX, e.clientY)
  }
  function screenRay(x: number, y: number) {
    mouse.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
    raycaster.setFromCamera(mouse, camera)
    return raycaster.ray
  }
  const tileBounds = new T.Box3(new T.Vector3(-0.285, 0, -0.17), new T.Vector3(0.285, 0.59, 0.17))
  const tileRay = new T.Ray()
  const inverse = new T.Matrix4()
  function hitPlayer(ray: T.Ray) {
    let best = Infinity,
      hit = home
    players.forEach(({ root }, i) => {
      if (!visible(i)) return
      // The selector has square corners. Use its local box so that a grab
      // just above the tile cannot steal a drop intended for the row.
      if (positions[i] === home) {
        root.updateWorldMatrix(true, false)
        inverse.copy(root.matrixWorld).invert()
        if (tileRay.copy(ray).applyMatrix4(inverse).intersectsBox(tileBounds)) {
          const distance = root.position.distanceTo(ray.origin)
          if (distance < best) {
            best = distance
            hit = i
          }
        }
        return
      }
      for (const height of [0.17, 0.42]) {
        temp.copy(root.position)
        temp.y += height * root.scale.y
        const dist = temp.distanceTo(ray.origin)
        if (dist < best && ray.distanceToPoint(temp) < 0.244 * root.scale.y) {
          best = dist
          hit = i
        }
      }
    })
    if (hit !== home) return hit
    const visitor = walkers.hit(ray)
    return visitor === home ? home : players.length + visitor
  }
  function targetRoot(i: number) {
    return i < players.length ? players[i].root : walkers.friends[i - players.length].root
  }
  function hitSlot(ray: T.Ray) {
    let best = 0.29,
      hit = home
    deck?.pods.forEach(({ pod }, i) => {
      pod.getWorldPosition(temp)
      temp.y += 0.1
      let dist = ray.distanceToPoint(temp)
      // An occupied spot also accepts a drop on the performer's face.
      if (positions.includes(i)) {
        temp.y += 0.31
        dist = Math.min(dist, ray.distanceToPoint(temp))
      }
      if (dist < best) {
        best = dist
        hit = i
      }
    })
    return hit
  }

  type Control = number | XRInputSource
  let drag:
    | {
        id: Control
        origin: T.Vector3
        depth: number
        motion: ReturnType<typeof releaseMotion>
        player: number
        direction: T.Vector3
        distance: number
        moved: boolean
        slot: number
      }
    | undefined
  if (!menu.open) finish(prepareStage(false))
  restore()
  if (menu.phaseAllowed) {
    // A direct Vanilla URL skips the picker's prepare step on reload.
    if (__GAME__ === 'all' && !menu.open) vanillaStage = await import('./nightscape')
    enabled = true
    blackTile()
  }
  layout()
  function grab(id: Control, ray: T.Ray) {
    if (drag) return
    if (renderer.xr.isPresenting ? menu.select(ray) : menu.open) return
    if (games.active) {
      band.unlock()
      games.point(id, ray, true)
      return
    }
    const player = hitPlayer(ray)
    if (player === home) return
    shared.take(player)
    if (player >= players.length) walkers.hold(player - players.length, true)
    else {
      if (positions[player] === field) walkers.hold(player + 3, true)
      band.unlock(player)
    }
    drag = {
      id,
      player,
      origin: ray.origin.clone(),
      depth: targetRoot(player).position.z,
      motion: releaseMotion(),
      direction: ray.direction.clone(),
      distance: targetRoot(player).getWorldPosition(temp).distanceTo(ray.origin),
      moved: false,
      slot: home,
    }
    if (player < players.length) updateTray(positions, night, player)
    canvas.style.cursor = 'grabbing'
    hint.textContent =
      player === blackIndex && blackAvailable()
        ? 'Stage → Phase 2 · Meadow → Phase 1'
        : player >= players.length
          ? 'Release to set ' +
            walkers.friends[player - players.length].name +
            ' back on the meadow'
          : positions[player] === home
            ? 'Drop on a + to play or on the grass to roam'
            : 'Release on a spot to move · Drop outside to remove'
  }
  function move(id: Control, ray: T.Ray) {
    if (menu.open) return
    if (games.active) {
      games.point(id, ray, false)
      return
    }
    if (!drag) {
      hovered = hitPlayer(ray)
      canvas.style.cursor = hovered === home ? 'default' : 'grab'
      const name =
        hovered === home || !book.current.trayNames
          ? ''
          : hovered >= players.length
            ? walkers.friends[hovered - players.length].name
            : players[hovered].name
      if (canvas.title !== name) canvas.title = name
      return
    }
    if (drag.id !== id) return
    // Measure from the press, never add up jitter. Allow trigger squeeze
    // and thumbstick drift, but latch a deliberate drag even on a quick flick.
    // Steam Input's WASD profile sends ordinary mouse events.
    const controller = id === padPointer || document.body.classList.contains('deck-mode')
    const angle = typeof id !== 'number' ? 0.078 : controller ? 0.048 : 0.028
    drag.moved ||=
      drag.direction.angleTo(ray.direction) > angle ||
      drag.origin.distanceToSquared(ray.origin) > 0.065 ** 2
    if (!drag.moved) return
    if (drag.player >= players.length) {
      walkers.move(
        drag.player - players.length,
        ray,
        drag.depth + 2 * (ray.origin.z - drag.origin.z),
      )
      const p = targetRoot(drag.player).position
      drag.motion.sample(p.x, p.y, p.z, performance.now() * 0.001)
      return
    }
    drag.slot = hitSlot(ray)
    if (drag.slot === home && walkers.spot(ray)) drag.slot = field
    if (drag.player === blackIndex)
      hint.textContent =
        drag.slot === field
          ? 'Release for Phase 1'
          : drag.slot >= 0
            ? 'Release for Phase 2'
            : 'Stage → Phase 2 · Meadow → Phase 1'
    walkers.marker.visible = drag.slot === field
    const root = players[drag.player].root
    if (positions[drag.player] === home) root.scale.setScalar(full ? 0.68 : 1)
    if (drag.slot === field) {
      root.position.copy(walkers.marker.position)
      root.position.y += 0.055
      drag.motion.sample(
        root.position.x,
        root.position.y,
        root.position.z,
        performance.now() * 0.001,
      )
    } else if (drag.slot !== home) {
      deck!.pods[drag.slot].pod.getWorldPosition(root.position)
      root.position.y += 0.12
    } else {
      ray.at(drag.distance, root.position)
      root.position.y -= positions[drag.player] === home ? 0.28 * root.scale.y : 0.23
    }
  }
  function release(id: Control, ray: T.Ray) {
    if (games.active) {
      if (games.mode === 'chess') games.point(id, ray, false)
      games.up(id)
      return
    }
    if (drag?.id !== id) return
    move(id, ray)
    const velocity = drag.motion.velocity(performance.now() * 0.001)
    shared.drop(drag.player, drag.moved ? drag.slot : null, velocity)
    if (shared.guest()) {
      cancel(velocity, false)
      return
    }
    if (drag.player < players.length && drag.slot === field) walkers.drop(drag.player, velocity)
    if (drag.player < players.length)
      positions = drag.moved
        ? place(positions, drag.player, drag.slot)
        : toggle(positions, drag.player)
    cancel(velocity, false)
  }
  function cancel(velocity?: Velocity, notify = true) {
    if (drag && notify) shared.release(drag.player)
    if (drag && drag.player >= players.length)
      walkers.hold(drag.player - players.length, false, velocity)
    if (drag && drag.player < players.length) walkers.hold(drag.player + 3, false)
    walkers.marker.visible = false
    drag = undefined
    hovered = home
    canvas.style.cursor = 'default'
    refresh()
  }
  // A virtual pointer goes through the same ray, grab and release logic as
  // touch. It never captures a browser pointer or fabricates trusted events.
  const padPointer = -2
  const controls = desktopControls(canvas, games, menu, view, {
    down: (x, y) => grab(padPointer, screenRay(x, y)),
    move: (x, y) => move(padPointer, screenRay(x, y)),
    up(x, y, lost) {
      if (!lost) release(padPointer, screenRay(x, y))
      else {
        games.up(padPointer, true)
        if (drag?.id === padPointer) cancel()
      }
    },
    leave() {
      games.clearHover()
      hovered = home
    },
  }, () => {
    show('Settings', '')
    for (const [id, title] of [['help', 'How to play'], ...playSettings]) {
      const button = document.createElement('button')
      button.id = 'quick-' + id
      button.textContent = title
      button.onclick = () => {
        dialog.close()
        openSetting(id)
      }
      element('info').append(button)
    }
  })
  let lookPointer: number | undefined
  let lastX = 0,
    lastY = 0
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || renderer.xr.isPresenting) return
    // The first finger can be holding the walking stick outside the canvas.
    if (lookPointer === undefined && !controls.locked()) {
      lookPointer = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
    }
    if (!controls.locked()) canvas.setPointerCapture(e.pointerId)
    const ray = mouseRay(e)
    if (!games.cityTouch(e, ray)) grab(e.pointerId, ray)
  }
  canvas.onpointermove = (e) => {
    if (renderer.xr.isPresenting) return
    const ray = mouseRay(e)
    if (games.cityTouch(e, ray)) return
    if (games.active && lookPointer === e.pointerId && canvas.hasPointerCapture(e.pointerId)) {
      const swiping = e.pointerType === 'touch' && games.railSwipe(e.pointerId, e.clientX - lastX, e.clientY - lastY)
      if (!swiping) games.pan(
        e.pointerId,
        (e.clientX - lastX) / canvas.clientWidth,
        (e.clientY - lastY) / canvas.clientHeight,
        lastX / canvas.clientWidth,
        lastY / canvas.clientHeight,
      )
      lastX = e.clientX
      lastY = e.clientY
    }
    move(e.pointerId, ray)
  }
  canvas.onpointerup = (e) => {
    if (renderer.xr.isPresenting) return
    const ray = mouseRay(e)
    // A fast swipe can finish between the last two pointermove events.
    if (e.pointerType === 'touch' && lookPointer === e.pointerId && (lastX !== e.clientX || lastY !== e.clientY))
      games.railSwipe(e.pointerId, e.clientX - lastX, e.clientY - lastY)
    if (!games.cityTouch(e, ray)) release(e.pointerId, ray)
  }
  canvas.onlostpointercapture = (e) => {
    if (lookPointer === e.pointerId) lookPointer = undefined
    if (games.mode === 'rail' || games.mode === 'chess') games.up(e.pointerId, true)
    if (e.pointerType === 'touch') games.cityTouch(e, mouseRay(e))
  }
  canvas.onpointercancel = (e) => {
    if (games.cityTouch(e, mouseRay(e))) return
    games.up(e.pointerId, true)
    if (drag?.id === e.pointerId) cancel()
  }
  canvas.onpointerleave = () => {
    games.clearHover()
    hovered = home
  }
  window.addEventListener('blur', () => {
    if (typeof drag?.id === 'number') cancel()
  })
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drag) cancel()
  })

  const xrInput = tracking(world, {
    grab,
    release,
    start() {
      games.resetInput()
      cancel()
      camera.near = stageNear
      camera.updateProjectionMatrix()
      layout()
    },
    finish() {
      requestAnimationFrame(layout)
    },
    suspend() {
      games.resetInput()
      hovered = home
      if (drag) cancel()
    },
    lost(source) {
      if (games.active) games.up(source, true)
      if (drag?.id === source) cancel()
    },
    update(dt, frame, space) {
      hovered = home
      view.step(dt, frame, space, games.active || menu.open)
      if (menu.open) menu.controllers(frame)
      else if (games.active) games.controllers(frame, space, dt)
    },
    get directTouch() {
      return games.active && !menu.open && (games.mode === 'simon' || games.mode === 'studio')
    },
    fingers: games.fingers,
    point(source, r, dot) {
      const overMenu = menu.hit(r)
      if (games.active && !menu.open) {
        if (source.hand && !overMenu && this.directTouch) {
          dot.visible = false
          return
        }
        games.point(source, r, false)
        const distance = overMenu
          ? Math.abs((menu.depth - r.origin.z) / r.direction.z)
          : games.distance(r)
        r.at(distance, dot.position)
        dot.scale.setScalar(1)
        dot.material.color.set(overMenu || games.hit(r) ? '#ffe266' : 'white')
        return
      }
      const hit = menu.open || overMenu ? home : hitPlayer(r)
      if (hovered === home) hovered = hit
      if (drag) move(source, r)
      const distance = overMenu
        ? Math.abs((menu.depth - r.origin.z) / r.direction.z)
        : hit === home
          ? 2.45
          : r.origin.distanceTo(targetRoot(hit).getWorldPosition(temp))
      r.at(distance, dot.position)
      dot.scale.setScalar(distance * (hit === home ? 0.4 : 0.69))
      dot.material.color.set(hit === home && !overMenu ? '#fff' : '#fff332')
    },
  })
  function simulatedDepth(ray: T.Ray) {
    if (menu.open || menu.hit(ray)) return menu.depth
    if (games.active) return ray.at(games.distance(ray), temp).z
    const i = hitPlayer(ray)
    if (i >= players.length || (drag && drag.player >= players.length)) return -4.18
    if (i !== home && !drag) return targetRoot(i).position.z
    if (drag && hitSlot(ray) === home && walkers.spot(ray)) return -4.65
    return -2.45
  }
  simulator?.(renderer, world.player, simulatedDepth)
  let supported = false
  try {
    supported = (await navigator.xr?.isSessionSupported('immersive-vr')) ?? false
  } catch {}
  element('vr').onclick = async () => {
    if (!window.isSecureContext && location.protocol === 'http:' && location.port === '4173') {
      const secure = new URL('/', location.href)
      secure.protocol = 'https:'
      secure.port = '4443'
      show(
        'Open the Quest page',
        'Immersive VR needs HTTPS. With the Quest server running on the Mac, follow this link in Quest Browser. Then choose VR again.',
      )
      const link = document.createElement('a')
      link.href = secure.href
      link.textContent = 'Open ' + secure.href
      element('info').append(document.createElement('br'), document.createElement('br'), link)
      return
    }
    if (__LOCAL_DEV__ && !supported && !simulator) {
      show(
        'Try the Quest 3 emulator?',
        'Aim with the mouse and drag to pinch or pull the trigger. Switch inputs at the top. Press Escape to exit.',
      )
      for (const input of ['controllers', 'hands']) {
        const button = document.createElement('button')
        button.textContent = 'Use ' + input
        button.onclick = async () => {
          dialog.close()
          band.unlock()
          try {
            const { emulate } = await import('./emulator')
            emulate(input)(renderer, world.player, simulatedDepth)
            supported = true
            await world.enter()
          } catch {
            show('Emulator unavailable', 'Reload the local game and try again.')
          }
        }
        element('info').append(button)
      }
      return
    }
    if (!supported)
      return show(
        'Play on Quest 3',
        window.isSecureContext
          ? 'This browser did not report immersive VR support. On Quest, open this page directly in Quest Browser and check the site’s VR permissions. You can also use USB port forwarding to play through localhost.'
          : 'Open this game in Quest Browser using HTTPS or a forwarded localhost port. Then choose VR.',
      )
    band.unlock()
    try {
      await world.enter()
    } catch {
      show('VR didn’t start', 'Check the browser’s VR permission and try VR again.')
    }
  }
  element('help').onclick = () => {
    show(
      'How to play',
      games.help ??
        (room.live
          ? 'You can both move Sprunkis. Grab one from your friend’s hand to take over. Games brings both players back to the menu.\n\n'
          : '') +
          'Drag to a + to play music. Drop on the meadow behind the stage to roam and meet J and E. Drag back to a + to sing again. Grey icons are in use. Tap a performer to return it. Tap Names to hide or show the labels.\n\nOn Quest, point and pinch or hold the trigger to drag, then release. Move with the left stick. Use the right stick to orbit and change height. Click the left stick to reset the view. On a keyboard use WASD, left/right arrows, Q/E and R.\n\n' +
          'The first voice starts immediately. A clock marks voices waiting for the next loop. Lift J, E or the little T-rex, then flick and release to toss them. A gentle release sets them down. Try bouncing a visitor into a friend.' +
          '\n\n' +
          (oc
            ? 'OC Deluxe · Based on the Sprunki oc ultimate deluxe Scratch remix. The Scratch project credits @MarioSwitcherMan and playernameleafy2. Sprunki by NyankoBfLol. So Far So Good created the music game that inspired Sprunki. With Phase 2 allowed, drag Black? onto a pad for Phase 2 or into the meadow for Phase 1.'
            : dino
              ? 'Dinosaur Jam uses invented calls. With Phase 2 allowed, put Meteor on stage for zombie dinosaurs. Drag Meteor into the meadow for daylight. Tap the green sound button to switch between Calls, Music and Blend. Each dinosaur has its own instrument.'
              : band.original
                ? 'To allow Phase 2, open Parental Controls in Games, solve the sum and turn on Phase 2 gore. Drag Mr Black onto the stage for Phase 2 or into the meadow for Phase 1. SprunkiVR is based on Sprunki by NyankoBfLol.'
                : 'Built-in synths'),
    )
    const guide = document.createElement('button')
    guide.textContent = 'Controller guide · F1'
    guide.onclick = () => {
      dialog.close()
      controls.showGuide()
    }
    element('info').prepend(guide)
  }
  const audioMode = element('dino-sound')
  audioMode.textContent = '↻ ' + book.current.sound
  audioMode.onclick = () => {
    band.unlock()
    const next = soundModes[(soundModes.indexOf(book.current.sound) + 1) % soundModes.length]
    book.sound(next)
    band.dinosaurSound(next)
    audioMode.textContent = '↻ ' + next
    menu.draw()
  }
  element('clear').onclick = () => {
    if (shared.guest()) {
      room.send({ type: 'clear' })
      return
    }
    positions.fill(home)
    cancel()
  }
  element('sound').onclick = () => {
    band.unlock()
    band.muted = !band.muted
    book.mute(band.muted)
    soundIcon()
    band.volume()
  }
  function soundIcon() {
    const sound = element('sound')
    sound.title = band.muted ? 'Unmute' : 'Mute'
    sound.setAttribute('aria-label', sound.title)
    menu.draw()
    element('waves').setAttribute(
      'd',
      band.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14',
    )
  }
  bindLabels(players)
  function bindLabels(cast: typeof players) {
    cast.forEach(({ label }, i) => {
      label.onpointerenter = () => {
        if ((dino || oc || i === blackIndex) && !drag) hovered = i
      }
      label.onpointerleave = () => {
        if (hovered === i) hovered = home
      }
      label.onclick = () => {
        band.unlock(i)
        if (shared.guest()) {
          room.send({ type: 'toggle', i })
          return
        }
        positions = toggle(positions, i)
        cancel()
      }
    })
  }
  element('mix').hidden = false
  element('mix').onclick = () => {
    if (!deck || menu.open || games.active) return
    if (shared.guest()) {
      room.send({ type: 'shuffle' })
      return
    }
    band.unlock()
    const free = deck.pods.map((_, i) => i)
    const choices = players
      .map((_, i) => i)
      .filter((i) => positions[i] !== field && i !== blackIndex)
    positions = positions.map((p) => (p === field ? field : home))
    while (free.length && choices.length) {
      const i = choices.splice(Math.floor(Math.random() * choices.length), 1)[0]
      positions[i] = free.splice(Math.floor(Math.random() * free.length), 1)[0]
    }
    cancel()
  }
  world.run((dt, time, xrFrame) => {
    room.frame()
    controls.frame(dt, renderer.xr.isPresenting)
    const trackingPaused = xrFrame && !xrInput(xrFrame, dt)
    // The renderer still draws when tracking pauses or the picker skips animation.
    stageScene.visible = !menu.open && !games.active
    daylight.visible = menu.open || (stageScene.visible && !night)
    if (trackingPaused) return
    const frame = {
      dt,
      seconds: band.seconds,
      xr: renderer.xr.isPresenting,
      night,
    }
    if (controls.reading && !room.live) return
    if (games.active && !menu.open) {
      games.update(dt, frame.xr)
      updateTimer(frame.xr)
      return
    }
    if (!frame.xr && view.step(dt, undefined, undefined, menu.open)) labels()
    updateTimer(frame.xr)
    if (!drag) status()
    if (menu.open) return
    if (night && !dino) dusk?.step(time, frame.xr)
    shared.frame(dt)
    walkers.update(dt, time, hovered, night, shared.guest() && !menu.open)
    players.forEach(
      (p, i) =>
        visible(i) &&
        p.animate(
          frame,
          positions[i],
          hovered === i,
          drag?.player === i || shared.held === i,
          band.waiting(i),
          band.energy(i, frame.seconds),
          positions[i] === field ? walkers.actors[i + 3] : undefined,
        ),
    )
    deck!.pods.forEach(({ marker, ring }, i) => {
      const queued = band.waiting(positions.indexOf(i))
      ring.visible = drag?.slot === i || queued
      if (ring.visible)
        ring.scale.setScalar(
          queued ? 0.95 + 0.06 * Math.cos((frame.seconds * 2 * Math.PI) / 0.3) : 1,
        )
      marker.visible = !ring.visible && !positions.includes(i)
      marker.position.y = 0.193 + 0.012 * Math.sin(time * 2 + i)
    })
  })
}
start().catch((error) => {
  hint.textContent = 'Could not open the stage. Check WebGL 2 and reload.'
  console.error(error)
})
