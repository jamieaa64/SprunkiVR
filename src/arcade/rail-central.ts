import { hallFinish } from './rail-surfaces'
import * as T from 'three'
import { bake, box, group, vec } from './common'
import { coaches, kioskX, kioskZ, spacing, depth, landing, rear, stairX } from './rail-walk.mjs'
import type { service } from './valley.mjs'

const ink = '#122039', copper = '#ad531e', green = '#00816f', tile = '#fff4d8'

// One canvas per sign. The departure boards change only at service events.
export function sign(parent: T.Group, text: string, x: number, y: number, z: number,
  width: number, colour = ink, yaw = -Math.PI / 2, height = width * 0.19) {
  const face = document.createElement('canvas')
  face.width = 768
  face.height = Math.round(face.width * height / width)
  const c = face.getContext('2d')!
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }))
  panel.position.set(x, y, z)
  panel.rotation.y = yaw
  parent.add(panel)
  let last = ''
  function write(label: string) {
    if (label === last) return
    last = label
    c.fillStyle = colour
    c.fillRect(0, 0, face.width, face.height)
    const rows = label.split('\n')
    const h = face.height / rows.length
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + Math.round(h * 0.72) + 'px Fredoka, sans-serif'
    rows.forEach((row, i) => {
      c.fillStyle = i ? '#ffda65' : '#fffdf1'
      c.fillText(row, 384, (i + 0.52) * h, 722)
    })
    map.needsUpdate = true
  }
  write(text)
  return write
}

export function departureBoard(parent: T.Group, z: number) {
  const write = sign(parent, 'Sprunki Central', 6.31, 2.04, z, 3.42, ink, -Math.PI / 2, 0.97)
  return (trip: ReturnType<typeof service>, arriving: boolean) => {
    const { stage, line, next } = trip
    const status = arriving ? 'Arriving' : stage === 'running' || stage === 'docking' ? 'Departed' :
      stage === 'closing' || stage === 'ready' ? 'Departing' :
        stage === 'leaving' ? 'Alighting' : trip.door ? 'Boarding' : 'At platform'
    write(line.name + '\n' + line.stations[next] + '   ·   ' + status)
  }
}

