import * as T from 'three'
import { bake, ball, box, cone, disk, group, pine } from './common'
import { beam, gold, ice, ink, sides, snow } from './rail-body'
import { departureBoard, sign } from './rail-central'
import { rear, spacing } from './rail-walk.mjs'
import { signal } from './rail-valley'
import { skyrailLine, skyX, type service } from './valley.mjs'

const { stations, span } = skyrailLine
const blue = '#006482', mint = '#29f5cc', floor = -19, gap = 3.8
const colours = [blue, '#c42c78', '#087a5e', '#2458bb', '#7440bc']

function station(parent: T.Group, name: string, id: number) {
  const root = group(parent)
  const g = group(root), cover = group(root), glass = group(root)
  const tint = colours[id], length = rear + 18, mid = rear / 2
  box(g, ink, 3.9, -0.08, mid, 5.4, 0.79, length)
  box(g, '#e9f5f1', 3.9, 0.35, mid, 5.4, 0.1, length)
  box(g, tint, 1.176, 0.04, mid, 0.06, 0.44, length)
  box(g, mint, 1.173, 0.28, mid, 0.08, 0.045, length)
  box(g, gold, 1.43, 0.407, mid, 0.12, 0.018, length)
  for (let z = -8; z <= rear + 8; z++) {
    box(g, ink, 1.261, 0.406, z, 0.066, 0.02, 0.6)
    box(g, '#99b2bf', 4, 0.403, z, 4.8, 0.008, 0.015)
  }
  for (const side of sides) {
    const z = mid + (length / 2 - 0.11) * side
    box(g, tint, 3.91, 1.42, z, 5.36, 0.092, 0.11)
    box(glass, ice, 3.91, 0.903, z, 5.29, 1, 0.04)
    for (const x of [1.31, 3.92, 6.43]) box(g, ink, x, 0.93, z, 0.082, 1, 0.1)
  }
  for (let i = 0; i <= 6; i++) {
    const z = mid + (i - 3) * 5.94
    box(g, ink, 6.42, 1.97, z, 0.18, 3.15, 0.21)
    beam(cover, snow, [6.42, 2.7, z], [4.42, 3.85, z], 0.14)
    beam(cover, tint, [6.53, 3.46, z], [1.16, 4.31, z], 0.175)
    if (i % 2) {
      box(g, '#436486', 3.94, -9.9, z, 2.1, 19, 1.69)
      box(g, tint, 3.94, -1.16, z, 4.82, 1.55, 1.74)
    }
  }
  box(glass, '#73dfff', 6.45, 1.94, mid, 0.033, 3.1, length)
  box(glass, '#83e8ff', 3.83, 3.9, mid, 5.58, 0.05, length).rotation.z = -0.157
  box(g, tint, 6.39, 1.23, mid, 0.12, 0.092, length)
  box(cover, snow, 1.21, 4.308, mid, 0.25, 0.32, length)
  box(cover, mint, 1.15, 4.11, mid, 0.118, 0.085, length)
  for (const z of [0, mid, rear]) {
    box(g, ink, 6.34, 2.16, z, 0.16, 0.984, 4.53)
    sign(root, name, 6.241, 2.16, z, 4.38, tint)
    sign(cover, name, 3.54, 3.15, z - 5.48, 3.86, tint, 0)
    for (const x of [2.27, 4.89]) box(cover, ink, x, 3.72, z - 5.48, 0.06, 0.75, 0.061)
  }
  // A window on the opposite side stays visible from a seat.
  for (const z of [-2, 16]) {
    box(g, ink, -5.85, 0.58, z, 0.21, 3.42, 0.22)
    box(g, ink, -4.82, -1.11, z, 2.27, 0.25, 0.22)
    sign(root, name, -5.71, 1.89, z, 4.31, tint, Math.PI / 2)
  }
  const board = departureBoard(root, 13.55)
  bake(g)
  bake(cover)
  bake(glass)
  for (const mesh of glass.children) (mesh as T.Mesh).material = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.29, depthWrite: false,
  })
  return { root, cover, glass, board }
}

