import * as T from 'three'
import { engine, fleet } from './railway.mjs'
import { vec, type Button, type Parts } from './common'
import type { town } from './town.mjs'

type Train = ReturnType<typeof town>['units'][number]
export function fleetButtons(style: string): Button[] {
  return fleet.map(([id, name]) => ['stock-' + id, name, style === id])
}

// Draw once per eye with that eye's asymmetric projection. No render target,
// camera parenting or head-pose smoothing. The control strip renders on top.
function blinkers(world: T.Group) {
  const amount = { value: 0 }
  const mask = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { amount },
      vertexShader: `
      varying vec2 direction;
      void main() {
        direction = (position.xy + projectionMatrix[2].xy) /
          vec2(projectionMatrix[0].x, projectionMatrix[1].y);
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: `
      varying vec2 direction;
      uniform float amount;
      void main() {
        float edge = smoothstep(0.46, 1.06, length(direction));
        gl_FragColor = vec4(0.025, 0.04, 0.07, edge * amount);
      }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  mask.frustumCulled = false
  mask.renderOrder = 900
  mask.visible = false
  mask.name = 'Train turn comfort'
  world.add(mask)
  return (target: number, dt: number) => {
    amount.value = dt ? T.MathUtils.damp(amount.value, target, target ? 12 : 5, dt) : 0
    mask.visible = amount.value > 0.01
  }
}

