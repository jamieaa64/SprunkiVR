import * as T from 'three'
import { bake, box, clamp, disk, group, vec } from './common'
import { inspectorKit } from './rail-kit'
import { instruments } from './rail-instruments'
import type { service } from './valley.mjs'
import { step, type PanelArt } from './rail-panel'
import { glyph } from './rail-hud'
import { longCoaches as coaches, seats } from './rail-walk.mjs'

const navy = '#142a44'
const neutral = 0.98, faceZ = -3.505
// Face signs towards the aisle. Side door controls face along the platform.
function sign(parent: T.Group, text: string, x: number, y: number, z: number,
  w: number, h: number, bg = navy, fg = '#ffffff', yaw = 0) {
  const face = document.createElement('canvas')
  face.width = 512
  face.height = Math.round(512 * h / w)
  const c = face.getContext('2d')!
  c.fillStyle = bg
  c.beginPath()
  c.roundRect(0, 0, face.width, face.height, face.height * 0.24)
  c.fill()
  c.font = 'bold ' + Math.floor(face.height * 0.6) + 'px Fredoka, sans-serif'
  c.fillStyle = fg
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const onlyIcon = !!glyph[text]
  const symbol = text === 'DRIVE' ? 'depot' : text.startsWith('AUTO') ? 'pilot' : text
  const size = onlyIcon ? face.height * 0.8 : glyph[symbol] ? Math.min(134, face.height * 0.66) : 0
  if (size) {
    c.save()
    c.translate(onlyIcon ? (face.width - size) / 2 : 22, (face.height - size) / 2)
    c.scale(size / 24, size / 24)
    c.strokeStyle = fg
    c.lineWidth = 2.5
    c.lineCap = c.lineJoin = 'round'
    c.stroke(new Path2D(glyph[symbol]))
    c.restore()
  }
  if (!onlyIcon) c.fillText(text, 256 + size / 2, face.height * 0.53, 455 - size)
  const label = mount(parent, face, x, y, z, w, h)
  label.rotation.y = yaw
  return label
}

function mount(parent: T.Group, face: HTMLCanvasElement, x: number, y: number, z: number, w: number, h: number) {
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapLinearFilter
  const label = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }))
  parent.add(label)
  label.position.set(x, y, z)
  return label
}

