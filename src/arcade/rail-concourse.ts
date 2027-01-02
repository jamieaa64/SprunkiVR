import { hallFinish, coachFinish, coat } from './rail-surfaces'
import * as T from 'three'
import { bake, ball, box, disk, group, vec, type Parts } from './common'
import { sign } from './rail-central'
import { coaches, kioskX, kioskZ, passageX, passageLength, spacing } from './rail-walk.mjs'
import { clock, hasConnection, interchange, labels, lineColours, routes, schedule } from './rail-timetable.mjs'
import type { Transfer } from './rail-board'

const ink = '#12324b', tile = '#fff2cc', brass = '#ffbf42', teal = '#108c8c'
const colours = lineColours
const gateZ = -3.49
const centre = passageX
const end = passageLength

// Platform-side entrance and the small pointer above the station kiosk.
export function passageEntry(parent: T.Group) {
  const root = group(parent)
  const trim = group(root)
  // A recessed, lit stair entrance in front of the different station
  // facades. The player crosses the threshold before reaching the wall.
  const portal = group(trim, 4.98, 0, gateZ)
  box(portal, ink, .56, 2.91, 0, 1.44, .72, 2.68)
  // Successively smaller light frames continue the stairwell into
  // the concourse even at stops with a shallow platform behind the gate.
  box(portal, '#143b57', 1.08, 1.47, 0, .08, 2.2, 2.32)
  for (let i = 0; i < 3; i++) {
    const width = 1 - i * .19, x = 1.002 - .008 * i
    for (const side of [-1, 1])
      box(portal, teal, x, 1.69, side * width, .03, 1.63 - i * .34, .092)
    box(portal, tile, x, 2.45 - i * .17, 0, .044, .052, width * 2)
    box(portal, '#97baca', x, .94 + i * .17, 0, .044, .052, width * 2)
  }
  box(portal, '#77cad2', .973, 1.691, 0, .023, .72, .95)
  box(portal, ink, .949, 1.691, 0, .021, .41, .079)
  for (const side of [-1, 1])
    box(portal, ink, .946, 1.8, side * .092, .028, .285, .074).rotation.x = -side * .78
  for (const side of [-1, 1]) {
    box(portal, teal, .49, 1.48, side * 1.19, 1.25, 2.26, .22)
    box(portal, brass, -.15, 1.48, side * 1.19, .04, 2.26, .062)
    box(portal, brass, .51, 1.41, side * .997, .98, .06, .071).rotation.z = .42
  }
  for (let i = 0; i < 5; i++) {
    const x = .15 + i * .196, y = .42 + i * .105
    box(portal, '#365675', x, y, 0, .2, .15, 2.16)
    box(portal, tile, x - .094, y + .071, 0, .036, .024, 2.17)
  }
  for (const x of [.08, .77]) box(portal, '#ffefbd', x, 2.54, 0, .126, .048, 1.66)
  for (let i = 0; i < 3; i++)
    for (const side of [-1, 1])
      box(trim, brass, 3.61 + i * .46, .426, gateZ + side * .175, .09, .018, .46).rotation.y = -side * .72
  hallFinish('passage', bake(trim))
  const title = sign(root, '', 4.79, 2.91, gateZ, 2.56, ink, -Math.PI / 2, .62)
  const band = box(root, teal, 4.8, 2.56, gateZ, .05, .064, 2.66)
  band.material = band.material.clone()
  const markers = coaches.map((_, i) => {
    const marker = group(root, kioskX - 0.13, 1.94, kioskZ + 0.14 + i * spacing)
    marker.rotation.y = 0.84
    const write = sign(marker, '', 0, 0, 0, 0.82, ink, 0, 0.31)
    const target = new T.Box3().setFromCenterAndSize(marker.position, vec(0.56, 0.32, 0.57))
    return { write, target }
  })
  const area = new T.Box3(vec(4.78, 0.38, gateZ - 1.3), vec(5.94, 3.25, gateZ + 1.3))
  const hit = vec()
  root.visible = false
  return {
    update(line: number, stop: number, visible: boolean) {
      root.visible = visible && stop > 0 && hasConnection(line, stop)
      if (!root.visible) return
      const [to, platform] = interchange(line, stop)
      band.material.color.set(colours[to])
      title(labels[to] + '\n' + routes[to].stations[platform] + '  ↑')
      for (const marker of markers) marker.write('Change  →\n' + labels[to])
    },
    pick(ray: T.Ray, bounds?: T.Box3) {
      if (!root.visible) return false
      const target = ray.intersectBox(area, hit) ? area : markers.find(m => ray.intersectBox(m.target, hit))?.target
      if (!target || hit.distanceTo(ray.origin) >= 6) return false
      bounds?.copy(target)
      return true
    },
    entered(p: { x: number; z: number }) {
      return root.visible && p.x > 4.9 && Math.abs(p.z - gateZ) < 0.95
    },
  }
}

