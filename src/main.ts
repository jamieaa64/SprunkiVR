import './style.css'
import * as T from 'three'
import { World, SessionMode, createSystem } from '@iwsdk/core'
import { Band } from './music'
import { meadow, stage } from './meadow'
import { home, place, toggle } from './mix.mjs'
import { colors, performer } from './performer'

const element = (id: string) => document.getElementById(id)!
const hint = element('hint')
const dialog = document.querySelector('dialog')!
function show(title: string, text: string) {
  dialog.querySelector('h2')!.textContent = title
  element('info').textContent = text
  dialog.showModal()
}

async function start() {
  const band = new Band()
  const [world] = await Promise.all([
    World.create(element('scene'), {
      xr: { sessionMode: SessionMode.ImmersiveVR, offer: 'none', features: { handTracking: true } },
      features: { spatialUI: false },
      input: { canvasPointerEvents: false },
      render: { near: 0.03, far: 80 },
    }),
    band.prepare(),
  ])
  const { scene, camera, renderer } = world
  const canvas = renderer.domElement
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  meadow(scene)
  const { row, pods } = stage(scene)
  const players = colors.map((_, i) => performer(scene, i, band.original))
  let positions = [home, home, home]
  let hovered = home
  const xrFocus = new Map<XRInputSource, number>()
  const temp = new T.Vector3()

  function layout() {
    const xr = renderer.xr.isPresenting
    if (!xr) {
      camera.position.set(0, 2.65, 2.6)
      camera.rotation.set(-0.354, 0, 0)
      camera.aspect = innerWidth / innerHeight
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.285, 0.417 / camera.aspect)))
      camera.updateProjectionMatrix()
      renderer.setSize(innerWidth, innerHeight)
    }
    row.position.y = xr ? 1.41 : 1.06
    players.forEach(({ bench, label }, i) => {
      bench.position.set((i - 1) * (xr ? 0.64 : 0.79), xr ? 0.68 : 0.58, -1.27)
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
    players.forEach(({ root, label }, i) => {
      const active = positions[i] !== home
      label.setAttribute('aria-pressed', String(active))
      base(i).getWorldPosition(root.position)
      root.position.y += 0.031
      root.scale.setScalar(active ? 0.93 : renderer.xr.isPresenting ? 0.79 : 1)
      root.rotation.y = -root.position.x * (renderer.xr.isPresenting ? 0.45 : 0.16)
    })
    pods.forEach(({ trim, shade }, i) => {
      const occupant = positions.indexOf(i)
      shade.visible = occupant !== home
      trim.material.color.set(colors[occupant] ?? '#71e3bf')
    })
    const count = positions.filter((p) => p !== home).length
    hint.textContent = count
      ? count + ' / 7 on stage · Tap a performer to remove'
      : 'Drag an icon onto a + to bring it to life'
    band.sync(positions)
  }
  layout()
  window.addEventListener('resize', () => {
    if (!renderer.xr.isPresenting) layout()
  })
  // DOM labels are anchored to each performer's home in the desktop view.
  function labels() {
    players.forEach(({ bench, label }) => {
      temp.copy(bench.position)
      temp.z += 0.32
      temp.project(camera)
      label.style.left = (1 + temp.x) * 50 + '%'
      label.style.top = (1 - temp.y) * 50 + 1 + '%'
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
    return hit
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
        player: number
        direction: T.Vector3
        distance: number
        moved: boolean
        slot: number
      }
    | undefined
  function grab(id: Control, ray: T.Ray) {
    if (drag) return
    band.unlock()
    const player = hitPlayer(ray)
    if (player === home) return
    drag = {
      id,
      player,
      direction: ray.direction.clone(),
      distance: players[player].root.position.distanceTo(ray.origin),
      moved: false,
      slot: home,
    }
    canvas.style.cursor = 'grabbing'
    hint.textContent =
      positions[player] === home
        ? 'Release on a + to play'
        : 'Release on a spot to move · Drop outside to remove'
  }
  function move(id: Control, ray: T.Ray) {
    if (!drag) {
      hovered = hitPlayer(ray)
      canvas.style.cursor = hovered === home ? 'default' : 'grab'
      return
    }
    if (drag.id !== id) return
    drag.moved ||= drag.direction.angleTo(ray.direction) > (typeof id === 'number' ? 0.009 : 0.045)
    if (!drag.moved) return
    drag.slot = hitSlot(ray)
    const root = players[drag.player].root
    if (drag.slot !== home) {
      pods[drag.slot].pod.getWorldPosition(root.position)
      root.position.y += 0.12
    } else {
      ray.at(drag.distance, root.position)
      root.position.y -= positions[drag.player] === home ? 0.28 : 0.23
    }
  }
  function release(id: Control, ray: T.Ray) {
    if (drag?.id !== id) return
    move(id, ray)
    positions = drag.moved ? place(positions, drag.player, drag.slot) : toggle(positions, drag.player)
    cancel()
  }
  function cancel() {
    drag = undefined
    hovered = home
    canvas.style.cursor = 'default'
    refresh()
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || renderer.xr.isPresenting) return
    canvas.setPointerCapture(e.pointerId)
    grab(e.pointerId, mouseRay(e))
  }
  canvas.onpointermove = (e) => {
    if (!renderer.xr.isPresenting) move(e.pointerId, mouseRay(e))
  }
  canvas.onpointerup = (e) => {
    if (!renderer.xr.isPresenting) release(e.pointerId, mouseRay(e))
  }
  canvas.onpointercancel = (e) => {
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
  const rays = new Map<XRInputSource, T.Line>()
  const ray = new T.Ray()
  const orientation = new T.Quaternion()
  function target(frame: XRFrame, source: XRInputSource) {
    const space = renderer.xr.getReferenceSpace()
    if (!space) return
    const pose = frame.getPose(source.targetRaySpace, space)
    if (!pose) return
    const p = pose.transform.position,
      q = pose.transform.orientation
    ray.origin.set(p.x, p.y, p.z)
    ray.direction.set(0, 0, -1).applyQuaternion(orientation.set(q.x, q.y, q.z, q.w))
    return ray
  }
  function removeRay(source: XRInputSource) {
    xrFocus.delete(source)
    if (drag?.id === source) cancel()
    const line = rays.get(source)
    if (line) {
      scene.remove(line)
      line.geometry.dispose()
      ;(line.material as T.Material).dispose()
      rays.delete(source)
    }
  }
  renderer.xr.addEventListener('sessionstart', () => {
    cancel()
    layout()
    const session = renderer.xr.getSession()!
    session.addEventListener('selectstart', (e) => {
      const r = target(e.frame, e.inputSource)
      if (r) grab(e.inputSource, r)
    })
    session.addEventListener('selectend', (e) => {
      const r = target(e.frame, e.inputSource)
      if (r) release(e.inputSource, r)
      else if (drag?.id === e.inputSource) cancel()
    })
    session.addEventListener('inputsourceschange', (e) => e.removed.forEach(removeRay))
  })
  renderer.xr.addEventListener('sessionend', () => {
    for (const source of rays.keys()) removeRay(source)
    cancel()
    requestAnimationFrame(layout)
  })
  world.onXRFrame((frame) => {
    for (const source of frame.session.inputSources) {
      const r = target(frame, source)
      let line = rays.get(source)
      if (!line) {
        line = new T.Line(
          new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1)]),
          new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }),
        )
        rays.set(source, line)
        scene.add(line)
      }
      line.visible = !!r
      if (!r) {
        xrFocus.delete(source)
        continue
      }
      line.position.copy(r.origin)
      line.quaternion.copy(orientation)
      const hit = hitPlayer(r)
      xrFocus.set(source, hit)
      line.scale.z = hit === home ? 2.8 : r.origin.distanceTo(players[hit].root.position)
      if (drag) move(source, r)
    }
    hovered = Array.from(xrFocus.values()).find((i) => i !== home) ?? home
  })
  let supported = false
  try {
    supported = (await navigator.xr?.isSessionSupported('immersive-vr')) ?? false
  } catch {}
  element('vr').onclick = () => {
    if (!supported)
      return show(
        'Play on Quest 3',
        'Open this game in the Quest browser using a trusted HTTPS URL or a forwarded localhost port. Then choose Enter VR.\n\nHere you can play with a mouse or touchscreen.',
      )
    band.unlock()
    world.launchXR()
    const check = window.setInterval(() => {
      if (world.sessionRequestPending) return
      clearInterval(check)
      if (!world.session)
        show('VR didn’t start', 'Check the browser’s VR permission and try Enter VR again.')
    }, 250)
  }
  element('help').onclick = () =>
    show(
      'How to play',
      'Drag a square icon onto a + spot, or tap the icon. The performer comes to life on the stage. Swap two by dragging one onto the other. Tap a performer to turn them back into an icon.\n\nOn Quest, point and hold the trigger to drag, then release. A quick trigger tap also works.\n\n' +
        players.map(({ label }) => label.title).join('\n') +
        '\n\n' +
        (band.original ? 'Local Scratch audio · Phase 1' : 'Built-in synths'),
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
    band.sync(positions)
  }
  players.forEach(
    ({ label }, i) =>
      (label.onclick = () => {
        band.unlock()
        positions = toggle(positions, i)
        cancel()
      }),
  )
  element('mix').hidden = false
  element('mix').onclick = () => {
    band.unlock()
    const free = pods.map((_, i) => i)
    positions = players.map(() => free.splice(Math.floor(Math.random() * free.length), 1)[0])
    cancel()
  }
  class Performance extends createSystem({}) {
    update(dt: number, time: number) {
      const frame = { dt, seconds: band.seconds, xr: renderer.xr.isPresenting, original: band.original }
      players.forEach((p, i) =>
        p.animate(frame, positions[i] !== home, hovered === i, drag?.player === i),
      )
      pods.forEach(({ marker, ring }, i) => {
        ring.visible = drag?.slot === i
        marker.visible = !ring.visible && !positions.includes(i)
        marker.position.y = 0.193 + 0.012 * Math.sin(time * 2 + i)
      })
    }
  }
  world.registerSystem(Performance)
}
start().catch((error) => {
  hint.textContent = 'Could not open the stage. Check WebGL 2 and reload.'
  console.error(error)
})