export function cabControls(train: T.Group, coach: number, art: PanelArt) {
  const trim = group(train)
  const hit = vec()
  let footplate = false
  const targets: { key: string; box: T.Box3 }[] = []
  function target(key: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    targets.push({ key, box: new T.Box3().setFromCenterAndSize(vec(x, y, z), vec(w, h, d)) })
  }

  for (const [i, seat] of seats.entries()) {
    target('seat' + i, seat.x, 0.88, seat.z, 0.7, 0.85, 1.2)
  }
  sign(train, '0' + (coach + 1) + '  ·  ' + coaches[coach].toUpperCase(), 1.066, 2.084, -1.98, 1.28, 0.15, navy, '#fff4b8', Math.PI / 2)
  sign(train, 'doors', 1.066, 0.77, -1.04, 0.25, 0.16, navy, '#ffffff', Math.PI / 2)
  disk(trim, navy, 1.08, 1.25, -0.72, 0.145, 0.105).rotation.z = Math.PI / 2
  disk(trim, '#ffda35', 1.15, 1.25, -0.72, 0.11, 0.08).rotation.z = Math.PI / 2
  // The same yellow switch is reachable from both sides of every doorway.
  disk(trim, navy, 0.811, 1.25, -0.78, 0.135, 0.06).rotation.z = Math.PI / 2
  disk(trim, '#ffda35', 0.765, 1.25, -0.78, 0.102, 0.055).rotation.z = Math.PI / 2
  sign(train, 'doors', 0.783, 1, -0.92, 0.21, 0.12, navy, '#ffffff', -Math.PI / 2)
  // Opposing arrows on the switches remain legible from the platform.
  for (const [x, z] of [[1.193, -.72], [.735, -.78]])
    for (const side of [-1, 1]) for (const end of [-1, 1])
      box(trim, navy, x, 1.25 + end * .022, z + side * .042, .008, .065, .018).rotation.x = -side * end * .74
  target('doors', 0.788, 1.18, -0.83, 0.12, 0.64, 0.43)
  target('line', -0.914, 1.47, 0, 0.06, 0.6, 1.18)
  target('doors', 1.12, 1.15, -0.83, 0.16, 1.0, 0.53)
  target('threshold', 1, 1.25, 0, 0.15, 1.76, 1.28)

  if (coach > 0) sign(train, '↑  CAB  ·  01', 0, 1.99, -3.88, 1.14, 0.19)
  const nextCoach = coach < coaches.length - 1 ?
    sign(train, '0' + (coach + 2) + '  ·  ' + coaches[coach + 1], 0, 1.99, 3.88, 1.14, 0.19, navy, '#fff4b8', Math.PI) : undefined
  // Use the same coach-local picking transform as the rest of the train.
  const doors = targets.slice(2)
  // Brass switch box beside the driver's perch, facing the gangway.
  const selector = !coach ? group(train) : undefined
  const switches: T.Box3[] = []
  let lamp: T.MeshBasicMaterial | undefined
  if (selector) {
    selector.scale.setScalar(0.8)
    box(selector, '#40291e', 0, -0.82, -0.067, 0.073, 1.55, 0.08)
    box(selector, '#d19b4b', 0, 0, -0.015, 0.353, 0.684, 0.083)
    box(selector, navy, 0, 0, 0.024, 0.32, 0.65, 0.028)
    for (const [key, y] of [['drive', 0.151], ['pilot', -0.151]] as const) {
      const rim: T.Mesh = disk(selector, '#ffda80', 0, y, 0.051, 0.144, 0.042)
      rim.rotation.x = Math.PI / 2
      if (key === 'pilot') rim.material = lamp = new T.MeshBasicMaterial()
      const face = sign(selector, key === 'drive' ? 'depot' : 'pilot', 0, y, 0.074, 0.233, 0.233,
        key === 'drive' ? '#ffcb51' : '#8ddaff', navy)
      face.name = key === 'drive' ? 'Drive switch' : 'Auto switch'
      const bounds = new T.Box3()
      doors.push({ key, box: bounds })
      switches.push(bounds)
    }
    target('inspector', 0.72, 1.69, -0.98, 0.46, 0.59, 0.38)
    doors.push(...targets.splice(-1))
  }
  const kit = coach === 0 ? inspectorKit(train) : undefined
  if (kit) {
    kit.position.set(0.72, 1.48, -2.05)
    box(kit, '#332640', 0, 0.06, -0.142, 0.47, 0.88, 0.05)
    target('inspector', 0.72, 1.54, -2.053, 0.44, 0.74, 0.25)
  }
  const signal: T.Mesh = disk(train, '#ff7435', 0.781, 1.25, -0.78, 0.164, 0.034)
  signal.rotation.z = Math.PI / 2
  signal.material = new T.MeshBasicMaterial({ color: '#ff613a' })
  signal.visible = false
  const booth = group(train)
  const instruments = group(booth)
  const update = coach === 0 ? driver(booth, instruments, art, target) : undefined
  bake(instruments)
  bake(trim)
  const plane = new T.Plane(vec(0, 0, 1), -faceZ)
  return {
    pick(ray: T.Ray, driving: boolean, outside: boolean, bounds?: T.Box3) {
      let closest = Infinity, key = ''
      for (const item of footplate ? doors : targets) {
        const control = footplate && (item.key === 'drive' || item.key === 'pilot')
        if ((!control && (item.box.max.z < -3) !== driving) || (outside && item.box.max.x < 1)) continue
        if (item.box.containsPoint(ray.origin) || !ray.intersectBox(item.box, hit)) continue
        const distance = hit.distanceTo(ray.origin)
        // The tall seat hit area extends above its backrest. Aiming at the
        // visible kit directly behind it should pick up the kit instead.
        if (item.key === 'inspector' && kit?.visible && key !== 'doors') {
          bounds?.copy(item.box)
          return item.key
        }
        if (item.key === 'inspector') continue
        if (distance < closest) {
          closest = distance
          key = item.key
          bounds?.copy(item.box)
        }
      }
      return key
    },
    notch(ray: T.Ray) {
      return ray.intersectPlane(plane, hit) ? Math.round(clamp((hit.y - neutral) / step, -2, 3)) : undefined
    },
    nextCoach, update, kit, signal,
    footplate(active: boolean, seated: boolean, auto: boolean) {
      if (selector) {
        selector.visible = active
        // Swing the box to the window once seated to clear the gauges.
        // When boarding, keep it on the aisle side of the relief driver.
        if (active && (!footplate || selector.userData.seated !== seated)) {
          selector.userData.seated = seated
          selector.rotation.y = seated ? 0.24 : 0
          if (seated) selector.position.set(-0.758, 1.67, -1.5)
          else selector.position.set(-0.27, 1.63, -1.15)
          selector.updateMatrix()
          switches.forEach((bounds, i) => {
            const center = vec(0, i ? -0.151 : 0.151, 0.074).applyMatrix4(selector.matrix)
            bounds.setFromCenterAndSize(center, vec(0.33, 0.24, 0.1))
          })
        }
      }
      lamp?.color.set(auto ? '#44ff94' : '#d85343')
      train.userData.footplate = footplate = active
      booth.visible = !active
      if (kit) {
        kit.scale.setScalar(active ? 0.56 : 1)
        kit.position.set(0.72, active ? 1.69 : 1.48, active ? -0.98 : -2.05)
      }
    },
  }
}

