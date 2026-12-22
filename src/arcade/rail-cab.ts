import * as T from 'three'
import { bake, box, clamp, disk, group, vec } from './common'
import { instruments } from './rail-instruments'
import type { service } from './valley.mjs'
import { glyph } from './rail-hud'
import { coaches, seats } from './rail-walk.mjs'

const navy = '#142a44'
const neutral = 0.99, step = 0.09, faceZ = -3.45
const settings = ['fastBrake', 'brake', 'neutral', 'go', 'faster', 'fastest']
const colours = ['#ff737b', '#ffb36a', '#f8f9ed', '#90efd2', '#54e6ae', '#41df78']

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
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapLinearFilter
  const label = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }))
  parent.add(label)
  label.position.set(x, y, z)
  label.rotation.y = yaw
  return label
}

export function cabControls(train: T.Group, coach: number) {
  const trim = group(train)
  const hit = vec()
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
  target('doors', 0.788, 1.18, -0.83, 0.12, 0.64, 0.43)
  target('line', -0.914, 1.47, 0, 0.06, 0.6, 1.18)
  target('doors', 1.12, 1.15, -0.83, 0.16, 1.0, 0.53)
  target('threshold', 1, 1.25, 0, 0.15, 1.76, 1.28)

  if (coach > 0) sign(train, '↑  CAB  ·  01', 0, 1.99, -3.88, 1.14, 0.19)
  if (coach < coaches.length - 1)
    sign(train, '0' + (coach + 2) + '  ·  ' + coaches[coach + 1], 0, 1.99, 3.88, 1.14, 0.19, navy, '#fff4b8', Math.PI)
  const update = coach === 0 ? driver(train, trim, target) : undefined
  bake(trim)
  const plane = new T.Plane(vec(0, 0, 1), -faceZ)
  return {
    pick(ray: T.Ray, driving: boolean, outside: boolean, fork: boolean) {
      let closest = Infinity, key = ''
      for (const item of targets) {
        if (!fork && (item.key === 'tunnel' || item.key === 'village')) continue
        const dashboard = item.box.max.z < -3
        if (dashboard !== driving || (outside && item.box.max.x < 1)) continue
        if (item.box.containsPoint(ray.origin) || !ray.intersectBox(item.box, hit)) continue
        const distance = hit.distanceTo(ray.origin)
        if (distance < closest) {
          closest = distance
          key = item.key
        }
      }
      return key
    },
    notch(ray: T.Ray) {
      return ray.intersectPlane(plane, hit) ? Math.round(clamp((hit.y - neutral) / step, -2, 3)) : undefined
    },
    update,
  }
}

function driver(train: T.Group, trim: T.Group,
  target: (key: string, x: number, y: number, z: number, w: number, h: number, d: number) => void) {
  // Passenger vestibule and the glazed driving compartment.
  box(trim, '#e4f0e3', 0, 1.25, -2.37, 1.94, 1.76, 0.1)
  box(trim, navy, 0, 1.25, -2.30, 1.02, 1.74, 0.06)
  box(trim, '#18648e', 0, 1.24, -2.26, 0.93, 1.65, 0.04)
  box(trim, '#97e1ed', 0, 1.62, -2.228, 0.75, 0.66, 0.03)
  box(trim, '#f9c343', -0.36, 1.08, -2.19, 0.05, 0.29, 0.07)
  sign(train, 'DRIVE', 0, 1.6, -2.19, 0.68, 0.21)
  target('drive', 0, 1.28, -2.24, 1.02, 1.65, 0.13)
  const lamp = disk(train, '#d52d45', 0.02, 1.09, -2.16, 0.12, 0.085)
  lamp.rotation.x = Math.PI / 2
  lamp.material = lamp.material.clone()
  disk(trim, navy, 0.02, 1.09, -2.21, 0.15, 0.05).rotation.x = Math.PI / 2
  const off = sign(train, 'AUTO OFF', 0.02, 0.85, -2.185, 0.61, 0.15)
  const on = sign(train, 'AUTO ON', 0.02, 0.85, -2.185, 0.61, 0.15)
  target('pilot', 0.02, 1.02, -2.13, 0.64, 0.51, 0.08)
  // One physical control surface for the mouse, fingers and tracked rays.
  const display = instruments(train)
  const button = (key: string, y: number, bg: string, fg = navy, height = 0.153) =>
    sign(train, key, -0.44, y, -3.485, 0.35, height, bg, fg)
  button('horn', 1.17, '#ffd352')
  const open = button('open', 0.978, '#68eddb')
  const moving = button('doors', 0.978, '#ffba56')
  const shut = button('shut', 0.978, '#ff8589')
  const lit = button('lights', 0.805, '#fff4b1', navy, 0.13)
  const dark = button('dark', 0.805, '#50627b', '#fff', 0.13)
  for (const [key, y] of [['horn', 1.17], ['doors', 0.978], ['lights', 0.805]] as const) {
    box(trim, '#0c1a30', -0.44, y, -3.55, 0.38, 0.17, 0.07)
    target(key, -0.44, y, -3.485, 0.38, 0.17, 0.04)
  }
  const arrows = ['tunnel', 'village'].map((key, i) => {
    const x = i ? 0.118 : -0.118
    target(key, x, 1.366, -3.5, 0.22, 0.146, 0.025)
    const arrow = (bg: string, fg: string) => sign(train, key, x, 1.366, -3.5, 0.215, 0.135, bg, fg)
    return { selected: arrow('#68eddb', navy), idle: arrow(navy, '#fff') }
  })
  const lever = group(train)
  box(trim, '#08162c', 0.45, 1.035, -3.53, 0.39, 0.57, 0.06)
  box(trim, '#b8c9cd', 0.374, 1.035, -3.485, 0.03, 0.47, 0.035)
  for (const [i, setting] of settings.entries()) {
    const y = neutral + (i - 2) * step
    box(trim, '#b8c9cd', 0.425, y, -3.47, 0.1, 0.009, 0.01)
    sign(train, setting, 0.55, y, faceZ, 0.142, 0.078, colours[i], navy)
  }
  box(lever, '#f49b19', 0, 0, 0, 0.185, 0.074, 0.042)
  box(lever, '#ffde5a', 0, 0.012, 0.014, 0.19, 0.041, 0.025)
  lever.position.set(0.374, neutral, faceZ)
  target('lever', 0.45, 1.035, faceZ, 0.39, 0.56, 0.04)
  bake(lever)
  return (style: string, trip: ReturnType<typeof service>, lights: boolean, active: boolean, notch: number, fork: boolean) => {
    const auto = trip.automatic
    display(style, trip, active)
    open.visible = trip.door === 1
    shut.visible = trip.door === 0
    moving.visible = !open.visible && !shut.visible
    lit.visible = lights
    dark.visible = !lights
    on.visible = auto
    off.visible = !auto
    lamp.material.color.set(auto ? '#18ee83' : '#f13e50')
    lever.position.y = neutral + notch * step
    for (let i = 0; i < arrows.length; i++) {
      const selected = i === (trip.route > 0 ? 1 : 0)
      arrows[i].selected.visible = fork && selected
      arrows[i].idle.visible = fork && !selected
    }
  }
}
