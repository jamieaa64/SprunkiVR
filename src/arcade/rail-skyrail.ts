import { margin } from './rail-sight.mjs'
import { clad } from './rail-facades'
import { platformFinish, trackFinish } from './rail-surfaces'
import { sectionAt } from './rail-landscape.mjs'
import { pieces } from './pieces'
import * as T from 'three'
import { terrain, groundBatch } from './rail-terrain'
import { skyHall, platformCanopy } from './rail-architecture'
import { bake, ball, box, cone, disk, group, pine } from './common'
import { beam, gold, ice, ink, sides, snow } from './rail-body'
import { departureBoard, sign } from './rail-central'
import { rear } from './rail-walk.mjs'
import { lineSignals } from './rail-signals'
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
  platformCanopy(cover, 'sky', id, tint)
  skyHall(g, id, tint)
  bake(g)
  bake(cover)
  platformFinish('skyrail', g, cover)
  bake(glass)
  for (const mesh of glass.children) (mesh as T.Mesh).material = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.29, depthWrite: false,
  })
  return { root, cover, glass, board }
}

// Broad-leaf street trees contrast with the conifers on the garden roofs.
function tree(g: T.Group, x: number, y: number, z: number, n: number) {
  const height = 3.5 + n * .29
  box(g, '#815942', x, y + height / 2, z, .31, height, .31)
  ball(g, '#267658', x, y + height, z, 1.79, 1.72, 1.94)
  ball(g, n % 3 ? '#72af4c' : '#d59740', x - .31, y + height + .83, z + .48, 1.48, 1.36, 1.58)
}

// Reuse small, baked city blocks. Keep the road directly under the beam
// clear so the view through the lounge floor moves across lanes and cars.
function block(id: number, variant: number) {
  const g = new T.Group(), ground = new T.Group()
  const lake = id === 3, garden = id === 2
  if (!lake) box(ground, garden ? '#70bc70' : '#52627a', 0, floor - 0.3, 0, 480, 0.6, 20.02)
  for (const side of sides) {
    const n = ([0, 3, 1, 4][variant] + id + (side > 0 ? 2 : 0)) % 6
    const accent = [mint, '#ff668e', '#ffd254', '#b697ff', '#64d9ff', '#ff945d'][n]
    if (lake) {
      box(ground, '#689567', side * 147, floor + .05, 0, 186, 1.7, 20)
      // A low stone promenade, with a continuous coping and planted terraces.
      clad('brick', g, '#91887b', side * 50, floor + .25, 0, 8, 2.2, 20)
      clad('paving', g, '#eedec4', side * 50, floor + 1.44, 0, 8.2, .23, 20)
      box(g, '#6aa958', side * 50, floor + 1.66, 0, 2.7, .34, 17)
      for (const z of [-5, 4]) tree(g, side * 50, floor + 1.8, z, (n + z + 6) % 6)
      if ((variant + side + 1) % 4 === 0) {
        const boat = group(g, side * (23 + n), floor, n - 3)
        boat.rotation.y = side * (.3 + n * .28)
        boat.userData.boat = true
        box(boat, ink, 0, -.01, 0, 1.74, .74, 5.6)
        box(boat, snow, 0, .42, 0, 1.92, .28, 5.86)
        box(boat, '#ba7652', 0, .56, 0, 1.63, .09, 5.6)
        box(boat, ink, 0, 3.6, 0, .1, 6.3, .1)
        for (const direction of sides) {
          const shape = new T.Shape()
          shape.moveTo(.12, .83)
          shape.lineTo(2.66, 1.08)
          shape.lineTo(.12, direction === 1 ? 6.53 : 5.35)
          const sail = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: false }),
            new T.MeshLambertMaterial({ color: direction === 1 ? snow : accent }))
          sail.rotation.y = direction * 1.4
          boat.add(sail)
        }
      }
    } else {
      const road = group(g)
      road.userData.road = true
      for (let z = -9; z < 10; z += 4) box(road, snow, side * 4, floor + 0.02, z, 0.15, 0.03, 1.91)
      const x = side * (n % 2 ? 2.3 : 5.7)
      box(road, accent, x, floor + 0.6, n - 3, 1.95, 1.06, 4.16)
      box(road, ink, x, floor + 1.37, n - 3, 1.79, 0.52, 2.88)
      box(road, snow, x, floor + 1.66, n - 3, 1.82, 0.09, 1.91)
      for (const end of sides) {
        box(road, ink, x, floor + .34, n - 3 + end * 1.31, 2.02, .61, .59)
        box(road, end === side ? gold : '#ed4557', x, floor + .73, n - 3 + end * 2.09, 1.64, .14, .06)
      }
      clad('paving', road, '#c4c6c6', side * 10, floor + .09, 0, 4.8, .21, 20)
      box(road, snow, side * 7.51, floor + .08, 0, .2, .27, 20)
      box(road, ink, side * 8.1, floor + 3.3, 5, .14, 6.6, .14)
      box(road, snow, side * 7.4, floor + 6.56, 5, 1.62, .18, .41)
      tree(road, side * 9.4, floor + .21, -5, n)
      const h = garden ? 11 + n : 16 + n * 4
      const tower = group(g, side * (17 + n * 0.82), floor, 0)
      const tint = ['#c7d6e2', '#535792', '#316575', '#df9e82', '#5d7392', '#2b8084'][n]
      clad(n % 3 ? 'glass' : 'masonry', tower, tint, 0, h / 2, 0, 10, h, 12)
      for (const end of sides) {
        box(tower, '#b2d0db', -side * 5.08, h / 2, end * 5.86, .29, h, .35)
        if (n % 2) box(tower, '#def0f2', end * 3.13, h / 2, 0, .22, h, 12.38)
      }
      box(tower, ink, 0, h - .46, 0, 10.48, .35, 12.39)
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
        clad('vent', tower, ice, 0, h + 1.1, 0, 6, 1.9, 7.4)
        disk(tower, ink, 0, h + 3.8, 0, 0.15, 4.5)
        ball(tower, gold, 0, h + 6.18, 0, 0.3)
      }
    }
    for (let j = 0; j < 3; j++) {
      const h = 17 + (j * 9 + n * 7) % 26
      const x = side * ((lake ? 59 : 37) + 11 * j)
      const z = j * 5 - 5
      const paint = ['#739ab0', '#b7ceda', '#98adde'][j]
      clad((n + j) % 3 ? 'glass' : 'masonry', g, paint, x, floor + h / 2, z, 10, h, 9)
      if ((n + j) % 3 === 1) {
        clad('glass', g, paint, x, floor + h + 5, z, 7, 10, 7)
        box(g, snow, x, floor + h + 10, z, 7.16, .4, 7.16)
      } else clad('vent', g, '#637489', x, floor + h + 1, z, 6.6, 2.1, 6)
    }
  }
  return terrain(g, ground, lake ? { x: 0, y: floor, z: 0, width: 92, banks: 2 } : undefined)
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
  bake(g)
  trackFinish('beam', g)
  return g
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

