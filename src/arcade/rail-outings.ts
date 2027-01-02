import { mainline } from './rail-mainline.mjs'
import { tread, capWidth } from './rail-dimensions.mjs'
import * as T from 'three'
import { bakeStreet, clad, applyFinishes } from './rail-facades'
import { coastTiles } from './rail-coast'
import { inlet, milepost, railHeight } from './rail-shore.mjs'
import { bake, ball, box, group, pine } from './common'
import { country } from './rail-country.mjs'
import { platformFinish } from './rail-surfaces'
import { tunnelMaterial } from './rail-daylight.mjs'
import { beam, sides } from './rail-body'
import { sign } from './rail-central'
import { lineSignals } from './rail-signals'
import { distanceLine, newYorkLine, outingX, seasideLine, type service } from './valley.mjs'

type Trip = ReturnType<typeof service>
const dryTiles = [0, 1, 2, 4, 5, 6, 8, 9]
const steel = '#354c54', ivory = '#fff5dc', timber = '#83523b'

function station(parent: T.Group, line: Trip['line']) {
  const root = group(parent), g = group(root), canopy = group(root)
  const ny = line === newYorkLine, length = line === distanceLine ? 115 : 37
  const mid = length / 2 - 10
  box(g, ny ? '#445261' : '#957461', 3.85, -.20, mid, 5.32, 1.12, length - .04)
  box(g, ny ? '#b6bec2' : '#eadac3', 3.85, 0.38, mid, 5.36, 0.04, length)
  box(g, '#72604d', 1.16, .295, mid, .064, .088, length)
  const enamel = ny ? '#13594d' : line === seasideLine ? '#1c6870' : '#225646'
  const brass = '#d4ab60'
  const signs: ((name: string) => void)[] = []
  for (let z = -5; z < length - 10; z += 9) {
    box(g, steel, 5.95, 1.76, z, 0.21, 2.86, 0.25)
    box(g, ny ? '#0f715e' : '#296061', 5.95, 0.8, z, 0.36, 0.8, 0.42)
    box(canopy, steel, 4.36, 3.25, z, 4.82, 0.16, 0.16)
    beam(canopy, steel, [5.95, 2.5, z], [4.84, 3.25, z], 0.095)
    for (const y of [1.19, 2.86, 3.13]) box(g, brass, 5.95, y, z, .31, .063, .35)
    box(canopy, steel, 3.26, 3.19, z, .31, .08, 3.2)
    if (!ny) {
      // Cast-iron brackets with a curved lower chord and pendant valance.
      let last: [number, number, number] = [5.9, 2.39, z]
      for (let i = 1; i <= 6; i++) {
        const x = 5.9 - i * .56
        const y = 2.39 + .77 * Math.sqrt(1 - (1 - i / 6) ** 2)
        beam(canopy, enamel, last, [x, y, z], .085)
        box(canopy, enamel, x, (3.2 + y) / 2, z, .053, 3.2 - y, .064)
        last = [x, y, z]
      }
      box(canopy, enamel, 1.92, 3.22, z, .18, .26, .25)
      if (z + 9 < length - 10) {
        for (let i = 0; i < 9; i++) {
          const at = z + .5 + i
          box(canopy, ivory, 1.86, 3.295, at, .07, .24, .24).rotation.x = .785
        }
        // Keep the rear entrance clear for passengers and the shop.
        if (line === seasideLine && z === 13) {
          for (const d of sides) {
            const fence = 17.5 + 3.42 * d
            box(g, enamel, 6.43, .88, fence, .11, .93, 2.16)
            box(g, brass, 6.43, 1.37, fence, .16, .065, 2.16)
          }
        } else if (z !== 4) {
          box(g, enamel, 6.43, .88, z + 4.5, .11, .93, 9)
          box(g, brass, 6.43, 1.37, z + 4.5, .16, .065, 9)
        }
      }
    }
    if (ny) {
      box(g, ivory, 6.46, 1.85, z, 0.1, 3.1, 9)
      for (let i = 0; i < 3; i++) box(g, i === 1 ? '#268289' : steel, 6.38, 2.41 + i * 0.13, z, 0.06, 0.105, 9)
      for (let i = 0; i < 18; i++) box(g, '#bac4c1', 6.39, 1.48, z + i * 0.5 - 4.5, 0.03, 1.97, 0.012)
    }
    signs.push(sign(root, '', 5.76, 2.1, z, 3.56, ny ? '#101820' : '#124555', -Math.PI / 2, 0.62))
    box(canopy, '#fff5aa', 3.26, 3.126, z, 0.21, 0.059, 3)
    if (z + 3 < length - 10) {
      const seat = z + 1.61
      for (const d of sides) {
        box(g, steel, 5.87, .59, seat + d * .76, .51, .4, .075)
        box(g, steel, 6.14, 1.02, seat + d * .76, .065, .61, .073)
        box(g, enamel, 5.87, .99, seat + d * .76, .55, .06, .078)
      }
      for (let i = 0; i < 4; i++) {
        const stain = i % 2 ? '#aa6341' : timber
        box(g, stain, 5.62 + i * .15, .82, seat, .138, .069, 1.98)
        box(g, stain, 6.09, .91 + i * .123, seat, .059, .107, 1.98)
      }
    }
  }
  for (const x of [2.12, 4.58, 6.44]) box(canopy, steel, x, 3.31, mid, .1, .16, length)
  box(canopy, brass, 1.793, 3.44, mid, .026, .052, length)
  box(canopy, ny ? steel : enamel, 4.44, 3.42, mid, 5.24, 0.17, length)
  box(canopy, ivory, 1.84, 3.4, mid, 0.08, 0.24, length)
  bake(g)
  bake(canopy)
  platformFinish(ny ? 'subway' : 'rail', g, canopy)
  return (z: number, stop: number, cutaway: boolean) => {
    root.visible = Math.abs(z) < (ny ? 380 : 940)
    root.position.z = z
    canopy.visible = !cutaway
    if (root.visible) for (const write of signs) write(line.stations[stop])
  }
}