export function trainDriver(world: T.Group, band: Parts['band'], xr?: T.WebXRManager) {
  const shade = blinkers(world)
  let view = 0,
    panel = 'drive',
    comfort = true,
    showFPS = false
  let bearing = 0,
    lastYaw = 0,
    first = true,
    frames = 0,
    since = 0,
    fps = 0
  let session: XRSession | null = null
  let previousRate = 0,
    previousDetail = 0,
    slowFrames = 0
  let stopHorn: (() => void) | undefined
  const views = ['Cab', 'Chase', 'Side']
  const eye = vec(),
    look = vec()
  function reset() {
    if (session) xr?.setFoveation(previousDetail)
    if (session && session === xr?.getSession()) {
      if (previousRate && previousRate !== 90 && session.supportedFrameRates?.includes(90))
        session.updateTargetFrameRate?.(previousRate).catch(() => {})
    }
    session = null
    slowFrames = frames = fps = since = view = 0
    panel = 'drive'
    first = true
    shade(0, 0)
    stopHorn?.()
    stopHorn = undefined
  }
  function performanceCheck(train?: Train) {
    const active = xr?.getSession() ?? null
    if (active !== session) {
      if (session) xr?.setFoveation(previousDetail)
      session = active
      // VR may start while the player is already driving on the flat screen.
      if (session && train) train.slow = true
      since = frames = fps = slowFrames = 0
      previousRate = session?.frameRate ?? 0
      previousDetail = xr?.getFoveation() ?? 0.25
      if (session?.supportedFrameRates?.includes(90) && previousRate !== 90)
        session.updateTargetFrameRate?.(90).catch(() => {})
    }
    if (!showFPS && !session) return
    const now = performance.now()
    if (!since) since = now
    else frames++
    if (now - since < 1000) return
    fps = Math.round((1000 * frames) / (now - since))
    since = now
    frames = 0
    // Only reduce peripheral shading detail after sustained missed frames.
    if (!session || !xr || !session.frameRate) return
    slowFrames = fps < session.frameRate * 0.9 ? slowFrames + 1 : 0
    if (slowFrames === 2) xr.setFoveation(Math.max(previousDetail, 0.55))
  }
  function action(v: Train, key: string) {
    if (key === 'forward' || key === 'reverse') {
      if (v.doors) return
      v.stopped = false
      v.backward = key === 'reverse'
    } else if (key === 'brake') v.stopped = true
    else if (key === 'doors') {
      v.stopped = true
      v.doors = !(v.doors || v.dwell > 0.3)
      if (!v.doors) v.dwell = 0
    } else if (key === 'lights') v.lights = !v.lights
    else if (key === 'slow') v.slow = !v.slow
    else if (key === 'comfort') comfort = !comfort
    else if (key === 'fps') {
      showFPS = !showFPS
      since = frames = fps = 0
    } else if (key === 'horn') {
      stopHorn?.()
      stopHorn = band.horn(engine(v.style)[4], v.style === 'steam')
    } else if (key === 'view') {
      view = (view + 1) % views.length
      first = true
    } else if (['leftRail', 'rightRail', 'straightRail', 'automatic'].includes(key)) {
      v.signal = key === 'automatic' ? '' : key.replace('Rail', '')
      panel = 'drive'
    } else if (['drive', 'junction', 'cabTools', 'fleet'].includes(key)) panel = key
  }
  function controls(v: Train): Button[] {
    const exit: Button = ['exit', 'Leave ride']
    const back: Button = ['drive', 'Drive']
    if (panel === 'fleet') return [...fleetButtons(v.style), back, exit]
    if (panel === 'junction')
      return [
        ['leftRail', 'Left', v.signal === 'left'],
        ['straightRail', 'Straight', v.signal === 'straight'],
        ['rightRail', 'Right', v.signal === 'right'],
        ['automatic', 'Auto', !v.signal],
        back,
        exit,
      ]
    if (panel === 'cabTools')
      return [
        ['lights', 'Lights', v.lights],
        ['doors', 'Doors', v.doors || v.dwell > 0.3],
        ['fleet', 'Trains'],
        ['slow', 'Slow', v.slow],
        ['comfort', 'Comfort', comfort],
        ['fps', 'FPS', showFPS],
        back,
        exit,
      ]
    return [
      ['reverse', 'Reverse', !v.stopped && v.backward],
      ['brake', 'Stop', v.stopped],
      ['forward', 'Forward', !v.stopped && !v.backward],
      ['junction', 'Points', !!v.signal],
      ['horn', 'Horn'],
      ['view', views[(view + 1) % views.length]],
      ['cabTools', 'Controls'],
      exit,
    ]
  }
  function status(v: Train) {
    const state = v.doors
      ? 'Close doors to go'
      : v.dwell > 0.3
        ? 'Boarding'
        : v.stopped
          ? 'Stopped'
          : v.at === v.to
            ? 'Waiting'
            : v.backward
              ? 'Reverse'
              : 'Forward'
    const detail =
      panel === 'junction' ? 'Choose next fork' : v.signal ? state + ' · Next ' + v.signal : state
    const rate = showFPS
      ? ' · ' +
        (fps || '…') +
        ' fps' +
        (session?.frameRate ? ' / ' + session.frameRate + ' Hz' : '')
      : ''
    return 'Train ride · ' + engine(v.style)[1] + ' · ' + detail + rate
  }
  function camera(m: T.Group, lookAround: number, vr: boolean, dt: number, train?: Train) {
    performanceCheck(train)
    // In XR the fly-along cameras translate with the train but keep a fixed
    // compass bearing. The player is always free to turn their own head.
    if (first) bearing = m.rotation.y
    const yaw = (view && vr ? bearing : m.rotation.y) + lookAround + (view === 2 ? 1.22 : 0)
    const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw))
    const speed = Math.abs(turn) / Math.max(0.001, dt)
    shade(vr && comfort && !first ? Math.min(0.91, speed * 0.62) : 0, dt)
    first = false
    lastYaw = yaw
    const x = Math.sin(yaw),
      z = Math.cos(yaw)
    eye.copy(m.position)
    eye.y += view ? (vr ? 1.32 : 1.66) : 0.52
    if (view) {
      const distance = view === 1 ? 3.58 : 2.97
      eye.x -= x * distance
      eye.z -= z * distance
      look.copy(m.position)
      look.y += 0.31
    } else look.set(eye.x + x, eye.y - 0.065, eye.z + z)
    return { eye, look, fov: view ? 61 : 78, ride: true, train: true }
  }
  return {
    controls,
    action,
    camera,
    status,
    reset,
    get outside() {
      return view > 0
    },
  }
}
