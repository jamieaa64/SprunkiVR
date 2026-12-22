import * as T from 'three'
import { bake, box, ball, cone, group } from './common'
import { trainCar } from './city-trains'
import { departureBoard, sign } from './rail-central'
import { signal, track } from './rail-valley'
import { rear } from './rail-walk.mjs'
import { cavernLine, type service } from './valley.mjs'

const navy = '#142138', copper = '#ad531e', ivory = '#fff5d7'
const colours = [copper, '#bb641c', '#207a61', '#1466ae', '#7541ac']
const highlights = ['#ffa681', '#ffdc61', '#81e7be', '#67e8ff', '#edaaff']

// Keep the platform hall open on the approach. Lamps and cables continue
// along both tracks so the driver can follow the rails between stops.
function bore() {
  const g = new T.Group()
  const sides = 24
  for (let i = 0; i < sides; i++) {
    const a = i * 2 * Math.PI / sides
    const rib = group(g, -1.5, 0.54, -10)
    rib.rotation.z = a
    box(rib, i % 2 ? '#293148' : '#242b42', 0, 4.32, 0, 1.17, 0.15, 20.02)
    for (const z of [-8, -4, 0, 4, 8])
      box(rib, '#45526c', 0, 4.2, z, 1.13, 0.12, 0.19)
  }
  for (const side of [-1, 1]) {
    const x = -1.5 + side * 3.84
    for (let j = 0; j < 4; j++)
      box(g, ['#0c1325', '#d95f45', '#0c1325', '#277e8c'][j], x, 0.48 + j * 0.125, -10, 0.084, 0.068, 20)
    for (const z of [-3, -13]) {
      box(g, '#111827', x, 1.69, z, 0.25, 0.39, 2.65)
      box(g, '#ffffd3', x - side * 0.15, 1.68, z, 0.12, 0.2, 2.48)
      box(g, '#5588ae', x - side * 0.1, 0.71, z, 0.09, 0.8, 0.09)
    }
    box(g, '#616881', x - side * 0.19, -0.18, -10, 0.81, 0.32, 20)
  }
  box(g, '#fff4ab', -1.5, 4.63, -10, 0.28, 0.13, 5)
  return bake(g)
}

// Small reliefs in the tiled walls give each stop a landmark that is
// visible from a seat, even before the station name comes into view.
function mural(g: T.Group, id: number, z: number) {
  const wall = group(g, -5.61, 1.96, z)
  const colour = highlights[id]
  box(wall, navy, 0, 0, 0, 0.1, 2.77, 5.4)
  if (id === 1) {
    // Museum display of an ammonite.
    for (let i = 0; i < 32; i++) {
      const a = i * 0.36, r = 0.1 + i * 0.033
      ball(wall, i % 2 ? ivory : colour, 0.1, r * Math.sin(a), r * Math.cos(a), 0.12, r * 0.19, r * 0.2)
    }
  } else if (id === 2) {
    for (let i = -2; i <= 2; i++) {
      const h = 1.1 + 0.42 * (i % 2)
      box(wall, colour, 0.12, h / 2 - 0.8, i * 0.93, 0.11, h, 0.84)
      cone(wall, '#ea694d', 0.12, h - 0.44, i * 0.93, 0.62, 0.73, 0.6).rotation.y = Math.PI / 2
      box(wall, navy, 0.2, -0.51, i * 0.93, 0.09, 0.54, 0.24)
    }
  } else if (id === 3) {
    for (const i of [-1, 0, 1]) {
      const fish = group(wall, 0.1, i % 2 ? -0.32 : 0.5, i * 1.5)
      ball(fish, i ? colour : '#ffb528', 0, 0, 0, 0.16, 0.37, 0.58)
      cone(fish, ivory, 0, 0, 0.66, 0.29, 0.47).rotation.x = -Math.PI / 2
      ball(fish, navy, 0.145, 0.056, -0.22, 0.066)
    }
  } else if (id === 4) {
    for (let i = -3; i <= 3; i++) {
      const gem = group(wall, 0.21, -0.86, i * 0.53)
      gem.rotation.x = i * 0.18
      cone(gem, i % 2 ? colour : '#74e7ff', 0, 0.88, 0, 0.45, 2.06 - Math.abs(i) * 0.23)
    }
  } else {
    for (let i = -4; i <= 4; i++)
      box(wall, i % 2 ? colour : copper, 0.11, 0, i * 0.45, 0.12, 1.22 + Math.cos(i * 1.7), 0.27)
  }
}