function pylon(g: T.Group) {
  for (const d of sides) {
    beam(g, steel, [d * 2, 0, 0], [d * 0.35, 15, 0], 0.14)
    for (let i = 0; i < 5; i++)
      beam(g, steel, [d * (2 - i * 0.33), i * 3, 0], [-d * (1.67 - i * 0.33), i * 3 + 3, 0], 0.093)
  }
  for (const h of [10, 13, 15]) {
    box(g, steel, 0, h, 0, 7.3, 0.16, 0.17)
    for (const d of sides) {
      box(g, '#658c84', 3.4 * d, h - 0.4, 0, 0.16, 0.82, 0.16)
      for (let i = 0; i < 8; i++) {
        const y = (n: number) => h - 0.8 - 1.6 * Math.sin(n * Math.PI / 8)
        beam(g, steel, [3.4 * d, y(i), i * 15], [3.4 * d, y(i + 1), i * 15 + 15], 0.043)
      }
    }
  }
}

// The two banks share the field boundary at +/-30 and dip below
// the wave troughs. The channel narrows as it turns into the hills.
function riverBank(g: T.Group, variant: number, side: number) {
  const rows = 4, columns = 36
  const bank = new T.PlaneGeometry(1, 1, columns, rows)
  const p = bank.attributes.position
  const colours: number[] = []
  const tint = new T.Color()
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const x = side * (i - columns / 2) * 5
    const bend = 7 * Math.sin(x * .047) * (variant === 3 ? 1 : -1)
    const width = 8 + 9 * Math.exp(-x*x / 880) + 2 * Math.cos(x * .17)
    const shore = width + side * bend
    const outside = Math.abs(x) > 11
    const edge = [shore - 3, shore, shore + 2, shore + 5, 30]
    const height = [-5.2, -3.88, -3.35, -1.37, outside ? -.82 : -.61]
    p.setXYZ(j * (columns + 1) + i, x, height[j], side * edge[j])
    tint.set(['#544b38', '#c6af80', '#929047', '#5a833e', '#93a64e'][j])
    colours.push(...tint.multiplyScalar(.93 + .09 * Math.cos(i * 1.7)).toArray())
    if (outside && j === 3 && i % 3 === 1) {
      pine(g, x, -1.44, side * (edge[j] + .5), 1.2 + .46 * Math.sin(i))
      for (let k = 0; k < 4; k++)
        box(g, '#647f39', x + k * .29, -3.47, side * (shore + .31), .11, 1 + .4 * Math.sin(k), .14)
    }
  }
  bank.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  bank.computeVertexNormals()
  g.add(new T.Mesh(bank, new T.MeshLambertMaterial()))
}