// Reuse small, baked city blocks. Keep the road directly under the beam
// clear so the view through the lounge floor moves across lanes and cars.
function block(id: number, variant: number) {
  const g = new T.Group()
  const lake = id === 3, garden = id === 2
  box(g, lake ? '#2eaccf' : garden ? '#70bc70' : '#52627a', 0, floor - 0.3, 0, 184, 0.6, 20.02)
  for (const side of sides) {
    const n = ([0, 3, 1, 4][variant] + id + (side > 0 ? 2 : 0)) % 6
    const accent = [mint, '#ff668e', '#ffd254', '#b697ff', '#64d9ff', '#ff945d'][n]
    if (lake) {
      for (let i = 0; i < 8; i++)
        box(g, i % 2 ? '#a3f9fa' : '#54c3e3', side * (2 + (i * 7 + n) % 23),
          floor + 0.028, i * 2.45 - 9, 1 + (i * 5) % 4, 0.04, 0.28)
      if (n % 2) {
        const boat = group(g, side * (11 + n), floor, n - 3)
        box(boat, snow, 0, 0.25, 0, 1.62, 0.62, 4.9)
        box(boat, ink, 0, 2.77, 0, 0.1, 5.38, 0.1)
        for (let i = 0; i < 9; i++)
          box(boat, i < 3 ? accent : snow, 0, 1.05 + i * 0.48, 0.105 * (9 - i), 0.08, 0.49, (9 - i) * 0.21)
      }
      for (let i = 0; i < 3; i++)
        cone(g, ['#49cacd', '#5397db', '#9874df'][i], side * (27 + i * 3 + n), floor + 4, i * 4 - 4, 5, 16 + n * 3 + i * 2)
    } else {
      for (let z = -9; z < 10; z += 4) box(g, snow, side * 4, floor + 0.02, z, 0.15, 0.03, 1.91)
      const x = side * (n % 2 ? 2.3 : 5.7)
      box(g, accent, x, floor + 0.6, n - 3, 1.95, 1.06, 4.16)
      box(g, ink, x, floor + 1.37, n - 3, 1.79, 0.52, 2.88)
      box(g, snow, x, floor + 1.66, n - 3, 1.82, 0.09, 1.91)
      const h = garden ? 11 + n : 16 + n * 4
      const tower = group(g, side * (17 + n * 0.82), floor, 0)
      box(tower, ['#356189', '#4951a2', '#27788d'][n % 3], 0, h / 2, 0, 10, h, 12)
      for (let y = 3; y < h; y += 3.5) {
        box(tower, '#9ee6f3', -side * 5.03, y, 0, 0.1, 1.56, 10.62)
        box(tower, '#80b4ce', 0, y, 0, 8.82, 1.52, 12.08)
      }
      box(tower, garden ? '#7cd868' : accent, 0, h, 0, 11.46, 0.64, 13)
      if (garden) {
        for (const z of [-4, 0, 4]) {
          pine(tower, -side * 2, h, z, 4 + (n + z + 4) % 3)
          box(tower, '#39aa67', -side * 5.61, h - 1.8, z, 0.63, 4 + n / 2, 1.3)
        }
        ball(tower, '#ffa9bc', side * 1.95, h + 3, 0, 3.2, 3.8, 3.3)
      } else if (id === 1) {
        box(tower, ink, -side * 5.17, 18, 0, 0.29, 6.6, 9.3)
        for (let i = -3; i <= 3; i++)
          box(tower, i % 2 ? mint : accent, -side * 5.35, 18, i * 1.18, 0.14, 1 + (n + i * i) % 5, 0.78)
      } else {
        box(tower, ice, 0, h + 1.1, 0, 6, 1.9, 7.4)
        disk(tower, ink, 0, h + 3.8, 0, 0.15, 4.5)
        ball(tower, gold, 0, h + 6.18, 0, 0.3)
      }
    }
    for (let j = 0; j < 3; j++) {
      const h = 17 + (j * 9 + n * 7) % 26
      box(g, ['#6598c5', '#81b5d8', '#98b9e0'][j], side * (39 + 11 * j), floor + h / 2, j * 6 - 6, 10, h, 9)
    }
  }
  return bake(g)
}

// Each 20 m tile contains two single beams. Short chords follow the same
// centreline as the running gear and leave the deck open to the street.
function viaduct(s: number) {
  const g = new T.Group()
  const x = skyX(s)
  box(g, '#587a9c', x - gap / 2, -10.12, 0, 1.06, 18.48, 1.48)
  box(g, snow, x - gap / 2, -1.36, 0, 5.15, 0.59, 1.12)
  for (const side of sides)
    beam(g, '#a1ccda', [x - gap / 2, -4.4, 0], [x - gap / 2 + side * 2, -1.44, 0], 0.43, 0.74)
  if (s === 10 || s === span + 10) {
    box(g, ink, 0.91, -0.48, -3, 2.15, 0.34, 0.56)
    beam(g, ink, [0, -1.01, -3], [1.82, -0.48, -3], 0.17)
  }
  for (const offset of [0, -gap]) {
    for (let i = -10; i < 10; i += 5) {
      const a = skyX(s + i), b = skyX(s + i + 5)
      const piece = group(g, (a + b) / 2 + offset, 0, -i - 2.5)
      piece.rotation.y = -Math.atan2(b - a, 5)
      const length = Math.hypot(5, b - a) + 0.022
      box(piece, snow, 0, -0.695, 0, 0.54, 0.83, length)
      box(piece, ink, 0, -0.244, 0, 0.58, 0.152, length)
      box(piece, '#01baba', 0, -0.628, 0, 0.557, 0.125, length)
    }
  }
  return bake(g)
}

