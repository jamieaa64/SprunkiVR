import './style.css'
import { fullscreen } from './fullscreen'
import * as T from 'three'
import { runtime } from './runtime'
import { Band } from './music'
import { meadow, stage } from './meadow'
import { visitorLight } from './cel'
import { nightscape } from './nightscape'
import { home, place, toggle, field, stageOnly } from './mix.mjs'
import { performer } from './performer'
import { arcade } from './arcade'
import type { Mode, Hero } from './arcade/common'
import { black, cast, createFigure } from './characters'
import { synthCast } from './characters/catalog.mjs'
import { releaseMotion, type Velocity } from './physics.mjs'
import { visitors } from './visitors'
import { viewpoint } from './view'
import { library } from './library'
import { glove } from './hands'
import { makeTimer } from './timer'

const element = (id: string) => document.getElementById(id)!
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
    import.meta.env.DEV && (mode === 'hands' || mode === 'controllers')
      ? (await import('./emulator')).emulate(mode)
      : null
  fullscreen(element('fullscreen'))
  const band = new Band()
  const world = runtime(element('scene'))
  await band.prepare()
  const { scene, camera, renderer } = world
  const canvas = renderer.domElement
  const stageScene = new T.Scene()
  scene.add(stageScene)
  const daylight = meadow(stageScene)
  scene.background = stageScene.background
  scene.fog = stageScene.fog
  const { row, pods, setNight } = stage(stageScene)
  const full = band.original
  const roster = full ? [...cast, black] : synthCast
  const players = roster.map((_, i) => performer(stageScene, i, full))
  let enabled = false,
    night = false
  const blackIndex = cast.length
  const visible = (i: number) => i !== blackIndex || enabled
  if (full) players[blackIndex].label.remove()
  element('names').classList.toggle('full', full)
  const walkers = visitors(stageScene, players)
  let dusk: ReturnType<typeof nightscape> | undefined
  function switchPhase(on: boolean) {
    if (on === night) return
    night = on
    if (on) dusk ??= nightscape(stageScene, row, walkers.bank)
    dusk?.show(on)
    visitorLight(on)
    walkers.lawn.visible = daylight.visible = !on
    setNight(on)
    players.forEach((p) => p.setNight(on))
    stageScene.fog!.color.set(on ? '#640d2c' : '#d5f7ff')
    band.switchPhase(on)
  }
  const view = viewpoint(world.player, camera)
  const timer = makeTimer(stageScene)
  const games = arcade(scene, camera, {
    actor: (i) => createFigure(cast[i].id),
    sound: (start, end, duration) => band.chime(start, end, duration),
  })
  const menu = library(
    scene,
    renderer,
    players,
    () => {
      games.stop()
      stageScene.visible = true
      visitorLight(night)
      scene.fog = stageScene.fog
      cancel()
      view.reset()
    },
    begin,
    phaseSetting,
  )
  function begin(mode: Mode, who: Hero) {
    band.unlock()
    const sky = games.select(mode, who)
    stageScene.visible = !games.active
    visitorLight(night && !games.active)
    scene.background = sky ? new T.Color(sky) : stageScene.background
    scene.fog = sky ? null : stageScene.fog
    view.reset()
    layout()
  }
  function phaseSetting(on: boolean) {
    if (!full) return
    enabled = on
    if (on) element('names').append(players[blackIndex].label)
    else {
      players[blackIndex].label.remove()
      positions[blackIndex] = home
      switchPhase(false)
    }
    cancel()
    layout()
  }
  let positions = players.map(() => home)
  let hovered = home
  const xrFocus = new Map<XRInputSource, number>()
  const temp = new T.Vector3()

  function layout() {
    const xr = renderer.xr.isPresenting
    view.mode(xr)
    menu.reflect()
    if (!xr) {
      camera.near = 0.03
      camera.aspect = innerWidth / innerHeight
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.337, 0.435 / camera.aspect)))
      camera.updateProjectionMatrix()
      renderer.setSize(innerWidth, innerHeight)
    }
    row.position.y = xr ? 1.41 : 1.06
    players.forEach(({ bench, label }, i) => {
      if (full) {
        const near = i >= 10
        const column = near ? i - (enabled ? 14.5 : 14) : i - 4.5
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
    if (!xr) labels()
  }
  function base(index: number) {
    const slot = positions[index]
    return slot === home ? players[index].bench : pods[slot].pod
  }
  function refresh() {
    if (enabled && !night && positions[blackIndex] >= 0) {
      switchPhase(true)
    }
    walkers.sync(positions, renderer.xr.isPresenting)
    players.forEach(({ root, label, bench }, i) => {
      root.visible = bench.visible = visible(i)
      if (!visible(i)) return
      const active = positions[i] !== home
      label.setAttribute('aria-pressed', String(active))
      label.dataset.location = positions[i] === field ? 'meadow' : active ? 'stage' : 'tile'
      if (positions[i] === field) return
      base(i).getWorldPosition(root.position)
      root.position.y += 0.031 * (active ? 1 : bench.scale.x)
      root.scale.setScalar(active ? 0.93 : bench.scale.x)
      root.rotation.y = -root.position.x * (renderer.xr.isPresenting ? 0.45 : 0.16)
    })
    pods.forEach(({ trim, shade }, i) => {
      const occupant = positions.indexOf(i)
      shade.visible = occupant !== home
      trim.material.color.set(roster[occupant]?.color ?? (night ? '#ff334e' : '#71e3bf'))
      trim.material.emissive.set(night ? '#690c20' : '#000000')
    })
    band.sync(games.active ? [] : stageOnly(positions))
    status()
  }
  let lastHint = ''
  function status() {
    const count = positions.filter((p) => p >= 0).length
    const waiting = positions.filter((_, i) => band.waiting(i)).length
    const message = count
      ? count +
        ' / 7 on stage · ' +
        (waiting
          ? waiting + ' waiting for next loop'
          : count === 7
            ? 'Drag to replace'
            : 'Tap a performer to remove')
      : enabled && !night
        ? 'Drag Mr Black to a + to start Phase 2'
        : night
          ? 'Phase 2 · Turn off in Games'
          : 'Drag to a + for music or the meadow to roam'
    if (message !== lastHint || hint.textContent !== message) hint.textContent = lastHint = message
  }
  layout()
  window.addEventListener('resize', () => {
    if (!renderer.xr.isPresenting) layout()
  })
  // DOM labels are anchored to each performer's home in the desktop view.
  function labels() {
    players.forEach(({ bench, label }) => {
      temp.copy(bench.position)
      temp.z += full ? 0.082 : 0.32
      temp.project(camera)
      label.style.left = (1 + temp.x) * 50 + '%'
      label.style.top = (1 - temp.y) * 50 + (full ? 0.35 : 1) + '%'
    })
  }

  const raycaster = new T.Raycaster()
  const mouse = new T.Vector2()
  function mouseRay(e: PointerEvent) {
    mouse.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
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
    pods.forEach(({ pod }, i) => {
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
    canvas.style.cursor = 'grabbing'
    hint.textContent =
      player >= players.length
        ? 'Release to set ' + walkers.friends[player - players.length].name + ' back on the meadow'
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
        hovered === home
          ? ''
          : hovered >= players.length
            ? walkers.friends[hovered - players.length].name
            : players[hovered].name
      if (canvas.title !== name) canvas.title = name
      return
    }
    if (drag.id !== id) return
    drag.moved ||=
      drag.direction.angleTo(ray.direction) > (typeof id === 'number' ? 0.009 : 0.045) ||
      drag.origin.distanceToSquared(ray.origin) > 0.025 ** 2
    if (!drag.moved) return
    if (drag.player >= players.length) {
      walkers.move(drag.player - players.length, ray, drag.depth + 2 * (ray.origin.z - drag.origin.z))
      const p = targetRoot(drag.player).position
      drag.motion.sample(p.x, p.y, p.z, performance.now() * 0.001)
      return
    }
    drag.slot = hitSlot(ray)
    if (drag.slot === home && drag.player !== blackIndex && walkers.spot(ray)) drag.slot = field
    walkers.marker.visible = drag.slot === field
    const root = players[drag.player].root
    if (positions[drag.player] === home) root.scale.setScalar(full ? 0.68 : 1)
    if (drag.slot === field) {
      root.position.copy(walkers.marker.position)
      root.position.y += 0.055
      drag.motion.sample(root.position.x, root.position.y, root.position.z, performance.now() * 0.001)
    } else if (drag.slot !== home) {
      pods[drag.slot].pod.getWorldPosition(root.position)
      root.position.y += 0.12
    } else {
      ray.at(drag.distance, root.position)
      root.position.y -= positions[drag.player] === home ? 0.28 * root.scale.y : 0.23
    }
  }
  function release(id: Control, ray: T.Ray) {
    if (games.active) {
      games.up(id)
      return
    }
    if (drag?.id !== id) return
    move(id, ray)
    const velocity = drag.motion.velocity(performance.now() * 0.001)
    if (drag.player < players.length && drag.slot === field) walkers.drop(drag.player, velocity)
    if (drag.player < players.length)
      positions = drag.moved ? place(positions, drag.player, drag.slot) : toggle(positions, drag.player)
    cancel(velocity)
  }
  function cancel(velocity?: Velocity) {
    if (drag && drag.player >= players.length)
      walkers.hold(drag.player - players.length, false, velocity)
    if (drag && drag.player < players.length) walkers.hold(drag.player + 3, false)
    walkers.marker.visible = false
    drag = undefined
    hovered = home
    canvas.style.cursor = 'default'
    refresh()
  }
  let lastX = 0
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || renderer.xr.isPresenting) return
    lastX = e.clientX
    canvas.setPointerCapture(e.pointerId)
    grab(e.pointerId, mouseRay(e))
  }
  canvas.onpointermove = (e) => {
    if (renderer.xr.isPresenting) return
    if (games.active && e.isPrimary && canvas.hasPointerCapture(e.pointerId)) {
      games.pan(e.pointerId, (e.clientX - lastX) / canvas.clientWidth)
      lastX = e.clientX
    }
    move(e.pointerId, mouseRay(e))
  }
  canvas.onpointerup = (e) => {
    if (!renderer.xr.isPresenting) release(e.pointerId, mouseRay(e))
  }
  canvas.onpointercancel = (e) => {
    games.up(e.pointerId)
    if (drag?.id === e.pointerId) cancel()
  }
  canvas.onpointerleave = () => {
    hovered = home
  }
  window.addEventListener('blur', () => {
    if (typeof drag?.id === 'number') cancel()
  })
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drag) cancel()
  })

  // Quest trigger and pinch events share the same ray and snap logic as dragging.
  const rays = new Map<XRInputSource, T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>>()
  const gloves = { left: glove(world.player, 'left'), right: glove(world.player, 'right') }
  const ray = new T.Ray()
  const orientation = new T.Quaternion()
  function target(frame: XRFrame, source: XRInputSource) {
    const space = renderer.xr.getReferenceSpace()
    if (!space) return
    const pose = frame.getPose(source.targetRaySpace, space)
    if (!pose) return
    const p = pose.transform.position,
      q = pose.transform.orientation
    ray.origin.set(p.x, p.y, p.z).applyMatrix4(world.player.matrixWorld)
    ray.direction
      .set(0, 0, -1)
      .applyQuaternion(orientation.set(q.x, q.y, q.z, q.w).premultiply(world.player.quaternion))
    return ray
  }
  function removeRay(source: XRInputSource) {
    xrFocus.delete(source)
    if (games.active) games.up(source)
    if (drag?.id === source) cancel()
    const dot = rays.get(source)
    if (dot) {
      scene.remove(dot)
      dot.geometry.dispose()
      dot.material.dispose()
      rays.delete(source)
    }
  }
  renderer.xr.addEventListener('sessionstart', () => {
    cancel()
    camera.near = 0.03
    camera.updateProjectionMatrix()
    layout()
    const session = renderer.xr.getSession()!
    session.addEventListener('visibilitychange', () => {
      if (session.visibilityState !== 'visible') {
        games.resetInput()
        if (drag) cancel()
      }
    })
    session.addEventListener('selectstart', (e) => {
      const r = target(e.frame, e.inputSource)
      if (r) grab(e.inputSource, r)
    })
    session.addEventListener('selectend', (e) => {
      const r = target(e.frame, e.inputSource)
      if (r) release(e.inputSource, r)
      else if (games.active) games.up(e.inputSource)
      else if (drag?.id === e.inputSource) cancel()
    })
    session.addEventListener('inputsourceschange', (e) => e.removed.forEach(removeRay))
  })
  renderer.xr.addEventListener('sessionend', () => {
    games.resetInput()
    gloves.left.mesh.visible = gloves.right.mesh.visible = false
    for (const source of rays.keys()) removeRay(source)
    cancel()
    requestAnimationFrame(layout)
  })
  function xrInput(frame: XRFrame, dt: number) {
    const space = renderer.xr.getReferenceSpace()
    if (!space || frame.session.visibilityState !== 'visible') return
    view.step(dt, frame, space, games.active || menu.open)
    if (games.active && !menu.open) games.controllers(frame)
    gloves.left.mesh.visible = gloves.right.mesh.visible = false
    for (const source of frame.session.inputSources) {
      const side = source.handedness
      if (side === 'left' || side === 'right') {
        gloves[side].update(frame, source, space)
      }
      const r = target(frame, source)
      let dot = rays.get(source)
      if (!dot) {
        dot = new T.Mesh(
          new T.SphereGeometry(0.009, 12, 8),
          new T.MeshBasicMaterial({
            color: '#ffffff',
            transparent: true,
            opacity: 0.94,
            depthTest: false,
            depthWrite: false,
          }),
        )
        dot.renderOrder = 1000
        rays.set(source, dot)
        scene.add(dot)
      }
      dot.visible = !!r
      if (!r) {
        xrFocus.delete(source)
        continue
      }
      if (games.active && !menu.open) {
        games.point(source, r, false)
        const distance = menu.hit(r)
          ? Math.abs((menu.depth - r.origin.z) / r.direction.z)
          : games.distance(r)
        r.at(distance, dot.position)
        dot.scale.setScalar(1)
        dot.material.color.set(games.hit(r) ? '#ffe266' : 'white')
        continue
      }
      const hit = menu.open ? home : hitPlayer(r)
      xrFocus.set(source, hit)
      if (drag) move(source, r)
      const distance = menu.hit(r)
        ? Math.abs((menu.depth - r.origin.z) / r.direction.z)
        : hit === home
          ? 2.45
          : r.origin.distanceTo(targetRoot(hit).getWorldPosition(temp))
      r.at(distance, dot.position)
      dot.scale.setScalar(distance * (hit === home ? 0.4 : 0.69))
      dot.material.color.set(hit === home ? '#fff' : '#fff332')
    }
    hovered = Array.from(xrFocus.values()).find((i) => i !== home) ?? home
  }
  simulator?.(renderer, world.player, (ray) => {
    if (menu.open || menu.hit(ray)) return menu.depth
    if (games.active) return ray.at(games.distance(ray), temp).z
    const i = hitPlayer(ray)
    if (i >= players.length || (drag && drag.player >= players.length)) return -4.18
    if (i !== home && !drag) return targetRoot(i).position.z
    if (drag && hitSlot(ray) === home && walkers.spot(ray)) return -4.65
    return -2.45
  })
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
        'Immersive VR needs HTTPS. With the Quest server running on the Mac, follow this link in Quest Browser. Then choose Enter VR again.',
      )
      const link = document.createElement('a')
      link.href = secure.href
      link.textContent = 'Open ' + secure.href
      element('info').append(document.createElement('br'), document.createElement('br'), link)
      return
    }
    if (!supported)
      return show(
        'Play on Quest 3',
        window.isSecureContext
          ? 'This browser did not report immersive VR support. On Quest, open this page directly in Quest Browser and check the site’s VR permissions. You can also use USB port forwarding to play through localhost.'
          : 'Open this game in Quest Browser using HTTPS or a forwarded localhost port. Then choose Enter VR.',
      )
    band.unlock()
    try {
      await world.enter()
    } catch {
      show('VR didn’t start', 'Check the browser’s VR permission and try Enter VR again.')
    }
  }
  element('help').onclick = () =>
    show(
      'How to play',
      games.help ??
        'Drag to a + to play music. Drop on the meadow behind the stage to roam and meet J and E. Drag back to a + to sing again. Grey icons are in use. Tap a performer to return it.\n\nOn Quest, point and pinch or hold the trigger to drag, then release. Move with the left stick. Use the right stick to orbit and change height. Click the left stick to reset the view. On a keyboard use WASD, left/right arrows, Q/E and R.\n\n' +
          'The first voice starts immediately. A clock marks voices waiting for the next loop. Lift J, E or the little T-rex, then flick and release to toss them. A gentle release sets them down. Try bouncing a visitor into a friend.' +
          '\n\n' +
          (band.original
            ? 'To allow Phase 2, open Games, solve the sum and drag Mr Black onto the stage. Turn it off in Games. Sprunki by NyankoBfLol.'
            : 'Built-in synths'),
    )
  element('clear').onclick = () => {
    positions.fill(home)
    cancel()
  }
  element('sound').onclick = () => {
    band.unlock()
    band.muted = !band.muted
    const sound = element('sound')
    sound.title = band.muted ? 'Unmute' : 'Mute'
    sound.setAttribute('aria-label', sound.title)
    element('waves').setAttribute('d', band.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14')
    band.sync(games.active ? [] : stageOnly(positions))
  }
  players.forEach(
    ({ label }, i) =>
      (label.onclick = () => {
        band.unlock(i)
        positions = toggle(positions, i)
        cancel()
      }),
  )
  element('mix').hidden = false
  element('mix').onclick = () => {
    band.unlock()
    const free = pods.map((_, i) => i)
    const choices = players.map((_, i) => i).filter((i) => positions[i] !== field && i !== blackIndex)
    positions = positions.map((p) => (p === field ? field : home))
    while (free.length && choices.length) {
      const i = choices.splice(Math.floor(Math.random() * choices.length), 1)[0]
      positions[i] = free.splice(Math.floor(Math.random() * free.length), 1)[0]
    }
    cancel()
  }
  world.run((dt, time, xrFrame) => {
    if (xrFrame) xrInput(xrFrame, dt)
    const frame = {
      dt,
      seconds: band.seconds,
      xr: renderer.xr.isPresenting,
      night,
    }
    if (games.active && !menu.open) {
      games.update(dt, frame.xr)
      return
    }
    if (!frame.xr && view.step(dt, undefined, undefined, menu.open)) labels()
    timer(frame.seconds, band.running, frame.xr, band.duration)
    if (!drag) status()
    if (night) dusk?.step(time, frame.xr)
    walkers.update(dt, time, hovered)
    players.forEach(
      (p, i) =>
        visible(i) &&
        p.animate(
          frame,
          positions[i],
          hovered === i,
          drag?.player === i,
          band.waiting(i),
          band.energy(i, frame.seconds),
          positions[i] === field ? walkers.actors[i + 3] : undefined,
        ),
    )
    pods.forEach(({ marker, ring }, i) => {
      const queued = band.waiting(positions.indexOf(i))
      ring.visible = drag?.slot === i || queued
      if (ring.visible)
        ring.scale.setScalar(queued ? 0.95 + 0.06 * Math.cos((frame.seconds * 2 * Math.PI) / 0.3) : 1)
      marker.visible = !ring.visible && !positions.includes(i)
      marker.position.y = 0.193 + 0.012 * Math.sin(time * 2 + i)
    })
  })
}
start().catch((error) => {
  hint.textContent = 'Could not open the stage. Check WebGL 2 and reload.'
  console.error(error)
})