function countryside(g: T.Group, variant: number, coast: boolean) {
  let seed = variant * 109 + 43
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const bridge = variant === 3 || variant === 7 || (!coast && variant === 10)
  if (bridge) {
    // Seat both trusses on abutments and a continuous deck, including
    // the end post formerly missing from the last diagonal.
    box(g, steel, -1.5, -.71, 0, 8.55, .31, 60)
    for (const z of [-29.5, 29.5]) clad('brick', g, '#73645b', -1.5, -2.6, z, 9.3, 3.91, 1)
    for (const x of [-5.65, 2.65]) {
      box(g, '#763d36', x, 2, 30, .22, 4.45, .22)
      box(g, steel, x, -0.3, 0, 0.32, 0.94, 60)
      for (const y of [0.42, 0.81, 4.36]) box(g, '#773c2d', x, y, 0, 0.37, 0.067, 60)
      box(g, '#9e422f', x, 4.2, 0, 0.28, 0.32, 60)
      for (let i = 0; i < 12; i++) {
        const z = -30 + i * 5
        box(g, '#763d36', x, 2, z, 0.22, 4.45, 0.22)
        beam(g, '#ad5038', [x, i % 2 ? 4.2 : 0, z], [x, i % 2 ? 0 : 4.2, z + 5], 0.21)
        for (const y of [0.14, 4.04]) {
          box(g, '#78392c', x, y, z, 0.29, 0.49, 0.54)
          box(g, '#bb7458', x, y, z, 0.32, 0.105, 0.37)
        }
        if (i % 3 === 0) {
          clad('brick', g, '#90796a', x, -2.3, z, 1.2, 4, 2.2)
          box(g, '#766252', x, -0.88, z, 1.58, 0.39, 2.6)
        }
      }
    }
  } else {
    const width = coast ? 20.5 : 25
    box(g, '#7c9b52', width / 2 - 14, -2.46, 0, width, 3.7, 60)
  }
  if (bridge && !coast) {
    // One broad channel with banks only at the two ends of the viaduct.
    if (variant !== 10) riverBank(g, variant, variant === 3 ? 1 : -1)
    return
  }
  for (const side of sides) {
    if (coast && side === 1) continue
    const x = side * 8 - 1.5
    box(g, '#829653', side * 111, -2.6, 0, 202, 3, 60)
    for (let i = 0; i < 5; i++) {
      box(g, ['#aabb54', '#d3ac54', '#649052', '#bb8745'][(i + variant) % 4],
        side * (26 + 29 * i), -1, 0, 29, 0.36, 60)
      box(g, '#406c3e', side * (26 + 29 * i), -0.24, 29, 29, 1.44, 1.7)
    }
    if (bridge) continue
    for (let i = 0; i < 13; i++) {
      const z = i * 5 - 30
      box(g, timber, x, -0.04, z, 0.17, 1.54, 0.17)
      if (i === 12) continue
      for (const y of [0.07, 0.57]) box(g, i === 7 ? ivory : timber, x, y, z + 2.5, 0.11, 0.113, 5)
      if (i === 7) for (const d of sides) beam(g, ivory, [x, 0, z + 2.5 + d * 2.5], [x, 0.62, z + 2.5 - d * 2.5], 0.102)
    }
    if (variant % 2 === 0) {
      clad('brick', g, ivory, side * 39, 1.7, 3, 9, 5, 13)
      for (const d of sides) clad('tile', g, '#994d35', side * 39 + d * 2.5, 5, 3, 5.7, 0.24, 14).rotation.z = -d * 0.42
      const front = side * 34.44
      box(g, '#734739', side * 40, 5.43, 6.4, 1.02, 3.36, 1.35)
      box(g, '#4d3b33', side * 40, 7.1, 6.4, 1.21, 0.28, 1.49)
      for (const z of [-1, 3, 7]) {
        box(g, '#785a45', front, 1.58, z, 0.21, 2.35, 1.92)
        box(g, '#365567', front - side * 0.11, 1.58, z, 0.08, 2.04, 1.62)
        box(g, ivory, front - side * 0.16, 1.58, z, 0.1, 2.09, 0.071)
        box(g, ivory, front - side * 0.16, 1.73, z, 0.1, 0.09, 1.62)
        box(g, '#ab8869', front - side * 0.16, 0.42, z, 0.43, 0.16, 2.15)
      }
    }
  }
}