// The platforms share an X/Z footprint. Only the train's local origin
// changes when crossing the midpoint of this enclosed, continuous stairwell.
export function central(world: T.Group) {
  const hall = group(world)
  const shell = group(hall)
  const pavement = group(hall)
  for (const [start, end] of [[-124, -2.75], [rear + 2.75, 124]])
    box(pavement, '#86cb69', 8.5, -0.56, (start + end) / 2, 4.02, 0.32, end - start)
  bake(pavement)
  const hit = vec()
  const local = new T.Ray()
  const buttons: { box: T.Box3; key: string }[] = []
  const boards: ReturnType<typeof departureBoard>[] = []
  for (const below of [false, true]) {
    const y = below ? -depth : 0, z = below ? rear : 0
    const colour = below ? green : copper
    const label = below ? '↑  Valley Line' : '↓  Underground'
    const dir = below ? 1 : -1
    const base = group(shell, 0, y, z)
    box(base, '#f3dab0', 8.39, 0.29, 0, 4.02, 0.22, 5.5)
    box(base, ink, 8.39, 3.73, 0, 4.02, 0.24, 5.5)
    box(base, tile, 10.36, 2, 0, 0.18, 3.44, 5.5)
    box(base, tile, stairX, 2, dir * 2.7, 3.58, 3.44, 0.16)
    box(base, colour, 10.24, 1.6, 0, 0.07, 0.32, 5.5)
    box(base, '#fff4be', stairX, 3.58, 0, 0.34, 0.06, 4.8)
    for (const side of [-1, 1]) {
      box(base, tile, 6.59, 1.97, side * 2.04, 0.3, 3.45, 1.44)
      box(base, ink, 6.42, 2, side * 1.37, 0.27, 3.47, 0.19)
      box(base, '#9bafbf', 6.68, 0.88, side * 1.34, 1.14, 1.06, 0.33)
      box(base, ink, 6.68, 1.44, side * 1.34, 1.15, 0.09, 0.34)
      box(base, '#4dffae', 6.1, 1.23, side * 1.34, 0.04, 0.13, 0.21)
      box(base, colour, 7.96, 0.415, side * 0.68, 2.99, 0.02, 0.08)
    }
    box(base, ink, 6.42, 2.98, 0, 0.26, 1.21, 3.3)
    sign(hall, label, 6.273, y + 2.89, z, 3.16, colour, -Math.PI / 2, 0.72)
    sign(hall, below ? '←  Up to Valley' : 'Cavern Line  →', 10.18, y + 1.66, z, 2.73, ink)
    // Step-free lift opposite the stairs. Its doors and platform sign
    // both accept a pointer, controller or hand ray.
    box(base, ink, stairX, 1.57, dir * 2.57, 2.14, 2.46, 0.12)
    for (const side of [-1, 1])
      box(base, '#8094aa', stairX + side * 0.48, 1.55, dir * 2.48, 0.91, 2.25, 0.12)
    sign(hall, 'Lift  ' + (below ? '↑' : '↓'), stairX, y + 2.98, z + dir * 2.46, 1.62, colour, below ? Math.PI : 0)
    buttons.push({ key: 'lift', box: new T.Box3().setFromCenterAndSize(vec(stairX, y + 1.76, z + dir * 2.46), vec(2.2, 3, 0.22)) })
    buttons.push({ key: 'transfer', box: new T.Box3().setFromCenterAndSize(vec(6.32, y + 2.9, z), vec(0.25, 0.88, 3.18)) })
    boards.push(departureBoard(group(hall, 0, y), below ? 12.95 : 4.25))
  }
  const run = rear - 2 * landing
  const slope = group(shell, stairX, 0.4 - depth / 2, rear / 2)
  slope.rotation.x = Math.atan2(depth, run)
  const length = Math.hypot(run, depth)
  box(slope, ink, 0, -0.29, 0, 3.25, 0.5, length + 0.32)
  box(slope, '#31415a', 0, 2.95, 0, 3.35, 0.25, length + 2.6)
  for (const side of [-1, 1]) {
    box(slope, '#c2e4ed', side * 1.63, 1.38, 0, 0.17, 3.7, length + 2.47)
    box(slope, '#527690', side * 1.46, 0.36, 0, 0.23, 0.92, length)
    box(slope, ink, side * 1.46, 0.82, 0, 0.25, 0.11, length)
    box(slope, copper, side * 1.52, 1.44, 0, 0.08, 0.22, length)
    box(slope, '#fff6bc', side * 1.03, 2.8, 0, 0.16, 0.1, length)
  }
  // Both platforms share one fixed staircase. Keep the camera on the
  // continuous slope so the rider never bobs up and down on the risers.
  const count = 34, tread = run / count
  for (let i = 0; i < count; i++) {
    const z = landing + (i + 0.5) * tread
    const y = 0.4 - (i + 0.5) * depth / count
    box(shell, '#52657d', stairX, y - 0.12, z, 2.73, 0.24, tread)
    box(shell, '#ffd24c', stairX, y + 0.008, z + tread * 0.42, 2.71, 0.016, 0.05)
  }
  hallFinish('stairs', bake(shell))
  return {
    hall,
    pick(source: T.Ray, bounds?: T.Box3) {
      const ray = local.copy(source)
      ray.origin.sub(hall.position)
      for (const { box, key } of buttons)
        if (ray.intersectBox(box, hit) && hit.distanceTo(ray.origin) < 5.8) {
          bounds?.copy(box).translate(hall.position)
          return key
        }
      return ''
    },
    update(below: boolean, trip: ReturnType<typeof service>, cutaway: boolean) {
      const z = trip.distance - (trip.station === 0 ? 0 : trip.line.span)
      hall.visible = !(below && cutaway) && (trip.station === 0 || trip.next === 0) && Math.abs(z) < 220
      if (!hall.visible) return
      hall.position.set(0, below ? depth : 0, z)
      pavement.visible = !below
      boards[Number(below)](trip, trip.next === 0)
    },
  }
}