export function* skyrail(parent: T.Group) {
  const stops = yield* pieces(stations.length, i => station(parent, stations[i], i))
  tower(stops[4].root)
  const bridge = crossing()
  const crossings = [bridge.clone(), bridge, bridge.clone()]
  parent.add(...crossings)
  const blocks = yield* pieces(stations.length, id => Array.from({ length: 4 }, (_, i) => block(id, i)))
  const ground = groundBatch(parent, 2 * (span + 2 * margin) / 20, span)
  const tiles: { tile: T.Group; s: number; streets: T.Group }[] = []
  for (let s = 10 - margin; s < span + margin; s += 20) {
    const tile = group(parent)
    tile.add(viaduct(s))
    const streets = group(tile)
    if (tiles.length % 4 === 0) yield
    tiles.push({ tile, s, streets })
  }
  const signals = lineSignals(parent, span, 1.82, 13, skyX)
  return (trip: ReturnType<typeof service>, cutaway: boolean, _dt: number, time: number, low: boolean) => {
    const { station, distance, next } = trip
    const changed = ground.begin(distance, station, next, low, time)
    for (const { tile, s, streets } of tiles) {
      tile.position.z = distance - s
      tile.visible = Math.abs(tile.position.z) < (low ? 312 : 436)
      if (!changed) continue
      const { sector, local, district } = sectionAt(trip, s)
      const id = sector === 2 && local > 70 && local < span - 70 ? 3 : district
      streets.position.x = (id === 3 ? 13 : skyX(s)) - gap / 2
      ground.put(blocks[id][(s + 590) / 20 % 4], streets, s)
    }
    ground.end()
    for (let i = 0; i < crossings.length; i++) {
      const start = (i - 1) * span
      const crossing = crossings[i]
      if (changed) crossing.visible = sectionAt(trip, start).sector === 2
      crossing.position.z = distance - start
    }
    for (const [id, stop] of stops.entries()) {
      stop.root.position.z = distance - (station === id ? 0 : span)
      stop.root.visible = (station === id || next === id) && Math.abs(stop.root.position.z) < (low ? 290 : 356)
      if (!stop.root.visible) continue
      stop.cover.visible = stop.glass.visible = !cutaway
      stop.board(trip, id === next)
    }
    signals(trip)
  }
}