function station(parent: T.Group, name: string, id: number) {
  const root = group(parent)
  const g = group(root)
  const roof = group(root)
  const left = group(root), right = group(root)
  const farWall = group(left), nearWall = group(right)
  const colour = colours[id]
  const lower = id === 0
  const centre = 10
  box(g, '#67586c', 3.83, 0, centre, 5.34, 0.69, 60)
  box(g, '#c6c1b8', 3.83, 0.36, centre, 5.34, 0.08, 60)
  box(g, '#ffcb31', 1.48, 0.409, centre, 0.16, 0.018, 60)
  box(g, colour, 5.97, 0.405, centre, 0.26, 0.012, 60)
  for (let i = -19; i < 40; i++) {
    box(g, ivory, 1.25, 0.41, i, 0.12, 0.021, 0.79)
    box(g, '#968b93', 3.82, 0.403, i, 5.26, 0.004, 0.025)
  }
  for (const end of [-8.25, rear + 9.08]) {
    box(g, navy, 3.86, 0.99, end, 5.03, 0.085, 0.07)
    for (let i = 0; i < 15; i++) box(g, colour, 1.44 + i * 0.345, 0.72, end, 0.056, 0.69, 0.056)
  }
  for (const z of [-7, rear + 6.5]) {
    box(g, navy, 5.2, 0.56, z, 0.44, 0.31, 1.98)
    box(g, colour, 5.2, 0.77, z, 0.62, 0.14, 2.13)
    box(g, colour, 5.44, 1.02, z, 0.12, 0.54, 2.13)
  }
  box(roof, '#33394d', 0.35, 4.69, centre, 12.6, 0.27, 60)
  for (const x of [-4, -1.5, 1.7, 5.5]) {
    box(roof, '#c3c6cf', x, 4.38, centre, 0.33, 0.23, 60)
    box(roof, '#fffde1', x, 4.24, centre, 0.22, 0.09, 60)
  }
  for (let z = -17.5; z < 40; z += 5) {
    box(roof, colour, 0.36, 4.03, z, 12.4, 0.24, 0.26)
    box(farWall, '#eee6d6', -5.85, 2.08, z, 0.28, 5, 5)
    box(farWall, colour, -5.68, 3.53, z, 0.1, 0.32, 5)
  }
  for (const [from, to] of lower ? [[-20, rear - 1.38], [rear + 1.38, 40]] : [[-20, 40]]) {
    const z = (from + to) / 2
    box(nearWall, '#fff6df', 6.57, 2.28, z, 0.22, 4.62, to - from)
    for (const y of [0.61, 3.27, 3.74])
      box(nearWall, colour, 6.42, y, z, 0.1, y === 3.27 ? 0.38 : 0.15, to - from)
    for (let i = from + 0.8; i < to; i += 0.8)
      box(nearWall, '#c9bcaf', 6.45, 1.96, i, 0.05, 2.54, 0.017)
    for (let i = 1; i <= 5; i++) box(nearWall, '#c9bcaf', 6.45, 0.7 + 0.4 * i, z, 0.05, 0.022, to - from)
  }
  for (const z of [-12, 0, 12, 24, 36]) {
    mural(farWall, id, z)
    sign(left, name, -5.55, 1.93, z - 6, 4.6, colour, Math.PI / 2)
  }
  for (const z of [-5, 3, 9, 21]) {
    // Tiled station plaques carry a small equaliser in the mural colours.
    box(nearWall, navy, 6.34, 1.97, z, 0.12, 1.01, 4.21)
    box(nearWall, colour, 6.254, 1.538, z, 0.066, 0.146, 4.21)
    for (const [i, height] of [0.24, 0.47, 0.68, 0.33, 0.52].entries())
      box(nearWall, highlights[id], 6.25, 2.04, z - 1.909 + i * 0.152, 0.077, height, 0.094)
    sign(right, name, 6.265, 2.04, z + 0.456, 3.01)
  }
  sign(root, name, 3.68, 2.91, -7.97, 3.7, colour, 0)
  const board = lower ? undefined : departureBoard(right, 16.75)
  bake(g)
  bake(roof)
  bake(nearWall)
  bake(farWall)
  return { root, roof, left, right, board }
}