// Each end has its own line colour. The passenger can look back and take
// the return doors without resetting either train or changing their ticket.
export function concourse(parent: T.Group, pack: Parts['pack']) {
  const root = group(parent)
  const trim = group(root)
  box(trim, '#e7dfce', centre, 0.31, 6, 5.5, 0.18, 14)
  box(trim, '#a6e1ef', centre, 4.21, 6, 5.6, 0.12, 14)
  for (let z = 0; z <= 12; z++) {
    box(trim, '#adbfbb', centre, 0.401, z, 5, 0.005, 0.02)
    if (z % 2) for (const side of [-1, 1]) {
      box(trim, ink, centre + side * 0.14, 0.413, z, 0.39, 0.014, 0.09).rotation.y = -side * 0.62
    }
  }
  for (const side of [-1, 1]) {
    const x = centre + side * 2.53
    box(trim, '#95cbd2', x, 2.25, 6, 0.23, 3.86, 14)
    box(trim, ink, x, 0.76, 6, 0.3, 0.7, 14)
    box(trim, brass, x, 1.12, 6, 0.33, 0.06, 14)
    box(trim, teal, centre + side * 0.75, 0.407, 6, 0.071, 0.01, 13)
    for (let z = 0; z <= 12; z += 2) {
      box(trim, tile, x, 2.07, z, 0.48, 3.56, 0.18)
      box(trim, ink, x, 0.76, z, 0.58, 0.73, 0.26)
      box(trim, teal, x, 2.92, z, 0.52, 0.22, 0.33)
      box(trim, ink, centre + side * 1.99, 3.45, z, 1.52, 0.12, 0.18).rotation.z = -side * 0.87
    }
    for (let z = 1; z < 12; z += 2) {
      // Geometric landscape mosaics in the bays of the glazed arcade.
      const art = group(trim, x - side * 0.16, 1.23, z)
      art.rotation.y = -side * Math.PI / 2
      box(art, ink, 0, 0.83, 0, 1.67, 1.66, 0.04)
      box(art, '#84d9ea', 0, 0.83, 0.03, 1.55, 1.54, 0.04)
      disk(art, '#fff392', 0.38, 1.22, 0.07, 0.21, 0.026).rotation.x = Math.PI / 2
      for (let i = 0; i < 5; i++) {
        const h = 0.48 + 0.22 * Math.cos(i * 3.25 + z)
        box(art, i % 2 ? '#5e67be' : '#336ca0', i * 0.31 - 0.62, h / 2 + 0.28, 0.065, 0.304, h, 0.02)
        box(art, tile, i * 0.31 - 0.62, h + 0.19, 0.088, 0.16, 0.07, 0.012)
      }
      box(art, teal, 0, 0.19, 0.08, 1.55, 0.28, 0.05)
    }
    for (const z of [1.56, 10.44]) {
      const plant = group(trim, centre + side * 2.01, 0.4, z)
      disk(plant, '#bd5436', 0, 0.23, 0, 0.28, 0.46)
      disk(plant, brass, 0, 0.43, 0, 0.32, 0.09)
      for (let i = 0; i < 6; i++) {
        const leaf = group(plant)
        leaf.rotation.y = Math.PI * i / 3
        ball(leaf, i % 2 ? '#50af60' : '#188d62', 0.15, 0.69, 0, 0.107, 0.41, 0.12).rotation.z = -0.54
      }
    }
    for (let i = -1; i <= 1; i++) {
      box(trim, '#be6037', centre + side * 2.04, 0.84, 6 + i * 0.74, 0.56, 0.1, 0.7)
      box(trim, '#994b35', centre + side * 2.29, 1.11, 6 + i * 0.74, 0.08, 0.54, 0.7)
      box(trim, ink, centre + side * 2.04, 0.62, 6 + i * 0.74, 0.37, 0.43, 0.1)
    }
  }
  for (let z = 0; z <= 12; z += 2) {
    box(trim, ink, centre, 4.04, z, 5.4, 0.18, 0.2)
    for (const side of [-1, 1]) {
      const x = centre + side * 1.37
      disk(trim, ink, x, 3.77, z, 0.028, 0.56)
      disk(trim, brass, x, 3.49, z, 0.23, 0.09)
      ball(trim, '#fff8ba', x, 3.42, z, 0.157, 0.15, 0.157)
    }
  }
  const exits = [0, end].map((z, i) => {
    const gate = group(root, centre, 0, z)
    gate.rotation.y = i ? Math.PI : 0
    const frame = group(gate)
    // Continue the platform beyond the threshold so opening doors reveal
    // a tiled landing and the next station sign.
    box(frame, '#cae7e6', 0, 2.33, -2.9, 5.31, 4.26, 0.13)
    box(frame, '#e7dfce', 0, 0.31, -1.8, 5.31, 0.18, 2.95)
    box(frame, ink, 0, 3.35, -1.72, 5.31, 0.12, 3.36)
    box(frame, teal, 0, 0.85, -2.76, 5.31, 0.9, 0.18)
    box(frame, brass, 0, 1.3, -2.76, 5.31, 0.073, 0.23)
    const landing = sign(gate, '', 0, 1.91, -2.79, 2.18, ink, 0, 0.44)
    for (const side of [-1, 1])
      box(frame, '#b3d1e2', side * 1.27, 1.77, -1.46, 0.19, 3, 2.81)
    for (const side of [-1, 1]) {
      box(frame, teal, side * 1.78, 1.51, 0, 1.33, 2.28, 0.23)
      box(frame, brass, side * 1.12, 1.51, 0.09, 0.092, 2.28, 0.12)
      box(frame, ink, side * 1.58, 2.2, 0.15, 0.49, 0.49, 0.13)
      for (const dir of [-1, 1])
        box(frame, '#96ffc8', side * 1.58 + dir * 0.079, 2.2, 0.23, 0.077, 0.256, 0.026).rotation.z = dir * 0.78
    }
    box(frame, ink, 0, 3.41, 0, 5.04, 1.55, 0.24)
    box(frame, brass, 0, 2.68, 0.135, 3.81, 0.058, 0.04)
    hallFinish('passage', bake(frame))
    const doors = [-1, 1].map(side => {
      const door = group(gate)
      box(door, '#24546c', 0, 1.53, 0, 1.11, 2.24, 0.08)
      box(door, '#92e4e1', 0, 1.78, 0.055, 0.91, 1.33, 0.044)
      box(door, brass, 0, 1.32, 0.081, 1.1, 0.1, 0.015)
      box(door, tile, side * 0.33, 1.92, 0.084, 0.035, 0.82, 0.015)
      coat(coachFinish('door'), bake(door))
      return door
    })
    const write = sign(gate, '', 0, 3.29, 0.14, 3.94, ink, 0, 1.02)
    const target = new T.Box3(vec(centre - 2, 0.4, z - 0.3), vec(centre + 2, 3.9, z + 0.3))
    return { doors, write, landing, target, z }
  })
  // The nearest hanging board faces the start of the walk. The reverse
  // face shows the platform behind you, including its current departure.
  const boards = [1, -1].map(side => {
    const board = group(root, centre, 2.96, 6.55)
    board.rotation.y = side === 1 ? 0 : Math.PI
    return sign(board, '', 0, 0, 0.09, 3.34, ink, 0, 0.78)
  })
  for (const side of [-1, 1]) disk(trim, brass, centre + side * 1.34, 3.65, 6.55, 0.031, 0.78)
  box(trim, ink, centre, 2.96, 6.55, 3.46, 0.9, 0.16)
  hallFinish('passage', bake(trim))
  const stripes = colours.map(colour => {
    const stripe = group(root)
    for (const s of [-1, 1]) {
      box(stripe, colour, centre + s * 0.87, 0.409, 6, 0.115, 0.012, 13)
      box(stripe, colour, centre + s * 2.36, 2.99, 6, 0.12, 0.19, 12)
    }
    return bake(stripe)
  })
  const people = [group(root), group(root)]
  const figures = new Map<number, T.Group>()
  const hit = vec()
  let previous = ''
  root.visible = false
  function update(line: number, stop: number, time: number, z: number, changes: Transfer[]) {
    const [to, platform] = interchange(line, stop)
    const key = [line, stop, Math.floor(time)].join('/')
    if (key !== previous) {
      previous = key
      stripes.forEach((stripe, i) => { stripe.visible = i === to })
      for (const [i, exit] of exits.entries()) {
        const id = i ? line : to, target = routes[id]
        exit.write(labels[id] + '\n' + target.stations[i ? stop : platform])
        exit.landing(target.stations[i ? stop : platform])
        const service = schedule(target, time)
        boards[i]('↑   ' + target.stations[i ? stop : platform] + '   ↑\n2   ·   ' + clock(service.departure) + '   ·   ' + service.status)
      }
    }
    // Follow the same passenger that left one service and will board the
    // other. The opposite lane carries the return connection.
    for (const [i, person] of people.entries()) {
      const transfer = changes.find(([from, , start, at]) =>
        from === (i ? to : line) && at === (i ? platform : stop) && time >= start && time < start + 8)
      person.visible = !!transfer
      if (!transfer) continue
      const [, actor, start] = transfer
      if (!figures.has(actor)) {
        const model = pack.figure(actor)
        const bounds = new T.Box3().setFromObject(model)
        const size = bounds.getSize(vec())
        const scale = Math.min(1.06 / size.y, 0.82 / size.x, 0.76 / size.z)
        model.scale.multiplyScalar(scale)
        model.position.y -= bounds.min.y * scale
        figures.set(actor, model)
      }
      const figure = figures.get(actor)!
      if (figure.parent !== person) { person.clear(); person.add(figure) }
      const t = (time - start) / 8
      person.position.set(centre + (i ? -0.64 : 0.64), 0.4 + 0.048 * Math.abs(Math.sin(time * 12)), end * (i ? t : 1 - t))
      person.rotation.y = i ? 0 : Math.PI
    }
    for (const exit of exits) {
      let distance = Math.abs(exit.z - z)
      for (const person of people) if (person.visible) distance = Math.min(distance, Math.abs(exit.z - person.position.z))
      const slide = 1 - T.MathUtils.smoothstep(distance, 0.7, 2.44)
      exit.doors.forEach((door, i) => { door.position.x = (i ? 1 : -1) * (0.56 + 1.08 * slide) })
    }
  }
  return { root, update, pick(ray: T.Ray, bounds?: T.Box3) {
    const i = exits.findIndex(exit => !!ray.intersectBox(exit.target, hit))
    if (i >= 0) bounds?.copy(exits[i].target)
    return i === 0 ? 'cross' : i === 1 ? 'reverse' : ''
  } }
}