function subway(g: T.Group, roof: T.Group, open: boolean) {
  box(g, '#242932', 0, -0.62, 0, 19, 0.19, 46)
  box(roof, '#1d2430', -1, 3.87, 0, 19, 0.42, 46)
  for (const x of [-6.8, open ? 7 : 2.4]) {
    box(roof, open ? '#677981' : '#282e38', x, 1.53, 0, 0.3, 4.46, 46)
    for (let h = 0; h < 4; h++) box(roof, h ? '#131e29' : '#d78b36', x - Math.sign(x) * 0.22, 0.75 + h * 0.16, 0, 0.11, 0.075, 46)
  }
  for (let i = 0; i < 10; i++) {
    const z = i * 4.6 - 23
    box(roof, steel, -1.5, 3.5, z, 15, 0.23, 0.26)
    box(g, '#244340', -1.5, 1.55, z, 0.185, 4.06, 0.28)
    for (const y of [0, 3.15]) box(g, steel, -1.5, y, z, 0.32, 0.54, 0.4)
    if (i % 2 === 0) box(roof, '#ffefcb', 0.24, 3.35, z, 0.14, 0.11, 1.6)
  }
}

// A repeating set of track templates and independent landscape tiles keeps
// GPU memory bounded. Rebase their origins at each platform, even on a miss.
export function* outing(world: T.Group, line: Trip['line']) {
  const ny = line === newYorkLine, size = ny ? 46 : 60
  const detail = ny ? undefined : country(world, line === seasideLine)
  if (detail) applyFinishes(detail.fieldMaterial, detail.clock, detail.travel, line.span)
  const tunnelFinish = ny ? tunnelMaterial() : undefined
  const slots = ny ? 18 : 34
  const track: T.Group[] = [], terrain: T.Group[] = [], roofs: T.Group[] = []
  const trunk = line === distanceLine
  const curve = (s: number, leg = 0) => outingX(line, s, leg)
  // Long Distance uses the graph’s world-space chords at placement time.
  const at = (s: number) => trunk ? 0 : curve(s)
  for (let i = 0; i < (trunk ? 11 : 10); i++) {
    const rails = group(world), ground = group(world), roof = group(world)
    const start = i * size, centre = start + size / 2
    for (let j = 0; j < 12; j++) {
      const a = start + j * size / 12, b = a + size / 12
      // Shear in plan so the rail head stays level and the ballast edges
      // meet exactly. Rotating a vertical beam also rolled it on curves.
      const strip = (colour: string, x: number, y: number, w: number, h: number) => {
        const part = box(rails, colour, x, y, 0, w, h, b - a)
        part.matrixAutoUpdate = false
        part.matrix.set(w, 0, at(a) - at(b), x + (at(a) + at(b)) / 2,
          0, h, 0, y, 0, 0, b - a, centre - (a + b) / 2, 0, 0, 0, 1)
      }
      strip(ny ? '#39414c' : '#766f66', -1.5, -0.54, 7, 0.42)
      for (const x of [-3, 0]) {
        for (const d of sides) strip('#97a1a9', x + tread * d, -0.279, capWidth, 0.13)
        if (ny) strip('#c4bda1', x - 1.06, -0.22, 0.18, 0.12)
        for (let k = 0; k < 5; k++) {
          const s = a + (b - a) * k / 5
          box(rails, '#483f39', at(s) + x, -0.344, centre - s, 2.07, 0.086, 0.22)
        }
      }
    }
    bake(rails)
    detail?.surface(rails, (z: number) => at(centre - z))
    yield
    if (ny) subway(ground, roof, i === 0 || i === 9)
    else countryside(ground, i, line === seasideLine)
    if (detail) {
      bakeStreet(ground)
      detail.surface(ground)
    } else bake(ground)
    if (trunk && !i) {
      // Stone bore, crown and lit refuge markers. Keep the cutaway clear.
      // Low shoulders hide the sides of the bore. The crown overlaps
      // its neighbour so daylight cannot leak between consecutive tiles.
      const hill = ball(roof, '#607e43', -1.5, 4.32, 0, 13, 8, 40)
      hill.geometry = new T.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)
      for (const side of sides) {
        ball(roof, '#526b3d', -1.5 + side * 19, -.8, 0, 14.5, 12, 35)
        for (let j = 0; j < 4; j++) {
          const x = -1.5 + side * (8.6 + j * .77)
          ball(roof, j % 2 ? '#76746b' : '#676862', x, 1.7, -24 + j * 16, 4.6, 5 + j, 9)
        }
      }
      box(roof, '#302b30', -1.5, 4.18, 0, 8.8, .68, 60.1)
      for (const side of sides) {
        const x = -1.5 + side * 4.05
        box(roof, '#49414a', x, 1.6, 0, .55, 5, 60.1)
        box(roof, '#605653', x - side * .4, 3.51, 0, 1.6, .38, 60.1).rotation.z = -side * .79
        for (let z = -30; z < 30; z += 10) {
          box(roof, '#282532', x - side * .32, 1.52, z, .26, 4.2, .32)
          box(roof, '#ffcd73', x - side * .5, 2.15, z, .12, .16, 1.9)
        }
      }
    }
    bake(roof)
    if (tunnelFinish) for (const part of [ground, rails, roof])
      (part.children[0] as T.Mesh).material = tunnelFinish
    track.push(rails)
    terrain.push(ground)
    roofs.push(roof)
    yield
  }
  const shore = line === seasideLine && detail ? yield* coastTiles(world, detail.noise, slots, detail.clock, detail.travel) : undefined
  const copies = (set: T.Group[]) => {
    const result: T.Group[] = []
    for (let i = 0; i < slots; i++) {
      const copy = set[trunk && set === roofs ? 0 : i % set.length].clone()
      world.add(copy)
      result.push(copy)
    }
    for (const template of set) template.visible = false
    return result
  }
  const rails = copies(track), ground = copies(terrain), ceiling = copies(roofs)
  const originals = new Map<T.Group, T.BufferGeometry>()
  for (const source of [...track, ...terrain, ...roofs])
    if (source.children.length) originals.set(source, (source.children[0] as T.Mesh).geometry)
  const towers: T.Group[] = []
  if (!ny && !shore) {
    const mast = group(world)
    pylon(mast)
    bake(mast)
    towers.push(mast)
    for (let i = 0; i < 16; i++) {
      const copy = mast.clone()
      world.add(copy)
      towers.push(copy)
    }
  }
  const current = station(world, line), upcoming = station(world, line)
  const signals = lineSignals(world, line.span, 1.74, 11, curve)
  return (trip: Trip, cutaway: boolean, _dt: number, time: number, low: boolean) => {
    const { distance, leg, station, next } = trip
    current(distance, station, cutaway)
    upcoming(distance - line.span, next, cutaway)
    signals(trip)
    const first = Math.floor(distance / size) - slots / 2
    shore?.stops(station, next, distance, low)
    const plant = detail?.begin(distance, first, leg, time, low)
    for (let i = 0; i < slots; i++) {
      const n = first + i, s = (n + 0.5) * size
      const j = (n + 20) % 10
      const worldTile = n + leg * line.span / size
      const period = line.span / size
      const tile = (n + period) % period
      const coastBridge = shore && inlet(milepost(worldTile * size + size / 2))
      const edge = trunk ? mainline(leg, s, 'edge') : undefined
      let variant = j
      if (trunk) {
        if (edge.structure === 'bridge') {
          const bridge = (offset: number) => mainline(leg, s + offset, 'edge').structure === 'bridge'
          variant = !bridge(-size) ? 3 : !bridge(size) ? 7 : 10
        } else {
          const offset = edge.left === 'city' ? 2 : edge.left === 'woodland' ? 4 : 0
          variant = dryTiles[(tile + offset) % dryTiles.length]
        }
      } else if (shore) variant = coastBridge ? 3 : dryTiles[(worldTile + dryTiles.length * 3) % dryTiles.length]
      const z = distance - s
      // Leave an extra tile beyond the fog and allow for the rear coach.
      const onScreen = Math.abs(z - 25) < (ny ? low ? 272 : 355 : low ? 490 : 910)
      const place = (target: T.Group, source: T.Group, x: number, show: boolean) => {
        target.visible = show
        if (!show) return
        target.position.set(x, 0, z)
        const mesh = target.children[0] as T.Mesh
        mesh.geometry = originals.get(source)!
      }
      place(rails[i], track[j], 0, onScreen)
      const y0 = trunk ? mainline(leg, s - size / 2, 'y') : shore ? railHeight(worldTile * size) : 0
      const y1 = trunk ? mainline(leg, s + size / 2, 'y') : shore ? railHeight((worldTile + 1) * size) : 0
      const slope = (y0 - y1) / size, height = (y0 + y1) / 2
      const a = curve(s - size / 2, leg), b = curve(s + size / 2, leg)
      if ((shore || trunk) && onScreen) {
        const bed = rails[i]
        bed.matrixAutoUpdate = false
        bed.matrix.set(1,0,trunk ? (a-b)/size : 0,trunk ? (a+b)/2 : 0, 0,1,slope,height, 0,0,1,z, 0,0,0,1)
        bed.matrixWorldNeedsUpdate = true
      }
      place(ground[i], terrain[variant], at(s), onScreen)
      if (shore) shore.tiles[i].visible = onScreen
      // Shear along the chord so the full width of neighbouring fields joins.
      if (!ny && (onScreen || plant)) {
        const patch = ground[i]
        patch.matrixAutoUpdate = false
        patch.matrix.set(1, 0, (a - b) / size, (a + b) / 2, 0, 1, slope, height, 0, 0, 1, z, 0, 0, 0, 1)
        patch.matrixWorldNeedsUpdate = true
        if (shore && shore.tiles[i].visible) shore.place(i, worldTile, patch.matrix)
        if (plant && variant !== 10 && edge?.structure !== 'tunnel') {
          const range = Math.abs(i - slots / 2 + 1)
          if (range <= (low ? 8 : 15)) detail?.plant(patch, variant, worldTile, distance, range > (low ? 4 : 6))
        }
      }
      if (trunk) {
        const bore = ceiling[i]
        bore.visible = onScreen && !cutaway && edge.structure === 'tunnel'
        if (bore.visible) {
          bore.matrixAutoUpdate = false
          bore.matrix.copy(ground[i].matrix)
          bore.matrixWorldNeedsUpdate = true
        }
      } else place(ceiling[i], roofs[j], 0, ny && !cutaway && onScreen)
    }
    for (const [i, tower] of towers.entries()) {
      const s = 120 * (Math.floor(distance / 120) + i - 8)
      tower.visible = mainline(leg, s, 'edge').structure !== 'bridge'
      tower.position.set(curve(s, leg) - 58, mainline(leg, s, 'y') - 1, distance - s)
    }
  }
}