function crossing() {
  const g = new T.Group()
  // Tie the stays and the guide beams together with curved edge girders.
  for (let s = 103; s < 297; s += 4) {
    const end = Math.min(s + 4, 297)
    for (const side of sides) {
      const offset = side * 4.72 - gap / 2
      beam(g, '#d33c57', [skyX(s) + offset, -1.34, -s], [skyX(end) + offset, -1.34, -end], 0.45, 0.59)
    }
  }
  for (const s of [148, 252]) {
    for (const side of sides) {
      const x = skyX(s) - gap / 2 + side * 6.1
      box(g, '#e45062', x, -1, -s, 1.26, 36, 1.62)
      box(g, snow, x, 16.51, -s, 1.3, 0.66, 1.73)
      ball(g, gold, x, 17.27, -s, 0.34)
      for (let i = 1; i < 6; i++) for (const dir of sides) {
        const end = s + dir * i * 9
        const anchor = skyX(end) - gap / 2 + side * 4.72
        beam(g, snow, [x, 9.6 + i * 1.19, -s], [anchor, -1.53, -end], 0.115)
        if (side === 1) box(g, '#e45062', skyX(end) - gap / 2, -1.42, -end, 9.94, 0.68, 0.6)
      }
    }
    box(g, '#ef5564', skyX(s) - gap / 2, 9.2, -s, 12.5, 0.97, 1.54)
  }
  return bake(g)
}

function tower(parent: T.Group) {
  const g = group(parent, -13, 0, 2)
  disk(g, '#47509c', 0, 0, 0, 2.8, 39)
  for (const y of [-6, 4, 15]) {
    disk(g, snow, 0, y, 0, 6.7, 0.8)
    disk(g, '#3aa5ce', 0, y + 1.55, 0, 6.1, 2.32)
    disk(g, '#af67ff', 0, y + 2.86, 0, 6.5, 0.45)
    for (let i = 0; i < 16; i++) {
      const a = Math.PI * i / 8
      box(g, snow, Math.cos(a) * 6, y + 1.5, Math.sin(a) * 6, 0.24, 2.5, 0.24)
    }
  }
  cone(g, '#7766cc', 0, 24, 0, 3, 13)
  ball(g, gold, 0, 30, 0, 0.7)
  bake(g)
}

export function skyrail(parent: T.Group) {
  const stops = stations.map((name, i) => station(parent, name, i))
  tower(stops[4].root)
  const bridge = crossing()
  parent.add(bridge)
  const blocks = stations.map((_, id) => Array.from({ length: 4 }, (_, i) => block(id, i)))
  const tiles: { tile: T.Group; s: number; streets: T.Group[] }[] = []
  for (let s = -110; s < span + 120; s += 20) {
    const tile = group(parent)
    tile.add(viaduct(s))
    const variant = (s + 110) / 20 % 4
    const streets = blocks.map(set => {
      const street = set[variant].clone()
      street.position.x = skyX(s) - gap / 2
      tile.add(street)
      return street
    })
    tiles.push({ tile, s, streets })
  }
  const departure = signal(parent, 1.82, 13)
  const arrival = signal(parent, 1.82, span + 13)
  const passing = Array.from({ length: 3 }, (_, i) => {
    const car = group(parent)
    box(car, snow, 0, 0.87, 0, 1.96, 1.93, 8.4)
    box(car, '#154366', 0, 1.38, 0, 2, 0.82, 8.44)
    box(car, '#ffab43', 0, 0.58, 0, 1.99, 0.35, 8.43)
    box(car, '#53e3ed', 0, 1.93, 0, 1.67, 0.29, 8.31)
    for (const z of [-3.8, -2.3, -0.72, 0.72, 2.3, 3.8]) box(car, snow, 0, 1.38, z, 2.02, 0.91, 0.11)
    box(car, '#008fb3', 0, 1.11, 0, 2.033, 1.85, 1.31)
    if (i !== 1) {
      const sign = i ? -1 : 1
      ball(car, '#154366', 0, 1.17, 4 * sign, 0.97, 0.87, 0.91)
      box(car, i ? '#ff6161' : ice, 0, 0.87, 4.81 * sign, 0.75, 0.125, 0.11)
    }
    return bake(car)
  })
  return (time: number, trip: ReturnType<typeof service>, cutaway: boolean) => {
    const { station, distance, next, stage } = trip
    const lake = Math.min(station, next) === 2
    for (const { tile, s, streets } of tiles) {
      tile.position.z = distance - s
      tile.visible = Math.abs(tile.position.z) < 138
      if (!tile.visible) continue
      const id = lake && s > 70 && s < span - 70 ? 3 : s < span / 2 ? station : next
      for (let i = 0; i < streets.length; i++) streets[i].visible = i === id
    }
    bridge.visible = lake && distance > 12 && distance < span - 12
    bridge.position.z = distance
    for (const [id, stop] of stops.entries()) {
      stop.root.position.z = distance - (station === id ? 0 : span)
      stop.root.visible = (station === id || next === id) && Math.abs(stop.root.position.z) < 144
      if (!stop.root.visible) continue
      stop.cover.visible = stop.glass.visible = !cutaway
      stop.board(trip, id === next)
    }
    departure(distance, stage === 'ready' || stage === 'running')
    arrival(distance, false)
    for (const [i, car] of passing.entries()) {
      const s = span / 2 - ((time * 12.5 + distance) % span) + distance + i * spacing
      car.visible = Math.abs(distance - s) < 113
      car.position.set(skyX(s) - gap, 0, distance - s)
      car.rotation.y = -Math.atan2(skyX(s + 1) - skyX(s - 1), 2)
    }
  }
}
