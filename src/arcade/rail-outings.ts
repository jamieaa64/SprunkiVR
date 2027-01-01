import * as T from 'three'
import { bake, box, cone, disk, group } from './common'
import { country } from './rail-country.mjs'
import { stationMaterial } from './rail-daylight.mjs'
import { beam, sides } from './rail-body'
import { sign } from './rail-central'
import { lineSignals } from './rail-signals'
import { distanceLine, newYorkLine, outingX, seasideLine, type service } from './valley.mjs'

type Trip = ReturnType<typeof service>
const steel = '#354c54', ivory = '#fff5dc', timber = '#83523b'
const colours = ['#ae4536', '#137979', '#e89732', '#335989', '#834673']

function station(parent: T.Group, line: Trip['line']) {
  const root = group(parent), g = group(root), canopy = group(root)
  const ny = line === newYorkLine, length = line === distanceLine ? 115 : 37
  const mid = length / 2 - 10
  box(g, ny ? '#445261' : '#957461', 3.85, 0, mid, 5.36, 0.76, length)
  box(g, ny ? '#b6bec2' : '#eadac3', 3.85, 0.38, mid, 5.36, 0.04, length)
  box(g, '#ffba22', 1.42, 0.408, mid, 0.32, 0.019, length)
  const signs: ((name: string) => void)[] = []
  for (let z = -5; z < length - 10; z += 9) {
    box(g, steel, 5.95, 1.76, z, 0.21, 2.86, 0.25)
    box(g, ny ? '#0f715e' : '#296061', 5.95, 0.8, z, 0.36, 0.8, 0.42)
    box(canopy, steel, 4.36, 3.25, z, 4.82, 0.16, 0.16)
    beam(canopy, steel, [5.95, 2.5, z], [4.84, 3.25, z], 0.095)
    if (ny) {
      box(g, ivory, 6.46, 1.85, z, 0.1, 3.1, 9)
      for (let i = 0; i < 3; i++) box(g, i === 1 ? '#268289' : steel, 6.38, 2.41 + i * 0.13, z, 0.06, 0.105, 9)
      for (let i = 0; i < 18; i++) box(g, '#bac4c1', 6.39, 1.48, z + i * 0.5 - 4.5, 0.03, 1.97, 0.012)
    }
    signs.push(sign(root, '', 5.76, 2.1, z, 3.56, ny ? '#101820' : '#124555', -Math.PI / 2, 0.62))
    box(canopy, '#fff5aa', 3.26, 3.126, z, 0.21, 0.059, 3)
    box(g, steel, 5.89, 0.59, z + 1.25, 0.55, 0.39, 1.74)
    box(g, timber, 5.89, 0.83, z + 1.25, 0.62, 0.09, 1.91)
  }
  box(canopy, ny ? steel : '#22757b', 4.44, 3.42, mid, 5.24, 0.17, length)
  box(canopy, ivory, 1.84, 3.4, mid, 0.08, 0.24, length)
  bake(g)
  bake(canopy)
  const finish = stationMaterial(ny, true)
  for (const part of [g, canopy]) (part.children[0] as T.Mesh).material = finish
  return (z: number, stop: number, cutaway: boolean) => {
    root.visible = Math.abs(z) < (ny ? 380 : 670)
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

function countryside(g: T.Group, variant: number, coast: boolean) {
  let seed = variant * 109 + 43
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const bridge = variant === 3 || variant === 7
  if (bridge) {
    for (const x of [-5.65, 2.65]) {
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
          box(g, '#90796a', x, -2.3, z, 1.2, 4, 2.2)
          box(g, '#766252', x, -0.88, z, 1.58, 0.39, 2.6)
        }
      }
    }
  } else {
    box(g, '#7c9b52', -1.5, -2.46, 0, 25, 3.7, 60)
    if (variant === 2) {
      box(g, '#947057', 0, 5.2, 0, 42, 1.12, 5.8)
      for (const x of [-6, 4]) box(g, '#937361', x, 2, 0, 1.54, 6, 5.8)
      for (const z of [-2.8, 2.8]) box(g, '#ae8264', 0, 6, z, 42, 0.86, 0.29)
    }
  }
  for (const side of sides) {
    if (coast && side === 1) {
      if (!bridge) {
        box(g, '#edd399', 15, -2.96, 0, 11, 2.32, 60)
        box(g, '#eac687', 19.63, -3.08, 0, 5.42, 0.44, 60).rotation.z = -0.496
        if (variant % 3 === 0) for (let i = 0; i < 7; i++) {
          const z = i * 4 - 14
          box(g, colours[i % 5], 14, -0.48, z, 2.74, 2.76, 3.2)
          box(g, ivory, 12.6, -0.78, z, 0.09, 2.06, 1.35)
          for (const d of sides) box(g, ivory, 14, 1.14, z + d * 0.88, 3.12, 0.16, 2).rotation.x = d * 0.36
        }
      }
      const x = 43 + random() * 60
      if (variant % 3 !== 2) {
        const boat = group(g, x, -4.05, random() * 25 - 12)
        boat.rotation.y = (random() - 0.5) * 1.83
        boat.scale.setScalar(0.85 + random() * 0.54)
        disk(boat, colours[variant % colours.length], 0, 0.21, 0, 1.32, 0.78).scale.z = 3.1
        disk(boat, ivory, 0, 0.63, 0, 1.36, 0.14).scale.z = 3.1
        box(boat, timber, 0, 4.68, 0, 0.092, 9.37, 0.092)
        box(boat, ivory, 0, 0.79, -0.46, 1.76, 0.39, 2.84)
        for (const d of sides) {
          const sail = cone(boat, d < 0 ? '#fff9df' : '#f5d595', 0, 4.36, 1.02 * d, 1.36, 6.16, 3)
          sail.scale.x = 0.18
          sail.scale.z = 1.32
          sail.rotation.x = -d * 0.31
          beam(boat, ivory, [0, 0.72, d * 3.93], [0, 8.85, 0], 0.044)
        }
        box(boat, '#be4b31', 0, 9.18, -0.63, 0.065, 0.49, 1.25)
      }
      if (variant === 5) {
        disk(g, '#837364', 30, -3, -14, 7, 3)
        for (let j = 0; j < 5; j++) disk(g, j % 2 ? '#c53d31' : ivory, 30, j * 2.5, -14, 2 - j * 0.15, 2.5)
        disk(g, '#ffe482', 30, 12, -14, 1.56, 1.52)
        cone(g, steel, 30, 13.52, -14, 2, 1.61)
        for (const y of [11.11, 12.81]) disk(g, steel, 30, y, -14, 2.26, 0.19)
        for (let j = 0; j < 10; j++) {
          const angle = Math.PI * j / 5
          box(g, steel, 30 + 1.53 * Math.cos(angle), 12, -14 + 1.53 * Math.sin(angle), 0.083, 1.76, 0.083)
        }
        for (let j = 0; j < 4; j++) box(g, steel, 28.14 + j * 0.15, j * 2.5, -14, 0.23, 1.04, 0.59)
      }
      continue
    }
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
      box(g, ivory, side * 39, 1.7, 3, 9, 5, 13)
      for (const d of sides) box(g, '#994d35', side * 39 + d * 2.5, 5, 3, 5.7, 0.24, 14).rotation.z = -d * 0.42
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
  const tunnelFinish = ny ? stationMaterial(true, false) : undefined
  const slots = ny ? 12 : 24
  const track: T.Group[] = [], terrain: T.Group[] = [], roofs: T.Group[] = []
  const at = (s: number) => outingX(line, s)
  for (let i = 0; i < 10; i++) {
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
        for (const d of sides) strip('#97a1a9', x + 0.752 * d, -0.279, 0.095, 0.13)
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
    bake(ground)
    detail?.surface(ground)
    bake(roof)
    if (tunnelFinish) for (const part of [ground, rails, roof])
      (part.children[0] as T.Mesh).material = tunnelFinish
    track.push(rails)
    terrain.push(ground)
    roofs.push(roof)
    yield
  }
  const copies = (set: T.Group[]) => {
    const result: T.Group[] = []
    for (let i = 0; i < slots; i++) {
      const copy = set[i % set.length].clone()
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
  if (!ny) {

    const mast = group(world)
    pylon(mast)
    bake(mast)
    towers.push(mast)
    for (let i = 0; i < 12; i++) {
      const copy = mast.clone()
      world.add(copy)
      towers.push(copy)
    }
  }
  const current = station(world, line), upcoming = station(world, line)
  const signals = lineSignals(world, line.span, 1.74, 11, at)
  return (trip: Trip, cutaway: boolean, _dt: number, time: number, low: boolean) => {
    const { distance, leg, station, next } = trip
    current(distance, station, cutaway)
    upcoming(distance - line.span, next, cutaway)
    signals(trip)
    const first = Math.floor(distance / size) - slots / 2
    const plant = detail?.begin(distance, first, leg, time, low)
    for (let i = 0; i < slots; i++) {
      const n = first + i, s = (n + 0.5) * size
      const j = (n + 20) % 10
      const worldTile = n + leg * line.span / size
      const period = line.span / size
      const tile = (n + period) % period
      const variant = ny ? j : tile === 0 ? 0 : tile >= period - 2 ? 6 : (worldTile + 30 + Math.floor(worldTile / 10) * 3) % 10
      const z = distance - s
      // Leave an extra tile beyond the fog and allow for the rear coach.
      const onScreen = low ? Math.abs(z - 40) < (ny ? 207 : 365) : ny ? Math.abs(z) < 244 : Math.abs(z - 40) < 645
      const place = (target: T.Group, source: T.Group, x: number, show: boolean) => {
        target.visible = show
        if (!show) return
        target.position.set(x, 0, z)
        const mesh = target.children[0] as T.Mesh
        mesh.geometry = originals.get(source)!
      }
      place(rails[i], track[j], 0, onScreen)
      place(ground[i], terrain[variant], at(s), onScreen)
      // Shear along the chord so the full width of neighbouring fields joins.
      if (!ny && (onScreen || plant)) {
        const a = at(s - size / 2), b = at(s + size / 2)
        const patch = ground[i]
        patch.matrixAutoUpdate = false
        patch.matrix.set(1, 0, (a - b) / size, (a + b) / 2, 0, 1, 0, 0, 0, 0, 1, z, 0, 0, 0, 1)
        patch.matrixWorldNeedsUpdate = true
        if (plant && Math.abs(i - slots / 2 + 1) <= (low ? 5 : 8)) detail?.plant(patch, variant, worldTile, distance)
      }
      place(ceiling[i], roofs[j], 0, ny && !cutaway && onScreen)
    }
    for (const [i, tower] of towers.entries()) tower.position.set(-58, -1, distance - 120 * (Math.floor(distance / 120) + i - 6))
  }
}