export function underground(parent: T.Group) {
  const { stations, span } = cavernLine
  const platforms = stations.map((name, i) => station(parent, name, i))
  const tunnel = bore()
  // Expose the train to exterior cameras while keeping the tunnel floor
  // and the low cable runs in view.
  const rim = new T.Group()
  for (const x of [-5.46, 2.46]) {
    box(rim, '#404c66', x, 0.01, -10, 0.32, 1.02, 20)
    box(rim, '#df714e', x, 0.54, -10, 0.24, 0.07, 20)
  }
  bake(rim)
  // Keep the wall across the tracks in the cutaway. Reuse the same
  // ribbed section on either side as the camera orbits the train.
  const lining = [-5.66, 2.66].map(x => {
    const lining = new T.Group()
    const side = Math.sign(x)
    box(lining, '#293148', x, 1.5, -10, 0.23, 3.75, 20)
    for (let z = -2; z > -20; z -= 4)
      box(lining, '#45526c', x - side * 0.14, 1.5, z, 0.14, 3.75, 0.23)
    for (const z of [-3, -13])
      box(lining, '#fff5c8', x - side * 0.22, 2.75, z, 0.11, 0.18, 2.61)
    return bake(lining)
  })
  const bed = new T.Group()
  track(bed, 0, 0, 0)
  track(bed, 0, -3, 0)
  box(bed, '#17182c', -1.5, -0.55, -10, 8.6, 0.2, 20)
  bake(bed)
  const sections: { tile: T.Group; shell: T.Group | null; edge: T.Group | null; walls: T.Group[]; start: number }[] = []
  for (let start = -140; start < span + 140; start += 20) {
    const tile = group(parent)
    tile.add(bed.clone())
    const n = (start + span) % span
    const shell = n >= 20 && n < span - 40 ? tunnel.clone() : null
    const edge = shell ? rim.clone() : null
    const walls = shell ? lining.map(wall => wall.clone()) : []
    if (shell && edge) {
      tile.add(shell, edge)
      edge.add(...walls)
    }
    sections.push({ tile, shell, edge, walls, start })
  }
  const departure = signal(parent, 1.83, 14)
  const arrival = signal(parent, 1.83, span + 14)
  const train = Array.from({ length: 6 }, (_, i) => {
    const car = trainCar('heritage', i === 0)
    car.body.scale.setScalar(3)
    parent.add(car.body)
    return car
  })
  function update(dt: number, time: number, trip: ReturnType<typeof service>) {
    const { station, distance, next, stage, leg } = trip
    for (const { tile, start } of sections) {
      tile.position.z = distance - start
      tile.visible = Math.abs(tile.position.z - 10) < 138
    }
    for (const [id, p] of platforms.entries()) {
      p.root.position.z = distance - (station === id ? 0 : span)
      p.root.visible = (station === id || next === id) && Math.abs(p.root.position.z) < 144
      if (p.root.visible) p.board?.(trip, next === id)
    }
    departure(distance, stage === 'ready' || stage === 'running')
    arrival(distance, false)
    const position = (leg * span + distance + time * 7 + 39) % span - span / 2
    for (const [i, car] of train.entries()) {
      car.body.position.set(-3, -0.12, position - i * 3)
      car.body.visible = Math.abs(car.body.position.z) < 122
      if (car.body.visible) car.update(false, true, dt, time)
    }
  }
  // Apply after the camera has moved, including the first frame of
  // a change of view. Never cut through the walls in first person.
  function camera(x: number, exterior: boolean) {
    for (const p of platforms) {
      if (!p.root.visible) continue
      p.roof.visible = !exterior
      p.left.visible = !exterior || x > -5.1
      p.right.visible = !exterior || x < 6
    }
    for (const { tile, shell, edge, walls } of sections) {
      if (!tile.visible || !shell || !edge) continue
      shell.visible = !exterior
      edge.visible = exterior
      walls[0].visible = x > -5.1
      walls[1].visible = x < 2.2
    }
  }
  return { update, camera }
}