function driver(train: T.Group, trim: T.Group, art: PanelArt,
  target: (key: string, x: number, y: number, z: number, w: number, h: number, d: number) => void) {
  // Passenger vestibule and the glazed driving compartment.
  const door = group(train)
  for (const side of [-1, 1]) {
    box(trim, '#e4f0e3', side * 0.747, 1.25, -2.37, 0.48, 1.76, 0.1)
    box(trim, navy, side * 0.515, 1.25, -2.28, 0.047, 1.76, 0.1)
  }
  box(trim, navy, 0, 2.03, -2.33, 1.08, 0.19, 0.12)
  const header = sign(train, 'DRIVE', 0, 2.03, -2.25, 0.66, 0.17)
  // At eye height the switch stays below the XR launcher shortcut.
  sign(train, 'doors', -0.73, 1.43, -2.22, 0.27, 0.27, '#ffc64b', navy)
  target('cabDoor', -0.73, 1.43, -2.215, 0.43, 0.37, 0.14)
  box(door, navy, 0, 1.25, -2.30, 1.02, 1.74, 0.06)
  box(door, '#18648e', 0, 1.24, -2.26, 0.93, 1.65, 0.04)
  box(door, '#97e1ed', 0, 1.62, -2.228, 0.75, 0.66, 0.03)
  box(door, '#f9c343', -0.36, 1.08, -2.19, 0.05, 0.29, 0.07)
  sign(door, 'DRIVE', 0, 1.6, -2.19, 0.68, 0.21)
  target('drive', 0, 1.28, -2.24, 1.02, 1.79, 0.13)
  const lamp = disk(door, '#d52d45', 0.02, 1.09, -2.16, 0.12, 0.085)
  lamp.rotation.x = Math.PI / 2
  lamp.material = lamp.material.clone()
  disk(door, navy, 0.02, 1.09, -2.21, 0.15, 0.05).rotation.x = Math.PI / 2
  const off = sign(door, 'AUTO OFF', 0.02, 0.85, -2.185, 0.61, 0.15)
  const on = sign(door, 'AUTO ON', 0.02, 0.85, -2.185, 0.61, 0.15)
  target('pilot', 0.02, 1.02, -2.13, 0.64, 0.51, 0.08)
  // One physical control surface for the mouse, fingers and tracked rays.
  const display = instruments(train)
  // Taps on the monitor must not count as windscreen exit taps.
  target('monitor', -0.4, 1.43, -3.48, 0.405, 0.27, 0.02)
  for (const x of [-0.455, 0.455]) {
    box(trim, '#101e2b', x, 1, -3.551, 0.37, 0.548, 0.034)
    box(trim, '#283b4e', x, 1, -3.532, 0.352, 0.53, 0.008)
    for (const dx of [-0.154, 0.154]) for (const y of [0.758, 1.242])
      disk(trim, '#8996a1', x + dx, y, -3.525, 0.009, 0.008).rotation.x = Math.PI / 2
  }
  const switches = { handover: 1.195, horn: 1.065, doors: 0.935, lights: 0.805 }
  const cap = (key: string, y: number) => mount(train, art.caps[key], -0.455, y, faceZ, 0.225, 0.118)
  const robot = cap('pilot', switches.handover)
  const manual = cap('manual', switches.handover)
  cap('horn', switches.horn)
  const warning = cap('warning', switches.doors)
  const open = cap('open', switches.doors)
  const moving = cap('doors', switches.doors)
  const shut = cap('shut', switches.doors)
  const lit = cap('lights', switches.lights)
  const dark = cap('dark', switches.lights)
  for (const [key, y] of Object.entries(switches)) {
    box(trim, '#0d1c29', -0.455, y, -3.519, 0.245, 0.12, 0.022)
    target(key, -0.455, y, faceZ, 0.38, 0.13, 0.04)
  }
  const mid = neutral + step / 2
  mount(train, art.scale, 0.527, mid, faceZ, 0.16, 0.51)
  box(trim, '#607384', 0.38, mid, -3.523, 0.067, 0.48, 0.008)
  box(trim, '#071522', 0.38, mid, -3.516, 0.053, 0.466, 0.009)
  const lever = group(train, 0.38, neutral, faceZ)
  box(lever, '#8194a5', 0, 0, 0, 0.038, 0.044, 0.05)
  box(lever, '#0c1924', 0, 0, 0.028, 0.144, 0.064, 0.047)
  box(lever, '#f6b846', 0, 0.003, 0.046, 0.154, 0.046, 0.029)
  for (const x of [-0.026, 0, 0.026])
    box(lever, '#ad6723', x, 0.003, 0.062, 0.007, 0.03, 0.006)
  target('lever', 0.45, mid, faceZ, 0.39, 0.56, 0.08)
  bake(lever)
  // Highlight the physical control in the cab, including in tracked views.
  const guide = group(train)
  const gold = '#ffd455'
  for (const side of [-1, 1]) {
    box(guide, gold, 0, side * 0.059, 0, 0.234, 0.009, 0.004)
    box(guide, gold, side * 0.116, 0, 0, 0.009, 0.118, 0.004)
  }
  bake(guide)
  const glow = new T.MeshBasicMaterial({ color: gold, transparent: true, depthWrite: false })
  const rim = guide.children[0] as T.Mesh
  rim.material = glow
  guide.visible = false
  return (style: string, trip: ReturnType<typeof service>, lights: boolean, active: boolean, notch: number,
    slide: number, warn: boolean, lesson: boolean, pulse: number) => {
    const auto = trip.automatic
    display(style, trip, active)
    const ready = trip.stage === 'ready'
    guide.visible = active && lesson && !auto && !warn &&
      (ready || trip.stage === 'waiting' || trip.stage === 'boarded')
    if (guide.visible) {
      guide.position.set(ready ? 0.466 : -0.455, ready ? neutral + step : switches.doors, faceZ + 0.004)
      guide.scale.set(ready ? 1.13 : 1, ready ? 0.66 : 1, 1)
      glow.opacity = pulse
    }
    warning.visible = warn
    open.visible = !warn && trip.door === 1
    shut.visible = !warn && trip.door === 0
    moving.visible = !warn && trip.door > 0 && trip.door < 1
    lit.visible = lights
    dark.visible = !lights
    door.scale.x = 1 - slide * 0.975
    door.position.x = slide * 0.51
    door.visible = slide < 1
    header.visible = slide > 0.7
    robot.visible = auto
    manual.visible = !auto
    on.visible = auto
    off.visible = !auto
    lamp.material.color.set(auto ? '#18ee83' : '#f13e50')
    lever.position.y = neutral + notch * step
  }
}