// Each platform has a ticket machine opposite the queue at each doorway.
export function terminals(world: T.Group) {
  const bank = group(world)
  const unit = new T.Group()
  const shell = group(unit)
  box(shell, ink, 0, 0.54, 0, 0.58, 0.23, 0.43)
  box(shell, '#14798c', 0, 0.83, 0, 0.46, 0.42, 0.25)
  box(shell, '#ffb431', 0, 1.43, 0, 0.81, 0.87, 0.29)
  // Set the stem back from the casing and stagger the rear surfaces.
  // Overlapping flush faces flickered when seen from the track side.
  box(shell, ink, 0, 1.44, -0.15, 0.71, 0.75, 0.042)
  box(shell, '#14798c', 0, 1.44, -0.176, 0.633, 0.672, 0.022)
  for (let i = 0; i < 4; i++) box(shell, ink, 0, 1.29 + i * 0.071, -0.19, 0.42, 0.031, 0.016)
  box(shell, ink, 0, 1.44, 0.14, 0.73, 0.77, 0.05)
  box(shell, '#fff9df', 0, 1.45, 0.17, 0.64, 0.36, 0.02)
  for (const [i, colour] of [green, copper, '#7042cb', '#009cc2'].entries()) {
    const y = 1.57 - i * 0.082
    box(shell, colour, 0, y, 0.184, 0.53, 0.04, 0.01)
    for (const x of [-0.21, 0, 0.21])
      box(shell, colour, x, y, 0.19, 0.066, 0.069, 0.013)
  }
  box(shell, ink, 0, 0.87, 0.133, 0.31, 0.055, 0.03)
  box(shell, tile, 0, 0.86, 0.19, 0.21, 0.015, 0.1)
  hallFinish('stairs', bake(shell))
  sign(unit, 'STATIONS', 0, 1.728, 0.172, 0.67, ink, 0, 0.16)
  sign(unit, 'TAP  →', 0, 1.164, 0.172, 0.61, green, 0, 0.148)
  const boxes = coaches.map((_, i) => {
    const panel = unit.clone()
    panel.scale.setScalar(0.88)
    panel.position.set(kioskX, 0.05, kioskZ + spacing * i)
    panel.rotation.y = 0.84
    bank.add(panel)
    return new T.Box3().setFromCenterAndSize(vec(kioskX, 1.16, panel.position.z), vec(0.68, 1.36, 0.68))
  })
  const hit = vec()
  return {
    pick(ray: T.Ray, bounds?: T.Box3) {
      const box = boxes.find(b => ray.intersectBox(b, hit) && hit.distanceTo(ray.origin) < 6)
      if (box) bounds?.copy(box)
      return !!box
    },
    update(trip: ReturnType<typeof service>) {
      bank.position.z = trip.distance > trip.line.span / 2 ? trip.distance - trip.line.span : trip.distance
      bank.visible = Math.abs(bank.position.z) < 214
    },
  }
}

// A platform-side call point shared by all levels of Central.
export function skyLift(parent: T.Group) {
  const level = group(parent)
  const root = group(level, 6.22, 0, -3.49)
  const shell = group(root)
  const blue = '#00688e'
  box(shell, ink, 0.87, 1.88, 0, 1.79, 3.19, 2.65)
  for (const side of [-1, 1]) {
    box(shell, '#94cddd', -0.059, 1.55, side * 0.539, 0.074, 2.27, 1.025)
    box(shell, blue, -0.106, 1.88, side * 0.54, 0.032, 0.74, 0.65)
    box(shell, '#67fff0', -0.055, 1.65, side * 1.193, 0.067, 2.55, 0.05)
  }
  hallFinish('stairs', bake(shell))
  const write = sign(root, '↑  Skyrail', -0.091, 3.05, 0, 2.42, blue, -Math.PI / 2, 0.58)
  // Give the player facing the train a shortcut on top of the first terminal.
  const marker = group(level, kioskX - 0.13, 1.86, kioskZ + 0.14)
  marker.rotation.y = 0.84
  box(marker, ink, 0.12, -0.075, 0, 0.064, 0.24, 0.05)
  box(marker, ink, 0, 0.07, 0, 0.69, 0.294, 0.052)
  const shortcut = sign(marker, '↑ Skyrail', 0, 0.07, 0.03, 0.66, blue, 0, 0.246)
  // The labelled floors go straight to the other Central platforms.
  const floors = [
    ['skyrail', 'Skyrail', blue], ['metro', 'City Metro', '#6742bb'],
    ['valley', 'Valley Line', green], ['underground', 'Underground', copper],
  ]
  box(root, ink, -0.135, 1.55, 0, 0.048, 1.93, 1.75)
  floors.forEach(([, label, colour], i) =>
    sign(root, label, -0.165, 2.24 - i * 0.46, 0, 1.68, colour, -Math.PI / 2, 0.409))
  const area = new T.Box3(vec(6.05, 0.37, -4.82), vec(6.4, 3.52, -2.16))
  const button = new T.Box3().setFromCenterAndSize(vec(marker.position.x, 1.93, marker.position.z), vec(0.5, 0.29, 0.54))
  const hit = vec()
  return {
    pick(ray: T.Ray, bounds?: T.Box3) {
      if (!level.visible) return ''
      if (ray.intersectBox(button, hit) && hit.distanceTo(ray.origin) < 6) {
        bounds?.copy(button)
        return 'skyLift'
      }
      if (!ray.intersectBox(area, hit) || hit.distanceTo(ray.origin) >= 6) return ''
      bounds?.copy(area)
      const floor = floors[Math.round((2.24 - hit.y) / 0.46)]
      return floor && Math.abs(hit.z + 3.49) < 0.86 ? 'floor-' + floor[0] : 'skyLift'
    },
    update(trip: ReturnType<typeof service>, sky: boolean, cutaway: boolean) {
      const z = trip.distance - (trip.station === 0 ? 0 : trip.line.span)
      level.visible = !cutaway && (trip.station === 0 || trip.next === 0) && Math.abs(z) < 205
      level.position.z = z
      if (level.visible) {
        write(sky ? '↓  Valley Line' : '↑  Skyrail')
        shortcut(sky ? '↓ Valley' : '↑ Skyrail')
      }
    },
  }
}
